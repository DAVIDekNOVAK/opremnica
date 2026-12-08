# MCP strežnik Opremnica

MCP strežnik, prek katerega kodirni agent **uporablja** aplikacijo Opremnica: bere opremo in rezervacije, odda
rezervacijo in kot skrbnik odloči o čakajoči rezervaciji. Zgrajen je z uradnim SDK
[`@modelcontextprotocol/sdk`](https://github.com/modelcontextprotocol/typescript-sdk) (sheme argumentov z `zod`),
teče lokalno prek stdio in kliče obstoječi REST API backenda (`/api/...`). Neposredno v bazo ne posega.

## Poverilnice: ločen račun za agenta

Strežnik se prijavi prek obstoječe prijave (`POST /api/prijava`) z **lastnim računom** »Agent MCP« z vlogo
skrbnika in si zapomni piškotek seje (ob poteku se prijavi znova). Račun ustvari skripta v backendu. E-naslov in
geslo prebere iz okolja, zato nista v repozitoriju:

```bash
cd backend
npm run seed                                   # če baza še nima podatkov
AGENT_EMAIL=agent@opremnica.local AGENT_GESLO='<vsaj 12 znakov>' node src/agentniRacun.js
```

Če račun že obstaja, mu skripta nastavi novo geslo. `npm run seed -- --ponastavi` pobriše vse račune, zato
skripto po ponastavitvi poženi znova.

Okoljske spremenljivke MCP strežnika:

| Spremenljivka | Pomen |
|---|---|
| `OPREMNICA_URL` | naslov backenda, privzeto `http://localhost:3000` |
| `OPREMNICA_EMAIL` | e-naslov agentovega računa |
| `OPREMNICA_GESLO` | geslo agentovega računa |

## Zagon

```bash
npm ci --prefix mcp-server                     # namestitev SDK in zod
cd backend && npm start                        # backend mora teči (v drugem terminalu)

export OPREMNICA_EMAIL=agent@opremnica.local
export OPREMNICA_GESLO='<geslo agentovega računa>'
claude                                         # v korenu repozitorija; ob prvem zagonu odobri strežnik opremnica
```

Strežnik je v [`.mcp.json`](../.mcp.json) prijavljen kot `opremnica` (`node mcp-server/src/streznik.js`).
Poverilnice v konfiguracijo pridejo iz okolja (`${OPREMNICA_EMAIL}`, `${OPREMNICA_GESLO}`). Samostojno ga zaženeš
z `npm start --prefix mcp-server`. Takrat čaka na sporočila MCP na standardnem vhodu.

## Orodja

| Orodje | Vrsta | Argumenti | Klic API |
|---|---|---|---|
| `seznam_opreme` | branje | `od`, `do` (LLLL-MM-DD), neobvezno `kategorija` (ime) | `GET /api/kategorije`, `GET /api/oprema` |
| `rezervacije_za_obdelavo` | branje | neobvezno `stanje`: `ODDANA`, `ODOBRENA` ali `PREVZETA` | `GET /api/rezervacije` |
| `oddaj_rezervacijo` | pisanje | `inventarna_oznaka` (npr. `FOTO-02`), `od`, `do`, neobvezno `namen` (≤ 200 znakov) | `GET /api/oprema`, `POST /api/rezervacije` |
| `odloci_o_rezervaciji` | pisanje | `id` (pozitivno celo število), `odlocitev`: `odobri` ali `zavrni`, `razlog` (obvezen pri zavrnitvi, ≤ 300 znakov) | `POST /api/rezervacije/:id/odobritev` ali `/zavrnitev` |

Validacija vhoda:

- Sheme `zod` zavrnejo napačno obliko že v strežniku, še pred klicem API. To velja za datum, ki ne obstaja
  (`2026-02-30`), za negativen `id`, za predolg namen in za neznano stanje.
- Strežnik sam preveri še obrnjen termin, neznano kategorijo (v odgovoru našteje obstoječe) in manjkajoč razlog
  zavrnitve.
- Poslovna pravila (prekrivanje, 14 dni, 60 dni vnaprej, stanje rezervacije) preveri backend. Njegovo sporočilo,
  npr. »Kos je v izbranem terminu že rezerviran«, agent dobi kot rezultat orodja z `isError`.

## Vir

| URI | Vsebina |
|---|---|
| `opremnica://podatkovni-model` | [`docs/03-podatkovni-model.md`](../docs/03-podatkovni-model.md): entitete, polja, stanja rezervacije in kosa ter katere rezervacije zasedajo termin |

## Primer uporabe z agentom

Claude Code (model Claude Opus 5.5) v korenu repozitorija dobi nalogo:

> Za društveni izlet od 12. do 13. 12. 2026 potrebujemo šotor za 2 osebi. Z MCP strežnikom opremnica najprej
> preberi vir s podatkovnim modelom, nato preveri, ali je kak šotor v kategoriji Taborjenje v tem terminu prost,
> primernega rezerviraj (namen: društveni izlet) in nato med čakajočimi rezervacijami poišči to novo rezervacijo
> ter jo odobri.

Klici, ki jih je agent naredil (8. 12. 2026, začetni podatki):

1. `ReadMcpResourceTool` `opremnica://podatkovni-model`: agent je prebral model in stanja rezervacij.
2. `seznam_opreme` `{"od":"2026-12-12","do":"2026-12-13","kategorija":"Taborjenje"}`: prosta sta SOT-01 (šotor za
   4 osebe) in SOT-02 (šotor za 2 osebi).
3. `oddaj_rezervacijo` `{"inventarna_oznaka":"SOT-02","od":"2026-12-12","do":"2026-12-13","namen":"društveni izlet"}`:
   nastala je rezervacija št. 8 v stanju `ODDANA`.
4. `rezervacije_za_obdelavo` `{"stanje":"ODDANA"}`: čakale so tri rezervacije, nova je št. 8.
5. `odloci_o_rezervaciji` `{"id":8,"odlocitev":"odobri"}`: rezervacija je v stanju `ODOBRENA`.

Agentov povzetek: »Šotor za 2 osebi (SOT-02) je rezerviran za 12.–13. 12. 2026 z namenom »društveni izlet«,
rezervacija št. 8 pa je odobrena. Rezervaciji št. 1 in št. 2 še čakata na odločitev; njiju nisem spreminjal.«

Isti primer lahko poženeš brez interaktivnega načina:

```bash
claude -p "<naloga zgoraj>" --allowedTools "mcp__opremnica__*" ReadMcpResourceTool ListMcpResourcesTool
```
