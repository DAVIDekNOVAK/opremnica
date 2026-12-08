// US-11 Zamujena vračila
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import request from 'supertest';
import { ANA, MIHA, NIK, PETRA, SARA, idRezervacije, posnetek, prijavi, pripravi, vstaviRezervacijo } from './pomoc.js';

let app, baza, premakniUro, miha;
beforeEach(async () => {
  ({ app, baza, premakniUro } = pripravi()); // »danes« je 11. 11. 2026; KOLO-01 je pri Niku, rok 10. 11.
  miha = await prijavi(app, MIHA);
});

const zamujene = async () => (await miha.get('/api/rezervacije/zamujene').expect(200)).body;
const oznake = async () => (await zamujene()).map((r) => r.inventarna_oznaka);

test('AC1: začetni podatki – samo KOLO-01 je zamujen', async () => {
  assert.deepEqual(await oznake(), ['KOLO-01']);
});

test('AC1: na seznamu so samo PREVZETA; odobrena z minulim terminom in vrnjena nista', async () => {
  for (const stanje of ['ODDANA', 'ODOBRENA', 'ZAVRNJENA', 'PREKLICANA', 'VRNJENA']) {
    vstaviRezervacijo(baza, { oznaka: 'FOTO-02', od: '2026-11-01', datumDo: '2026-11-03', stanje });
  }
  assert.deepEqual(await oznake(), ['KOLO-01']);
});

test('AC2: vsaka vrstica ima člana z e-naslovom, kos, datum do in dni zamude', async () => {
  assert.deepEqual(await zamujene(), [{
    id: idRezervacije(baza, 'KOLO-01'),
    clan: 'Nik Zupan',
    email: NIK,
    inventarna_oznaka: 'KOLO-01',
    naziv: 'Gorsko kolo',
    datum_do: '2026-11-10',
    zamuda: 1,
  }]);
});

test('AC2: razvrščene od največje zamude, ne po številki rezervacije', async () => {
  // vstavljene namenoma v drugačnem vrstnem redu, kot jih pričakujemo
  vstaviRezervacijo(baza, { oznaka: 'FOTO-02', od: '2026-11-05', datumDo: '2026-11-08', stanje: 'PREVZETA' }); // 3 dni
  vstaviRezervacijo(baza, { oznaka: 'SOT-02', email: ANA, od: '2026-10-28', datumDo: '2026-11-01', stanje: 'PREVZETA' }); // 10 dni
  vstaviRezervacijo(baza, { oznaka: 'FOTO-03', email: ANA, od: '2026-11-05', datumDo: '2026-11-08', stanje: 'PREVZETA' }); // 3 dni

  const seznam = await zamujene();
  assert.deepEqual(seznam.map((r) => [r.inventarna_oznaka, r.zamuda]), [
    ['SOT-02', 10], ['FOTO-02', 3], ['FOTO-03', 3], ['KOLO-01', 1],
  ]);
});

test('AC3: rok danes še ni zamuda, naslednji dan je; meja je ljubljanska polnoč', async () => {
  vstaviRezervacijo(baza, { oznaka: 'FOTO-02', email: ANA, od: '2026-11-10', datumDo: '2026-11-11', stanje: 'PREVZETA' });
  assert.deepEqual(await oznake(), ['KOLO-01']);

  premakniUro('2026-11-11T23:59:00+01:00');
  assert.deepEqual(await oznake(), ['KOLO-01']);

  premakniUro('2026-11-12T00:00:00+01:00');
  const seznam = await zamujene();
  assert.deepEqual(seznam.map((r) => [r.inventarna_oznaka, r.zamuda]), [['KOLO-01', 2], ['FOTO-02', 1]]);
});

test('AC4: po evidentiranem vračilu rezervacija izgine s seznama', async () => {
  const id = idRezervacije(baza, 'KOLO-01');
  await miha.post(`/api/rezervacije/${id}/vracilo`).send({ stanje_kosa: 'UPORABEN' }).expect(200);
  assert.deepEqual(await zamujene(), []);
});

test('deaktiviran član, ki ima kos še pri sebi, ostane na seznamu', async () => {
  vstaviRezervacijo(baza, { oznaka: 'FOTO-02', email: SARA, od: '2026-11-01', datumDo: '2026-11-02', stanje: 'PREVZETA' });
  const sara = (await zamujene()).find((r) => r.inventarna_oznaka === 'FOTO-02');
  assert.equal(sara.clan, 'Sara Petek');
  assert.equal(sara.email, SARA);
});

test('član in administrator dobita 403, neprijavljen 401; nič se ne spremeni', async () => {
  const prej = posnetek(baza);
  for (const email of [ANA, PETRA]) {
    const odgovor = await (await prijavi(app, email)).get('/api/rezervacije/zamujene');
    assert.equal(odgovor.status, 403, email);
    assert.deepEqual(odgovor.body, { napaka: 'Za to dejanje nimaš pravic' });
  }
  assert.equal((await request(app).get('/api/rezervacije/zamujene')).status, 401);
  assert.equal(posnetek(baza), prej);
});
