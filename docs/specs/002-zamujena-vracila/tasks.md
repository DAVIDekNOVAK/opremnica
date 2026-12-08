# Naloge 002 – Zamujena vračila

- Načrt: [plan.md](plan.md)

Vsaka naloga vključuje svoje teste. Po končani nalogi jo odkljukaj.

- [x] **T1 – `GET /api/rezervacije/zamujene`**
  - Datoteke: `backend/src/rezervacije.js`, `backend/test/zamude.test.js` (nova)
  - Pokrije: Z1–Z7
  - Končano, ko: testi za izbor (samo `PREVZETA` z rokom pred danes), rok danes, polnoč, vrstni red, polja,
    izginotje po vračilu, deaktiviranega člana ter 403/401 uspejo.
- [ ] **T2 – Stran *Zamude***
  - Datoteke: `frontend/zamude.html`, `frontend/zamude.js` (nova), `frontend/skupno.js` (meni),
    `backend/test/frontend.test.js`
  - Pokrije: Z2, Z8
  - Končano, ko: stran pokaže seznam ali »Ni zamujenih vračil.«, meni ima *Zamude* samo za skrbnika, test
    strežbe strani uspe.
- [ ] **T3 – Dokumentacija**
  - Datoteke: `docs/05-uporabniske-zgodbe.md`, `docs/04-arhitektura-in-tehnoloski-sklad.md`, `README.md`, `spec.md`
  - Končano, ko: Stanje preverjanja ima vrstice US-11, README ima novo število testov in stanje zgodbe.
- [ ] **T4 – Preverba**
  - `npm run lint`, `npm test`, `npm test --prefix backend` – vse zeleno
  - ročni preizkus v brskalniku (MCP `playwright`)
  - posodobljena dokumentacija
