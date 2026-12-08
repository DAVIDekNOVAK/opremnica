// Odjemalec za REST API Opremnice. Prijavi se prek obstoječe prijave (POST /api/prijava) z agentovim
// računom iz okolja in si zapomni piškotek seje. Ob 401 (seja je potekla) se enkrat prijavi znova.
import process from 'node:process';

export function ustvariOdjemalca({
  url = process.env.OPREMNICA_URL || 'http://localhost:3000',
  email = process.env.OPREMNICA_EMAIL,
  geslo = process.env.OPREMNICA_GESLO,
} = {}) {
  let piskotek = null;

  async function prijava() {
    if (!email || !geslo) {
      throw new Error('Manjkata OPREMNICA_EMAIL in OPREMNICA_GESLO (agentov račun, glej mcp-server/README.md).');
    }
    const odgovor = await fetch(new URL('/api/prijava', url), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, geslo }),
    });
    if (!odgovor.ok) throw new Error(`Prijava agenta ni uspela (${odgovor.status}). Preveri račun in geslo.`);
    piskotek = odgovor.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
  }

  // GET brez telesa, POST s telesom; vrne JSON ali vrže napako s sporočilom strežnika
  async function klic(pot, telo, ponovno = true) {
    if (!piskotek) await prijava();
    const odgovor = await fetch(new URL('/api/' + pot, url), {
      method: telo ? 'POST' : 'GET',
      headers: { Cookie: piskotek, ...(telo && { 'Content-Type': 'application/json' }) },
      body: telo && JSON.stringify(telo),
    });
    if (odgovor.status === 401 && ponovno) {
      piskotek = null;
      return klic(pot, telo, false);
    }
    const podatki = await odgovor.json().catch(() => ({}));
    if (!odgovor.ok) throw new Error(podatki.napaka || `Napaka strežnika (${odgovor.status})`);
    return podatki;
  }

  return { klic };
}
