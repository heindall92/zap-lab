// ZAP Lab · prueba de extremo a extremo de zap-lab.html en Chromium (Playwright).
// Recorre las vistas y las 12 sesiones, marca pasos, escribe notas, planifica, exporta, importa (también ficheros
// hostiles), borra con confirmación escrita, busca, cambia idioma, tema y acento, y comprueba la CSP, el móvil
// y que no sale ni una petición de red.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { launch, open, go, overflow, VIEWS, ROOT } from './_browser.mjs';

const data = readFileSync(join(ROOT, 'src/data.js'), 'utf8');
const { SESSIONS, RES, WSTG_T } = new Function(data + '\nreturn { SESSIONS, RES, WSTG_T };')();
const TMP = mkdtempSync(join(tmpdir(), 'zaplab-e2e-'));
const file = (name, body) => { const p = join(TMP, name); writeFileSync(p, body); return p; };
const state = page => page.evaluate(() => JSON.parse(localStorage.getItem('zaplab:v1') || 'null'));

let browser;
before(async () => { browser = await launch(); });
after(async () => { await browser?.close(); });

test('arranca en el Resumen, con título, sin errores y sin una sola petición de red', async () => {
  const { ctx, page, errors, requests } = await open(browser);
  assert.equal(await page.title(), 'ZAP Lab');
  assert.match(await page.locator('#main h1').innerText(), /ZAP/);
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'es');
  for (const [hash] of VIEWS) await go(page, hash);
  assert.deepEqual(errors, []); assert.deepEqual(requests, [], 'la app no debe pedir nada a la red');
  await ctx.close();
});

test('las seis vistas y las 12 sesiones se abren con su título y sin errores', async () => {
  const { ctx, page, errors } = await open(browser);
  for (const [hash, name] of VIEWS) {
    await go(page, hash);
    assert.ok((await page.locator('#main h1').innerText()).trim(), `${name} sin h1`);
    assert.ok(await page.locator('#nav [aria-current="page"]').count(), `${name}: la barra lateral marca la vista`);
  }
  for (const x of SESSIONS) {
    await go(page, `#/s/${x.id}`);
    assert.equal(await page.locator('#main h1').innerText(), x.title.es, x.id);
    assert.equal(await page.locator('.tchk').count(), x.steps.length, `${x.id}: una casilla por paso`);
    assert.equal(await page.locator(`textarea[data-note="${x.id}"]`).count(), 1, `${x.id}: bloc de notas`);
    if (x.warn) assert.ok(await page.locator('.callout[role="note"]').count(), `${x.id}: aviso de ataque`);
  }
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('marcar pasos guarda el progreso, sobrevive a recargar y completar una sesión lo celebra', async () => {
  const { ctx, page, errors } = await open(browser);
  await go(page, '#/s/s01');
  await page.locator('.tchk').nth(0).check();
  await page.locator('.tchk').nth(2).check();
  let st = await state(page);
  assert.deepEqual(st.steps.s01.slice(0, 3), [true, false, true]);
  assert.equal(st.log.filter(e => e.on).length, 2, 'cada paso deja actividad');
  await page.reload(); await page.waitForSelector('#main h1');
  assert.equal(await page.locator('.tchk:checked').count(), 2, 'los pasos siguen tras recargar');
  await page.locator('[data-act="steps-all"]').first().click();
  await page.waitForSelector('#toasts .toast');
  assert.match(await page.locator('#toasts').innerText(), /S01 completada/);
  st = await state(page);
  assert.ok(st.steps.s01.every(Boolean));
  await page.locator('.tchk').nth(1).uncheck();
  st = await state(page);
  assert.equal(st.steps.s01[1], false);
  assert.ok(!st.log.some(e => e.s === 's01' && e.i === 1), 'desmarcar quita su actividad');
  await go(page, '#/');
  assert.match(await page.locator('#main').innerText(), /S01/, 'el resumen propone seguir con S01');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('las notas se guardan solas y siguen ahí al volver', async () => {
  const { ctx, page } = await open(browser);
  await go(page, '#/s/s06');
  await page.fill('textarea[data-note="s06"]', 'SQLi en id=1\' OR 1=1 -- con <script>alert(1)</script>');
  await page.waitForFunction(() => /Nota guardada/.test(document.querySelector('[data-note-st]')?.textContent || ''));
  await page.reload(); await page.waitForSelector('#main h1');
  assert.equal(await page.inputValue('textarea[data-note="s06"]'), 'SQLi en id=1\' OR 1=1 -- con <script>alert(1)</script>');
  assert.equal(await page.locator('#main script').count(), 0, 'el texto de la nota no se interpreta como HTML');
  await ctx.close();
});

test('el plan de estudio asigna y quita sesiones de un día', async () => {
  const { ctx, page } = await open(browser);
  await page.locator('[data-act="cal-today"]').click();
  const sel = await page.locator('#plan-in').inputValue();
  await page.locator('[data-cal-add] button, [data-cal-add] [type="submit"]').first().click();
  let st = await state(page);
  const [day, list] = Object.entries(st.plan)[0] || [];
  assert.ok(day && list.includes(sel), 'la sesión queda en el plan de hoy');
  assert.match(await page.locator('.cal-ev').innerText(), new RegExp(sel.replace('s', 'S')));
  await page.locator('[data-act="plan-del"]').first().click();
  st = await state(page);
  assert.equal(Object.keys(st.plan).length, 0);
  await ctx.close();
});

test('exportar descarga una copia JSON completa de ZAP Lab', async () => {
  const { ctx, page } = await open(browser, { state: { v: 1, steps: { s02: [true, true, false, false, false, false] }, notes: { s02: 'nota' }, plan: {}, log: [], updated: 1 } });
  await go(page, '#/ajustes');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('[data-act="export"]').click()]);
  assert.match(dl.suggestedFilename(), /^zap-lab-progreso-\d{4}-\d{2}-\d{2}\.json$/);
  const j = JSON.parse(readFileSync(await dl.path(), 'utf8'));
  assert.equal(j.app, 'zap-lab'); assert.match(j.version, /^\d+\.\d+\.\d+$/);
  assert.deepEqual(j.state.steps.s02.slice(0, 3), [true, true, false]); assert.equal(j.state.notes.s02, 'nota');
  await ctx.close();
});

async function importFile(page, path) {
  const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-act="pick-data"]').click()]);
  await fc.setFiles(path);
}

test('importar una copia válida pide confirmación y sustituye el progreso', async () => {
  const { ctx, page, errors } = await open(browser);
  await go(page, '#/ajustes');
  const steps = SESSIONS[8].steps.map((_, i) => i < 3);
  await importFile(page, file('ok.json', JSON.stringify({ app: 'zap-lab', version: '1.0.0', state: { v: 1, steps: { s09: steps }, notes: { s09: 'fuzz' }, plan: { '2026-12-24': ['s09', 'nope'] }, log: [] } })));
  await page.waitForSelector('#cOk');
  assert.match(await page.locator('.modal').innerText(), /3 pasos marcados y 1 notas/);
  await page.locator('#cOk').click();
  await page.waitForFunction(() => /Progreso importado/.test(document.querySelector('#toasts')?.textContent || ''));
  const st = await state(page);
  assert.deepEqual(st.steps.s09, steps); assert.deepEqual(st.plan, { '2026-12-24': ['s09'] }, 'se descarta la sesión que no existe');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('importar rechaza ficheros hostiles o ajenos y no toca el progreso', async () => {
  const { ctx, page } = await open(browser, { state: { v: 1, steps: { s01: [true, false, false, false, false, false] }, notes: {}, plan: {}, log: [], updated: 1 } });
  await go(page, '#/ajustes');
  const before = await state(page);
  const cases = [
    ['nota.txt', 'hola', /no es un \.json de ZAP Lab/],
    ['roto.json', '{"app": "zap-lab", ', /no se puede leer/],
    ['otra.json', JSON.stringify({ app: 'otra-app', state: {} }), /no es una copia de ZAP Lab/],
    ['grande.json', '{"app":"zap-lab","state":{},"x":"' + 'a'.repeat(2 * 1024 * 1024) + '"}', /pasa de 2 MB/],
  ];
  for (const [name, body, msg] of cases) {
    await importFile(page, file(name, body));
    await page.waitForFunction(re => { const m = document.querySelector('.dz-msg'); return m && m.classList.contains('bad') && new RegExp(re).test(m.textContent); }, msg.source);
    await page.evaluate(() => { document.querySelector('.dz-msg').textContent = ''; });
  }
  // Prototype pollution: las claves raras se ignoran; solo pasan sesiones y fechas válidas.
  await importFile(page, file('proto.json', '{"app":"zap-lab","state":{"__proto__":{"polluted":1},"steps":{"__proto__":{"polluted":1},"s01":[true,"yes",1,null]},"notes":{"constructor":"x"},"plan":{"__proto__":["s01"],"2026-13-99x":["s01"]},"log":[{"s":"__proto__","t":1,"i":0}]}}'));
  await page.waitForSelector('#cOk'); await page.locator('#cOk').click();
  await page.waitForFunction(() => /Progreso importado/.test(document.querySelector('#toasts')?.textContent || ''));
  assert.equal(await page.evaluate(() => ({}).polluted), undefined, 'sin contaminación del prototipo');
  const st = await state(page);
  assert.deepEqual(st.steps.s01, [true, false, false, false, false, false], 'solo cuenta true literal');
  assert.deepEqual(st.notes, {}); assert.deepEqual(st.plan, {}); assert.deepEqual(st.log, []);
  assert.notDeepEqual(st, before);
  await ctx.close();
});

test('borrar exige escribir BORRAR y vacía el progreso', async () => {
  const { ctx, page } = await open(browser, { state: { v: 1, steps: { s03: [true, true, true, true, true] }, notes: { s03: 'x' }, plan: {}, log: [], updated: 1 } });
  await go(page, '#/ajustes');
  await page.locator('[data-act="reset"]').click();
  await page.waitForSelector('#cTyped');
  assert.ok(await page.locator('#cOk').isDisabled(), 'sin escribir no se puede borrar');
  await page.fill('#cTyped', 'borra');
  assert.ok(await page.locator('#cOk').isDisabled());
  await page.locator('[data-close]').first().click();
  assert.deepEqual((await state(page)).notes, { s03: 'x' }, 'cancelar no borra nada');
  await page.locator('[data-act="reset"]').click();
  await page.fill('#cTyped', 'BORRAR');
  await page.locator('#cOk').click();
  const st = await state(page);
  assert.deepEqual([st.steps, st.notes, st.plan, st.log], [{}, {}, {}, []]);
  await ctx.close();
});

test('el buscador (Ctrl+K) encuentra sesiones, pasos, recursos y pruebas WSTG y navega con el teclado', async () => {
  const { ctx, page, errors } = await open(browser);
  await page.keyboard.press('Control+k');
  await page.waitForSelector('#pq');
  await page.fill('#pq', 'fuzzer');
  await page.waitForFunction(() => document.querySelectorAll('#plist [role="option"]').length > 0);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => location.hash === '#/s/s09');
  await page.waitForSelector('.scard', { state: 'detached', timeout: 3000 }); // se cierra al abrir el resultado
  await page.keyboard.press('Control+k'); await page.fill('#pq', 'INPV-05');
  await page.waitForFunction(() => /WSTG-INPV-05/.test(document.querySelector('#plist')?.textContent || ''));
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => location.hash === '#/wstg');
  await page.keyboard.press('Control+k'); await page.fill('#pq', 'zzzz-nada');
  await page.waitForTimeout(100);
  assert.equal(await page.locator('#plist [role="option"]').count(), 0);
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
  await page.waitForSelector('.scard', { state: 'detached', timeout: 3000 });
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('en inglés: idioma del documento, navegación y contenido traducidos; la preferencia se recuerda', async () => {
  const { ctx, page, errors } = await open(browser);
  await page.locator('[data-act="lang"][data-v="en"]').click();
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'en');
  await go(page, '#/s/s01');
  assert.equal(await page.locator('#main h1').innerText(), SESSIONS[0].title.en);
  for (const s of SESSIONS[0].steps) assert.match(await page.locator('#main').innerText(), new RegExp(s.en.slice(0, 25).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  for (const [hash] of VIEWS) {
    await go(page, hash);
    const txt = await page.locator('#app').innerText();
    for (const es of ['Sesiones', 'Recursos', 'Ajustes', 'Resumen', 'Buscar', 'pasos']) assert.ok(!new RegExp(`\\b${es}\\b`).test(txt), `${hash}: queda «${es}» en inglés`);
  }
  await page.reload(); await page.waitForSelector('#main h1');
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'en');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('tema con Shift+T, acento y efecto del cambio de tema se aplican y se recuerdan', async () => {
  const { ctx, page } = await open(browser);
  const theme = () => page.evaluate(() => document.documentElement.dataset.theme);
  const t0 = await theme();
  await page.locator('body').click({ position: { x: 5, y: 400 } });
  await page.keyboard.press('Shift+T'); await page.waitForTimeout(150);
  assert.notEqual(await theme(), t0);
  await go(page, '#/ajustes');
  const accents = await page.locator('[data-act="accent"]').evaluateAll(b => b.map(x => x.dataset.v));
  assert.equal(accents.length, 7, 'siete acentos');
  await page.locator('[data-act="accent"][data-v="verde"]').click();
  assert.equal(await page.evaluate(() => document.documentElement.dataset.accent), 'verde');
  await page.reload(); await page.waitForSelector('#main h1');
  assert.equal(await page.evaluate(() => document.documentElement.dataset.accent), 'verde');
  assert.notEqual(await theme(), t0, 'el tema elegido se recuerda');
  await ctx.close();
});

test('la CSP bloquea un script inyectado y no permite estilos ni manejadores en línea', async () => {
  const { ctx, page } = await open(browser);
  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  assert.match(csp, /default-src 'none'/); assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval/);
  const ran = await page.evaluate(async () => {
    window.__pwned = false;
    const s = document.createElement('script'); s.textContent = 'window.__pwned = true'; document.body.append(s);
    const d = document.createElement('div'); d.innerHTML = '<img src="x" onerror="window.__pwned = true">'; document.body.append(d);
    await new Promise(r => setTimeout(r, 100));
    return window.__pwned;
  });
  assert.equal(ran, false, 'la CSP debe bloquear script y manejador inyectados');
  await ctx.close();
});

test('recursos: filtro por texto y enlaces que abren aparte sin filtrar el referer', async () => {
  const { ctx, page } = await open(browser);
  await go(page, '#/recursos');
  const all = await page.locator('#res-list a.lk').count();
  assert.equal(all, Object.keys(RES).length, 'están todos los recursos');
  await page.fill('#res-q', 'juice shop');
  const some = await page.locator('#res-list a.lk').count();
  assert.ok(some > 0 && some < all, `el filtro reduce la lista (${some} de ${all})`);
  const rels = await page.locator('#main a[target="_blank"]').evaluateAll(as => as.map(a => a.rel));
  assert.ok(rels.length && rels.every(r => /noopener/.test(r) && /noreferrer/.test(r)));
  await go(page, '#/wstg');
  assert.equal(await page.locator('#main tr[id^="w-"]').count(), Object.keys(WSTG_T).length, 'todas las pruebas WSTG');
  await ctx.close();
});

test('móvil a 390 px: barra de pestañas y ninguna vista se desborda', async () => {
  const { ctx, page, errors } = await open(browser, { width: 390, height: 844 });
  assert.ok(await page.locator('#tabbar').isVisible(), 'barra de pestañas visible');
  const hashes = [...VIEWS.map(v => v[0]), ...SESSIONS.map(x => `#/s/${x.id}`)];
  const bad = [];
  for (const h of hashes) { await go(page, h); for (const o of await overflow(page)) bad.push(`${h}: ${o}`); }
  assert.deepEqual(bad, []);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('las cifras del Resumen caben en su tarjeta, de 390 a 1920 px y en los dos idiomas', async () => {
  // Peor caso: todo hecho («12 h 10 min», «68/68», «12/12») y un caso a medias («1 h 45 min», «15/68»).
  const all = Object.fromEntries(SESSIONS.map(x => [x.id, x.steps.map(() => true)]));
  const half = { s01: Array(6).fill(true), s02: Array(6).fill(true), s03: [true, true, true, false, false] };
  const log = Array.from({ length: 30 }, (_, i) => ({ t: Date.now() - i * 864e5, s: 's01', i: 0, on: true }));
  const bad = [];
  for (const steps of [all, half]) for (const lang of ['es', 'en']) for (const width of [390, 768, 1100, 1180, 1280, 1366, 1536, 1920]) {
    const { ctx, page } = await open(browser, { width, lang, settings: {}, state: { v: 1, updated: Date.now(), log, steps, notes: {}, plan: {} } });
    await page.evaluate(() => document.fonts.ready);
    const cut = await page.evaluate(() => [...document.querySelectorAll('.stat')].flatMap(s => {
      const lim = s.getBoundingClientRect().right - parseFloat(getComputedStyle(s).paddingRight);
      return [...s.children].filter(el => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().right > lim + 0.5; }).map(el => el.textContent);
    }));
    if (cut.length) bad.push(`${lang} ${width}px: ${cut.join(' · ')}`);
    await ctx.close();
  }
  assert.deepEqual(bad, []);
});

test('el progreso se sincroniza entre pestañas', async () => {
  const { ctx, page } = await open(browser);
  const p2 = await ctx.newPage(); await p2.goto(page.url()); await p2.waitForSelector('#main h1');
  await go(page, '#/s/s04'); await go(p2, '#/s/s04');
  await page.locator('.tchk').nth(0).check();
  await p2.waitForFunction(() => document.querySelector('.tchk')?.checked === true);
  await ctx.close();
});
