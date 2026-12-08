# AGENTS.md – navodila za kodirnega agenta

Opremnica je spletna aplikacija za izposojo opreme v študentskem društvu. Vloge so član (`CLAN`), skrbnik opreme
(`SKRBNIK`) in administrator (`ADMIN`). Ena aplikacija: Express streže REST API pod `/api` in statični frontend.
Vsa vsebina projekta je v **slovenščini**: koda, komentarji, sporočila napak, testi, dokumentacija, commiti in PR.

## Ukazi

Potrebuješ Node.js ≥ 22.13 (CI uporablja Node 24). Namestitev ločeno v korenu (ESLint, jsdom) in v `backend/`.

```bash
npm ci && npm ci --prefix backend      # namestitev obeh delov
npm run lint                           # ESLint za backend in frontend (v korenu)
npm test                               # testi frontenda: test/frontend/*.test.js (jsdom)
npm test --prefix backend              # testi backenda: backend/test/*.test.js (node:test + supertest)
npm run test:coverage --prefix backend # isto s pokritostjo, kot v CI
```

Zagon za ročni preizkus (frontend nima koraka gradnje, streže ga backend):

```bash
cd backend
cp .env.example .env                   # samo prvič; SESSION_SECRET vpiše uporabnik, agent .env ne bere
npm run seed                           # baza backend/data/opremnica.sqlite z začetnimi podatki
npm start                              # http://localhost:3000
```

Testni računi (geslo `opremnica-2026`): `ana.novak@example.org` (član), `miha.kos@example.org` (skrbnik),
`petra.vidmar@example.org` (admin). Za brskalnik uporabi MCP strežnik `playwright` (glej spodaj).

## Struktura

- `backend/src/app.js` – sestavi Express: seja, prijava, preverjanje prijave za `/api`, priklop modulov poti.
- `backend/src/<modul>.js` – poti API po področjih (`oprema.js`, `rezervacije.js`, `uporabniki.js`); vsak izvozi
  `<modul>Poti(baza, zdaj)`, ki vrne `Router`.
- `backend/src/pravice.js` – `samo('SKRBNIK')` za poti ene vloge (403 drugim).
- `backend/src/datumi.js` – datumi po ljubljanskem času (`danes`, `lokalniCas`, `razlikaDni`, `napakaTermina`).
- `backend/src/baza.js`, `shema.sql` – SQLite (`better-sqlite3`), konstanta `AKTIVNA`.
- `backend/src/zacetniPodatki.js`, `seed.js` – začetni podatki (isti v testih in pri zagonu).
- `backend/test/` – testi API; `pomoc.js` ima `pripravi()`, `prijavi()`, `vstaviRezervacijo()`, `posnetek()`.
- `frontend/` – ena stran = `<ime>.html` + `<ime>.js` (ES modul); skupno je v `skupno.js`, slog v `slog.css`.
- `test/frontend/` – testi funkcij iz `frontend/skupno.js` z jsdom in lažnim `fetch`.
- `docs/` – dokumentacija; `docs/specs/NNN-<ime>/` – specifikacije novih funkcionalnosti.
- `mcp-server/` – lasten MCP strežnik `opremnica` (orodja nad REST API); opis v `mcp-server/README.md`.
- `.claude/` – nastavitve agenta, hooki in skilli; `.mcp.json` – MCP strežniki.

## Dokumentacija – kdaj jo prebrati

| Datoteka | Preberi, ko |
|---|---|
| `docs/05-uporabniske-zgodbe.md` | začneš katero koli zgodbo (US-xx): sprejemni kriteriji, pravila R1–R5, predpostavke P1–P6 |
| `docs/03-podatkovni-model.md` | spreminjaš ali bereš tabele, stanja rezervacije ali kosa |
| `docs/04-arhitektura-in-tehnoloski-sklad.md`, `docs/adr/` | dodajaš knjižnico, spreminjaš arhitekturo ali način prijave |
| `docs/06-wireframes.md` | dodajaš ali spreminjaš stran v frontendu |
| `docs/specs/NNN-*/` | implementiraš funkcionalnost, ki ima specifikacijo (najprej `spec.md`, nato `tasks.md`) |

Nove odločitve, ki spremenijo arhitekturo ali sklad, zapiši kot ADR (skill `pisanje-adr`).

## Konvencije kodiranja

- JavaScript ES moduli (`import`/`export`), brez TypeScripta in brez ogrodij (ADR 0002). Nove odvisnosti samo s
  potrditvijo uporabnika.
- Imena spremenljivk, funkcij in datotek so slovenska, camelCase, brez šumnikov (`idRezervacije`, `lepDatum`).
  Stolpci v bazi in polja v JSON so snake_case (`datum_od`, `inventarna_oznaka`), kot v `shema.sql`.
- Stanja so velike črke iz sheme: `ODDANA`, `ODOBRENA`, `ZAVRNJENA`, `PREKLICANA`, `PREVZETA`, `VRNJENA`;
  kos `UPORABEN`, `V_POPRAVILU`, `ODPISAN`.
- Napake API: `res.status(4xx).json({ napaka: 'Slovensko sporočilo, ki pove vzrok' })`. 400 neveljaven vnos,
  401 neprijavljen, 403 napačna vloga, 404 ne obstaja, 409 konflikt s stanjem.
- Poslovna pravila preverja backend (ADR 0006). SQL vedno s parametri (`?` ali `@ime`), nikoli z lepljenjem nizov
  iz zahteve. Preverjanje in zapis, ki morata biti skupaj, sta v `baza.transaction(...).immediate(...)`.
- Datumi: `'LLLL-MM-DD'`, časi `'LLLL-MM-DDTHH:MM:SS'` po ljubljanskem času; »danes« vedno iz `zdaj()`, ki ga
  dobi modul (testi premikajo uro). Zamuda se računa, ne shranjuje.
- Frontend: elemente gradi z `el()`, tabele z `napolni()`/`vrstica()`, klice z `api()`; nikoli `innerHTML` s
  podatki iz API. Stran začne z `await zacni('VLOGA')`.
- Komentarji so kratki, slovenski in povedo *zakaj*. Slog: 2 presledka, enojni narekovaji, podpičja.
- Testi: ime testa se začne z oznako kriterija (`'AC2: ...'`); ob zavrnjeni zahtevi test preveri tudi, da se baza
  ni spremenila (`posnetek(baza)`). Podrobno v skillu `testi-po-konvencijah`.

## Potek dela

1. Preberi zgodbo ali specifikacijo in obstoječo kodo, ki jo spreminjaš.
   **Delaj strogo v obsegu** zgodbe, specifikacije ali naloge: brez dodatnih funkcij, refaktorjev, orodij ali
   dokumentov, ki jih nihče ni zahteval. Predloge za več zapiši v »Izven obsega« ali jih omeni uporabniku.
2. Za novo funkcionalnost uporabi specifikacijski tok (skill `specifikacija`): `spec.md` → `plan.md` → `tasks.md`.
   Po `plan.md` se ustavi in počakaj, da ga uporabnik pregleda.
3. Implementiraj po nalogah iz `tasks.md` in jih sproti odkljukaj. Testi gredo zraven kode, ne na koncu.
4. **Pred vsako oddajo (commit, PR, »končano«) poženi `npm run lint`, `npm test` in `npm test --prefix backend`.**
   Vse mora uspeti. Če kaj pade, popravi; ne izklapljaj pravil in ne briši ali preskakuj testov.
5. Posodobi dokumentacijo: tabelo »Stanje preverjanja« v `docs/05-uporabniske-zgodbe.md`, README (število
   testov, stanje zgodb), po potrebi `docs/03`.
6. Veje: `feature/<us>-<opis>`, `docs/<opis>`, `fix/<opis>`. Commiti v slovenščini v velevelniku ali kot povzetek
   (`US-12: zgodovina izposoj kosa (API in testi)`). V `main` samo prek PR; cevovod mora biti zelen.
7. V commite in PR ne dodajaj vrstic `Co-Authored-By` ali »Generated with«.

## Česa ne spreminjaj brez izrecne potrditve uporabnika

- `.github/workflows/` – cevovod CI/CD (deploy na Render).
- `backend/src/shema.sql` – shema baze (nameščena baza se ustvari iz nje; ni migracij).
- `backend/src/zacetniPodatki.js` – testi in demonstracija v README so vezani na te podatke.
- `deploy/`, `backend/.env.example`, `.env*` – namestitev in okolje.
- `package.json`, `package-lock.json` (oba) – odvisnosti in skripte.
- `eslint.config.js`, `.claude/settings.json`, `.claude/hooks/`, `.mcp.json` – senzorji in varovala.
- Obstoječi ADR-ji (`docs/adr/0001`–`0007`) – odločitev spremeniš z novim ADR-jem, ki starega nadomesti.

Za te poti agent v `.claude/settings.json` dobi vprašanje za potrditev (`ask`). Pravila za datoteke piši kot
`Edit(...)`/`Read(...)`; `Edit` velja za vsa orodja, ki urejajo datoteke, pravila `Write(...)` se ne upoštevajo.

## Varnostne omejitve (`.claude/settings.json`)

- **Prepovedano branje** (`deny`): `.env` in `.env.*` (razen `.env.example`), `*.pem`, `*.key`, `id_rsa*`,
  `~/.ssh/`, `~/.aws/`, lokalna baza `backend/data/`.
- **Prepovedani ukazi** (`deny`): `rm -rf`/`rm -fr`, `sudo`, `git push --force`/`-f`, `git reset --hard`,
  `git clean -f`, `git branch -D`, `curl … | sh`, `npm publish`, branje okolja (`env`, `printenv`).
- Hook `.claude/hooks/varovalo.mjs` (PreToolUse, Bash) blokira iste nevarne ukaze tudi v drugačnem zapisu
  (npr. `rm -r -f`, `git push origin +main`, `cat backend/.env`).
- Hook `.claude/hooks/eslint-po-urejanju.mjs` (PostToolUse, Edit/Write) po vsakem urejanju `.js` datoteke zažene
  `eslint --fix` na tej datoteki; preostale napake vrne agentu, ki jih mora popraviti.
- Brez vprašanja so dovoljeni samo lint, testi, branje gita in `gh` za branje (`allow`).
- Skrivnosti (`SESSION_SECRET`, `GITHUB_PERSONAL_ACCESS_TOKEN`) so samo v okoljskih spremenljivkah, nikoli v
  datotekah repozitorija.

## MCP strežniki (`.mcp.json`)

- `playwright` – brskalnik za ročni preizkus frontenda (frontend nima testov v brskalniku). Pred uporabo zaženi
  strežnik (`npm start` v `backend/`) in odpri `http://localhost:3000`. Prvič je treba namestiti brskalnik:
  `npx @playwright/mcp@0.0.86 install-browser chrome-for-testing`.
- `opremnica` – lasten strežnik (`mcp-server/`): agent z njim **uporablja** aplikacijo (oprema, rezervacije,
  oddaja, odločitev skrbnika). Potrebuje tekoč backend, `npm ci --prefix mcp-server` ter agentov račun v
  `OPREMNICA_EMAIL`/`OPREMNICA_GESLO` (ustvari ga `backend/src/agentniRacun.js`). Piše v bazo – na produkciji ne.
- `github` – issues, PR in stanje cevovoda za `DAVIDekNOVAK/opremnica`. Žeton prebere iz okoljske spremenljivke
  `GITHUB_PERSONAL_ACCESS_TOKEN`. Pisanje na GitHub (komentar, PR, merge) samo s potrditvijo uporabnika.

## Skilli (`.claude/skills/`)

`specifikacija` (spec → plan → tasks), `nova-api-pot`, `testi-po-konvencijah`, `nova-stran`, `pisanje-adr`.
