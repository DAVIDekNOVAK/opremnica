---
name: nova-api-pot
description: Dodajanje nove REST končne točke v backend Opremnice (Express 5 + better-sqlite3). Uporabi, ko je treba dodati ali spremeniti pot pod /api – nov GET seznam, POST dejanje nad rezervacijo ali kosom, novo preverjanje vloge – ali ko naloga v tasks.md omenja API.
---

# Nova API končna točka

Backend je razdeljen po področjih: `backend/src/oprema.js`, `rezervacije.js`, `uporabniki.js`. Vsak modul izvozi
funkcijo `<podrocje>Poti(baza, zdaj)`, ki vrne Express `Router`; `app.js` jih priklopi pod `/api` **za**
middlewarom, ki zahteva prijavo. Prijavljeni uporabnik je v `req.uporabnik` (`id`, `ime`, `priimek`, `vloga`).

## Koraki

1. **Kam spada.** Pot dodaj v obstoječi modul, če se nanaša na isto tabelo/področje (npr. vse o kosu v
   `oprema.js`). Nov modul naredi samo za novo področje; tedaj ga v `app.js` priklopi z
   `app.use('/api', novoPoti(baza, zdaj))` **pred** vrstico s 404 za `/api`.
2. **Ime poti.** Slovenski samostalniki v množini, kebab ni potreben: `/oprema/:id/zgodovina`,
   `/rezervacije/:id/prevzem`. Dejanje nad virom je `POST /<vir>/:id/<dejanje>` (ne PUT/PATCH).
3. **Pravice.** Pot za eno vlogo: `poti.get('/pot', samo('SKRBNIK'), (req, res) => ...)` (`./pravice.js`).
   Dostop do lastnih podatkov preveri v obdelovalcu (`clan_id === req.uporabnik.id`) in vrni 403.
4. **Vhod.** Številko iz naslova preberi strogo: `/^\d+$/.test(req.params.id) ? Number(req.params.id) : null`
   (v `rezervacije.js` je to `idIz(req)`). Besedila iz telesa: `String(req.body?.x ?? '').trim()` in omejitev
   dolžine. Datume preveri z `napakaTermina()` / `jeDatum()` iz `datumi.js`.
5. **Napake.** Vedno `res.status(koda).json({ napaka: '...' })` s slovenskim sporočilom, ki pove vzrok:
   400 neveljaven vnos · 403 napačna vloga ali tuj podatek · 404 vir ne obstaja · 409 stanje ne dovoli.
   Vrstni red preverb: vnos (400) → obstoj (404) → pravice nad virom (403) → stanje (409).
6. **SQL.** Samo parametri (`?` ali `@ime`). Polja v odgovoru so snake_case, kot stolpci; izpeljana polja
   (npr. `zamuda`, `clan` kot `ime || ' ' || priimek`) dodaj v SELECT ali v `.map()`. Razvrstitev zapiši v SQL
   (`ORDER BY ... , r.id` za stabilen vrstni red). Ne vračaj `geslo_hash` in ne podatkov, ki jih zgodba skriva
   (npr. kdo ima kos rezerviran – US-02 AC3).
7. **Spremembe stanja.** Pogoj na trenutno stanje daj v sam `UPDATE ... WHERE id = ? AND stanje = 'X'` in
   preveri `changes`; če preverjanje in zapis zajemata več poizvedb, ju zavij v
   `const f = baza.transaction((...) => ({ status, ... }))` in kliči `f.immediate(...)`.
   Čas iz `lokalniCas(zdaj())`, dan iz `danes(zdaj())` – nikoli `new Date()` neposredno.
8. **Testi.** Uporabi skill `testi-po-konvencijah`: nova datoteka `backend/test/<tema>.test.js` z enim testom na
   sprejemni kriterij, testom za 401/403 in za 404/400.
9. **Dokumentacija.** V `docs/05-uporabniske-zgodbe.md` (tabela »Stanje preverjanja«) dodaj vrstico za vsak
   kriterij; v README posodobi število testov. Če se spremeni model, posodobi `docs/03-podatkovni-model.md`.
10. **Preverba.** `npm run lint && npm test --prefix backend`.

## Vzorec

```js
// US-xx: kratko, zakaj pot obstaja in kdo jo sme klicati
poti.get('/oprema/:id/zgodovina', samo('SKRBNIK'), (req, res) => {
  const id = /^\d+$/.test(req.params.id) ? Number(req.params.id) : null;
  const kos = baza.prepare('SELECT id, inventarna_oznaka, naziv FROM kos_opreme WHERE id = ?').get(id);
  if (!kos) return res.status(404).json({ napaka: 'Kos ne obstaja' });

  const vrstice = baza.prepare(`
    SELECT r.id, r.datum_od, r.datum_do
    FROM rezervacija r
    WHERE r.kos_id = ?
    ORDER BY r.datum_od DESC, r.id DESC
  `).all(id);
  res.json({ kos, vrstice });
});
```

## Pasti

- Pot brez `samo(...)` je dostopna **vsem prijavljenim** – vedno se vprašaj, kdo jo sme klicati (pravilo R3).
- `Number('')` je `0`, `Number('1e3')` je `1000`: zato strogi regex za id.
- Ne spreminjaj `shema.sql` brez potrditve uporabnika (glej AGENTS.md).
