/* ZAP Lab · triaje de informes de ZAP. Lógica pura (sin DOM): lee el JSON de «traditional-json», lo limpia, relaciona cada
   alerta con su prueba de la WSTG v4.2, prepara el curl para comprobarla a mano y escribe los hallazgos en Markdown.
   Todo lo que viene del informe es texto ajeno: aquí se le quitan las etiquetas y la interfaz lo escapa al pintarlo. */
const RISKS = [["info", L("Informativa", "Informational")], ["low", L("Baja", "Low")], ["med", L("Media", "Medium")], ["high", L("Alta", "High")]];
const CONFS = [L("Falso positivo", "False positive"), L("Baja", "Low"), L("Media", "Medium"), L("Alta", "High"), L("Confirmada", "Confirmed")];
const VERDICTS = [["ok", L("Confirmada", "Confirmed")], ["fp", L("Falso positivo", "False positive")], ["no", L("No aplica o ruido", "Not applicable or noise")]];

/* Pruebas de la WSTG v4.2 que hacen falta aquí y no están en el curso (nombres e identificadores: checklist.json de OWASP/wstg, etiqueta v4.2). */
const WSTG_X = {
  "INFO-05": { u: W42 + "01-Information_Gathering/05-Review_Webpage_Content_for_Information_Leakage/", n: L("Fugas de información en el contenido", "Webpage content for information leakage") },
  "CONF-02": { u: W42 + "02-Configuration_and_Deployment_Management_Testing/02-Test_Application_Platform_Configuration/", n: L("Configuración de la plataforma", "Application platform configuration") },
  "CONF-04": { u: W42 + "02-Configuration_and_Deployment_Management_Testing/04-Review_Old_Backup_and_Unreferenced_Files_for_Sensitive_Information/", n: L("Copias y ficheros olvidados", "Old backup and unreferenced files") },
  "ATHN-01": { u: W42 + "04-Authentication_Testing/01-Testing_for_Credentials_Transported_over_an_Encrypted_Channel/", n: L("Credenciales por un canal cifrado", "Credentials over an encrypted channel") },
  "ATHN-06": { u: W42 + "04-Authentication_Testing/06-Testing_for_Browser_Cache_Weaknesses/", n: L("Caché del navegador", "Browser cache weaknesses") },
  "ATHZ-01": { u: W42 + "05-Authorization_Testing/01-Testing_Directory_Traversal_File_Include/", n: L("Recorrido de directorios e inclusión de ficheros", "Directory traversal and file include") },
  "SESS-04": { u: W42 + "06-Session_Management_Testing/04-Testing_for_Exposed_Session_Variables/", n: L("Variables de sesión expuestas", "Exposed session variables") },
  "SESS-05": { u: W42 + "06-Session_Management_Testing/05-Testing_for_Cross_Site_Request_Forgery/", n: L("Falsificación de peticiones (CSRF)", "Cross-site request forgery") },
  "INPV-07": { u: W42 + "07-Input_Validation_Testing/07-Testing_for_XML_Injection/", n: L("Inyección XML", "XML injection") },
  "INPV-08": { u: W42 + "07-Input_Validation_Testing/08-Testing_for_SSI_Injection/", n: L("Inyección SSI", "SSI injection") },
  "INPV-09": { u: W42 + "07-Input_Validation_Testing/09-Testing_for_XPath_Injection/", n: L("Inyección XPath", "XPath injection") },
  "INPV-11": { u: W42 + "07-Input_Validation_Testing/11-Testing_for_Code_Injection/", n: L("Inyección de código", "Code injection") },
  "INPV-12": { u: W42 + "07-Input_Validation_Testing/12-Testing_for_Command_Injection/", n: L("Inyección de comandos", "Command injection") },
  "INPV-15": { u: W42 + "07-Input_Validation_Testing/15-Testing_for_HTTP_Splitting_Smuggling/", n: L("División de respuestas HTTP", "HTTP splitting and smuggling") },
  "INPV-18": { u: W42 + "07-Input_Validation_Testing/18-Testing_for_Server-side_Template_Injection/", n: L("Inyección en plantillas del servidor", "Server-side template injection") },
  "ERRH-01": { u: W42 + "08-Testing_for_Error_Handling/01-Testing_For_Improper_Error_Handling/", n: L("Manejo de errores", "Improper error handling") },
  "CRYP-03": { u: W42 + "09-Testing_for_Weak_Cryptography/03-Testing_for_Sensitive_Information_Sent_via_Unencrypted_Channels/", n: L("Datos sensibles sin cifrar", "Sensitive information over unencrypted channels") },
  "CLNT-01": { u: W42 + "11-Client-side_Testing/01-Testing_for_DOM-based_Cross_Site_Scripting/", n: L("XSS basado en DOM", "DOM-based XSS") },
  "CLNT-04": { u: W42 + "11-Client-side_Testing/04-Testing_for_Client-side_URL_Redirect/", n: L("Redirecciones", "URL redirect") },
  "CLNT-07": { u: W42 + "11-Client-side_Testing/07-Testing_Cross_Origin_Resource_Sharing/", n: L("CORS", "Cross-origin resource sharing") },
  "CLNT-09": { u: W42 + "11-Client-side_Testing/09-Testing_for_Clickjacking/", n: L("Clickjacking", "Clickjacking") },
};
const wstgOf = id => WSTG_T[id] || WSTG_X[id];

/* Cómo se comprueba cada familia y cuándo suele ser ruido. */
const FAM = {
  inj: { how: L("Repite la petición con el ataque y otra vez con un valor normal. Es real si la respuesta cambia por lo que tú mandas: un error de la base de datos, más filas, tu etiqueta sin escapar.", "Repeat the request with the attack and again with a normal value. It is real if the response changes because of what you send: a database error, more rows, your tag unescaped."), fp: L("El mismo error o el mismo texto sale también con un valor normal.", "The same error or text also shows up with a normal value.") },
  time: { how: L("ZAP lo dedujo por el tiempo. Mide tres veces con el retardo y tres sin él, y cambia los segundos: si la espera sigue a tu número, es real.", "ZAP inferred it from timing. Measure three times with the delay and three without, and change the seconds: if the wait follows your number, it is real."), fp: L("El servidor va lento también sin el ataque.", "The server is just as slow without the attack.") },
  hdr: { how: L("Pide solo las cabeceras y mira si falta de verdad. Después decide si importa en esa página: no pesa igual en un login que en una imagen.", "Request only the headers and check it is really missing. Then decide whether it matters on that page: a login is not the same as an image."), fp: L("La respuesta es una redirección, un error o un recurso estático donde la cabecera no protege nada.", "The response is a redirect, an error or a static asset where the header protects nothing.") },
  cookie: { how: L("Mira el Set-Cookie completo y pregúntate qué cookie es. En la de sesión importa; en la del idioma, casi nunca.", "Look at the full Set-Cookie and ask what the cookie is for. On the session one it matters; on the language one, hardly ever."), fp: L("La cookie no guarda la sesión ni nada sensible, o JavaScript necesita leerla.", "The cookie holds neither the session nor anything sensitive, or JavaScript needs to read it.") },
  leak: { how: L("Abre la página y busca el texto de la evidencia. Lee lo que lo rodea: ¿es un dato real o alguien explicando un error?", "Open the page and search for the evidence. Read around it: is it real data or somebody explaining an error?"), fp: L("El texto forma parte de la documentación, de un ejemplo o de un número que solo parece una fecha.", "The text is part of the docs, an example or a number that only looks like a date.") },
  csrf: { how: L("Mira qué hace el formulario. Si cambia algo (contraseña, correo, pago), envíalo desde otra página sin el token y comprueba si se acepta.", "See what the form does. If it changes something (password, email, payment), submit it from another page without the token and check whether it is accepted."), fp: L("Es un buscador o un formulario que no cambia nada, o el token tiene un nombre que ZAP no conoce.", "It is a search or a form that changes nothing, or the token has a name ZAP does not know.") },
  js: { how: L("Mira de dónde sale el script y si alguien de fuera puede cambiarlo.", "See where the script comes from and whether an outsider can change it."), fp: L("El origen es tuyo o el fichero cambia tanto que un hash fijo no es viable.", "The origin is yours, or the file changes so often that a fixed hash is not viable.") },
  info: { how: L("Es una pista para seguir explorando, no un fallo. Anótala si te ayuda.", "It is a lead to keep exploring, not a flaw. Note it if it helps."), fp: L("Por sí sola no va al informe.", "On its own it does not go in the report.") },
};
/* Regla de ZAP → familia, prueba WSTG v4.2 y cabecera que hay que mirar. Sin prueba propia en la v4.2, se dice. */
const RULES = (() => {
  const R = {}, add = (ids, fam, w, h) => ids.forEach(i => { R[i] = { fam, w, h }; });
  add([40018, 40024, 90018, 90039], "inj", "INPV-05"); add([40019, 40020, 40021, 40022], "time", "INPV-05");
  add([40012], "inj", "INPV-01"); add([40014, 40016, 40017], "inj", "INPV-02"); add([40026], "inj", "CLNT-01");
  add([90020], "inj", "INPV-12"); add([90037], "time", "INPV-12"); add([90019], "inj", "INPV-11"); add([90035, 90036], "inj", "INPV-18");
  add([90021], "inj", "INPV-09"); add([90023, 40044], "inj", "INPV-07"); add([40009], "inj", "INPV-08"); add([40003], "inj", "INPV-15"); add([6, 7], "inj", "ATHZ-01"); add([20019, 10028], "inj", "CLNT-04"); add([40013], "cookie", "SESS-03");
  add([10010, 10011, 10054, 90033], "cookie", "SESS-02", "set-cookie");
  add([10035], "hdr", "CONF-07", "strict-transport-security"); add([10038, 10055], "hdr", null, "content-security-policy"); add([10020], "hdr", "CLNT-09", "x-frame-options"); add([10021], "hdr", null, "x-content-type-options"); add([10063], "hdr", null, "permissions-policy"); add([90005, 90004], "hdr", null); add([10098, 40040], "hdr", "CLNT-07", "access-control-allow-origin"); add([10015, 10049, 10050], "hdr", "ATHN-06", "cache-control"); add([10019], "hdr", null, "content-type");
  add([10036], "leak", "INFO-02", "server"); add([10037], "leak", "INFO-08", "x-powered-by"); add([10061], "leak", "INFO-08", "x-aspnet-version"); add([10009], "leak", "INFO-02");
  add([90022, 10023, 10056], "leak", "ERRH-01"); add([2, 10027, 10096, 10094, 10097, 10062], "leak", "INFO-05"); add([0], "leak", "CONF-02"); add([10095, 40034, 40035, 41, 42, 43, 10099, 40042], "leak", "CONF-04"); add([10024, 10025], "leak", null); add([3], "leak", "SESS-04");
  add([10040, 10041, 10042], "leak", "CRYP-03"); add([10105], "leak", "ATHN-01");
  add([10202, 20012], "csrf", "SESS-05"); add([90003, 10017, 10003], "js", null); add([10031], "inj", "INPV-01"); add([10109, 10111, 10112, 10113, 10104], "info", null);
  return R;
})();
const CWE_W = { 79: "INPV-01", 89: "INPV-05", 78: "INPV-12", 22: "ATHZ-01", 98: "ATHZ-01", 352: "SESS-05", 601: "CLNT-04", 611: "INPV-07", 614: "SESS-02", 1004: "SESS-02", 1275: "SESS-02", 1336: "INPV-18" };
function ruleOf(a) { const r = Object.hasOwn(RULES, a.id) ? RULES[a.id] : null; if (r) return r; return { fam: a.risk >= 2 ? "inj" : "info", w: CWE_W[a.cwe] || null }; }

/* ---------- leer el informe ---------- */
const TRI_MAX = { alerts: 400, inst: 10, txt: 2000 };
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", "#39": "'", "#x27": "'", nbsp: " " };
const cut = (s, n = TRI_MAX.txt) => (typeof s === "string" || typeof s === "number" ? String(s) : "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, "").slice(0, n);
const plain = s => cut(cut(s, 20000).replace(/<\/p>\s*<p>|<br\s*\/?>/gi, "\n").replace(/<\/?p>/gi, "").replace(/&(amp|lt|gt|quot|apos|nbsp|#39|#x27);/g, (_, e) => ENT[e]).trim(), 3000);
const int = (v, lo, hi, d) => { const n = parseInt(v, 10); return Number.isInteger(n) && n >= lo && n <= hi ? n : d; };
/** Informe de ZAP (objeto ya leído) → { v, file, gen, ver, sites, alerts } o { err: "…" } con el motivo. */
function readZapReport(j, file = "") {
  if (!j || typeof j !== "object" || Array.isArray(j)) return { err: "shape" };
  const sites = Array.isArray(j.site) ? j.site : j.site && typeof j.site === "object" ? [j.site] : null;
  if (!sites || !/zap/i.test(String(j["@programName"] || "ZAP"))) return { err: "shape" };
  const by = new Map(); let total = 0;
  for (const s of sites) for (const a of Array.isArray(s?.alerts) ? s.alerts : []) {
    if (!a || typeof a !== "object") continue; total++;
    const name = cut(a.alert || a.name, 200).trim(); if (!name) continue;
    const ref = cut(a.alertRef || a.pluginid, 20), key = `${cut(s["@name"], 200)}|${ref}|${name}`;
    if (by.has(key) || by.size >= TRI_MAX.alerts) continue;
    const raw = Array.isArray(a.instances) ? a.instances : [];
    by.set(key, { key, id: int(a.pluginid, 0, 9999999, -1), name, risk: int(a.riskcode, 0, 3, 0), conf: int(a.confidence, 0, 4, 1), cwe: int(a.cweid, 1, 99999, 0), count: int(a.count, 0, 1e9, raw.length), site: cut(s["@name"], 200),
      desc: plain(a.desc), sol: plain(a.solution), ref: plain(a.reference).split(/\s+/).filter(u => /^https?:\/\//.test(u)).slice(0, 6),
      inst: raw.filter(i => i && typeof i === "object").slice(0, TRI_MAX.inst).map(i => ({ uri: cut(i.uri), method: /^[A-Z]{1,12}$/.test(i.method) ? i.method : "GET", param: cut(i.param, 300), attack: cut(i.attack, 800), evidence: cut(i.evidence, 800), other: cut(i.otherinfo, 600) })) });
  }
  if (!total) return { err: "empty" };
  return { v: 1, file: cut(file, 120), gen: cut(j["@generated"], 60), ver: cut(j["@version"], 20), sites: [...new Set(sites.map(s => cut(s?.["@name"], 200)).filter(Boolean))].slice(0, 20), alerts: [...by.values()].sort((a, b) => b.risk - a.risk || b.conf - a.conf || a.name.localeCompare(b.name)), vd: {} };
}
/** Lo guardado (o importado) vuelve a pasar por el mismo filtro: solo quedan los campos y los tipos esperados. */
function cleanTriage(t) {
  if (!t || typeof t !== "object" || !Array.isArray(t.alerts)) return null;
  const alerts = t.alerts.filter(a => a && typeof a === "object" && typeof a.key === "string" && a.name).slice(0, TRI_MAX.alerts).map(a => ({ key: cut(a.key, 440), id: int(a.id, 0, 9999999, -1), name: cut(a.name, 200), risk: int(a.risk, 0, 3, 0), conf: int(a.conf, 0, 4, 1), cwe: int(a.cwe, 0, 99999, 0), count: int(a.count, 0, 1e9, 0), site: cut(a.site, 200), desc: cut(a.desc, 3000), sol: cut(a.sol, 3000), ref: (Array.isArray(a.ref) ? a.ref : []).filter(u => typeof u === "string" && /^https?:\/\//.test(u)).slice(0, 6).map(u => cut(u, 400)),
    inst: (Array.isArray(a.inst) ? a.inst : []).filter(i => i && typeof i === "object").slice(0, TRI_MAX.inst).map(i => ({ uri: cut(i.uri), method: /^[A-Z]{1,12}$/.test(i.method) ? i.method : "GET", param: cut(i.param, 300), attack: cut(i.attack, 800), evidence: cut(i.evidence, 800), other: cut(i.other, 600) })) }));
  if (!alerts.length) return null;
  const vd = {}; for (const a of alerts) { const x = t.vd && Object.hasOwn(t.vd, a.key) ? t.vd[a.key] : null; if (!x || typeof x !== "object") continue; const v = VERDICTS.some(q => q[0] === x.v) ? x.v : "", n = cut(x.n, 4000); if (v || n) vd[a.key] = { v, n }; }
  return { v: 1, file: cut(t.file, 120), gen: cut(t.gen, 60), ver: cut(t.ver, 20), demo: t.demo === true, sites: (Array.isArray(t.sites) ? t.sites : []).filter(s => typeof s === "string").slice(0, 20).map(s => cut(s, 200)), alerts, vd };
}

/* ---------- comprobar a mano ---------- */
const shq = s => (/^[\w@%+=:,./-]+$/.test(s) ? s : `'${String(s).replace(/'/g, `'\\''`)}'`);
/* Dentro de la red del laboratorio las apps se llaman por su servicio; desde tu equipo, por el puerto que publica el gateway. */
const LAB_MAP = [[/^http:\/\/dvwa(?::80)?(?=[/?#]|$)/, "http://localhost:4280"], [/^http:\/\/juice-shop:3000(?=[/?#]|$)/, "http://localhost:3000"], [/^http:\/\/webgoat:8081(?=[/?#]|$)/, "http://localhost:8081"]];
const toLocal = u => LAB_MAP.reduce((a, [re, to]) => a.replace(re, to), u);
function curlFor(a) {
  const i = a.inst[0]; if (!i || !/^https?:\/\//.test(i.uri)) return "";
  const r = ruleOf(a), url = toLocal(i.uri), dvwa = /^http:\/\/dvwa(?=[:/]|$)/.test(i.uri) && !/\/login\.php/.test(i.uri), ck = dvwa ? " -b cookies.txt" : "";
  if (r.h) return `curl -s -o /dev/null -D -${ck} ${shq(url)} | grep -i ${shq("^" + r.h)}`;
  if (r.fam === "hdr") return `curl -s -o /dev/null -D -${ck} ${shq(url)}`;
  const g = i.evidence.split("\n")[0].slice(0, 80);
  if (i.method !== "GET" && i.param && i.attack) return `curl -s -X ${i.method}${ck} --data-urlencode ${shq(`${i.param}=${i.attack}`)} ${shq(url)}${g ? ` | grep -F -- ${shq(g)}` : ""}`;
  if (r.fam === "time") return `curl -s -o /dev/null -w '%{time_total}\\n'${ck} ${shq(url)}`;
  return `curl -s${i.method !== "GET" ? ` -X ${i.method}` : ""}${ck} ${shq(url)}${g ? ` | grep -n -F -- ${shq(g)}` : ""}`;
}
const needsCookie = a => / -b cookies\.txt/.test(curlFor(a));

/* ---------- informe en Markdown ---------- */
const mdLine = s => String(s).replace(/\s*\n\s*/g, " ").replace(/([\\`*_[\]<>#|~])/g, "\\$1").trim();
const mdFence = (s, lang = "text") => { const n = Math.max(3, ...[...String(s).matchAll(/`+/g)].map(m => m[0].length + 1)), f = "`".repeat(n); return `${f}${lang}\n${s}\n${f}`; };
function triageMd(t, { author = "", date = "" } = {}) {
  const of = v => t.alerts.filter(a => (t.vd[a.key]?.v || "") === v), ok = of("ok"), fp = of("fp"), no = of("no"), left = of(""), o = [], p = (...x) => o.push(...x), rk = a => T(RISKS[a.risk][1]);
  const pend = tx("_pendiente_", "_pending_"), w = a => { const id = ruleOf(a).w; return id ? `[WSTG-${id}](${wstgOf(id).u})` : tx("sin prueba propia en la v4.2", "no test of its own in v4.2"); };
  p(`# ${tx("Hallazgos del escaneo con ZAP", "ZAP scan findings")}`, "");
  p(`| ${tx("Dato", "Field")} | ${tx("Valor", "Value")} |`, "|---|---|", `| ${tx("Objetivo", "Target")} | ${t.sites.map(mdLine).join(", ") || pend} |`, `| ${tx("Autor", "Author")} | ${mdLine(author) || pend} |`, `| ${tx("Fecha del informe", "Report date")} | ${date || pend} |`, `| ${tx("Escaneo", "Scan")} | ZAP ${mdLine(t.ver)} · ${mdLine(t.gen) || pend} |`, `| ${tx("Alertas de ZAP", "ZAP alerts")} | ${t.alerts.length} · ${ok.length} ${tx("confirmadas", "confirmed")} · ${fp.length} ${tx("falsos positivos", "false positives")} · ${no.length} ${tx("sin relevancia", "not relevant")} · ${left.length} ${tx("sin revisar", "not reviewed")} |`, "");
  if (t.demo) p(`> ${tx("Datos del informe de ejemplo de ZAP Lab (DVWA en local).", "Data from ZAP Lab's example report (local DVWA).")}`, "");
  if (left.length) p(`> ⚠️ ${tx(`Quedan ${left.length} alertas sin revisar: este documento no está terminado.`, `${left.length} alerts are not reviewed yet: this document is not finished.`)}`, "");
  p(`## ${tx("Resumen", "Summary")}`, "");
  if (ok.length) p(`| # | ${tx("Hallazgo", "Finding")} | ${tx("Riesgo según ZAP", "Risk per ZAP")} | CWE | WSTG v4.2 |`, "|:-:|---|---|---|---|", ...ok.map((a, i) => `| ${i + 1} | ${mdLine(a.name)} | ${rk(a)} | ${a.cwe ? "CWE-" + a.cwe : "—"} | ${w(a)} |`), "");
  else p(tx("Ninguna alerta confirmada todavía.", "No confirmed alert yet."), "");
  if (ok.length) p(`## ${tx("Hallazgos", "Findings")}`, "");
  ok.forEach((a, i) => {
    const x = a.inst[0], c = curlFor(a), n = t.vd[a.key]?.n || "";
    p(`### ${i + 1}. ${mdLine(a.name)}`, "", `- **${tx("Riesgo según ZAP", "Risk per ZAP")}:** ${rk(a)} (${tx("confianza", "confidence")}: ${T(CONFS[a.conf]).toLowerCase()})`, `- **${tx("Prueba", "Test")}:** ${w(a)}${a.cwe ? ` · [CWE-${a.cwe}](https://cwe.mitre.org/data/definitions/${a.cwe}.html)` : ""}`, `- **${tx("Apariciones", "Occurrences")}:** ${a.count}`, "");
    if (x) { p(`**${tx("Dónde", "Where")}**`, "", mdFence(`${x.method} ${x.uri}${x.param ? `\n${tx("parámetro", "parameter")}: ${x.param}` : ""}${x.attack ? `\n${tx("ataque", "attack")}: ${x.attack}` : ""}`), ""); if (x.evidence) p(`**${tx("Evidencia que recogió ZAP", "Evidence captured by ZAP")}**`, "", mdFence(x.evidence), ""); }
    if (c) p(`**${tx("Cómo reproducirlo", "How to reproduce it")}**`, "", mdFence(c, "bash"), "");
    p(`**${tx("Comprobación e impacto", "Verification and impact")}**`, "", n ? n.split("\n").map(l => "> " + l.replace(/</g, "&lt;")).join("\n") : pend, "");
    if (a.sol) p(`**${tx("Mitigación (texto de ZAP, en inglés)", "Mitigation (ZAP's text)")}**`, "", ...a.sol.split("\n").filter(l => l.trim()).map(l => "> " + mdLine(l) + "  "), "");
  });
  const table = (title, list) => { if (list.length) p(`## ${title}`, "", `| ${tx("Alerta", "Alert")} | ${tx("Riesgo según ZAP", "Risk per ZAP")} | ${tx("Motivo", "Reason")} |`, "|---|---|---|", ...list.map(a => `| ${mdLine(a.name)} | ${rk(a)} | ${mdLine(t.vd[a.key]?.n || "") || pend} |`), ""); };
  table(tx("Falsos positivos", "False positives"), fp); table(tx("Descartadas: no aplican o son ruido", "Dismissed: not applicable or noise"), no);
  if (left.length) p(`## ${tx("Sin revisar", "Not reviewed")}`, "", ...left.map(a => `- [ ] ${mdLine(a.name)} (${rk(a).toLowerCase()})`), "");
  return o.join("\n").trimEnd() + "\n";
}
