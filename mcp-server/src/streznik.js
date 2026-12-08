#!/usr/bin/env node
// MCP strežnik za Opremnico: agentu da orodja nad obstoječim REST API (branje opreme in rezervacij,
// oddaja rezervacije, odločitev skrbnika) in vir s podatkovnim modelom. Teče lokalno prek stdio.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { ustvariOdjemalca } from './odjemalec.js';

const api = ustvariOdjemalca();
const streznik = new McpServer({ name: 'opremnica', version: '0.1.0' });

// --- validacija vhoda (enaka pravila kot v backendu, da agent dobi napako že tu) ---

const datum = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Datum mora biti v obliki LLLL-MM-DD')
  .refine((d) => new Date(d + 'T00:00:00Z').toISOString().slice(0, 10) === d, 'Datum ne obstaja');
const oznaka = z.string().trim().toUpperCase().regex(/^[A-Z]+-\d+$/, 'Inventarna oznaka ima obliko FOTO-02');

// vrne napako, kadar je termin obrnjen
const obrnjenTermin = (od, datumDo) => (datumDo < od ? 'Datum do ne sme biti pred datumom od' : null);

const odgovor = (podatki) => ({ content: [{ type: 'text', text: JSON.stringify(podatki, null, 2) }] });
const napaka = (sporocilo) => ({ isError: true, content: [{ type: 'text', text: sporocilo }] });

// napake API (400, 403, 404, 409) vrnemo agentu kot rezultat orodja, da jih lahko upošteva
async function varno(izvedi) {
  try {
    return odgovor(await izvedi());
  } catch (e) {
    return napaka(e.message);
  }
}

// --- orodja za branje ---

streznik.registerTool('seznam_opreme', {
  title: 'Seznam opreme in razpoložljivost',
  description: 'Vrne kose opreme (brez odpisanih) z razpoložljivostjo v terminu od–do (oba dneva vključena): '
    + 'PROST, ZASEDEN ali V_POPRAVILU. Neobvezno filtrira po imenu kategorije. Uporabi pred oddajo rezervacije, '
    + 'da najdeš prost kos. Imena članov, ki imajo kos rezerviran, niso vrnjena.',
  inputSchema: {
    od: datum.describe('Prvi dan termina, LLLL-MM-DD'),
    do: datum.describe('Zadnji dan termina, LLLL-MM-DD'),
    kategorija: z.string().trim().min(1).max(100).optional()
      .describe('Ime kategorije, npr. "Fotografija"; brez = vse kategorije'),
  },
  annotations: { readOnlyHint: true },
}, ({ od, do: datumDo, kategorija }) => {
  const obrnjen = obrnjenTermin(od, datumDo);
  if (obrnjen) return napaka(obrnjen);
  return varno(async () => {
    let filter = '';
    if (kategorija) {
      const kategorije = await api.klic('kategorije');
      const najdena = kategorije.find((k) => k.ime.toLowerCase() === kategorija.toLowerCase());
      if (!najdena) throw new Error(`Kategorija "${kategorija}" ne obstaja. Obstajajo: ${kategorije.map((k) => k.ime).join(', ')}`);
      filter = `&kategorija=${najdena.id}`;
    }
    return api.klic(`oprema?od=${od}&do=${datumDo}${filter}`);
  });
});

streznik.registerTool('rezervacije_za_obdelavo', {
  title: 'Rezervacije za obdelavo (skrbnik)',
  description: 'Vrne aktivne rezervacije, ki jih obdeluje skrbnik: ODDANA (čaka na odločitev, najstarejša prva), '
    + 'ODOBRENA (polje za_prevzem pove, ali se je termin že začel) in PREVZETA (polje zamuda v dneh). '
    + 'Neobvezno filtrira po stanju. Številka (id) iz odgovora se uporabi v orodju odloci_o_rezervaciji.',
  inputSchema: {
    stanje: z.enum(['ODDANA', 'ODOBRENA', 'PREVZETA']).optional().describe('Samo rezervacije v tem stanju'),
  },
  annotations: { readOnlyHint: true },
}, ({ stanje }) => varno(async () => {
  const rezervacije = await api.klic('rezervacije');
  return stanje ? rezervacije.filter((r) => r.stanje === stanje) : rezervacije;
}));

// --- orodja za pisanje ---

streznik.registerTool('oddaj_rezervacijo', {
  title: 'Oddaj rezervacijo',
  description: 'Odda rezervacijo kosa (po inventarni oznaki) za termin od–do v imenu agentovega računa; '
    + 'rezervacija dobi stanje ODDANA in takoj zadrži termin. Pravila preveri backend: začetek od danes do '
    + '60 dni vnaprej, največ 14 dni, kos mora biti uporaben in v terminu prost (sicer napaka 409).',
  inputSchema: {
    inventarna_oznaka: oznaka.describe('Inventarna oznaka kosa, npr. "FOTO-02"'),
    od: datum.describe('Prvi dan termina, LLLL-MM-DD'),
    do: datum.describe('Zadnji dan termina, LLLL-MM-DD'),
    namen: z.string().trim().max(200).optional().describe('Neobvezen namen izposoje, največ 200 znakov'),
  },
}, ({ inventarna_oznaka, od, do: datumDo, namen }) => {
  const obrnjen = obrnjenTermin(od, datumDo);
  if (obrnjen) return napaka(obrnjen);
  return varno(async () => {
    const kosi = await api.klic(`oprema?od=${od}&do=${datumDo}`);
    const kos = kosi.find((k) => k.inventarna_oznaka === inventarna_oznaka);
    if (!kos) throw new Error(`Kos ${inventarna_oznaka} ne obstaja ali je odpisan`);
    const izid = await api.klic('rezervacije', { kos_id: kos.id, datum_od: od, datum_do: datumDo, namen });
    return { ...izid, inventarna_oznaka, datum_od: od, datum_do: datumDo };
  });
});

streznik.registerTool('odloci_o_rezervaciji', {
  title: 'Odobri ali zavrni rezervacijo (skrbnik)',
  description: 'Skrbnikova odločitev o rezervaciji v stanju ODDANA: odobri ali zavrni. Pri zavrnitvi je razlog '
    + 'obvezen (član ga vidi). Rezervacija, ki ni več ODDANA, vrne napako 409 in se ne spremeni.',
  inputSchema: {
    id: z.number().int().positive().describe('Številka rezervacije iz rezervacije_za_obdelavo'),
    odlocitev: z.enum(['odobri', 'zavrni']),
    razlog: z.string().trim().min(1).max(300).optional().describe('Obvezen pri zavrnitvi, največ 300 znakov'),
  },
  annotations: { destructiveHint: false, idempotentHint: true },
}, ({ id, odlocitev, razlog }) => {
  if (odlocitev === 'zavrni' && !razlog) return napaka('Razlog zavrnitve je obvezen');
  return varno(async () => {
    const pot = odlocitev === 'odobri' ? 'odobritev' : 'zavrnitev';
    return { id, ...(await api.klic(`rezervacije/${id}/${pot}`, odlocitev === 'zavrni' ? { razlog } : {})) };
  });
});

// --- vir: podatkovni model ---

const POT_MODELA = join(import.meta.dirname, '..', '..', 'docs', '03-podatkovni-model.md');

streznik.registerResource('podatkovni-model', 'opremnica://podatkovni-model', {
  title: 'Podatkovni model Opremnice',
  description: 'Entitete (uporabnik, kategorija, kos opreme, rezervacija), njihova polja, stanja rezervacije in '
    + 'kosa ter pravila, kdaj kos zaseda termin. Preberi, preden uporabiš orodja za pisanje.',
  mimeType: 'text/markdown',
}, async (uri) => ({
  contents: [{ uri: uri.href, mimeType: 'text/markdown', text: await readFile(POT_MODELA, 'utf8') }],
}));

await streznik.connect(new StdioServerTransport());
