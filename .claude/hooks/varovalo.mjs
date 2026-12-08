// Hook PreToolUse (Bash): zavrne nevarne ukaze, tudi kadar so zapisani drugače, kot jih ujamejo
// pravila `deny` v settings.json (npr. `rm -r -f`, `git push origin +main`, `less backend/.env`).
// Ukaz razdeli na dele (; && || |) in vsak del preveri posebej.
import { readFileSync } from 'node:fs';
import process from 'node:process';

let ukaz = '';
try {
  ukaz = JSON.parse(readFileSync(0, 'utf8'))?.tool_input?.command ?? '';
} catch {
  process.exit(0);
}

// vrne razlog, zakaj je del ukaza prepovedan, ali null
function razlogZa(del) {
  const besede = del.trim().split(/\s+/).filter(Boolean);
  // preskoči predpone, kot sta `command` ali `time`, in nastavitve okolja `X=1`
  while (besede.length && (/^\w+=/.test(besede[0]) || ['command', 'time', 'nohup'].includes(besede[0]))) besede.shift();
  const [prvi, drugi] = besede;
  const zastavice = besede.filter((b) => b.startsWith('-'));
  const imaKratko = (crka) => zastavice.some((z) => /^-[a-zA-Z]+$/.test(z) && z.includes(crka));

  if (prvi === 'sudo' || prvi === 'su') return 'ukazi s skrbniškimi pravicami niso dovoljeni';

  if (prvi === 'rm') {
    const rekurzivno = imaKratko('r') || imaKratko('R') || zastavice.includes('--recursive');
    const prisilno = imaKratko('f') || zastavice.includes('--force');
    if (rekurzivno && prisilno) return '`rm -rf` ni dovoljen; briši posamezne datoteke ali vprašaj uporabnika';
  }

  if (prvi === 'git') {
    if (drugi === 'push') {
      if (zastavice.some((z) => /^--force/.test(z)) || imaKratko('f')) return 'force push ni dovoljen';
      if (besede.slice(2).some((b) => b.startsWith('+'))) return 'force push (refspec s +) ni dovoljen';
      if (besede.includes('--delete') || imaKratko('d')) return 'brisanje oddaljene veje ni dovoljeno';
    }
    if (drugi === 'reset' && zastavice.includes('--hard')) return '`git reset --hard` ni dovoljen (izguba sprememb)';
    if (drugi === 'clean' && imaKratko('f')) return '`git clean -f` ni dovoljen (izguba datotek)';
    if (drugi === 'branch' && (imaKratko('D') || (imaKratko('d') && zastavice.includes('--force')))) {
      return 'prisilno brisanje veje ni dovoljeno';
    }
    if (drugi === 'checkout' && besede.includes('--') && besede.includes('.')) return '`git checkout -- .` zavrže vse spremembe';
  }

  // .env, .env.local ... (ne .env.example); dovoljeno je samo ustvariti .env iz primera
  const omenjaEnv = /(^|[\s/'"=<>])\.env(\.(?!example\b)[\w.-]+)?(?=$|[\s'";|&<>)])/.test(del);
  const ustvariIzPrimera = /^\s*cp\s+(\S*\/)?\.env\.example\s+(\S*\/)?\.env\s*$/.test(del);
  if (omenjaEnv && !ustvariIzPrimera) return 'dostop do datotek .env (skrivnosti) ni dovoljen';

  if (prvi === 'npm' && drugi === 'publish') return 'objava paketa ni dovoljena';
  if ((prvi === 'env' && besede.length === 1) || prvi === 'printenv') return 'izpis okoljskih spremenljivk (skrivnosti) ni dovoljen';

  return null;
}

// preverbe čez cel ukaz (cevi in zasebni ključi)
function razlogZaCelUkaz(cel) {
  if (/\b(curl|wget)\b[^|]*\|\s*(sudo\s+)?(sh|bash|zsh|node)\b/.test(cel)) return 'izvajanje skript iz interneta ni dovoljeno';

  if (/(\.pem|\.key|id_rsa|id_ed25519)\b/.test(cel) || /~\/\.ssh\b|\$HOME\/\.ssh\b/.test(cel)) {
    return 'dostop do zasebnih ključev ni dovoljen';
  }
  return null;
}

const razlog = razlogZaCelUkaz(ukaz) ?? ukaz.split(/;|&&|\|\||\||\n|\$\(|`/).map(razlogZa).find(Boolean);

if (razlog) {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason: `Varovalo projekta: ${razlog}. Glej AGENTS.md, razdelek Varnostne omejitve.`,
    },
  }));
}
process.exit(0);
