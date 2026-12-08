import { api, celiceIzposoje, el, napolni, pokazi, vrstica, zacni, znacka } from './skupno.js';

// US-12: samo za branje, zato na strani ni gumbov
await zacni('SKRBNIK');
const $ = (izbirnik) => document.querySelector(izbirnik);
const izbira = $('#kos');

const STANJE_KOSA = { UPORABEN: 'uporaben', V_POPRAVILU: 'v popravilu', ODPISAN: 'odpisan' };
const imeKosa = (k) => `${k.inventarna_oznaka} · ${k.naziv}`;

async function prikazi(id) {
  try {
    const { kos, izposoje } = await api(`kosi/${id}/zgodovina`);
    $('#naslovKosa').textContent = imeKosa(kos);
    $('#podatkiKosa').replaceChildren(`${kos.kategorija} · `, znacka(kos.stanje_kosa, STANJE_KOSA[kos.stanje_kosa]));
    napolni($('#izposoje'), izposoje.map((r) => vrstica(...celiceIzposoje(r))), 'Kos še ni bil izposojen.');
    $('#zgodovina').hidden = false;
    pokazi($('#napaka'), '');
  } catch (e) {
    $('#zgodovina').hidden = true;
    pokazi($('#napaka'), e.message);
  }
}

// vsi kosi, tudi odpisani; pri neuporabnih je stanje v oklepaju
const kosi = await api('kosi');
izbira.replaceChildren(
  el('option', { value: '' }, 'Izberi kos …'),
  ...kosi.map((k) => el('option', { value: k.id },
    k.stanje_kosa === 'UPORABEN' ? imeKosa(k) : `${imeKosa(k)} (${STANJE_KOSA[k.stanje_kosa]})`)),
);

// izbrani kos je v naslovu (?kos=3), da se zgodovino da odpreti neposredno
izbira.addEventListener('change', () => {
  const naslov = new URL(location.href);
  naslov.searchParams.set('kos', izbira.value);
  history.replaceState(null, '', naslov);
  if (izbira.value) prikazi(izbira.value);
  else $('#zgodovina').hidden = true;
});

const izNaslova = new URLSearchParams(location.search).get('kos');
if (izNaslova && kosi.some((k) => String(k.id) === izNaslova)) {
  izbira.value = izNaslova;
  prikazi(izNaslova);
}
