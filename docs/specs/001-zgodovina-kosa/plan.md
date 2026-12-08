# Tehnični načrt 001 – Zgodovina izposoj kosa

- Specifikacija: [spec.md](spec.md)
- Status: pregledan (David Novak, 2026-12-08)
- Datum: 2026-12-08

## Povzetek

Skrbnik dobi novo stran *Zgodovina kosa* (`frontend/zgodovina.html`) z izbiro kosa in tabelo izposoj. Backend dobi
dve poti samo za branje in samo za skrbnika: seznam vseh kosov za izbiro in zgodovino izbranega kosa. Poti sta
takšni, kot ju že predvideva `docs/04-arhitektura-in-tehnoloski-sklad.md` (`/api/kosi`, `/api/kosi/:id/zgodovina`).
Shema baze se ne spremeni: vsi podatki že so v tabeli `rezervacija` (docs/03, vrstica F11/F12).

## Backend

Nov modul `backend/src/kosi.js` z `kosiPoti(baza, zdaj)`, priklopljen v `app.js` kot ostali moduli. Ločen modul,
ker `oprema.js` služi pregledu razpoložljivosti za vse vloge, `kosi.js` pa skrbnikovemu delu s kosi (pozneje
tudi US-09).

### `GET /api/kosi`

- Vloga: `samo('SKRBNIK')` (Z7).
- Vrne vse kose, tudi `V_POPRAVILU` in `ODPISAN` (Z1), urejene po inventarni oznaki:
  ```json
  [{ "id": 7, "inventarna_oznaka": "KUH-01", "naziv": "Plinski kuhalnik", "kategorija": "Taborjenje", "stanje_kosa": "ODPISAN" }]
  ```

### `GET /api/kosi/:id/zgodovina`

- Vloga: `samo('SKRBNIK')` (Z7). Druge metode na tej poti ne obstajajo → splošni 404 za `/api` (Z6).
- `id` strogo (`/^\d+$/`), sicer ali če kos ne obstaja: 404 `{ "napaka": "Kos ne obstaja" }` (Z8).
- Odgovor 200 (Z2, Z4, Z10):
  ```json
  {
    "kos": { "id": 10, "inventarna_oznaka": "KOLO-01", "naziv": "Gorsko kolo", "kategorija": "Kolesa", "stanje_kosa": "UPORABEN" },
    "izposoje": [
      { "id": 5, "clan": "Nik Zupan", "datum_od": "2026-11-08", "datum_do": "2026-11-10", "stanje": "PREVZETA",
        "prevzeto_ob": "2026-11-08T17:05:00", "vrnjeno_ob": null, "opomba_vracila": null, "zamuda": 1 }
    ]
  }
  ```
- SQL: `rezervacija` ⨝ `uporabnik` z `WHERE kos_id = ? AND stanje IN ('PREVZETA', 'VRNJENA')`,
  `ORDER BY prevzeto_ob DESC, id DESC` (Z3). Ne vračamo `namen`, `razlog` ali e-naslova (niso v AC2).
- Zamuda (Z5): funkcijo `zamuda(r, danasnji)` iz `rezervacije.js` premaknemo v `datumi.js` in jo izvozimo, da jo
  uporabljata oba modula. Vedenje ostane enako (pokrivajo ga obstoječi testi v `vracilo.test.js`).

## Podatki

Brez sprememb `shema.sql` in `zacetniPodatki.js`. Začetni podatki že imajo izposojen kos po roku (KOLO-01),
vrnjen kos (KOLO-02) in odpisan kos (KUH-01), kar zadošča za ročni preizkus.

## Frontend

- Nova stran `frontend/zgodovina.html` + `frontend/zgodovina.js` (skill `nova-stran`), `await zacni('SKRBNIK')`.
- V `MENI` v `skupno.js` nova postavka *Zgodovina kosa* za vlogo `SKRBNIK` (za *Rezervacije*).
- Zgornji del: `<select>` z vsemi kosi iz `GET /api/kosi` (`KOLO-01 · Gorsko kolo`, pri neuporabnih še stanje v
  oklepaju). Izbira zamenja `?kos=<id>` v naslovu (`history.replaceState`) in naloži zgodovino; ob odprtju strani
  z `?kos=` je kos že izbran.
- Podatki o kosu (Z10): oznaka, naziv, kategorija, značka stanja kosa.
- Tabela (Z4): Član · Termin · Prevzeto · Vrnjeno · Opomba ob vračilu · Zamuda. Pri `PREVZETA` je v stolpcu
  *Vrnjeno* značka »še izposojen«; zamuda kot značka `Zamuda 2 dneva` ali »–«. Prazen seznam: »Kos še ni bil
  izposojen.« (Z9). Brez gumbov (Z6).
- Oblikovanje ene vrstice (besedila celic) je čista funkcija `celiceIzposoje(izposoja)` v `skupno.js`, da jo
  lahko testiramo z jsdom brez strežnika.

## Testi

| Datoteka | Primeri | Zahteve |
|---|---|---|
| `backend/test/zgodovina.test.js` (nova) | samo `PREVZETA`/`VRNJENA` izbranega kosa; vrstni red po prevzemu (podatki vstavljeni v drugačnem vrstnem redu); vsa polja vrstice in kosa; zamuda vrnjene in še izposojene; vrnjeno na zadnji dan brez zamude; odpisan kos ima zgodovino; kos brez izposoj → prazen seznam; deaktiviran član ostane | Z1–Z5, Z9, Z10 |
| isto | član in administrator 403 na obeh poteh; neprijavljen 401; neobstoječ in neštevilčen id 404; `POST`/`DELETE` na zgodovino 404 in baza nespremenjena (`posnetek`) | Z6–Z8 |
| isto | `GET /api/kosi`: vsi kosi vključno z odpisanim, vrstni red, polja | Z1 |
| `test/frontend/skupno.test.js` | `celiceIzposoje`: vrnjena z opombo in zamudo, vrnjena brez, še izposojena; nova postavka menija samo za skrbnika (če je preverljivo brez strani) | Z4 |
| `backend/test/frontend.test.js` | strežnik streže `/zgodovina.html` | – |

Ročni preizkus v brskalniku z MCP `playwright`: prijava kot Miha, KOLO-01 (izposojen, zamuda), KOLO-02 (vrnjen),
KUH-01 (odpisan, prazno), FOTO-02 po celotni poti rezervacija → prevzem → vračilo; prijava kot Ana → preusmeritev.

## Dokumentacija

- `docs/05-uporabniske-zgodbe.md`: vrstice US-12 v »Stanje preverjanja«, zaključni stavek o neimplementiranih
  zgodbah, odstavek o pregledu v brskalniku.
- `docs/04-arhitektura-in-tehnoloski-sklad.md`: v tabeli poti označiti `GET /api/kosi` in
  `GET /api/kosi/:id/zgodovina` kot izvedeni.
- `README.md`: stanje (US-12 narejeno), število testov, struktura (`kosi.js`, `zgodovina.html`).
- `spec.md`: status → implementirano.

## Tveganja in odločitve

- Premik `zamuda` v `datumi.js` je majhen refaktor obstoječe kode; zaščiten je z obstoječimi testi vračila.
- ADR ni potreben: brez nove odvisnosti, brez spremembe sheme in arhitekture (poti so že v docs/04).
- `GET /api/kosi` vrne odpisane kose samo skrbniku; pregled razpoložljivosti (`/api/oprema`) ostane nespremenjen.

## Spremembe po pregledu

- Pregledan brez vsebinskih popravkov. Napotek uporabnika: delati samo to, kar zahteva naloga (brez dodatkov izven specifikacije).
