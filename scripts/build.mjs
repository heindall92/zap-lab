// ZAP Lab · compilación: concatena los ficheros de src/, los iconos, los planes de lab/ y el informe de ejemplo en un único HTML con CSS, fuentes e iconos incrustados,
// y fija la CSP con los hashes sha256 del script y el estilo. Sin dependencias: solo Node.
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const rd = p => readFileSync(join(ROOT, p), 'utf8');
const b64 = p => readFileSync(join(ROOT, p)).toString('base64');
const LUCIDE = 'vendor/lucide';                 // solo los iconos que se usan, copiados de lucide-static 1.87.0
const FONTS = {
  __FONT_GEIST__: 'vendor/fonts/geist-latin-wght-normal.woff2',              // @fontsource-variable/geist 5.3.0
  __FONT_GEIST_EXT__: 'vendor/fonts/geist-latin-ext-wght-normal.woff2',
  __FONT_MONO__: 'vendor/fonts/geist-mono-latin-wght-normal.woff2',          // @fontsource-variable/geist-mono 5.3.0
};

// Iconos: todos los nombres que el código pide con ic("…"), icon: "…", ICONS.x o en las tablas de iconos.
function iconNames(src) {
  const names = new Set(['moon', 'sun']);
  for (const m of src.matchAll(/\bic\(([^)]*)\)/g)) for (const q of m[1].matchAll(/"([a-z0-9-]+)"/g)) names.add(q[1]);
  for (const m of src.matchAll(/\bicon: "([a-z0-9-]+)"/g)) names.add(m[1]);
  // «Acerca de» (src/about.js): eco("id", "Nombre", "icono", …) y lnk("icono", …)
  for (const m of src.matchAll(/\beco\("[^"]*", "[^"]*", "([a-z0-9-]+)"/g)) names.add(m[1]);
  for (const m of src.matchAll(/\blnk\("([a-z0-9-]+)"/g)) names.add(m[1]);
  const cats = /const SC_CATS = (.*);/.exec(src); if (cats) for (const m of cats[1].matchAll(/, "([a-z0-9-]+)"\]/g)) names.add(m[1]);
  const kind = /const KIND_ICON = \{([^}]*)\}/.exec(src); if (kind) for (const q of kind[1].matchAll(/: "([a-z0-9-]+)"/g)) names.add(q[1]);
  // toast(…, "icono") y mhead(…, "icono"): se aceptan solo si existen en Lucide (el patrón también atrapa textos cortos)
  for (const m of src.matchAll(/(?:toast|mhead)\([^;]*?, "([a-z0-9-]+)"\)/g)) if (existsSync(join(ROOT, LUCIDE, m[1] + '.svg'))) names.add(m[1]);
  for (const n of ['hand', 'circle-x', 'file-text', 'circle-check', 'circle-dashed', 'link', 'rotate-ccw', 'list-checks', 'trophy']) names.add(n);
  return [...names].filter(n => !['sm', 'xs', 'lg'].includes(n)).sort();
}
function iconChunk(src) {
  const names = iconNames(src), missing = names.filter(n => !existsSync(join(ROOT, LUCIDE, n + '.svg')));
  if (missing.length) throw new Error(`Faltan iconos en vendor/lucide (cópialos de lucide-static 1.87.0): ${missing.join(', ')}`);
  const icons = Object.fromEntries(names.map(n => {
    const inner = /<svg[^>]*>([\s\S]*)<\/svg>/.exec(rd(`${LUCIDE}/${n}.svg`))[1];
    return [n, inner.replace(/\s*\n\s*/g, '').replace(/ \/>/g, '/>').trim()];
  }));
  return `/* iconos: Lucide ${names.length} (ISC) */\nconst ICONS = ${JSON.stringify(icons)};\nconst APP_VERSION = ${JSON.stringify(JSON.parse(rd('package.json')).version)};\n`;
}
/* Planes del laboratorio e informe de ejemplo para el Taller. «<» va escapado: el informe trae HTML y no puede cerrar el script. */
function labChunk() {
  const js = v => JSON.stringify(v).replace(/</g, '\\u003c'), dir = 'lab/zap/plans';
  const plans = Object.fromEntries(readdirSync(join(ROOT, dir)).filter(f => f.endsWith('.yaml')).sort().map(f => [f.slice(0, -5), rd(`${dir}/${f}`)]));
  return `/* lab/zap/plans y src/ejemplo */\nconst LAB_PLANS = ${js(plans)};\nconst EJEMPLO = ${js(JSON.stringify(JSON.parse(rd('src/ejemplo/dvwa-inyeccion.json'))))};\n`;
}
const FAVICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#3d78ff"/><g fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" transform="translate(12 12) scale(1.6667)"><path d="M19.07 4.93A10 10 0 0 0 6.99 3.34"/><path d="M4 6h.01"/><path d="M2.29 9.62A10 10 0 1 0 21.31 8.35"/><path d="M16.24 7.76A6 6 0 1 0 8.23 16.67"/><path d="M12 18h.01"/><path d="M17.99 11.66A6 6 0 0 1 15.77 16.67"/><circle cx="12" cy="12" r="2"/><path d="m13.41 10.59 5.66-5.66"/></g></svg>`;

export function build() {
  // Todo comparte ámbito: primero los datos y la lógica pura; después las vistas y, al final, app.js, que arranca.
  const js = Object.fromEntries(['data', 'plan', 'triage', 'drills', 'about', 'practice', 'app'].map(n => [n, rd(`src/${n}.js`)])), part = n => `/* src/${n}.js */\n${js[n]}`;
  // app.js crea los ajustes y el estado que practice.js lee al cargar, así que las vistas de práctica van justo antes del arranque.
  const [head, boot] = js.app.split('/* ---------- arranque ---------- */'); if (!boot) throw new Error('app.js: falta la marca de arranque');
  const script = [...['data', 'plan', 'triage', 'drills'].map(part), iconChunk(Object.values(js).join('\n')), labChunk(), part('about'), `/* src/app.js */\n${head}`, part('practice'), `/* arranque */\n${boot}`].join('\n');
  let style = rd('src/style.css') + '\n' + rd('src/pin.css');
  for (const [k, p] of Object.entries(FONTS)) style = style.replace(k, `data:font/woff2;base64,${b64(p)}`);
  if (/__FONT_/.test(style)) throw new Error('Falta incrustar una fuente');
  const sha = s => `'sha256-${createHash('sha256').update(s, 'utf8').digest('base64')}'`;
  const html = rd('src/index.html')
    .replace('{{FAVICON}}', `data:image/svg+xml;base64,${Buffer.from(FAVICON).toString('base64')}`)
    .replace('{{SCRIPT_HASH}}', sha(script)).replace('{{STYLE_HASH}}', sha(style))
    .replace('{{STYLE}}', () => style).replace('{{SCRIPT}}', () => script);
  if (/<(script|link|img|iframe)[^>]+(src|href)=["']https?:/i.test(html)) throw new Error('El HTML carga recursos externos');
  return html;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const html = build();
  if (process.argv.includes('--check')) {
    const stale = ['zap-lab.html'].filter(f => !existsSync(join(ROOT, f)) || readFileSync(join(ROOT, f), 'utf8') !== html);
    if (stale.length) { console.error(`Sin compilar: ${stale.join(', ')}. Ejecuta npm run build.`); process.exit(1); }
    console.log('zap-lab.html al día'); process.exit(0);
  }
  mkdirSync(join(ROOT, 'dist'), { recursive: true });
  writeFileSync(join(ROOT, 'dist/index.html'), html);
  writeFileSync(join(ROOT, 'zap-lab.html'), html);
  console.log(`dist/index.html y zap-lab.html · ${(html.length / 1024).toFixed(1)} KB`);
}
