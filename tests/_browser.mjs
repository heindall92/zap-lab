// ZAP Lab · utilidades comunes de las pruebas en navegador (Playwright + Chromium).
// La app se abre desde zap-lab.html por file:// con TODA la red bloqueada: si algo intenta salir, la prueba lo ve.
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

export const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
export const HTML = join(ROOT, 'zap-lab.html');
export const URL_APP = pathToFileURL(HTML).href;
export const VIEWS = [['#/', 'Resumen'], ['#/sesiones', 'Sesiones'], ['#/s/s01', 'Sesión'], ['#/entreno', 'Entreno'], ['#/e/s03-1', 'Ejercicio'], ['#/taller', 'Taller'], ['#/taller/plan', 'Taller · plan'], ['#/recursos', 'Recursos'], ['#/wstg', 'WSTG'], ['#/ajustes', 'Ajustes'], ['#/acerca', 'Acerca de'], ['#/mas', 'Más']];

export async function launch() {
  if (!existsSync(HTML)) throw new Error('Falta zap-lab.html: ejecuta «npm run build»');
  // PW_CHROMIUM permite usar un Chromium ya instalado (sin descargarlo) fuera de la CI.
  return chromium.launch({ headless: true, executablePath: process.env.PW_CHROMIUM || undefined });
}

/** Abre la app en un contexto nuevo. Devuelve { ctx, page, errors, requests }. */
export async function open(browser, { width = 1440, height = 900, theme = 'dark', lang = 'es', reduced = true, bypassCSP = false, settings, state, triage, perfil = { name: 'Ana Prueba', goal: 'ewpt' } } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: theme === 'light' ? 'light' : 'dark', locale: lang === 'en' ? 'en-GB' : 'es-ES', reducedMotion: reduced ? 'reduce' : 'no-preference', acceptDownloads: true, bypassCSP });
  const requests = [];
  await ctx.route(/^(https?|wss?):\/\//, r => { requests.push(r.request().url()); return r.abort(); });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/net::ERR_FAILED|Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.goto(URL_APP);
  // Con un perfil ya puesto no sale la bienvenida; perfil: null la deja salir, como en la primera visita. Se siembra con la página
  // abierta y se recarga: leer localStorage desde addInitScript hace que Chrome pierda datos al recargar (6 de 40 veces; 0 de 40 sin él).
  const seed = { 'zaplab:settings': settings || perfil ? { theme, lang, accent: 'azul', profile: perfil, ...settings } : null, 'zaplab:v1': state, 'zaplab:triage': triage };
  if (Object.values(seed).some(Boolean)) {
    await page.evaluate(o => { for (const [k, v] of Object.entries(o)) if (v) localStorage.setItem(k, JSON.stringify(v)); }, seed);
    await page.reload();
  }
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
