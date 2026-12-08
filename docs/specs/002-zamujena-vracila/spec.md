# Specifikacija 002 – Zamujena vračila

- Zgodba: US-11 Zamujena vračila (`docs/05-uporabniske-zgodbe.md`)
- Funkcionalnost: F11 Pregled zamujenih vračil (`docs/02-funkcionalnosti-in-obseg.md`)
- Status: implementirano
- Datum: 2026-12-08

## Zgodba

- **Vloga:** skrbnik opreme
- **Zgodba:** Kot skrbnik opreme želim videti seznam zamujenih vračil, da lahko člane pravočasno opomnim.

**Sprejemni kriteriji (iz docs/05, dobesedno)**

1. Seznam vsebuje vse rezervacije v stanju `PREVZETA`, katerih datum do je pred današnjim dnem.
2. Pri vsaki so prikazani član (ime in e-naslov), kos, datum do in število dni zamude; razvrščene so od največje zamude.
3. Rezervacija z datumom do enakim današnjemu še ni na seznamu.
4. Ko skrbnik evidentira vračilo, rezervacija izgine s seznama.

## Zahteve

| ID | Zahteva | Kriterij |
|---|---|---|
| Z1 | Seznam MORA vsebovati natanko rezervacije v stanju `PREVZETA` z datumom do pred današnjim dnem (po ljubljanskem času); rezervacije v drugih stanjih NE SMEJO biti na seznamu, tudi če je njihov datum do že minil. | AC1 |
| Z2 | Pri vsaki rezervaciji MORAJO biti: ime in priimek člana, e-naslov člana, kos (inventarna oznaka in naziv), datum do in število dni zamude. | AC2 |
| Z3 | Seznam MORA biti razvrščen od največje zamude; pri enaki zamudi po inventarni oznaki kosa. | AC2 |
| Z4 | Zamuda se MORA izračunati po skupnem pravilu iz docs/05 (današnji dan − datum do) in se NE SME shranjevati. | AC2 |
| Z5 | Rezervacija z datumom do enakim današnjemu NE SME biti na seznamu; naslednji dan se pojavi z zamudo 1 dan. | AC3 |
| Z6 | Po evidentiranem vračilu (`VRNJENA`) rezervacija NE SME biti več na seznamu. | AC4 |
| Z7 | Seznam vidi samo skrbnik: član in administrator dobita 403, neprijavljen 401 (pravilo R3, docs/02 tabela pravic). | – |
| Z8 | Prazen seznam MORA pokazati sporočilo »Ni zamujenih vračil.« | AC1 |

## Robni primeri

- Polnoč po ljubljanskem času: ob 23:59 je datum do še »danes«, ob 00:00 naslednjega dne je rezervacija zamujena.
- Odobrena rezervacija, ki je nihče ni prevzel in ji je termin minil, ni zamujeno vračilo (kos ni pri članu; P6).
- Član z deaktiviranim računom, ki ima kos še pri sebi, ostane na seznamu.
- V začetnih podatkih je KOLO-01 pri Niku Zupanu z rokom včeraj, zato je na seznamu z zamudo 1 dan.

## Pojasnila in predpostavke

- Skrbnik člane opomni sam (e-pošta, telefon); sistem opomnikov ne pošilja.
- Na wireframu WF-02 vodi na seznam povezava *Zamude*; v tem projektu je to postavka v meniju skrbnika.

## Izven obsega

- Samodejni opomniki (e-pošta) članom.
- Število zamud v meniju ali na drugih straneh.
- Evidentiranje vračila neposredno s tega seznama (vračilo ostane na strani *Rezervacije*, seznam *Izposojeno*).

## Odprta vprašanja

- Ni jih.
