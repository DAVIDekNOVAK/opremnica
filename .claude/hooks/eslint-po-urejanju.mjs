// Hook PostToolUse (Edit, MultiEdit, Write): po urejanju datoteke .js/.mjs v projektu zažene
// `eslint --fix` samo na tej datoteki. Kar ESLint popravi sam, popravi; preostale napake vrne
// agentu (izhod 2 + stderr), da jih popravi, preden nadaljuje. Druge datoteke preskoči.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';
import process from 'node:process';

const projekt = process.env.CLAUDE_PROJECT_DIR || process.cwd();

let vhod;
try {
  vhod = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  process.exit(0); // brez veljavnega vhoda ni kaj preveriti
}

const pot = vhod?.tool_input?.file_path;
if (!pot) process.exit(0);

const absolutna = resolve(projekt, pot);
const vProjektu = relative(projekt, absolutna);
const preskoci = vProjektu.startsWith('..') || /(^|\/)(node_modules|coverage|data)\//.test(vProjektu);
if (preskoci || !['.js', '.mjs'].includes(extname(absolutna)) || !existsSync(absolutna)) process.exit(0);

const eslint = join(projekt, 'node_modules', '.bin', 'eslint');
if (!existsSync(eslint)) {
  process.stderr.write('ESLint ni nameščen: v korenu repozitorija poženi `npm ci`.\n');
  process.exit(0); // ne blokiraj, samo opozori
}

const izid = spawnSync(eslint, ['--fix', '--no-warn-ignored', absolutna], { cwd: projekt, encoding: 'utf8' });
if (izid.status === 0) process.exit(0);

process.stderr.write(
  `ESLint je v ${vProjektu} našel napake, ki jih ni mogel popraviti sam. Popravi jih:\n${izid.stdout}${izid.stderr}`,
);
process.exit(2);
