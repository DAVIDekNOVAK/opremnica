// Ločen račun za MCP strežnik (agenta), z vlogo skrbnika.
// E-naslov in geslo prebere iz okolja, da nista v repozitoriju:
//   AGENT_EMAIL=agent@opremnica.local AGENT_GESLO=... node src/agentniRacun.js
// Če račun že obstaja, mu nastavi novo geslo in ga aktivira. Gesla ne izpiše.
// Ponastavitev začetnih podatkov (npm run seed -- --ponastavi) račun pobriše; potem skripto poženi znova.
import { odpriBazo, POT_BAZE } from './baza.js';
import { lokalniCas } from './datumi.js';
import { zgostiGeslo } from './gesla.js';

const email = String(process.env.AGENT_EMAIL ?? '').trim().toLowerCase();
const geslo = String(process.env.AGENT_GESLO ?? '');
if (!/^[^\s@]+@[^\s@]+$/.test(email) || geslo.length < 12) {
  console.error('Nastavi AGENT_EMAIL (veljaven e-naslov) in AGENT_GESLO (vsaj 12 znakov).');
  process.exit(1);
}

const baza = odpriBazo();
const obstaja = baza.prepare('SELECT id FROM uporabnik WHERE email = ?').get(email);
if (obstaja) {
  baza.prepare("UPDATE uporabnik SET geslo_hash = ?, vloga = 'SKRBNIK', aktiven = 1 WHERE id = ?")
    .run(zgostiGeslo(geslo), obstaja.id);
} else {
  baza.prepare(`
    INSERT INTO uporabnik (ime, priimek, email, geslo_hash, vloga, aktiven, ustvarjen_ob)
    VALUES ('Agent', 'MCP', ?, ?, 'SKRBNIK', 1, ?)
  `).run(email, zgostiGeslo(geslo), lokalniCas(new Date()));
}
baza.close();
console.log(`Račun ${email} (skrbnik) je ${obstaja ? 'posodobljen' : 'ustvarjen'} v ${POT_BAZE}.`);
