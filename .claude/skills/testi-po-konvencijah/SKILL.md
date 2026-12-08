---
name: testi-po-konvencijah
description: Pisanje samodejnih testov po konvencijah Opremnice – testi API v backend/test (node:test + supertest, baza v pomnilniku, nadzorovan današnji dan) in testi frontenda v test/frontend (jsdom, lažni fetch). Uporabi vedno, ko dodajaš ali spreminjaš funkcionalnost, popravljaš napako ali preverjaš sprejemne kriterije zgodbe.
---

# Testi po konvencijah projekta

Brez Jest/Vitest: uporablja se vgrajeni `node:test` in `node:assert/strict`. Ne dodajaj novih testnih knjižnic.

## Backend (`backend/test/<tema>.test.js`)

Zaženeš z `npm test --prefix backend` (ena datoteka: `node --test backend/test/<tema>.test.js`).

1. **Glava datoteke:** prva vrstica je komentar z zgodbo, npr. `// US-12 Zgodovina izposoj kosa`.
2. **Priprava** iz `./pomoc.js` – nikoli ne odpiraj prave baze:
   ```js
   import assert from 'node:assert/strict';
   import { beforeEach, test } from 'node:test';
   import { ANA, MIHA, PETRA, idKosa, prijavi, pripravi, posnetek, vstaviRezervacijo } from './pomoc.js';

   let app, baza, premakniUro, miha;
   beforeEach(async () => {
     ({ app, baza, premakniUro } = pripravi()); // SQLite v pomnilniku + začetni podatki, »danes« = 11. 11. 2026
     miha = await prijavi(app, MIHA);           // agent s piškotkom seje
   });
   ```
   - Računi: `ANA`, `NIK` (člana), `MIHA` (skrbnik), `PETRA` (admin), `SARA` (deaktivirana).
   - `vstaviRezervacijo(baza, { oznaka, email, od, datumDo, stanje, oddano })` vpiše rezervacijo mimo pravil.
     Za `PREVZETA`/`VRNJENA` dopolni še `prevzeto_ob`, `vrnjeno_ob`, `opomba_vracila` z `UPDATE`.
   - `premakniUro('2026-11-13T09:00:00+01:00')` premakne »zdaj« (za prevzem, zamudo, polnoč).
   - Začetni podatki so v `backend/src/zacetniPodatki.js`; datumi so relativni na `DANES`. Preden se nanje
     zaneseš, preveri, katere rezervacije ima izbrani kos (FOTO-02 nima nobene – dober »prazen« kos).
3. **En test = en sprejemni kriterij** (ali en robni primer). Ime se začne z oznako: `'AC1: ...'`, `'R3: ...'`,
   `'T4: ...'`, nadaljuje pa z opisom pričakovanega vedenja v slovenščini.
4. **Preveri cel odgovor**, ne samo statusa: `assert.deepEqual(odgovor.body, { napaka: '...' })` ali
   `assert.deepEqual(Object.keys(vrstica).sort(), [...])`, kadar zgodba omejuje, katera polja se vidijo.
5. **Zavrnjena zahteva ne sme ničesar spremeniti:**
   ```js
   const prej = posnetek(baza);
   await ana.post(`/api/rezervacije/${id}/prevzem`).expect(403);
   assert.equal(posnetek(baza), prej);
   ```
6. **Obvezni primeri za vsako novo pot:** uspešen primer za vsak AC · 401 brez prijave
   (`request(app).get(...)` iz `supertest`) · 403 za vsako vlogo, ki nima dostopa · 404 za neobstoječ id in
   neštevilčen id (`/abc`) · 400 za neveljaven vnos · vrstni red seznama, če ga zgodba določa (vstavi podatke v
   drugačnem vrstnem redu, kot jih pričakuješ).
7. **Čas:** nikoli ne odvisi od prave ure; vse datume izpelji iz `DANES` ali jih zapiši izrecno.

## Frontend (`test/frontend/<tema>.test.js`)

Zaženeš z `npm test` v korenu. Testira se samo čista logika in gradniki iz `frontend/skupno.js` (in podobnih
modulov brez `await` na vrhu). Strani (`oprema.js`, `rezervacije.js` ...) se ne uvažajo, ker ob uvozu kličejo API.

- DOM priskrbi `jsdom`: v `beforeEach` nastavi `globalThis.document` in `globalThis.location`, v `afterEach`
  ju pobriši in zapri okno (glej `test/frontend/skupno.test.js`).
- `fetch` zamenjaj z lažnim: `globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => [...] })`.
- Novo pomožno funkcijo za prikaz (npr. oblikovanje) daj v `skupno.js` ali v nov modul brez stranskih učinkov,
  da jo lahko testiraš.
- Kar je mogoče preveriti samo v brskalniku, preveri z MCP strežnikom `playwright` in to zapiši v
  `docs/05-uporabniske-zgodbe.md` (odstavek o pregledu v brskalniku).

## Po pisanju

1. `npm run lint && npm test && npm test --prefix backend` – vse zeleno.
2. Test mora pasti, če odstraniš kodo, ki jo preverja (na hitro preizkusi pri ključnem kriteriju).
3. V `docs/05-uporabniske-zgodbe.md` dopolni tabelo »Stanje preverjanja« (zgodba, kriterij, test, opomba)
   in v README posodobi število testov.
