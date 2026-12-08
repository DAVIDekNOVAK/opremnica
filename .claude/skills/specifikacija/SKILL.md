---
name: specifikacija
description: Specifikacijski tok za novo funkcionalnost Opremnice – spec.md (zahteve in sprejemni kriteriji), plan.md (tehnični načrt) in tasks.md (naloge) v docs/specs/NNN-ime/, nato implementacija po nalogah. Uporabi, ko uporabnik želi razviti novo uporabniško zgodbo (US-07 do US-12 ali novo), ali ko reče »pripravi specifikacijo / načrt / naloge«.
---

# Specifikacijski tok: spec → plan → tasks → implementacija

Vsaka funkcionalnost dobi mapo `docs/specs/NNN-<kratko-ime>/` (NNN = naslednja trimestna številka,
ime kebab-case brez šumnikov, npr. `001-zgodovina-kosa`). Predloge so v `predloge/` poleg tega skilla.
Vse je v slovenščini.

## 1. `spec.md` – KAJ in ZAKAJ (brez tehnologije)

- Izhodišče je zgodba iz `docs/05-uporabniske-zgodbe.md`: prepiši vlogo, zgodbo in sprejemne kriterije
  **dobesedno**, nato jih razširi v preverljive zahteve (Z1, Z2 …) in robne primere.
- Poveži s pravili R1–R5 in predpostavkami P1–P6; nova odprta vprašanja označi `OPEN-x` in jih zapiši na konec.
- Ne izmišljuj zahtev, ki jih zgodba ne podpira. Če je kriterij dvoumen, ga razloži v razdelku »Pojasnila«
  in vprašaj uporabnika, preden greš na plan.
- Zapiši, kaj **ni** v obsegu.

## 2. `plan.md` – KAKO (tehnični načrt)

- Preberi kodo, ki se je bo sprememba dotaknila (poti v `backend/src`, strani v `frontend/`, `shema.sql`).
- Opiši: API (metoda, pot, vloga, odgovor z vzorcem JSON, napake), SQL/podatke (ali je treba spremeniti shemo –
  če da, to izrecno označi za potrditev), frontend (stran, povezava nanjo, gradniki iz `skupno.js`), testi
  (katera datoteka, kateri primeri), dokumentacija, ki se posodobi, tveganja.
- Vsako odločitev poveži z zahtevo iz `spec.md` (»Z3 → …«). Odločitev, ki spremeni arhitekturo → ADR
  (predloga `docs/adr/adr-template.md`).
- **Ko je `plan.md` napisan, se ustavi in prosi uporabnika za pregled.** Njegove popravke vnesi v plan
  (razdelek »Spremembe po pregledu«), šele nato pišeš `tasks.md`.

## 3. `tasks.md` – naloge

- Majhne naloge (≤ ~30 min), vsaka z oznako `T1`, `T2` …, potrditvenim poljem `- [ ]`, datotekami, ki jih
  spremeni, in zahtevami, ki jih pokrije. Vrstni red: backend + testi → frontend → dokumentacija → preverba.
- Testi so del iste naloge kot koda (ne ločena naloga na koncu).
- Zadnja naloga je vedno »Preverba«: lint, vsi testi, ročni preizkus v brskalniku (MCP `playwright`),
  posodobljena dokumentacija.

## 4. Implementacija

- Delaj nalogo za nalogo; po vsaki odkljukaj `- [x]` v `tasks.md` in, kjer smiselno, naredi commit
  (`US-12: T2 pot GET /api/oprema/:id/zgodovina s testi`).
- Pri API uporabi skill `nova-api-pot`, pri testih `testi-po-konvencijah`, pri strani `nova-stran`.
- Če med delom ugotoviš, da plan ne drži, najprej popravi `plan.md` (razdelek »Spremembe med implementacijo«)
  in povej uporabniku.
- Če te je uporabnik moral popraviti, zapiši naučeno v `AGENTS.md` ali ustrezen skill, da se ne ponovi, in to
  omeni v opisu PR.

## 5. Pull request

Opis PR vsebuje: povezavo do `spec.md`, seznam opravljenih nalog, kako je preverjeno (testi, brskalnik),
uporabljeno orodje in model, število popravkov/posegov uporabnika in kaj je bilo zaradi tega dodano v
`AGENTS.md` ali skille, ter kateri skill je bil uporabljen in kako.
