// ZAP Lab · utilidades comunes de las pruebas en navegador (Playwright + Chromium).
// La app se abre desde zap-lab.html por file:// con TODA la red bloqueada: si algo intenta salir, la prueba lo ve.
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

export const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
export const HTML = join(ROOT, 'zap-lab.html');
export const URL_APP = pathToFileURL(HTML).href;
export const VIEWS = [['#/', 'Resumen'], ['#/sesiones', 'Sesiones'], ['#/s/s01', 'Sesión'], ['#/recursos', 'Recursos'], ['#/wstg', 'WSTG'], ['#/ajustes', 'Ajustes'], ['#/acerca', 'Acerca de']];

export async function launch() {
  if (!existsSync(HTML)) throw new Error('Falta zap-lab.html: ejecuta «npm run build»');
  // PW_CHROMIUM permite usar un Chromium ya instalado (sin descargarlo) fuera de la CI.
  return chromium.launch({ headless: true, executablePath: process.env.PW_CHROMIUM || undefined });
}

/** Abre la app en un contexto nuevo. Devuelve { ctx, page, errors, requests }. */
export async function open(browser, { width = 1440, height = 900, theme = 'dark', lang = 'es', reduced = true, bypassCSP = false, settings, state } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: theme === 'light' ? 'light' : 'dark', locale: lang === 'en' ? 'en-GB' : 'es-ES', reducedMotion: reduced ? 'reduce' : 'no-preference', acceptDownloads: true, bypassCSP });
  const requests = [];
  await ctx.route(/^(https?|wss?):\/\//, r => { requests.push(r.request().url()); return r.abort(); });
  if (settings || state) {
    await ctx.addInitScript(([s, st]) => {
      if (sessionStorage.getItem('__seeded')) return; sessionStorage.setItem('__seeded', '1');
      if (s) localStorage.setItem('zaplab:settings', JSON.stringify(s));
      if (st) localStorage.setItem('zaplab:v1', JSON.stringify(st));
    }, [settings ? { theme, lang, accent: 'azul', ...settings } : null, state || null]);
  }
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/net::ERR_FAILED|Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.goto(URL_APP);
  await page.waitForSelector('#main h1');
  return { ctx, page, errors, requests };
}

export async function go(page, hash) {
  await page.evaluate(h => { location.hash = h; }, hash);
  await page.waitForFunction(h => location.hash === h && document.querySelector('#main h1'), hash);
  await page.waitForTimeout(60);
}

/** ¿Algo se sale por la derecha? Devuelve los elementos visibles más anchos que la ventana. */
export const overflow = page => page.evaluate(() => {
  const W = document.documentElement.clientWidth, out = [];
  if (document.documentElement.scrollWidth > W + 1) out.push(`documento ${document.documentElement.scrollWidth}px > ${W}px`);
  for (const el of document.querySelectorAll('#main *')) {
    const r = el.getBoundingClientRect();
    if (r.width && r.right > W + 1 && getComputedStyle(el).position !== 'fixed' && !el.closest('[class*="scroll"],.tbl,table,pre,.lt-bar,.sc-chips')) out.push(`${el.tagName.toLowerCase()}.${[...el.classList].join('.')} → ${Math.round(r.right)}px`);
  }
  return out.slice(0, 10);
});
