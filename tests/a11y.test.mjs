// ZAP Lab · regresión de accesibilidad con axe-core: WCAG 2.2 A y AA, contraste mejorado AAA (7:1) y buenas prácticas.
// Umbral: cero violaciones. Todas las vistas, una sesión con pasos marcados, el buscador y el diálogo de confirmación,
// en claro y en oscuro, a 1440 y a 390 px, y la portada y los ajustes con los siete acentos.
// La CSP se omite solo aquí para poder inyectar axe; la propia app no cambia.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { launch, open, go, VIEWS } from './_browser.mjs';

const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'wcag2aaa', 'best-practice'];
const ACCENTS = ['azul', 'rosa', 'solar', 'glaciar', 'orquidea', 'verde', 'rojo'];
const STATE = { v: 1, steps: { s01: [true, true, true, true, true, true], s02: [true, false, true, false, false, false] }, notes: { s02: 'nota de prueba' }, plan: {}, log: [{ t: Date.now(), s: 's01', i: 0, on: true }], updated: 1 };

let browser;
before(async () => { browser = await launch(); });
after(async () => { await browser?.close(); });

async function axe(page, where) {
  await page.waitForTimeout(120);
  const v = await page.evaluate(async tags => (await window.axe.run(document, { runOnly: { type: 'tag', values: tags }, resultTypes: ['violations'] }))
    .violations.flatMap(x => x.nodes.map(n => `${x.id} · ${n.target.join(' ')} · ${(n.failureSummary || '').split('\n')[1] || ''}`.trim())), TAGS);
  return v.map(x => `${where}: ${x}`);
}

for (const theme of ['dark', 'light']) for (const width of [1440, 390]) {
  test(`axe sin violaciones · ${theme} · ${width} px`, async () => {
    const { ctx, page } = await open(browser, { width, height: 900, theme, bypassCSP: true, settings: { theme }, state: STATE });
    await page.addScriptTag({ content: AXE });
    const bad = [];
    for (const [hash, name] of [...VIEWS, ['#/s/s02', 'Sesión a medias'], ['#/s/s06', 'Sesión con aviso']]) { await go(page, hash); bad.push(...await axe(page, name)); }
    // Estados de la práctica: ejercicio corregido con pista y solución, informe con una alerta abierta, plan con errores y perfil.
    await go(page, '#/e/s06-4'); await page.fill('#dr-in', 'curl x'); await page.keyboard.press('Enter'); await page.locator('[data-act="drill-hint"]').click(); await page.locator('[data-act="drill-sol"]').click(); bad.push(...await axe(page, 'Ejercicio fallado'));
    await go(page, '#/e/s10-1'); await page.locator('.optn').nth(1).click(); await page.locator('#drill .btn.primary').click(); bad.push(...await axe(page, 'Ejercicio resuelto'));
    await go(page, '#/taller'); await page.locator('[data-act="tri-demo"]').click(); await page.locator('.al[open] [data-act="verdict"]').first().click(); bad.push(...await axe(page, 'Informe abierto'));
    await go(page, '#/taller/plan'); await page.fill('#plan-in', 'jobs:\n  - type: spidr'); await page.waitForSelector('#plan-out .verdict.ko'); bad.push(...await axe(page, 'Plan con errores'));
    await go(page, '#/mas'); await page.locator('#main [data-act="profile"]').click(); await page.waitForSelector('#pf'); bad.push(...await axe(page, 'Perfil'));
    await page.keyboard.press('Escape'); await page.waitForSelector('#pf', { state: 'detached' });
    await page.keyboard.press('Control+k'); await page.waitForSelector('#pq'); await page.fill('#pq', 'zap');
    bad.push(...await axe(page, 'Buscador'));
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForSelector('.scard', { state: 'detached' });
    await go(page, '#/ajustes'); await page.locator('[data-act="reset"]').click(); await page.waitForSelector('#cTyped');
    bad.push(...await axe(page, 'Confirmar borrado'));
    await ctx.close();
    assert.deepEqual(bad, []);
  });
}

test('axe sin violaciones de contraste con los siete acentos, en claro y en oscuro', async () => {
  const bad = [];
  for (const theme of ['dark', 'light']) for (const accent of ACCENTS) {
    const { ctx, page } = await open(browser, { theme, bypassCSP: true, settings: { theme, accent }, state: STATE });
    assert.equal(await page.evaluate(() => document.documentElement.dataset.accent), accent);
    await page.addScriptTag({ content: AXE });
    for (const hash of ['#/', '#/s/s02', '#/entreno', '#/e/s03-1', '#/ajustes', '#/acerca']) { await go(page, hash); bad.push(...await axe(page, `${theme}/${accent}${hash}`)); }
    await ctx.close();
  }
  assert.deepEqual(bad, []);
});
