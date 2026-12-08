# Naloge 001 – Zgodovina izposoj kosa

- Načrt: [plan.md](plan.md)

Vsaka naloga vključuje svoje teste. Po končani nalogi jo odkljukaj.

- [x] **T1 – Zamuda v `datumi.js`**
  - Datoteke: `backend/src/datumi.js`, `backend/src/rezervacije.js`
  - Pokrije: Z5
  - Končano, ko: `zamuda(r, danasnji)` je izvožena iz `datumi.js`, `rezervacije.js` jo uvozi, obstoječi testi
    (`vracilo.test.js`) uspejo.
- [x] **T2 – Modul `kosi.js` in `GET /api/kosi`**
  - Datoteke: `backend/src/kosi.js` (nov), `backend/src/app.js`, `backend/test/zgodovina.test.js` (nov)
  - Pokrije: Z1, Z7
  - Končano, ko: skrbnik dobi vse kose vključno z odpisanim po inventarni oznaki; član in admin 403, brez
    prijave 401.
- [x] **T3 – `GET /api/kosi/:id/zgodovina`**
  - Datoteke: `backend/src/kosi.js`, `backend/test/zgodovina.test.js`
  - Pokrije: Z2–Z10
  - Končano, ko: testi za izbor stanj, vrstni red po prevzemu, polja, zamudo, odpisan kos, prazen seznam,
    deaktiviranega člana, 403/401/404 in nespremenljivost (POST/DELETE → 404, baza enaka) uspejo.
- [ ] **T4 – Stran *Zgodovina kosa***
  - Datoteke: `frontend/zgodovina.html`, `frontend/zgodovina.js` (nova), `frontend/skupno.js` (meni,
    `celiceIzposoje`), `test/frontend/skupno.test.js`, `backend/test/frontend.test.js`
  - Pokrije: Z1, Z4, Z6, Z9, Z10
  - Končano, ko: izbira kosa naloži zgodovino, `?kos=` deluje, prazen seznam ima sporočilo, ni gumbov;
    test `celiceIzposoje` in test strežbe strani uspejo.
- [ ] **T5 – Dokumentacija**
  - Datoteke: `docs/05-uporabniske-zgodbe.md`, `docs/04-arhitektura-in-tehnoloski-sklad.md`, `README.md`,
    `spec.md`
  - Končano, ko: Stanje preverjanja ima vrstice US-12, README ima novo število testov in stanje zgodbe.
- [ ] **T6 – Preverba**
  - `npm run lint`, `npm test`, `npm test --prefix backend` – vse zeleno
  - ročni preizkus v brskalniku (MCP `playwright`)
  - posodobljena dokumentacija
