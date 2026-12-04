// ZAP Lab · pruebas sin dependencias (node:test): integridad del contenido y del HTML compilado.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { build } from '../scripts/build.mjs';

const src = readFileSync(new URL('../src/data.js', import.meta.url), 'utf8');
const { RES, SESSIONS, WSTG_T, WSTG_CATS } = new Function(src + '\nreturn { RES, SESSIONS, WSTG_T, WSTG_CATS };')();
const bi = o => o && typeof o.es === 'string' && o.es.trim() && typeof o.en === 'string' && o.en.trim();

test('12 sesiones con id único y todos los textos en ES y EN', () => {
  assert.equal(SESSIONS.length, 12);
  assert.equal(new Set(SESSIONS.map(s => s.id)).size, 12);
  for (const s of SESSIONS) {
    for (const k of ['title', 'goal']) assert.ok(bi(s[k]), `${s.id}.${k}`);
    assert.ok(s.theory.length && s.theory.every(bi), `${s.id}.theory`);
    assert.ok(s.steps.length >= 4 && s.steps.every(bi), `${s.id}.steps`);
    if (s.warn) assert.ok(s.warn === true || bi(s.warn), `${s.id}.warn`);
    assert.ok(Number.isInteger(s.mins) && s.mins > 0, `${s.id}.mins`);
  }
});
test('cada recurso, laboratorio y prueba WSTG citados existen', () => {
  for (const s of SESSIONS) {
    for (const k of [...s.res, ...s.lab]) assert.ok(RES[k], `${s.id} cita ${k}`);
    for (const w of s.wstg) assert.ok(WSTG_T[w], `${s.id} cita WSTG-${w}`);
  }
  for (const [k, r] of Object.entries(RES)) { assert.match(r.u, /^https:\/\//, k); assert.ok(bi(r.t), k); assert.ok(['doc', 'video', 'lab', 'wstg', 'tool', 'course'].includes(r.k), k); }
  for (const [k, w] of Object.entries(WSTG_T)) { assert.match(w.u, /^https:\/\/wstg\.owasp\.org\/v4\.2\//, k); assert.ok(WSTG_CATS.some(([c]) => k.startsWith(c + '-')), k); }
});
test('el HTML compilado no carga nada de fuera y la CSP cuadra con lo incrustado', () => {
  const html = build();
  const csp = /http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(html)[1];
  assert.match(csp, /default-src 'none'/);
  const script = /<script>([\s\S]*)<\/script>/.exec(html)[1], style = /<style>([\s\S]*?)<\/style>/.exec(html)[1];
  const sha = s => `'sha256-${createHash('sha256').update(s, 'utf8').digest('base64')}'`;
  assert.ok(csp.includes(`script-src ${sha(script)}`)); assert.ok(csp.includes(`style-src ${sha(style)}`));
  assert.doesNotMatch(html, /<(script|link|img|iframe)[^>]+(src|href)=["']https?:/i);
  assert.doesNotMatch(script, /\sstyle="/, 'sin atributos style en las plantillas (la CSP los bloquea)');
  assert.doesNotMatch(script, /\son[a-z]+="/, 'sin manejadores en línea');
});
