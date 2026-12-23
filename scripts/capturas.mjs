#!/usr/bin/env node
// ZAP Lab · regenera las capturas del README (docs/img/readme/) a partir de zap-lab.html, con un progreso de
// ejemplo fijo (dos sesiones hechas, una a medias, plan y actividad) para que salgan siempre iguales.
// Uso: npm run build && npm run capturas   (requiere Playwright: npm ci && npx playwright install chromium)
import { chromium } from 'playwright';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const URL_APP = pathToFileURL(join(ROOT, 'zap-lab.html')).href;
const OUT = join(ROOT, 'docs/img/readme');
const HOY = new Date('2026-12-04T10:00:00');
const dia = n => new Date(HOY.getTime() - n * 864e5);
const ymd = d => d.toISOString().slice(0, 10);
const log = [];
[[6, 's01', 6], [5, 's02', 6], [3, 's03', 3]].forEach(([hace, s, n]) => { for (let i = 0; i < n; i++) log.push({ t: dia(hace).getTime() + i * 6e5, s, i, on: true }); });
const STATE = {
  v: 1, updated: HOY.getTime(), log,
  steps: { s01: Array(6).fill(true), s02: Array(6).fill(true), s03: [true, true, true, false, false] },
  notes: { s01: 'Juice Shop levantado con ./lab/lab.sh up juice.\nPrimer Automated Scan: 3 alertas medias (CSP, CORS, cabeceras).' },
  plan: { [ymd(HOY)]: ['s03'], [ymd(new Date(HOY.getTime() + 2 * 864e5))]: ['s04'], [ymd(new Date(HOY.getTime() + 5 * 864e5))]: ['s05'] },
};
const VISTAS = [['resumen', '#/'], ['sesiones', '#/sesiones'], ['sesion', '#/s/s03'], ['entreno', '#/entreno'], ['ejercicio', '#/e/s03-1'], ['taller', '#/taller'], ['plan', '#/taller/plan'], ['recursos', '#/recursos'], ['wstg', '#/wstg'], ['ajustes', '#/ajustes'], ['acerca', '#/acerca'], ['buscador', '#/', true]];

const drills = {}; for (const id of ['s01-1', 's01-2', 's01-3', 's01-4', 's02-1', 's02-2', 's02-4']) drills[id] = { ok: true, seen: false, n: 1 };
STATE.drills = { ...drills, 's02-3': { ok: true, seen: true, n: 2 } };
// Lo que hay que hacer en cada pantalla antes de la foto.
const PREPARA = {
  ejercicio: async p => { await p.fill('#dr-in', 'http://localhost:3000.*'); await p.keyboard.press('Enter'); },
  taller: async p => { await p.click('[data-act="tri-demo"]'); await p.locator('.al').nth(1).locator('summary').first().click(); await p.locator('.al').nth(1).locator('[data-v="ok"]').click(); await p.locator('.al').nth(0).locator('summary').first().click(); await p.evaluate(() => scrollTo(0, 190)); },
  plan: async p => { await p.click('[data-v="dvwa-inyeccion"]'); const t = await p.inputValue('#plan-in'); await p.fill('#plan-in', t.replace(/type: activeScan$/m, 'type: activScan')); await p.waitForSelector('#plan-out .ko'); await p.evaluate(() => { const i = document.querySelector('#plan-in'), o = document.querySelector('#plan-out'); i.blur(); i.scrollTop = 0; scrollTo(0, o.getBoundingClientRect().top + scrollY - 420); }); },
};
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined });
async function abrir(width, theme) {
  const ctx = await browser.newContext({ viewport: { width, height: width < 500 ? 844 : 675 }, deviceScaleFactor: 2, locale: 'es-ES', reducedMotion: 'reduce', colorScheme: theme });
  await ctx.route(/^https?:\/\//, r => r.abort());
  await ctx.addInitScript(([t, s, now]) => {
    const N = Date; globalThis.Date = class extends N { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } };
    localStorage.setItem('zaplab:settings', JSON.stringify({ theme: t, accent: 'azul', lang: 'es', profile: { name: 'Ana Prueba', goal: 'ewpt' } }));
    localStorage.setItem('zaplab:v1', JSON.stringify(s));
  }, [theme, STATE, HOY.getTime()]);
  const page = await ctx.newPage();
  await page.goto(URL_APP); await page.waitForSelector('#main h1');
  return { ctx, page };
}
let n = 0;
for (const theme of ['dark', 'light']) {
  for (const [name, hash, search] of VISTAS) {
    const { ctx, page } = await abrir(1080, theme);
    await page.evaluate(h => { location.hash = h; }, hash); await page.waitForTimeout(300);
    if (PREPARA[name]) { await PREPARA[name](page); await page.waitForTimeout(350); }
    if (search) { await page.keyboard.press('Control+k'); await page.fill('#pq', 'inyección'); await page.waitForTimeout(300); }
    await page.evaluate(() => document.fonts.ready); await page.mouse.move(1075, 600);
    await page.screenshot({ path: join(OUT, `${name}-${theme}.png`) }); await ctx.close(); n++;
  }
  for (const [name, hash] of [['movil-resumen', '#/'], ['movil-sesion', '#/s/s03'], ['movil-ejercicio', '#/e/s03-1'], ['movil-acerca', '#/acerca']]) {
    const { ctx, page } = await abrir(390, theme);
    await page.evaluate(h => { location.hash = h; }, hash); await page.waitForTimeout(300);
    if (name === 'movil-ejercicio') { await PREPARA.ejercicio(page); await page.evaluate(() => { document.activeElement.blur(); scrollTo(0, 0); }); }
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: join(OUT, `${name}-${theme}.png`) }); await ctx.close(); n++;
  }
}
await browser.close();
console.log(`${n} capturas en docs/img/readme/`);
