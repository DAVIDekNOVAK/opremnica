# Specifikacija 001 – Zgodovina izposoj kosa

- Zgodba: US-12 Zgodovina izposoj kosa (`docs/05-uporabniske-zgodbe.md`)
- Funkcionalnost: F12 Zgodovina izposoj kosa (`docs/02-funkcionalnosti-in-obseg.md`)
- Status: implementirano
- Datum: 2026-12-08

## Zgodba

- **Vloga:** skrbnik opreme
- **Zgodba:** Kot skrbnik opreme želim videti zgodovino izposoj posameznega kosa, da ugotovim, kdo ga je imel
  pred odkrito poškodbo.

**Sprejemni kriteriji (iz docs/05, dobesedno)**

1. Za izbran kos so prikazane vse njegove rezervacije v stanju `PREVZETA` ali `VRNJENA`, od najnovejše.
2. Pri vsaki so prikazani član, termin, čas prevzema, čas vračila, opomba ob vračilu in morebitna zamuda v dneh.
3. Zgodovine ni mogoče urejati ali brisati.
4. Član in administrator do zgodovine kosa nimata dostopa; API vrne 403.

## Zahteve

| ID | Zahteva | Kriterij |
|---|---|---|
| Z1 | Skrbnik MORA lahko izbrati kateri koli kos opreme, tudi kos `V_POPRAVILU` ali `ODPISAN`, in zanj odpreti zgodovino. | AC1 |
| Z2 | Zgodovina MORA vsebovati natanko rezervacije izbranega kosa v stanju `PREVZETA` ali `VRNJENA`; rezervacije v stanjih `ODDANA`, `ODOBRENA`, `ZAVRNJENA` in `PREKLICANA` ter rezervacije drugih kosov se NE SMEJO pokazati. | AC1 |
| Z3 | Izposoje MORAJO biti razvrščene od najnovejše: po času prevzema padajoče. Kos, ki je trenutno izposojen (`PREVZETA`), je zato na vrhu. | AC1 |
| Z4 | Pri vsaki izposoji MORAJO biti prikazani: član (ime in priimek), termin (datum od – datum do), čas prevzema, čas vračila (pri `PREVZETA` »še ni vrnjen«), opomba ob vračilu (ali »–«) in zamuda v dneh (ali »–«, če je ni). | AC2 |
| Z5 | Zamuda MORA biti izračunana po skupnem pravilu iz docs/05 (dan vračila ali današnji dan, če kos še ni vrnjen, minus datum do) in se NE SME shranjevati. | AC2 |
| Z6 | API za zgodovino MORA biti samo za branje: brez poti za spreminjanje ali brisanje, na zaslonu pa ni gumbov za urejanje. | AC3 |
| Z7 | Klic zgodovine (in seznama kosov za izbiro) MORA za člana in administratorja vrniti 403, za neprijavljenega 401; podatki se ne vrnejo. | AC4 |
| Z8 | Za neobstoječ kos MORA API vrniti 404 s sporočilom »Kos ne obstaja«; za neveljavno številko kosa (npr. `abc`) prav tako 404. | – |
| Z9 | Kos brez izposoj MORA pokazati prazen seznam s sporočilom »Kos še ni bil izposojen.« | AC1 |
| Z10 | Na vrhu zgodovine MORAJO biti podatki o kosu: inventarna oznaka, naziv, kategorija in trenutno stanje kosa. | AC1 |

## Robni primeri

- Kos `ODPISAN` (v začetnih podatkih KUH-01) v pregledu opreme ni viden, njegova zgodovina pa mora biti dosegljiva
  (US-09 AC3: »njegova zgodovina pa ostane«).
- Kos z več izposojami: vrstni red po času prevzema, ne po številki rezervacije ali času oddaje.
- Vrnjeno na zadnji dan termina: zamuda 0, prikazano »–«. Vrnjeno dan po roku: »1 dan«.
- Trenutno izposojen kos po roku (v začetnih podatkih KOLO-01): zamuda se računa do današnjega dne.
- Rezervacija deaktiviranega člana ostane v zgodovini z njegovim imenom (US-10 AC3).
- Ime člana se v zgodovini skrbniku **sme** pokazati (namen zgodbe), pri pregledu razpoložljivosti pa še vedno ne
  (US-02 AC3 ostane nespremenjen).

## Pojasnila in predpostavke

- »Od najnovejše« razumemo kot najnovejši prevzem (`prevzeto_ob`), saj zgodovina govori o tem, kdo je kos imel.
  Pri enakem času prevzema odloči višja številka rezervacije.
- »Član« je ime in priimek uporabnika, ki je rezervacijo oddal. E-naslova zgodba ne zahteva (za razliko od US-11).
- Izbira kosa: skrbnik izbere kos s seznama vseh kosov (tudi odpisanih), urejenega po inventarni oznaki.
  Zgodovina ima svoj naslov (`?kos=<id>`), da se jo da odpreti neposredno.
- Zgodovino vidi samo skrbnik (`SKRBNIK`); administrator ima v tem projektu ločeno vlogo brez pravic skrbnika
  (docs/02, tabela pravic).

## Izven obsega

- Urejanje kosov in kategorij ter označevanje kosa kot popravljenega (US-09).
- Seznam zamujenih vračil (US-11).
- Izvoz zgodovine (CSV, PDF) in iskanje po članu.
- Prikaz oddanih, zavrnjenih in preklicanih rezervacij kosa.
- Povezave na zgodovino z drugih strani (npr. iz seznama *Izposojeno*); lahko pridejo pozneje.

## Odprta vprašanja

- OPEN-3 Ali naj zgodovina pokaže tudi e-naslov člana (za stik po odkriti poškodbi)? Zaenkrat ne, ker ga AC2 ne
  zahteva.
