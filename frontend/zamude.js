import { api, dni, el, lepDatum, napolni, pokazi, vrstica, zacni, znacka } from './skupno.js';

// US-11: seznam za opominjanje članov; samo za branje, vračilo je na strani Rezervacije
const jaz = await zacni('SKRBNIK');
const $ = (izbirnik) => document.querySelector(izbirnik);
$('#danes').textContent = `Stanje na dan ${lepDatum(jaz.danes)}, od največje zamude.`;

try {
  // strežnik seznam že uredi in izračuna dneve zamude
  const zamude = await api('rezervacije/zamujene');
  napolni($('#zamude'), zamude.map((r) => vrstica(
    r.clan,
    el('a', { href: `mailto:${r.email}` }, r.email),
    `${r.inventarna_oznaka} · ${r.naziv}`,
    lepDatum(r.datum_do),
    znacka('zamuda', `Zamuda ${dni(r.zamuda)}`),
  )), 'Ni zamujenih vračil.');
} catch (e) {
  pokazi($('#napaka'), e.message);
}
