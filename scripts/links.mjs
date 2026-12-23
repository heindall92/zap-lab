// ZAP Lab · comprueba que cada enlace del contenido (recursos, pruebas WSTG y el ecosistema de «Acerca de») responde 2xx o 3xx.
// Los perfiles del autor (LinkedIn, Hack The Box) no entran: rechazan a los robots aunque funcionen.
// Uso: node scripts/links.mjs   (necesita red; no forma parte de la compilación)
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const { RES, WSTG_T } = new Function(['data', 'triage'].map(n => readFileSync(join(ROOT, `src/${n}.js`), 'utf8')).join('\n') + '\nreturn { RES, WSTG_T: { ...WSTG_T, ...WSTG_X } };')();
const ECO_ALL = new Function(readFileSync(join(ROOT, 'src/about.js'), 'utf8') + '\nreturn ECO_ALL;')();
const urls = [...new Set([...Object.values(RES).map(r => r.u), ...Object.values(WSTG_T).map(w => w.u), ...ECO_ALL.flatMap(x => [x.app, x.repo]).filter(Boolean)])];
const UA = { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140 Safari/537.36' };
async function check(u) {
  for (const method of ['HEAD', 'GET']) {
    try { const r = await fetch(u, { method, headers: UA, redirect: 'follow', signal: AbortSignal.timeout(20000) }); if (r.ok) return r.status; if (method === 'GET') return r.status; }
    catch (e) { if (method === 'GET') return e.name; }
  }
}
const bad = [];
for (let i = 0; i < urls.length; i += 8) {
  const part = urls.slice(i, i + 8), st = await Promise.all(part.map(check));
  part.forEach((u, j) => { if (!(typeof st[j] === 'number' && st[j] < 400)) bad.push(`${st[j]}  ${u}`); });
}
console.log(`${urls.length} enlaces · ${urls.length - bad.length} bien`);
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
