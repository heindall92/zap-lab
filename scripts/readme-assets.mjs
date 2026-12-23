// ZAP Lab · genera las imágenes del README sin servicios externos: cabecera y pie animados, iconos de sección
// y las fichas de la tabla `zap-lab.yaml`. Los iconos son trazados de Lucide (ISC) sin modificar.
// Mismo formato que RiskManager-Jr, Rosetta y Blue-Jr. Uso: node scripts/readme-assets.mjs [node_modules]
import fs from 'node:fs';
import path from 'node:path';

const NM = process.argv[2] || 'node_modules';
const RAIZ = new URL('../docs/assets/', import.meta.url);
const ver = JSON.parse(fs.readFileSync(path.join(NM, 'lucide-static/package.json'), 'utf8')).version;
const lucide = n => {
  const svg = fs.readFileSync(path.join(NM, 'lucide-static/icons', n + '.svg'), 'utf8');
  const dentro = svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>[\s\S]*$/, '').replace(/>\s+</g, '><').trim();
  if (!dentro) throw new Error('Icono vacío: ' + n);
  return dentro;
};
const escribir = (rel, txt) => { const f = new URL(rel, RAIZ); fs.mkdirSync(new URL('.', f), { recursive: true }); fs.writeFileSync(f, txt); };

/* Iconos de sección: el azul eléctrico de la app, legible en el tema claro y en el oscuro de GitHub */
const AZUL = '#3D74F5';
const SECCIONES = ['route', 'dumbbell', 'clipboard-check', 'brain-circuit', 'book-open', 'list-checks', 'image', 'rocket', 'container', 'network', 'sparkles', 'flask-conical',
  'shield-check', 'telescope', 'triangle-alert', 'folder-tree', 'compass', 'scale', 'user-round',
  'layout-dashboard', 'layers', 'app-window', 'library', 'settings', 'info', 'search', 'lock-keyhole'];
for (const n of SECCIONES) escribir(`icons/${n}.svg`, `<!-- Lucide ${ver} (ISC) -->\n<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${AZUL}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${lucide(n)}</svg>\n`);

/* Fichas de la tabla (256 px, fondo #242938, como las del resto de herramientas del autor) */
const ficha = (id, cuerpo) => `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" role="img" aria-label="${id}"><title>${id}</title><rect width="256" height="256" rx="60" fill="#242938"/>${cuerpo}</svg>\n`;
const conIcono = (id, icono, color) => escribir(`stack/${id}.svg`, ficha(id, `<g transform="translate(58 58) scale(5.8333)" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${lucide(icono)}</g>`));
const conTexto = (id, arriba, abajo, color, tam = 74) => escribir(`stack/${id}.svg`, ficha(id, `<rect x="28" y="28" width="200" height="200" rx="40" fill="${color}" fill-opacity=".16" stroke="${color}" stroke-width="6"/><text x="128" y="${abajo ? 132 : 150}" text-anchor="middle" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-weight="800" font-size="${tam}" fill="#fff">${arriba}</text>${abajo ? `<text x="128" y="182" text-anchor="middle" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-weight="700" font-size="34" fill="${color}">${abajo}</text>` : ''}`));

// Contenido
conIcono('sesiones', 'layers', '#3D74F5');
conIcono('pasos', 'list-checks', '#4F7BFF');
conIcono('recursos', 'library', '#5BC0EB');
conIcono('plan', 'calendar-days', '#F0894A');
conTexto('wstg', 'WSTG', 'v4.2', '#7B8CFF', 70);
conTexto('ewpt', 'eWPT', 'prep', '#B48CFF', 70);
// Laboratorio
conIcono('zap', 'radar', '#1FB6FF');
conIcono('juice-shop', 'citrus', '#F7B32B');
conIcono('dvwa', 'bug', '#E5484D');
conIcono('webgoat', 'skull', '#9AA4B2');
conIcono('docker', 'container', '#2496ED');
conIcono('aislamiento', 'globe-lock', '#3DBE95');
conIcono('automatizacion', 'workflow', '#4F7BFF');
// Pruebas y seguridad
conIcono('pruebas', 'flask-conical', '#3DBE95');
conIcono('navegador', 'app-window', '#2EAD33');
conIcono('accesibilidad', 'accessibility', '#7B8CFF');
conIcono('csp', 'shield-check', '#3DBE95');
conIcono('sin-terceros', 'wifi-off', '#3DBE95');

/* Cabecera y pie: ola con el degradado de la app y un radar que barre (se para con movimiento reducido) */
const DEG = `<linearGradient id="g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0B1E5B"/><stop offset=".55" stop-color="#3D74F5"/><stop offset="1" stop-color="#1FB6FF"/></linearGradient><linearGradient id="s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".55"/></linearGradient>`;
const MOV = `<style>@media (prefers-reduced-motion: reduce){animate,animateTransform{display:none}}</style>`;
const PUNTOS = [[90, 40, 2.2, 2.6], [210, 120, 1.6, 3.4], [330, 30, 1.8, 2.2], [460, 150, 1.4, 3.8], [560, 26, 2, 2.9], [700, 140, 1.6, 3.1], [800, 36, 2.4, 2.4], [930, 118, 1.5, 3.6], [1040, 40, 2, 2.7], [1130, 140, 1.7, 3.2], [150, 170, 1.3, 4], [1000, 176, 1.3, 3.9]]
  .map(([x, y, r, d], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".7"><animate attributeName="opacity" values=".15;.9;.15" dur="${d}s" begin="${(i * .37).toFixed(2)}s" repeatCount="indefinite"/></circle>`).join('');
const RADAR = `<g transform="translate(1040 96)" opacity=".5"><circle r="62" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/><circle r="40" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="2"/><circle r="18" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="2"/><path d="M0 0L62 0A62 62 0 0 0 43.8 -43.8Z" fill="url(#s)"><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="4s" repeatCount="indefinite"/></path><circle cx="24" cy="-30" r="4" fill="#fff"><animate attributeName="opacity" values="0;1;0" dur="4s" repeatCount="indefinite"/></circle></g>`;
const FUENTE = `-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif`;
escribir('header.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="220" viewBox="0 0 1200 220" role="img" aria-label="ZAP Lab · Aprende a auditar con ZAP · 12 sesiones · WSTG v4.2"><title>ZAP Lab · Aprende a auditar con ZAP · 12 sesiones · WSTG v4.2</title><defs>${DEG}</defs>${MOV}
<path fill="url(#g)" d="M0 0H1200V170C1100 205 1000 215 880 196C760 177 680 150 560 162C440 174 360 212 240 208C140 205 60 186 0 170Z"/>
<path fill="#fff" fill-opacity=".08" d="M0 140C120 175 230 186 360 170C500 152 600 128 760 150C900 170 1040 196 1200 150V170C1100 205 1000 215 880 196C760 177 680 150 560 162C440 174 360 212 240 208C140 205 60 186 0 170Z"/>
${PUNTOS}${RADAR}
<text x="600" y="92" text-anchor="middle" font-family="${FUENTE}" font-weight="800" font-size="60" letter-spacing="2" fill="#fff">ZAP LAB</text>
<text x="600" y="132" text-anchor="middle" font-family="${FUENTE}" font-weight="500" font-size="20" fill="#fff" fill-opacity=".92">Aprende a auditar con ZAP · 12 sesiones · WSTG v4.2 · laboratorio aislado</text>
</svg>
`);
escribir('footer.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="120" viewBox="0 0 1200 120" role="img" aria-label="Pie del README"><title>Pie del README</title><defs>${DEG}</defs>${MOV}
<path fill="url(#g)" d="M0 120V40C120 10 240 2 380 22C520 42 620 70 760 58C900 46 1040 8 1200 36V120Z"/>
${PUNTOS.replace(/cy="(\d+)"/g, (m, y) => `cy="${70 + (+y % 40)}"`)}
</svg>
`);
console.log(`${SECCIONES.length} iconos de sección, 19 fichas, cabecera y pie (Lucide ${ver})`);
