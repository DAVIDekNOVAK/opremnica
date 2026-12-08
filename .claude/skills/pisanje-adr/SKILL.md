---
name: pisanje-adr
description: Pisanje arhitekturnega zapisa odločitve (ADR) v docs/adr po predlogi MADR minimal v slovenščini. Uporabi, ko se odločaš o novi knjižnici, spremembi sklada, načinu shranjevanja, varnosti, namestitvi ali ko nova odločitev nadomešča obstoječi ADR.
---

# Pisanje ADR

ADR-ji so v `docs/adr/NNNN-kratek-opis.md` (štirimestna številka, kebab-case brez šumnikov). Predloga je
`docs/adr/adr-template.md`. Obstoječi: 0001 ena aplikacija, 0002 frontend brez ogrodja, 0003 Node + Express,
0004 SQLite, 0005 seja in scrypt, 0006 pravila v backendu, 0007 namestitev na Render.

## Kdaj ADR

- nova odvisnost v `package.json` ali menjava obstoječe,
- sprememba podatkovne baze, sheme na način, ki vpliva na namestitev, ali načina prijave,
- nova zunanja storitev ali sprememba cevovoda/namestitve,
- odstop od obstoječega ADR-ja.
Ne za: novo končno točko, novo stran ali test po obstoječih vzorcih.

## Koraki

1. Preberi obstoječe ADR-je, s katerimi je odločitev povezana, in `docs/04-arhitektura-in-tehnoloski-sklad.md`.
2. Naslednja številka: `ls docs/adr | sort | tail -2`.
3. Kopiraj predlogo in izpolni (odstrani komentar na vrhu):
   - **Naslov**: problem in izbrana rešitev v enem stavku (»Zgodovina kosa se računa iz rezervacij«).
   - **Status**: `predlagano`, dokler uporabnik ne potrdi; nato `sprejeto`. **Datum**: današnji, `LLLL-MM-DD`.
   - **Kontekst in problem**: 2–3 stavki, lahko vprašanje; omeni zgodbo (US-xx) ali pravilo.
   - **Obravnavane možnosti**: vsaj dve realni (tudi »ne naredimo nič« je možnost).
   - **Odločitev**: `Izbrana možnost: "…", ker …` – utemeljitev glede na kontekst projekta (študentsko društvo,
     brezplačno gostovanje, en razvijalec), ne splošne prednosti.
   - **Posledice**: vsaj ena dobra in ena slaba.
4. Če nadomešča star ADR: v novem dodaj vrstico `- Nadomešča: ADR-XXXX`, v starem spremeni samo status v
   `nadomeščeno z ADR-YYYY` (drugače starih ADR-jev ne urejaj – za to vprašaj uporabnika).
5. ADR dodaj na seznam v `README.md` (razdelek Dokumentacija) in po potrebi v `docs/04-...`.
6. Slog: kratki stavki, slovenščina, brez marketinških pridevnikov.
