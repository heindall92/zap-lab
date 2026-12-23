// ZAP Lab · pruebas sin dependencias de la lógica de práctica: el lector de YAML y el revisor de planes (plan.js),
// el triaje de informes (triage.js) y los 48 ejercicios con su corrector (drills.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const rd = p => readFileSync(ROOT + p, 'utf8');
const PRE = 'let LANG = "es"; const tx = (es, en) => (LANG === "es" ? es : en), T = o => (o && typeof o === "object" ? o[LANG] : o ?? ""), fold = s => String(s ?? "").normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase();\n';
const M = new Function(PRE + ['data', 'plan', 'triage', 'drills'].map(n => rd(`src/${n}.js`)).join('\n') + '\nreturn { setLang: l => { LANG = l; }, SESSIONS, WSTG_T, WSTG_X, yamlParse, YamlError, yGet, yStr, yList, lintPlan, javaRegex, readZapReport, cleanTriage, triageMd, curlFor, ruleOf, wstgOf, RULES, CWE_W, FAM, DRILLS, drillsOf, checkDrill, shSplit };')();
const { lintPlan, DRILLS, checkDrill } = M;
const lv = (t, l) => lintPlan(t).items.filter(x => x.lv === l);
const demo = () => JSON.parse(rd('src/ejemplo/dvwa-inyeccion.json'));
const drill = id => DRILLS.find(d => d.id === id);
const says = (id, v, re) => { const r = checkDrill(drill(id), v); assert.equal(r.ok, false, `${id} no debería aceptar: ${v}`); assert.match(r.m.es, re, `${id}: ${v}`); };
const passes = (id, ...vs) => { for (const v of vs) { const r = checkDrill(drill(id), v); assert.ok(r.ok, `${id} debería aceptar: ${v} → ${r.m?.es}`); } };

/* ---------- YAML y planes ---------- */
test('YAML: comillas, listas, mapas en línea, bloques y comentarios', () => {
  const y = M.yamlParse('a: "x # no"   # sí\nb: [1, "dos", {c: 3}]\nd:\n  - e: \'it\'\'s\'\n    f: |\n      uno\n      dos\n  - g\n');
  assert.equal(M.yStr(M.yGet(y, 'a')), 'x # no');
  assert.equal(M.yList(M.yGet(y, 'b')).length, 3);
  const d = M.yList(M.yGet(y, 'd'));
  assert.equal(M.yStr(M.yGet(d[0], 'e')), "it's"); assert.match(M.yStr(M.yGet(d[0], 'f')), /^uno\ndos/);
});
test('YAML: los errores dicen la línea y nunca se cuelan como válidos', () => {
  for (const [t, line] of [['a: 1\n\tb: 2', 2], ['a: "sin cerrar', 1], ['a: 1\na: 2', 2], ['a: "\\Q"', 1], ['a: [1, 2', 1]]) {
    assert.throws(() => M.yamlParse(t), e => e instanceof M.YamlError && e.line === line && !!(e.m.es && e.m.en), JSON.stringify(t));
  }
});
test('los planes del laboratorio pasan el revisor sin errores ni avisos', () => {
  for (const f of readdirSync(ROOT + 'lab/zap/plans').filter(x => x.endsWith('.yaml'))) {
    const t = rd('lab/zap/plans/' + f); assert.deepEqual([...lv(t, 'error'), ...lv(t, 'warn')], [], f);
  }
});
test('el revisor caza lo que ZAP no perdona y lo que ZAP calla', () => {
  const base = rd('lab/zap/plans/dvwa-inyeccion.yaml');
  assert.match(lv(base.replace('type: activeScan', 'type: activScan'), 'error')[0].es, /activScan.*activeScan/);
  assert.match(lv(base.replace(/(type: activeScan[\s\S]*?context: )dvwa/, '$1dvva'), 'error')[0].es, /dvva/);
  const pre = lintPlan(drill('s11-2').pre).items.filter(x => x.lv === 'error' || x.lv === 'warn');
  assert.ok(pre.length, 'informe antes de escanear');
  for (const t of ['', 'hola', '[]', 'env: 1\njobs: 2', 'null', '- a\n- b', 'a: &x 1\nb: *x']) assert.doesNotThrow(() => lintPlan(t), t);
});

/* ---------- triaje ---------- */
test('el informe de ejemplo se lee entero: 26 alertas, con su riesgo y su prueba WSTG', () => {
  const t = M.readZapReport(demo(), 'x.json');
  assert.equal(t.alerts.length, 26); assert.deepEqual([3, 2, 1, 0].map(r => t.alerts.filter(a => a.risk === r).length), [2, 8, 10, 6]);
  const sq = t.alerts.find(a => a.id === 40018), x = t.alerts.find(a => a.id === 40012);
  assert.equal(M.ruleOf(sq).w, 'INPV-05'); assert.equal(M.ruleOf(x).w, 'INPV-01');
  assert.match(M.curlFor(sq), /^curl .*-b cookies\.txt.*localhost:4280/, 'la dirección interna pasa a la que publica el gateway');
  assert.deepEqual(M.cleanTriage(JSON.parse(JSON.stringify({ ...t, demo: false, vd: {} }))), { ...t, demo: false, vd: {} }, 'guardar y volver a leer no cambia nada');
});
test('todas las reglas y CWE apuntan a pruebas WSTG que existen y a familias con explicación', () => {
  for (const [id, r] of Object.entries(M.RULES)) { assert.ok(M.FAM[r.fam], `${id}: ${r.fam}`); if (r.w) assert.ok(M.wstgOf(r.w), `${id}: ${r.w}`); }
  for (const w of Object.values(M.CWE_W)) assert.ok(M.wstgOf(w), w);
  for (const [k, w] of Object.entries(M.WSTG_X)) { assert.ok(!M.WSTG_T[k], `${k} repetida`); assert.match(w.u, /^https:\/\/wstg\.owasp\.org\/v4\.2\//); }
});
test('informes ajenos, vacíos u hostiles: se rechazan o se limpian, sin excepciones', () => {
  for (const j of [null, [], 1, 'x', {}, { site: 'x' }, { '@programName': 'Burp', site: [] }]) assert.equal(M.readZapReport(j).err, 'shape', JSON.stringify(j));
  assert.equal(M.readZapReport({ '@programName': 'ZAP', site: [{ alerts: [] }] }).err, 'empty');
  const t = M.readZapReport({ '@programName': 'ZAP', site: [{ '@name': 'http://x', alerts: [null, { alert: 'A\u202e|b', riskcode: '99', confidence: {}, pluginid: '__proto__', instances: [{ uri: 'javascript:alert(1)', method: 'GET;rm -rf /', evidence: 'x'.repeat(9999) }] }] }] });
  assert.equal(t.alerts.length, 1); assert.equal(t.alerts[0].risk, 0); assert.doesNotMatch(t.alerts[0].name, /\u202e/);
  assert.ok(t.alerts[0].inst[0].evidence.length <= 2000); assert.equal(M.curlFor(t.alerts[0]), '', 'sin comando para lo que no es http');
  assert.equal(({}).polluted, undefined);
  for (const j of [null, 1, {}, { alerts: 'x' }, { alerts: [{}], vd: { __proto__: 1 } }]) assert.doesNotThrow(() => M.cleanTriage(j));
});
test('el curl generado escapa las comillas: el informe no puede colar una orden', () => {
  const a = { id: 40018, name: 'x', risk: 3, conf: 2, cwe: 89, count: 1, inst: [{ uri: "http://dvwa/?id=1';touch /tmp/pwn;'", method: 'GET', param: 'id', attack: "'", evidence: "a'$(id)`id`" }] };
  const p = M.shSplit(M.curlFor(a)).a; assert.ok(p.includes("http://localhost:4280/?id=1';touch /tmp/pwn;'"), 'la URL sigue siendo un solo argumento'); assert.equal(p.filter(x => typeof x === 'object').length, 1, 'solo la tubería a grep');
});
test('el Markdown solo afirma lo que se ha revisado y escapa lo que viene del informe', () => {
  const t = { ...M.readZapReport(demo(), 'x.json'), demo: false, vd: {} };
  assert.match(M.triageMd(t), /Quedan 26 alertas sin revisar/); assert.match(M.triageMd(t), /Autor \| _pendiente_/);
  const [a, b] = t.alerts; t.vd[a.key] = { v: 'ok', n: 'Sale <script> tal cual' }; t.vd[b.key] = { v: 'fp', n: '' };
  const md = M.triageMd(t, { author: 'Ana | *x*', date: '1' });
  assert.match(md, /1 confirmadas · 1 falsos positivos/); assert.match(md, /Ana \\\| \\\*x\\\*/); assert.match(md, /> Sale &lt;script> tal cual/);
  assert.match(md, /## Falsos positivos[\s\S]*_pendiente_/, 'un descarte sin motivo queda pendiente');
  M.setLang('en'); const en = M.triageMd(t); M.setLang('es'); assert.match(en, /24 alerts are not reviewed/); assert.doesNotMatch(en, /Hallazgos|Riesgo|pendiente/);
});

/* ---------- ejercicios ---------- */
test('48 ejercicios, cuatro por sesión, con todos los textos en ES y EN', () => {
  const bi = o => o && o.es?.trim() && o.en?.trim() && o.es !== undefined;
  assert.equal(DRILLS.length, 48); assert.equal(new Set(DRILLS.map(d => d.id)).size, 48);
  for (const s of M.SESSIONS) assert.equal(M.drillsOf(s.id).length, 4, s.id);
  for (const d of DRILLS) {
    for (const k of ['t', 'q', 'why']) assert.ok(bi(d[k]), `${d.id}.${k}`);
    if (d.k === 'pick') { assert.equal(d.opts.length, 4, d.id); d.opts.forEach(([l, m], i) => { assert.ok(bi(l), `${d.id} opción ${i}`); assert.ok(i === d.sol ? m === null : bi(m), `${d.id} opción ${i}: explica por qué no`); }); }
    else assert.ok(bi(d.hint), `${d.id}.hint`);
  }
});
test('cada solución se da por buena y el punto de partida, el vacío y el ruido no', () => {
  for (const d of DRILLS) {
    assert.ok(checkDrill(d, d.sol).ok, `${d.id}: ${checkDrill(d, d.sol).m?.es}`);
    for (const v of ['', '   ', undefined, 'asdf', '((((', "'", '{"a":', '- : -', 'x'.repeat(5000), '| | |', 'curl', '\u0000', ...(d.pre ? [d.pre] : [])]) {
      const r = checkDrill(d, v); assert.equal(r.ok, false, `${d.id} acepta ${JSON.stringify(v)?.slice(0, 30)}`); assert.ok(r.m.es && r.m.en, `${d.id}: mensaje en los dos idiomas`);
    }
  }
});
test('hay más de una forma buena de escribirlo', () => {
  passes('s01-1', 'bash lab/lab.sh up juice', 'lab/lab.sh up juice'); passes('s01-2', "ss -tln | grep ':3000'", 'sudo ss -tlnp | grep 3000', "ss -ltn 'sport = :3000'");
  passes('s01-4', 'curl --head --silent localhost:3000', 'curl -s -I http://localhost:3000'); passes('s02-1', 'curl --proxy localhost:8080 http://localhost:3000', 'curl http://localhost:3000/ -x127.0.0.1:8080');
  passes('s03-1', 'http://localhost:3000(/.*|)', '\\Qhttp://localhost:3000\\E(/.*)?'); passes('s03-2', 'email password q'); passes('s04-2', '\\Qhttp://localhost:4280/logout.php\\E.*');
  passes('s04-3', 'jobs:\n  - type: spider\n    parameters: {context: juice-shop, maxDuration: 2}'); passes('s05-1', "curl -s -D - -o /dev/null localhost:4280/login.php | grep -i '^set-cookie'");
  passes('s05-4', 'set-cookie: PHPSESSID=abc123; path=/; httponly; secure; samesite=strict'); passes('s06-4', "curl -b cookies.txt 'http://localhost:4280/vulnerabilities/sqli/?id=1%27%20OR%20%271%27%3D%271&Submit=Submit'");
  passes('s07-1', 'logout\\.php'); passes('s08-4', `curl --json '{"password":"secreta","email":"ana@lab.test"}' localhost:3000/rest/user/login`); passes('s09-2', '2.000');
  passes('s10-2', 'SESS-02', 'wstg-sess-02'); passes('s10-3', `jq -r '.site[].alerts[]|select(.riskcode=="3")|.name' lab/reports/dvwa-inyeccion.json`); passes('s11-3', 'docker run -v $(pwd):/zap/wrk ghcr.io/zaproxy/zaproxy:stable zap-baseline.py -r informe.html -t https://www.example.com'); passes('s11-4', 'avisos');
});
test('los errores típicos reciben una explicación que ayuda', () => {
  says('s02-2', 'curl -k -x http://localhost:8080 https://tienda.lab/', /cualquier certificado/); says('s02-1', 'curl http://localhost:3000/', /no pasa por ZAP/); says('s02-1', 'curl --proxy=localhost:8080 http://localhost:3000/', /un espacio, no un igual/);
  says('s03-1', 'http://localhost:3000.*', /30001/); says('s03-4', 'ProductId', /no de quién/); says('s04-2', 'http://localhost:4280/logout.php.*', /logoutXphp/); says('s04-3', '- type: spider\n  context: juice-shop', /dentro de «parameters»/);
  says('s04-4', '- type: spiderClient\n  parameters:\n    browserID: firefox-headless', /browserId/); says('s06-3', '- type: activeScan\n  parameters:\n    context: dvwa\n    user: admin\n    maxRuleDurationInMins: 5', /cada regla/);
  says('s06-4', 'curl -b cookies.txt http://localhost:4280/vulnerabilities/sqli/?id=1&Submit=Submit', /fuera de comillas/); says('s08-4', `curl -d "{"email":"ana@lab.test"}" http://localhost:3000/rest/user/login`, /no es JSON válido/);
  says('s08-2', 'GET /rest/basket/1 HTTP/1.1\nHost: localhost:3000\nAuthorization: Bearer otro', /quién eres/); says('s10-3', `jq -r '.site[].alerts[] | select(.riskcode == 3) | .alert' lab/reports/dvwa-inyeccion.json`, /es un texto/);
  says('s11-1', drill('s11-1').pre.replace('context: juiceshop', 'context: juice-shop'), /pasiveScan-wait/); says('s12-4', 'zap.sh -autorun plan.yaml', /se queda abierto/); says('s01-4', 'curl “http://localhost:3000”', /comillas tipográficas/);
});
