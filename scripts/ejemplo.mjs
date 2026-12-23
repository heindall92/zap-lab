// ZAP Lab · recorta un informe real (lab/reports/dvwa-inyeccion.json) para usarlo como ejemplo en el Taller.
// Mantiene el formato de ZAP: la app lo lee por el mismo camino que un informe tuyo.
// Uso: ./lab/lab.sh up dvwa && ./lab/lab.sh scan dvwa-inyeccion && node scripts/ejemplo.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const ROOT = new URL('..', import.meta.url);
const r = JSON.parse(readFileSync(new URL('lab/reports/dvwa-inyeccion.json', ROOT), 'utf8'));
const corto = (s, n) => (s && s.length > n ? s.slice(0, s.lastIndexOf('</p>', n) > 0 ? s.lastIndexOf('</p>', n) + 4 : n) : s || '');
const out = { '@programName': r['@programName'], '@version': r['@version'], '@generated': r['@generated'], site: r.site.filter(s => s['@host'] === 'dvwa').map(s => ({ '@name': s['@name'], '@host': s['@host'], '@port': s['@port'], '@ssl': s['@ssl'],
  alerts: s.alerts.map(a => ({ pluginid: a.pluginid, alertRef: a.alertRef, alert: a.alert, riskcode: a.riskcode, confidence: a.confidence, desc: corto(a.desc, 420), instances: a.instances.slice(0, 2).map(i => ({ uri: i.uri, method: i.method, param: i.param, attack: i.attack, evidence: i.evidence.slice(0, 300), otherinfo: i.otherinfo.slice(0, 160) })), count: a.count, solution: corto(a.solution, 420), reference: corto(a.reference, 260), cweid: a.cweid })) })) };
writeFileSync(new URL('src/ejemplo/dvwa-inyeccion.json', ROOT), JSON.stringify(out, null, 1) + '\n');
console.log(`${out.site.flatMap(s => s.alerts).length} alertas en src/ejemplo/dvwa-inyeccion.json`);
