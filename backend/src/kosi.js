import { Router } from 'express';
import { danes, zamuda } from './datumi.js';
import { samo } from './pravice.js';

// Skrbnikov pogled na kose opreme. Za razliko od /api/oprema so tu tudi odpisani kosi,
// ker njihova zgodovina ostane (US-09 AC3, US-12).
export function kosiPoti(baza, zdaj) {
  const poti = Router();

  poti.get('/kosi', samo('SKRBNIK'), (req, res) => {
    res.json(baza.prepare(`
      SELECT k.id, k.inventarna_oznaka, k.naziv, kat.ime AS kategorija, k.stanje_kosa
      FROM kos_opreme k
      JOIN kategorija kat ON kat.id = k.kategorija_id
      ORDER BY k.inventarna_oznaka
    `).all());
  });

  // US-12: kdo je imel kos – samo prevzete in vrnjene rezervacije, najnovejši prevzem na vrhu.
  // Samo za branje; drugih metod na tej poti ni.
  poti.get('/kosi/:id/zgodovina', samo('SKRBNIK'), (req, res) => {
    const id = /^\d+$/.test(req.params.id) ? Number(req.params.id) : null;
    const kos = baza.prepare(`
      SELECT k.id, k.inventarna_oznaka, k.naziv, kat.ime AS kategorija, k.stanje_kosa
      FROM kos_opreme k
      JOIN kategorija kat ON kat.id = k.kategorija_id
      WHERE k.id = ?
    `).get(id);
    if (!kos) return res.status(404).json({ napaka: 'Kos ne obstaja' });

    const danasnji = danes(zdaj());
    const izposoje = baza.prepare(`
      SELECT r.id, u.ime || ' ' || u.priimek AS clan, r.datum_od, r.datum_do, r.stanje,
             r.prevzeto_ob, r.vrnjeno_ob, r.opomba_vracila
      FROM rezervacija r
      JOIN uporabnik u ON u.id = r.clan_id
      WHERE r.kos_id = ? AND r.stanje IN ('PREVZETA', 'VRNJENA')
      ORDER BY r.prevzeto_ob DESC, r.id DESC
    `).all(id);
    res.json({ kos, izposoje: izposoje.map((r) => ({ ...r, zamuda: zamuda(r, danasnji) })) });
  });

  return poti;
}
