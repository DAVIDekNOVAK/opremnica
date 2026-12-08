// US-12 Zgodovina izposoj kosa
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import request from 'supertest';
import { ANA, MIHA, NIK, PETRA, SARA, idKosa, posnetek, prijavi, pripravi, vstaviRezervacijo } from './pomoc.js';

let app, baza, premakniUro, miha;
beforeEach(async () => {
  ({ app, baza, premakniUro } = pripravi()); // »danes« je 11. 11. 2026
  miha = await prijavi(app, MIHA);
});

// pretekla ali tekoča izposoja, vpisana mimo pravil; vrnjeno: null pomeni, da je kos še pri članu
function izposoja({ oznaka = 'FOTO-02', email = NIK, od, datumDo, prevzeto, vrnjeno = null, opomba = null }) {
  const id = vstaviRezervacijo(baza, { oznaka, email, od, datumDo, stanje: vrnjeno ? 'VRNJENA' : 'PREVZETA' });
  baza.prepare('UPDATE rezervacija SET prevzeto_ob = ?, vrnjeno_ob = ?, opomba_vracila = ? WHERE id = ?')
    .run(prevzeto, vrnjeno, opomba, id);
  return id;
}

const zgodovina = async (oznaka) => (await miha.get(`/api/kosi/${idKosa(baza, oznaka)}/zgodovina`).expect(200)).body;

test('AC1: prikazane so samo PREVZETA in VRNJENA rezervacije izbranega kosa', async () => {
  for (const stanje of ['ODDANA', 'ODOBRENA', 'ZAVRNJENA', 'PREKLICANA']) {
    vstaviRezervacijo(baza, { oznaka: 'FOTO-02', od: '2026-11-20', datumDo: '2026-11-21', stanje });
  }
  const vrnjena = izposoja({ od: '2026-10-01', datumDo: '2026-10-02', prevzeto: '2026-10-01T17:00:00', vrnjeno: '2026-10-02T18:00:00' });
  const izposojena = izposoja({ od: '2026-11-10', datumDo: '2026-11-12', prevzeto: '2026-11-10T09:00:00' });
  izposoja({ oznaka: 'FOTO-03', od: '2026-10-05', datumDo: '2026-10-06', prevzeto: '2026-10-05T17:00:00', vrnjeno: '2026-10-06T17:00:00' });

  const { izposoje } = await zgodovina('FOTO-02');
  assert.deepEqual(izposoje.map((r) => r.id), [izposojena, vrnjena]);
});

test('AC1: od najnovejšega prevzema, ne po številki ali času oddaje', async () => {
  // vstavljene namenoma v drugačnem vrstnem redu, kot so bile prevzete
  const srednja = izposoja({ od: '2026-10-10', datumDo: '2026-10-11', prevzeto: '2026-10-10T08:00:00', vrnjeno: '2026-10-11T08:00:00' });
  const najnovejsa = izposoja({ od: '2026-11-01', datumDo: '2026-11-02', prevzeto: '2026-11-01T08:00:00', vrnjeno: '2026-11-02T08:00:00' });
  const najstarejsa = izposoja({ od: '2026-09-01', datumDo: '2026-09-02', prevzeto: '2026-09-01T08:00:00', vrnjeno: '2026-09-02T08:00:00' });

  const { izposoje } = await zgodovina('FOTO-02');
  assert.deepEqual(izposoje.map((r) => r.id), [najnovejsa, srednja, najstarejsa]);
});

test('AC1: podatki o kosu na vrhu; kos brez izposoj ima prazen seznam', async () => {
  assert.deepEqual(await zgodovina('FOTO-02'), {
    kos: { id: idKosa(baza, 'FOTO-02'), inventarna_oznaka: 'FOTO-02', naziv: 'Fotoaparat, brezzrcalni', kategorija: 'Fotografija', stanje_kosa: 'UPORABEN' },
    izposoje: [],
  });
});

test('AC1: odpisan kos in kos v popravilu imata zgodovino', async () => {
  const id = izposoja({ oznaka: 'KUH-01', od: '2026-08-01', datumDo: '2026-08-03', prevzeto: '2026-08-01T10:00:00', vrnjeno: '2026-08-03T10:00:00', opomba: 'gorilnik ne vžge' });

  const odpisan = await zgodovina('KUH-01');
  assert.equal(odpisan.kos.stanje_kosa, 'ODPISAN');
  assert.deepEqual(odpisan.izposoje.map((r) => r.id), [id]);
  assert.equal((await zgodovina('FOTO-04')).kos.stanje_kosa, 'V_POPRAVILU');
});

test('AC2: vsaka izposoja ima člana, termin, prevzem, vračilo, opombo in zamudo', async () => {
  // začetni podatki: KOLO-02 je Ana vrnila pravočasno, KOLO-01 je pri Niku, rok je bil včeraj
  const vrnjena = (await zgodovina('KOLO-02')).izposoje;
  assert.deepEqual(vrnjena, [{
    id: vrnjena[0].id,
    clan: 'Ana Novak',
    datum_od: '2026-11-01',
    datum_do: '2026-11-03',
    stanje: 'VRNJENA',
    prevzeto_ob: '2026-11-01T17:00:00',
    vrnjeno_ob: '2026-11-03T18:30:00',
    opomba_vracila: 'brez poškodb',
    zamuda: 0,
  }]);

  const [priNiku] = (await zgodovina('KOLO-01')).izposoje;
  assert.equal(priNiku.clan, 'Nik Zupan');
  assert.equal(priNiku.stanje, 'PREVZETA');
  assert.equal(priNiku.vrnjeno_ob, null);
  assert.equal(priNiku.zamuda, 1);
});

test('AC2: zamuda se računa iz datumov – vračilo na zadnji dan, po roku in še nevrnjen kos', async () => {
  izposoja({ od: '2026-10-01', datumDo: '2026-10-03', prevzeto: '2026-10-01T09:00:00', vrnjeno: '2026-10-03T23:59:00' });
  izposoja({ od: '2026-10-10', datumDo: '2026-10-12', prevzeto: '2026-10-10T09:00:00', vrnjeno: '2026-10-14T08:00:00' });
  assert.deepEqual((await zgodovina('FOTO-02')).izposoje.map((r) => r.zamuda), [2, 0]);

  // še izposojen kos: zamuda raste z današnjim dnem
  premakniUro('2026-11-13T09:00:00+01:00');
  assert.equal((await zgodovina('KOLO-01')).izposoje[0].zamuda, 3);
});

test('AC2: izposoja deaktiviranega člana ostane v zgodovini z njegovim imenom', async () => {
  izposoja({ email: SARA, od: '2026-06-01', datumDo: '2026-06-02', prevzeto: '2026-06-01T09:00:00', vrnjeno: '2026-06-02T09:00:00' });
  assert.equal((await zgodovina('FOTO-02')).izposoje[0].clan, 'Sara Petek');
});

test('AC3: zgodovine ni mogoče urejati ali brisati', async () => {
  const id = idKosa(baza, 'KOLO-02');
  const prej = posnetek(baza);
  for (const metoda of ['post', 'put', 'patch', 'delete']) {
    const odgovor = await miha[metoda](`/api/kosi/${id}/zgodovina`).send({ stanje: 'ODDANA' });
    assert.equal(odgovor.status, 404, metoda);
  }
  assert.equal(posnetek(baza), prej);
});

test('AC4: član in administrator dobita 403, neprijavljen 401', async () => {
  const pot = `/api/kosi/${idKosa(baza, 'KOLO-01')}/zgodovina`;
  for (const email of [ANA, PETRA]) {
    const odjemalec = await prijavi(app, email);
    for (const p of [pot, '/api/kosi']) {
      const odgovor = await odjemalec.get(p);
      assert.equal(odgovor.status, 403, `${email} ${p}`);
      assert.deepEqual(odgovor.body, { napaka: 'Za to dejanje nimaš pravic' });
    }
  }
  assert.equal((await request(app).get(pot)).status, 401);
  assert.equal((await request(app).get('/api/kosi')).status, 401);
});

test('neobstoječ ali neveljaven kos vrne 404', async () => {
  for (const id of ['9999', 'abc', '1e1', '-1']) {
    const odgovor = await miha.get(`/api/kosi/${id}/zgodovina`);
    assert.equal(odgovor.status, 404, id);
    assert.deepEqual(odgovor.body, { napaka: 'Kos ne obstaja' });
  }
});

test('GET /api/kosi: skrbnik dobi vse kose, tudi odpisane, po inventarni oznaki', async () => {
  const kosi = (await miha.get('/api/kosi').expect(200)).body;
  assert.equal(kosi.length, 11);
  assert.deepEqual(kosi.map((k) => k.inventarna_oznaka), [...kosi.map((k) => k.inventarna_oznaka)].sort());
  assert.deepEqual(kosi.find((k) => k.inventarna_oznaka === 'KUH-01'), {
    id: idKosa(baza, 'KUH-01'), inventarna_oznaka: 'KUH-01', naziv: 'Plinski kuhalnik', kategorija: 'Taborjenje', stanje_kosa: 'ODPISAN',
  });
});
