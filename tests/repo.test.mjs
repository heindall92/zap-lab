// ZAP Lab · el README y la documentación no mienten: las cifras salen de los datos y de las propias pruebas,
// y cada imagen o enlace local que citan existe.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const rd = p => readFileSync(ROOT + p, 'utf8');
const README = rd('README.md');
const { SESSIONS, RES, WSTG_T } = new Function(rd('src/data.js') + '\nreturn { SESSIONS, RES, WSTG_T };')();
const tests = f => (rd(f).match(/^\s*test\(/gm) || []).length;
const version = JSON.parse(rd('package.json')).version;

test('las cifras del contenido en el README salen de src/data.js', () => {
  const steps = SESSIONS.reduce((a, s) => a + s.steps.length, 0);
  const kinds = Object.values(RES).reduce((a, r) => ((a[r.k] = (a[r.k] || 0) + 1), a), {});
  for (const s of [`${SESSIONS.length} sesiones`, `${steps} pasos`, `${Object.keys(RES).length} recursos`, `${kinds.doc} docs`, `${kinds.video} vídeos`, `${kinds.lab} laboratorios`, `${Object.keys(WSTG_T).length} pruebas WSTG`]) {
    assert.ok(README.includes(s), `el README debería decir «${s}»`);
  }
  for (const x of SESSIONS) assert.ok(README.includes(`| ${x.id.slice(1)} | ${x.title.es} | ${x.mins} |`), `fila de ${x.id} en la tabla de sesiones`);
});

test('las cifras de pruebas del README cuadran con las pruebas que hay', () => {
  const unit = tests('tests/data.test.mjs') + tests('tests/practice.test.mjs') + tests('tests/lab.test.mjs') + tests('tests/repo.test.mjs');
  const e2e = tests('tests/e2e.test.mjs');
  assert.match(README, new RegExp(`\\(\`tests/data\\.test\\.mjs\`\\) \\| ${tests('tests/data.test.mjs')} \\|`));
  assert.match(README, new RegExp(`\\(\`tests/practice\\.test\\.mjs\`\\) \\| ${tests('tests/practice.test.mjs')} \\|`));
  assert.match(README, new RegExp(`\\(\`tests/lab\\.test\\.mjs\`\\) \\| ${tests('tests/lab.test.mjs')} \\|`));
  assert.match(README, new RegExp(`\\(\`tests/repo\\.test\\.mjs\`\\) \\| ${tests('tests/repo.test.mjs')} \\|`));
  assert.match(README, new RegExp(`\\(\`tests/e2e\\.test\\.mjs\`\\) \\| ${e2e} \\|`));
  assert.ok(README.includes(`node:test ${unit} · Playwright ${e2e}`), 'ficha de pruebas de la tabla yaml');
  // axe: 4 combinaciones × (vistas + 2 sesiones + 5 estados de la práctica + buscador + diálogo) + 2 temas × 7 acentos × las pantallas de cada acento
  const a11y = rd('tests/a11y.test.mjs'), views = (rd('tests/_browser.mjs').match(/\['#\//g) || []).length;
  const acc = (a11y.match(/const ACCENTS = \[([^\]]*)\]/)[1].match(/'/g).length / 2);
  const perAccent = (a11y.match(/for \(const hash of \[([^\]]*)\]\)/)[1].match(/'/g).length / 2);
  const screens = 4 * (views + 2 + 5 + 2) + 2 * acc * perAccent;
  assert.ok(README.includes(`axe-core ${screens} pantallas`) && README.includes(`| ${screens} pantallas |`), `axe: ${screens} pantallas`);
});

test('versión del README, del CHANGELOG y de package.json coinciden', () => {
  assert.ok(README.includes(`versi%C3%B3n-${version}-`) && README.includes(`version: ${version}`), 'insignia y ficha del README');
  assert.match(rd('CHANGELOG.md'), new RegExp(`## \\[${version.replace(/\./g, '\\.')}\\]`));
  assert.match(rd('ROADMAP.md'), new RegExp(`✅ ${version.replace(/\./g, '\\.')}`));
});

test('cada imagen y enlace local de los documentos existe', () => {
  for (const doc of ['README.md', 'lab/README.md', 'CHANGELOG.md', 'ROADMAP.md', 'SECURITY.md', 'THIRD-PARTY-NOTICES.md']) {
    const base = doc.includes('/') ? doc.slice(0, doc.lastIndexOf('/') + 1) : '';
    const refs = [...rd(doc).matchAll(/(?:src|href)="([^"#:]+)"|\]\(([^)#:\s]+)\)/g)].map(m => m[1] || m[2]);
    for (const r of refs) assert.ok(existsSync(ROOT + base + r), `${doc} cita ${r}, que no existe`);
  }
});

test('la app sigue sin dependencias: solo hay devDependencies', () => {
  const pkg = JSON.parse(rd('package.json'));
  assert.equal(pkg.dependencies, undefined);
  assert.doesNotMatch(rd('vercel.json'), /npm (ci|install)/, 'Vercel compila sin instalar nada');
});
