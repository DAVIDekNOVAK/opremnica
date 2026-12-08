---
name: nova-stran
description: Dodajanje nove strani ali razdelka v frontend Opremnice (HTML + ES moduli brez ogrodja, skupno.js, slog.css). Uporabi, ko zgodba potrebuje nov zaslon, novo tabelo, obrazec ali pogovorno okno v brskalniku, ali ko je treba stran dodati v meni.
---

# Nova stran v frontendu

Frontend nima ogrodja in ne koraka gradnje (ADR 0002). Vsaka stran je par `frontend/<ime>.html` +
`frontend/<ime>.js`; streže ju backend, API je na istem izvoru pod `/api`.

## Koraki

1. Preberi `docs/06-wireframes.md` in zgodbo; poglej najbolj podobno obstoječo stran
   (`rezervacije.html/js` za skrbnika, `moje.html/js` za preprost seznam, `oprema.html/js` za filter + okno).
2. **HTML** – kopiraj ogrodje obstoječe strani:
   ```html
   <!doctype html>
   <html lang="sl">
   <head>
     <meta charset="utf-8">
     <meta name="viewport" content="width=device-width, initial-scale=1">
     <title>Naslov – Opremnica</title>
     <link rel="stylesheet" href="slog.css">
   </head>
   <body hidden>                       <!-- zacni() jo pokaže šele po preverjeni prijavi -->
     <header id="glava"></header>
     <main>
       <h1>Naslov</h1>
       <p id="napaka" class="napaka" role="alert" hidden></p>
       <div class="tabela"><table>
         <thead><tr><th>…</th></tr></thead>
         <tbody id="vrstice"></tbody>
       </table></div>
     </main>
     <script type="module" src="<ime>.js"></script>
   </body>
   </html>
   ```
3. **JS** – na vrhu `const jaz = await zacni('SKRBNIK');` (ali brez vloge za vse prijavljene). Napačna vloga
   je preusmerjena na svoj začetni zaslon, neprijavljen na prijavo.
   - Podatki: `await api('pot')` (GET) / `await api('pot', telo)` (POST); ob napaki vrže `Error` s sporočilom
     strežnika → prikaži s `pokazi($('#napaka'), e.message)`.
   - Elementi: `el('tag', { lastnosti }, ...vsebina)`, vrstice `vrstica(...celice)`, tabela
     `napolni(tbody, vrstice, 'Besedilo, ko ni podatkov.')`, značke `znacka('VRNJENA', 'vrnjena')`,
     gumbi `gumb('Napis', async () => ...)` (med čakanjem onemogočen), obrazci `obOddaji(form, async () => ...)`.
   - Datumi: `lepDatum`, `lepCas`, `lepTermin`, `dni(n)` iz `skupno.js`. Datumov ne računaj v brskalniku;
     »danes« je v `jaz.danes`, izračunana polja (npr. `zamuda`) pošlje strežnik.
   - **Nikoli** `innerHTML` s podatki iz API (XSS); besedilo gre prek `el()`/`textContent`.
   - Parametre naslova beri z `new URLSearchParams(location.search)`.
4. **Meni** – če je stran samostojen cilj, jo dodaj v `MENI` v `frontend/skupno.js`
   (`{ naslov, stran, vloga }`). Podstran, ki potrebuje parameter (npr. `?kos=3`), v meni ne gre; nanjo vodi
   povezava z obstoječe strani.
5. **Slog** – uporabi obstoječe razrede iz `slog.css` (`tabela`, `opomba`, `napaka`, `uspeh`, `podnaslov`,
   `gumbi`, `drugi`, `znacka <koda>`). Nov razred dodaj samo, če ga ni; barve vzemi iz spremenljivk na vrhu
   `slog.css`.
6. **Testi** – čisto logiko (oblikovanje, izbira prikaza) daj v `skupno.js` in jo pokrij v `test/frontend/`
   (skill `testi-po-konvencijah`). Stran samo preveri v brskalniku z MCP `playwright`:
   `cd backend && npm run seed && npm start`, prijava kot ustrezna vloga, pregled vseh stanj (prazno, napaka,
   podatki), posnetek zaslona po želji.
   Preizkus z dejanji (vračilo, odobritev) spremeni lokalno bazo: pred ponovitvijo ali pred naslednjim
   preizkusom poženi `npm run seed -- --ponastavi` (vpraša za potrditev), sicer začetni primeri ne veljajo več.
7. `npm run lint && npm test` in v `backend/test/frontend.test.js` po potrebi preveri, da strežnik streže novo
   stran.
