# Tehnični načrt 002 – Zamujena vračila

- Specifikacija: [spec.md](spec.md)
- Status: pregledan (David Novak, 2026-12-08)
- Datum: 2026-12-08

## Povzetek

Skrbnik dobi novo stran *Zamude* (`frontend/zamude.html`) s seznamom zamujenih vračil. Backend dobi eno pot samo
za branje in samo za skrbnika v obstoječem modulu `rezervacije.js`. Shema baze se ne spremeni: zamuda se izračuna
iz `datum_do` in današnjega dne s funkcijo `zamuda()` iz `datumi.js`.

## Backend

### `GET /api/rezervacije/zamujene`

- Modul: `backend/src/rezervacije.js` (seznam rezervacij za skrbnika je že tam), vloga: `samo('SKRBNIK')` (Z7).
- Odgovor 200 (Z2):
  ```json
  [
    { "id": 5, "clan": "Nik Zupan", "email": "nik.zupan@example.org", "inventarna_oznaka": "KOLO-01",
      "naziv": "Gorsko kolo", "datum_do": "2026-11-10", "zamuda": 1 }
  ]
  ```
- SQL: `rezervacija` ⨝ `uporabnik` ⨝ `kos_opreme`, `WHERE r.stanje = 'PREVZETA' AND r.datum_do < @danes` (Z1, Z5, Z6),
  `ORDER BY r.datum_do, k.inventarna_oznaka, r.id`. Najstarejši datum do pomeni največjo zamudo (Z3), zato je
  razvrstitev v SQL enaka razvrstitvi po zamudi.
- Zamuda: `zamuda(r, danes)` iz `datumi.js` (Z4).
- Pot je registrirana pred `/rezervacije/:id/...`; ker so te poti `POST`, do spora ne pride.

## Podatki

Brez sprememb `shema.sql` in `zacetniPodatki.js`. Začetni podatki že imajo zamujen KOLO-01.

## Frontend

- Nova stran `frontend/zamude.html` + `frontend/zamude.js` (skill `nova-stran`), `await zacni('SKRBNIK')`.
- V `MENI` v `skupno.js` nova postavka *Zamude* za vlogo `SKRBNIK` (za *Rezervacije*).
- Tabela: Član · E-naslov · Kos · Vrniti do · Zamuda (značka `Zamuda 2 dneva`). Prazen seznam: »Ni zamujenih
  vračil.« (Z8). Brez gumbov; pod tabelo opomba, da se vračilo evidentira na strani *Rezervacije*.
- E-naslov kot povezava `mailto:` (prek `el('a', { href })`), da skrbnik člana hitro opomni.

## Testi

| Datoteka | Primeri | Zahteve |
|---|---|---|
| `backend/test/zamude.test.js` (nova) | začetni podatki: KOLO-01 z zamudo 1; samo `PREVZETA` (odobrena z minulim terminom in vrnjena nista zraven); datum do danes ni zraven, naslednji dan je; polnoč po ljubljanskem času; vrstni red od največje zamude (podatki vstavljeni v drugačnem vrstnem redu); polja vrstice; po vračilu prek API izgine; deaktiviran član ostane | Z1–Z6 |
| isto | član in administrator 403, neprijavljen 401 | Z7 |
| `backend/test/frontend.test.js` | strežnik streže `/zamude.html` | – |

Ročni preizkus v brskalniku z MCP `playwright`: prijava kot Miha, meni *Zamude*, KOLO-01 z zamudo 1 dan, vračilo
na *Rezervacije*, nato prazen seznam.

## Dokumentacija

- `docs/05-uporabniske-zgodbe.md`: vrstice US-11 v »Stanje preverjanja«, število testov, zaključni stavek.
- `docs/04-arhitektura-in-tehnoloski-sklad.md`: nova pot v tabeli, opomba pri `GET /api/rezervacije` o F11.
- `README.md`: stanje (US-11 narejeno), število testov, opis.
- `spec.md`: status → implementirano.

## Tveganja in odločitve

- ADR ni potreben: brez nove odvisnosti, brez spremembe sheme in arhitekture.
- Seznam vsebuje osebne podatke (e-naslov); dostopen je samo skrbniku, kar je namen zgodbe.

## Spremembe po pregledu

- Pregledan brez popravkov.
