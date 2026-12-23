/* ZAP Lab · revisor de planes del Automation Framework. Lógica pura (sin DOM): un lector del YAML que usan los planes
   (mapas, listas, textos con y sin comillas, bloques | y >, y las formas [a, b] y {a: b}) y las reglas que los revisan.
   No sustituye a «zap.sh -autocheck»: avisa además de lo que ZAP acepta sin quejarse y luego no hace nada. */
class YamlError extends Error { constructor(line, es, en) { super(es); this.line = line; this.m = { es, en }; } }

/* Cada nodo recuerda su línea: { t: "map", e: [{ k, l, v }] } · { t: "seq", i: [nodo] } · { t: "s", v, q } */
function yamlParse(src) {
  const raw = String(src).replace(/\r\n?/g, "\n").split("\n"), L = [];
  const strip = s => {                                        // quita el comentario sin tocar los # de dentro de unas comillas
    let q = ""; for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (q === '"' && c === "\\") i++; else if (c === q) q = ""; } else if ((c === '"' || c === "'") && (i === 0 || /[\s[{,:]/.test(s[i - 1]))) q = c; else if (c === "#" && (i === 0 || /\s/.test(s[i - 1]))) return s.slice(0, i); } return s;
  };
  raw.forEach((r, n) => {
    if (/^\s*\t/.test(r)) throw new YamlError(n + 1, "Hay un tabulador en el sangrado: YAML solo admite espacios.", "There is a tab in the indentation: YAML only allows spaces.");
    const s = strip(r).replace(/\s+$/, ""); if (!s.trim() || /^---(\s|$)/.test(s)) return;
    L.push({ ind: s.length - s.trimStart().length, txt: s.trim(), n: n + 1 });
  });
  let p = 0;
  const KEY = /^("(?:[^"\\]|\\.)*"|'(?:[^']|'')*'|[^\s"'#[\]{},&*!|>%@`-][^#]*?|-[^\s#][^#]*?)\s*:(?:\s+([\s\S]*))?$/;
  const unq = (s, l) => {
    if (s[0] === '"') {
      const bad = [...s.matchAll(/\\(.)/g)].map(m => ["", m[0]]).find(m => !/[0abtnvfre "/\\N_LPxuU]/.test(m[1][1]));
      if (bad) throw new YamlError(l, `Entre comillas dobles, «${bad[1]}» no es un escape de YAML: usa comillas simples o dobla la barra (\\${bad[1]}).`, `Inside double quotes, «${bad[1]}» is not a YAML escape: use single quotes or double the backslash (\\${bad[1]}).`);
      if (!/^"(?:[^"\\]|\\.)*"$/.test(s)) throw new YamlError(l, "Las comillas dobles no se cierran.", "The double quotes are not closed.");
      return s.slice(1, -1).replace(/\\(x[\da-f]{2}|u[\da-f]{4}|.)/gi, (_, c) => ({ n: "\n", t: "\t", r: "\r", 0: "\0" }[c] ?? (/^[xu]./.test(c) ? String.fromCharCode(parseInt(c.slice(1), 16)) : c)));
    }
    if (s[0] === "'") { if (s.length < 2 || !/^'(?:[^']|'')*'$/.test(s)) throw new YamlError(l, "Las comillas simples no se cierran.", "The single quotes are not closed."); return s.slice(1, -1).replace(/''/g, "'"); }
    return s;
  };
  const scalar = (s, l) => {
    if (/^[&*!]/.test(s)) throw new YamlError(l, "Este revisor no entiende anclas, alias ni etiquetas de YAML (&, *, !). Un texto que empiece así va entre comillas.", "This checker does not support YAML anchors, aliases or tags (&, *, !). Text starting like that needs quotes.");
    const q = s[0] === '"' || s[0] === "'"; return { t: "s", v: unq(s, l), q, l };
  };
  const flow = (s, l) => {
    let i = 0; const ws = () => { while (/\s/.test(s[i] || "")) i++; };
    const bad = () => new YamlError(l, "La lista [ ] o el mapa { } no está bien cerrado.", "The [ ] list or { } map is not closed properly.");
    const tok = stop => { ws(); const a = i; if (s[i] === '"' || s[i] === "'") { const c = s[i++]; while (i < s.length && s[i] !== c) i += c === '"' && s[i] === "\\" ? 2 : 1; i++; return s.slice(a, i); } while (i < s.length && !stop(s[i], s[i + 1])) i++; return s.slice(a, i).trim(); };
    const val = () => {
      ws(); const c = s[i];
      if (c === "[") { i++; const out = { t: "seq", i: [], l }; for (;;) { ws(); if (i >= s.length) throw bad(); if (s[i] === "]") { i++; return out; } out.i.push(val()); ws(); if (s[i] === ",") i++; else if (s[i] !== "]") throw bad(); } }
      if (c === "{") { i++; const out = { t: "map", e: [], l }; for (;;) { ws(); if (i >= s.length) throw bad(); if (s[i] === "}") { i++; return out; } const k = unq(tok((x, y) => (x === ":" && (y === undefined || /[\s,}]/.test(y))) || x === "," || x === "}"), l); ws(); if (s[i] !== ":") throw bad(); i++; out.e.push({ k, l, v: val() }); ws(); if (s[i] === ",") i++; else if (s[i] !== "}") throw bad(); } }
      return scalar(tok(x => x === "," || x === "]" || x === "}"), l);
    };
    const v = val(); ws(); if (i < s.length) throw bad(); return v;
  };
  const value = (s, l, ind) => {
    if (/^[|>][+-]?\d*$/.test(s)) { const out = []; let n = l; while (n < raw.length && (!raw[n].trim() || raw[n].length - raw[n].trimStart().length > ind)) out.push(raw[n++]); while (p < L.length && L[p].n <= n) p++; return { t: "s", v: out.map(x => x.trim()).join(s[0] === "|" ? "\n" : " ").trim(), q: true, l }; }
    if (s[0] === "[" || s[0] === "{") { let depth = x => (x.replace(/"(?:[^"\\]|\\.)*"|'[^']*'/g, "").match(/[[{]/g) || []).length - (x.replace(/"(?:[^"\\]|\\.)*"|'[^']*'/g, "").match(/[\]}]/g) || []).length; while (depth(s) > 0 && p < L.length) s += " " + L[p++].txt; return flow(s, l); }
    return scalar(s, l);
  };
  const block = ind => {
    const isSeq = x => /^-(\s|$)/.test(x.txt), first = L[p];
    if (isSeq(first)) {
      const out = { t: "seq", i: [], l: first.n };
      while (p < L.length && L[p].ind === ind && isSeq(L[p])) {
        const it = L[p], rest = it.txt.slice(1), sub = rest.trimStart(), nind = ind + 1 + (rest.length - sub.length);
        if (!sub) { p++; out.i.push(p < L.length && L[p].ind > ind ? block(L[p].ind) : { t: "s", v: null, l: it.n }); }
        else if (/^-(\s|$)/.test(sub) || (!/^[[{]/.test(sub) && KEY.test(sub))) { L[p] = { ind: nind, txt: sub, n: it.n }; out.i.push(block(nind)); }
        else { p++; out.i.push(value(sub, it.n, ind)); }
      }
      if (p < L.length && L[p].ind > ind) throw new YamlError(L[p].n, "Sangrado inesperado: esta línea no encaja con la lista de arriba.", "Unexpected indentation: this line does not fit the list above.");
      return out;
    }
    const out = { t: "map", e: [], l: first.n };
    while (p < L.length && L[p].ind === ind && !isSeq(L[p])) {
      const it = L[p], m = KEY.exec(it.txt);
      if (!m) { if (/^[^\s"'[{][^:]*:\S/.test(it.txt) && !/^\w+:\/\//.test(it.txt)) throw new YamlError(it.n, "Falta un espacio después de los dos puntos.", "A space is missing after the colon."); throw new YamlError(it.n, `Se esperaba «clave: valor» y hay «${it.txt.slice(0, 40)}».`, `Expected «key: value» and found «${it.txt.slice(0, 40)}».`); }
      const k = unq(m[1], it.n); p++;
      if (out.e.some(x => x.k === k)) throw new YamlError(it.n, `La clave «${k}» está repetida en el mismo bloque.`, `The key «${k}» is repeated in the same block.`);
      let v = (m[2] || "").trim();
      if (v) v = value(v, it.n, ind);
      else if (p < L.length && (L[p].ind > ind || (L[p].ind === ind && isSeq(L[p])))) v = block(L[p].ind);
      else v = { t: "s", v: null, l: it.n };
      out.e.push({ k, l: it.n, v });
    }
    if (p < L.length && L[p].ind > ind) throw new YamlError(L[p].n, "Sangrado inesperado: hay más espacios que en la línea anterior.", "Unexpected indentation: more spaces than the previous line.");
    return out;
  };
  if (!L.length) return null;
  const root = block(L[0].ind);
  if (p < L.length) throw new YamlError(L[p].n, "Sangrado inesperado: esta línea no cuelga de ninguna clave.", "Unexpected indentation: this line hangs from no key.");
  return root;
}
const yEnt = (n, k) => (n && n.t === "map" ? n.e.find(x => x.k === k) : undefined);
const yGet = (n, ...ks) => ks.reduce((a, k) => yEnt(a, k)?.v, n);
const yStr = n => (n && n.t === "s" && n.v != null ? String(n.v) : "");
const yList = n => (n && n.t === "seq" ? n.i : []);

/* Trabajos y parámetros que admite ZAP 2.17.1: salen de «zap.sh -autogenmax», no están escritos a mano. */
const AF_JOBS = {
  "activeScan-config": "maxRuleDurationInMins maxScanDurationInMins maxAlertsPerRule defaultPolicy handleAntiCSRFTokens injectPluginIdInHeader threadPerHost",
  "activeScan-policy": "name",
  "alertFilter": "deleteGlobalAlerts",
  "diagnostics": "enabled type count",
  "insights": "messagesLowThreshold messagesHighThreshold memoryLowThreshold memoryHighThreshold slowResponse exitAutoLevel",
  "passiveScan-config": "maxAlertsPerRule scanOnlyInScope maxBodySizeInBytesToScan enableTags disableAllRules",
  "replacer": "deleteAllRules",
  "script": "action type engine name chain source inline target context user failureLevel",
  "requestor": "user",
  "graphql": "endpoint schemaUrl schemaFile queryGenEnabled maxQueryDepth lenientMaxQueryDepthEnabled maxAdditionalQueryDepth maxArgsDepth optionalArgsEnabled argsType querySplitType requestMethod cycleDetectionMode maxCycleDetectionAlerts maxMessages",
  "import": "type fileName sendRequests maxMessages",
  "openapi": "apiFile apiUrl context user targetUrl maxMessages",
  "postman": "collectionFile collectionUrl variables maxMessages",
  "sequence-import": "name path assertCode assertLength",
  "soap": "wsdlFile wsdlUrl maxMessages",
  "spider": "context user url maxDuration maxDepth maxChildren acceptCookies handleODataParametersVisited handleParameters logoutAvoidance maxParseSizeBytes parseComments parseGit parseDsStore parseRobotsTxt parseSitemapXml parseSVNEntries postForm processForm sendRefererHeader threadCount userAgent",
  "spiderAjax": "context user url maxDuration maxCrawlDepth numberOfBrowsers browserId runOnlyIfModern inScopeOnly enableExtensions clickDefaultElems clickElemsOnce eventWait maxCrawlStates randomInputs reloadWait elements excludedElements scopeCheck logoutAvoidance",
  "spiderClient": "context user url maxDuration maxCrawlDepth maxChildren numberOfBrowsers browserId initialLoadTime pageLoadTime actionWaitTime shutdownTime scopeCheck logoutAvoidance runOnlyIfModern",
  "delay": "time fileName",
  "passiveScan-wait": "maxDuration",
  "prune": "fileName",
  "activeScan": "context user url policy maxRuleDurationInMins maxScanDurationInMins addQueryParam defaultPolicy delayInMs handleAntiCSRFTokens injectPluginIdInHeader scanHeadersAllRequests threadPerHost maxAlertsPerRule",
  "sequence-activeScan": "sequence context user policy",
  "export": "context type source fileName",
  "outputSummary": "format summaryFile",
  "report": "template theme reportDir reportFile reportTitle reportDescription displayReport",
  "exitStatus": "errorLevel warnLevel okExitValue errorExitValue warnExitValue"
};
/* Trabajos con un apartado propio además de parameters. */
const AF_COMMON = ["type", "name", "enabled", "alwaysRun", "parameters", "tests"];
const AF_EXTRA = { "activeScan": ["policyDefinition"], "activeScan-policy": ["policyDefinition"], "activeScan-config": ["inputVectors", "excludePaths"], "alertFilter": ["alertFilters"], "passiveScan-config": ["rules"], "replacer": ["rules"], "requestor": ["requests"], "outputSummary": ["rules"], "report": ["risks", "confidences", "sections", "sites"] };
const AF_EXPLORE = ["spider", "spiderAjax", "spiderClient", "openapi", "graphql", "soap", "postman", "import", "requestor"];
function lev(a, b) { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }
function nearest(w, list) { const l = String(w).toLowerCase(), best = list.map(x => [lev(l, x.toLowerCase()), x]).sort((a, b) => a[0] - b[0])[0]; return best && best[0] <= Math.max(2, Math.floor(l.length / 4)) ? best[1] : ""; }
const LAB_NAMES = /^(localhost|127\.\d+\.\d+\.\d+|\[::1\]|juice-shop|dvwa|webgoat|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|[\w-]+\.(lab|local|test|localhost))$/i;

/** Revisa un plan. Devuelve { ok, items: [{ lv: "error" | "warn" | "info" | "ok", line, es, en }] }. */
function lintPlan(text) {
  const items = [], add = (lv, line, es, en) => items.push({ lv, line, es, en });
  const done = () => ({ ok: !items.some(x => x.lv === "error"), items: items.sort((a, b) => ({ error: 0, warn: 1, info: 2, ok: 3 }[a.lv] - { error: 0, warn: 1, info: 2, ok: 3 }[b.lv]) || a.line - b.line) });
  let y;
  try { y = yamlParse(text); } catch (e) { if (!(e instanceof YamlError)) throw e; add("error", e.line, e.m.es, e.m.en); return done(); }
  if (!y || y.t !== "map") { add("error", 1, "El plan está vacío o no es un mapa con «env» y «jobs».", "The plan is empty or is not a map with «env» and «jobs»."); return done(); }
  const did = (k, n, valid, what) => { if (valid.includes(k)) return; const s = nearest(k, valid); add("warn", n, `${what.es} no tiene «${k}»${s ? `: ¿querías «${s}»?` : "."} ZAP lo ignora.`, `${what.en} has no «${k}»${s ? `: did you mean «${s}»?` : "."} ZAP ignores it.`); };
  y.e.forEach(e => did(e.k, e.l, ["env", "jobs"], { es: "Un plan", en: "A plan" }));
  /* --- env --- */
  const env = yGet(y, "env"), ctxs = yList(yGet(env, "contexts")), ctx = new Map(), hosts = [];
  if (!env) add("error", 1, "Falta «env»: ahí van los contextos (qué aplicación es).", "«env» is missing: it holds the contexts (which app it is).");
  else if (!ctxs.length) add("error", env.l, "«env» necesita al menos un contexto en «contexts», como lista (- name: …).", "«env» needs at least one context under «contexts», as a list (- name: …).");
  for (const c of ctxs) {
    const name = yStr(yGet(c, "name")), urls = yList(yGet(c, "urls")), users = yList(yGet(c, "users")).map(u => yStr(yGet(u, "name")));
    if (!name) add("error", c.l, "Este contexto no tiene «name»: los trabajos lo llaman por su nombre.", "This context has no «name»: jobs refer to it by name.");
    if (!urls.length) add("error", c.l, `El contexto «${name || "?"}» no tiene «urls» (una lista con la URL de entrada).`, `Context «${name || "?"}» has no «urls» (a list with the entry URL).`);
    for (const u of urls) {
      const s = yStr(u), m = /^(https?):\/\/(\[[^\]]+\]|[^/:?#]+)(?::(\d+))?/i.exec(s);
      if (/\$\{/.test(s)) continue;
      if (!m) { add("error", u.l, `«${s}» no es una URL completa: empieza por http:// o https://.`, `«${s}» is not a full URL: start with http:// or https://.`); continue; }
      if ((m[1].toLowerCase() === "http" && m[3] === "80") || (m[1].toLowerCase() === "https" && m[3] === "443")) add("warn", u.l, `Quita «:${m[3]}»: es el puerto por defecto y, con él, ZAP puede no reconocer las páginas como parte del contexto.`, `Drop «:${m[3]}»: it is the default port and, with it, ZAP may not see the pages as part of the context.`);
      hosts.push({ h: m[2], l: u.l });
    }
    for (const kind of ["includePaths", "excludePaths"]) for (const r of yList(yGet(c, kind))) { const s = yStr(r); if (s && !/\$\{/.test(s)) { const x = javaRegex(s); if (!x) add("error", r.l, `La expresión «${s}» de ${kind} no es válida.`, `The «${s}» expression in ${kind} is not valid.`); else if (kind === "excludePaths" && urls.some(u => x.test(yStr(u)))) add("error", r.l, `«${s}» excluye la propia URL de entrada: no quedaría nada que recorrer.`, `«${s}» excludes the entry URL itself: nothing would be left to crawl.`); } }
    const au = yGet(c, "authentication"), am = yStr(yGet(au, "method"));
    if (au) {
      const M = ["manual", "http", "form", "json", "script", "autodetect", "browser", "client"], ver = yGet(au, "verification"), vm = yStr(yGet(ver, "method"));
      if (!M.includes(am)) { const s = nearest(am, M); add("error", au.l, `El método de autenticación «${am}» no existe${s ? `: ¿querías «${s}»?` : "."}`, `Authentication method «${am}» does not exist${s ? `: did you mean «${s}»?` : "."}`); }
      if (["browser", "form", "json"].includes(am) && !yStr(yGet(au, "parameters", "loginPageUrl"))) add("error", au.l, `Con «${am}» hace falta «loginPageUrl» en parameters.`, `«${am}» needs «loginPageUrl» under parameters.`);
      if (am !== "manual" && !users.length) add("error", au.l, "Hay autenticación pero ningún usuario en «users».", "There is authentication but no user under «users».");
      if (!ver) add("warn", au.l, "Sin «verification» ZAP no sabe si la sesión sigue viva: puede escanear la página de login sin avisarte.", "Without «verification» ZAP cannot tell whether the session is alive: it may scan the login page without telling you.");
      else {
        if (!["autodetect"].includes(vm) && !yStr(yGet(ver, "loggedInRegex")) && !yStr(yGet(ver, "loggedOutRegex"))) add("warn", ver.l, "La verificación no tiene «loggedInRegex» ni «loggedOutRegex»: no hay texto que buscar.", "Verification has neither «loggedInRegex» nor «loggedOutRegex»: there is no text to look for.");
        if (vm === "poll" && !yStr(yGet(ver, "pollUrl"))) add("error", ver.l, "El método «poll» pregunta a una URL: falta «pollUrl».", "The «poll» method asks a URL: «pollUrl» is missing.");
      }
      const ex = yList(yGet(c, "excludePaths")).map(yStr);
      if (!ex.some(s => /log.?out|sign.?out|salir|cerrar/i.test(s))) add("warn", c.l, "Hay sesión pero «excludePaths» no deja fuera el logout: el spider puede cerrarla él solo.", "There is a session but «excludePaths» does not leave logout out: the spider may end it on its own.");
    }
    if (name) ctx.set(name, users);
  }
  /* --- jobs --- */
  const jobsN = yGet(y, "jobs"), jobs = yList(jobsN).map(j => ({ n: j, l: j.l, type: yStr(yGet(j, "type")), on: yStr(yGet(j, "enabled")) !== "false" }));
  if (!jobs.length) add("error", jobsN ? jobsN.l : 1, "Falta «jobs», la lista de trabajos que ZAP ejecuta en orden.", "«jobs» is missing: the list of jobs ZAP runs in order.");
  for (const j of jobs) {
    if (!j.type) { add("error", j.l, "Este trabajo no dice su «type».", "This job has no «type»."); continue; }
    if (!Object.hasOwn(AF_JOBS, j.type)) { const s = nearest(j.type, Object.keys(AF_JOBS)); add("error", j.l, `El trabajo «${j.type}» no existe en ZAP 2.17${s ? `: ¿querías «${s}»?` : "."}`, `Job «${j.type}» does not exist in ZAP 2.17${s ? `: did you mean «${s}»?` : "."}`); continue; }
    if (j.n.t === "map") j.n.e.forEach(e => did(e.k, e.l, [...AF_COMMON, ...(AF_EXTRA[j.type] || [])], { es: `El trabajo «${j.type}»`, en: `Job «${j.type}»` }));
    const pa = yGet(j.n, "parameters"), pe = pa && pa.t === "map" ? pa.e : [], g = k => yStr(yGet(pa, k));
    pe.forEach(e => did(e.k, e.l, AF_JOBS[j.type].split(" "), { es: `«${j.type}»`, en: `«${j.type}»` }));
    const c = g("context"), u = g("user");
    if (c && !/\$\{/.test(c) && !ctx.has(c)) { const s = nearest(c, [...ctx.keys()]); add("error", yEnt(pa, "context").l, `El contexto «${c}» no está definido en env${s ? `: ¿querías «${s}»?` : "."}`, `Context «${c}» is not defined in env${s ? `: did you mean «${s}»?` : "."}`); }
    const us = ctx.get(c) || [...ctx.values()][0] || [];
    if (u && !/\$\{/.test(u) && !us.includes(u)) add("error", yEnt(pa, "user").l, `El usuario «${u}» no está en «users» de ese contexto.`, `User «${u}» is not under «users» in that context.`);
    if (!u && us.length && ["spider", "spiderAjax", "spiderClient", "activeScan"].includes(j.type)) add("warn", j.l, `El contexto tiene usuarios, pero «${j.type}» no dice «user»: irá sin sesión.`, `The context has users, but «${j.type}» sets no «user»: it will run without a session.`);
    if (j.type === "activeScan" && j.on) {
      if (!(+g("maxScanDurationInMins") > 0) && !jobs.some(x => x.type === "activeScan-config" && +yStr(yGet(x.n, "parameters", "maxScanDurationInMins")) > 0)) add("warn", j.l, "El escaneo activo no tiene tope: pon «maxScanDurationInMins» o puede durar horas.", "The active scan has no cap: set «maxScanDurationInMins» or it may run for hours.");
      const pd = yGet(j.n, "policyDefinition"), pol = g("policy");
      if (g("url") && !/[?=]/.test(g("url")) && /\/$|\.\w+$/.test(g("url"))) add("info", yEnt(pa, "url").l, "Con «url», ZAP ataca ese nodo del árbol. Si la página recibe parámetros, escríbelos (…/sqli/?id=1): sin ellos puede no enviar nada y acabar en verde.", "With «url», ZAP attacks that tree node. If the page takes parameters, write them (…/sqli/?id=1): without them it may send nothing and still end green.");
      if (pd && /^off$/i.test(yStr(yGet(pd, "defaultThreshold"))) && !yList(yGet(pd, "rules")).length && !yGet(pd, "alertTags")) add("error", pd.l, "La política apaga todas las reglas y no enciende ninguna: no atacaría nada.", "The policy turns every rule off and turns none on: it would attack nothing.");
      if (pol && pd) add("info", pd.l, "Hay «policy» y «policyDefinition»: ZAP usa la primera e ignora la segunda.", "Both «policy» and «policyDefinition» are set: ZAP uses the first and ignores the second.");
      hosts.filter(h => !LAB_NAMES.test(h.h)).forEach(h => add("warn", h.l, `Este plan ATACA ${h.h}, que no parece un laboratorio local. Solo con permiso por escrito.`, `This plan ATTACKS ${h.h}, which does not look like a local lab. Only with written permission.`));
    }
    if (j.type === "report" && g("template") && !/^(traditional-(html|html-plus|json|json-plus|md|pdf|xml|xml-plus)|risk-confidence-html|modern|high-level-report|sarif-json|auth-report-json)$/.test(g("template"))) add("info", yEnt(pa, "template").l, `No conozco la plantilla «${g("template")}». Las habituales: traditional-html, traditional-json, traditional-md, modern.`, `I do not know the «${g("template")}» template. The usual ones: traditional-html, traditional-json, traditional-md, modern.`);
    for (const t of yList(yGet(j.n, "tests"))) if (!["warn", "error", "info"].includes(yStr(yGet(t, "onFail")))) add("error", t.l, "Cada test necesita «onFail»: warn, error o info.", "Every test needs «onFail»: warn, error or info.");
  }
  /* --- orden --- */
  const on = jobs.filter(j => j.on), at = t => on.findIndex(j => j.type === t), lastOf = ts => on.reduce((a, j, i) => (ts.includes(j.type) ? i : a), -1), firstOf = ts => on.findIndex(j => ts.includes(j.type));
  const ex = firstOf(AF_EXPLORE), as = at("activeScan"), rep = at("report"), wait = lastOf(["passiveScan-wait"]), conf = at("passiveScan-config");
  if (on.length && ex < 0 && (as >= 0 || rep >= 0)) add("warn", on[0].l, "Nada explora la aplicación (spider, openapi, import…): ZAP no tendría páginas que mirar.", "Nothing explores the app (spider, openapi, import…): ZAP would have no pages to look at.");
  if (as >= 0 && ex > as) add("error", on[as].l, "El escaneo activo va antes que el spider: atacaría un árbol vacío.", "The active scan comes before the spider: it would attack an empty tree.");
  if (rep >= 0 && Math.max(lastOf(AF_EXPLORE), lastOf(["activeScan"])) > rep) add("error", on[rep].l, "El informe se genera antes de terminar de explorar o escanear: saldría incompleto. Va al final.", "The report runs before exploring or scanning ends: it would be incomplete. It goes last.");
  if (rep >= 0 && ex >= 0 && (wait < ex || wait > rep)) add("warn", on[rep].l, "Falta «passiveScan-wait» entre el spider y el informe: el escaneo pasivo va en segundo plano y pueden faltar alertas.", "«passiveScan-wait» is missing between the spider and the report: passive scanning runs in the background and alerts may be missing.");
  if (conf >= 0 && ex >= 0 && conf > ex) add("warn", on[conf].l, "«passiveScan-config» va después de explorar: no afecta a lo que ya pasó. Ponlo el primero.", "«passiveScan-config» comes after exploring: it does not affect what already went through. Put it first.");
  if (on.length && rep < 0) add("info", jobsN.l, "No hay ningún «report»: el plan se ejecuta, pero no deja un informe.", "There is no «report»: the plan runs but leaves no report.");
  if (on.length && !jobs.some(j => yList(yGet(j.n, "tests")).length)) add("info", jobsN.l, "Ningún trabajo tiene «tests»: si el login o el spider fallan, el plan acaba en verde igual.", "No job has «tests»: if the login or the spider fails, the plan still ends green.");
  if (!items.some(x => x.lv !== "info")) add("ok", 1, "Sin errores ni avisos. Compruébalo también con ZAP: zap.sh -cmd -autocheck plan.yaml", "No errors or warnings. Check it with ZAP too: zap.sh -cmd -autocheck plan.yaml");
  return done();
}

/** Expresión de Java (la que usa ZAP) a JavaScript: traduce \Q…\E y ancla el texto completo salvo que se pida buscar dentro. */
function javaRegex(s, find = false) {
  const t = String(s).replace(/\\Q([\s\S]*?)(?:\\E|$)/g, (_, x) => x.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&"));
  const fl = /^\(\?([is]+)\)/.exec(t);
  try { return new RegExp(find ? t.slice(fl ? fl[0].length : 0) : `^(?:${t.slice(fl ? fl[0].length : 0)})$`, fl ? fl[1] : ""); } catch { return null; }
}
