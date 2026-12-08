# Tehnični načrt NNN – {ime funkcionalnosti}

- Specifikacija: [spec.md](spec.md)
- Status: osnutek | pregledan
- Datum: LLLL-MM-DD

## Povzetek

{2–3 stavki: kaj se doda in kje.}

## Backend

### `METODA /api/...`

- Modul: `backend/src/….js`, vloga: `samo('…')`
- Odgovor 200:
  ```json
  {}
  ```
- Napake: 400 …, 401 neprijavljen, 403 …, 404 …
- SQL: …
- Zahteve: Z1, Z2

## Podatki

{Ali se spremeni `shema.sql`? Če da: ZAHTEVA POTRDITEV UPORABNIKA.}

## Frontend

- Stran / razdelek: …
- Povezava nanjo: …
- Gradniki: …

## Testi

| Datoteka | Primeri | Zahteve |
|---|---|---|
| `backend/test/….test.js` | … | Z1 |

## Dokumentacija

- `docs/05-uporabniske-zgodbe.md` – Stanje preverjanja
- `README.md` – …

## Tveganja in odločitve

- …

## Spremembe po pregledu

- …
