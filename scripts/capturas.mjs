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
const VISTAS = [['resumen', '#/'], ['sesiones', '#/sesiones'], ['sesion', '#/s/s03'], ['recursos', '#/recursos'], ['wstg', '#/wstg'], ['ajustes', '#/ajustes'], ['acerca', '#/acerca'], ['buscador', '#/', true]];

const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined });
async function abrir(width, theme) {
  const ctx = await browser.newContext({ viewport: { width, height: width < 500 ? 844 : 675 }, deviceScaleFactor: 2, locale: 'es-ES', reducedMotion: 'reduce', colorScheme: theme });
  await ctx.route(/^https?:\/\//, r => r.abort());
  await ctx.addInitScript(([t, s, now]) => {
    const N = Date; globalThis.Date = class extends N { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } };
    localStorage.setItem('zaplab:settings', JSON.stringify({ theme: t, accent: 'azul', lang: 'es' }));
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
    if (search) { await page.keyboard.press('Control+k'); await page.fill('#pq', 'inyección'); await page.waitForTimeout(300); }
    await page.evaluate(() => document.fonts.ready); await page.mouse.move(1075, 600);
    await page.screenshot({ path: join(OUT, `${name}-${theme}.png`) }); await ctx.close(); n++;
  }
  for (const [name, hash] of [['movil-resumen', '#/'], ['movil-sesion', '#/s/s03'], ['movil-acerca', '#/acerca']]) {
    const { ctx, page } = await abrir(390, theme);
    await page.evaluate(h => { location.hash = h; }, hash); await page.waitForTimeout(300);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: join(OUT, `${name}-${theme}.png`) }); await ctx.close(); n++;
  }
}
await browser.close();
console.log(`${n} capturas en docs/img/readme/`);
