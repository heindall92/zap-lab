/* ZAP Lab · Entreno: 48 ejercicios cortos, cuatro por sesión, y su corrector. Lógica pura (sin DOM).
   Nada se ejecuta ni sale del navegador: el comando se parte como lo haría la terminal y se mira pieza a pieza.
   Tipos: cmd (comando) · regex (expresión de ZAP) · yaml (trozo de plan) · plan (plan entero que arreglar)
          req (petición interceptada) · text (respuesta corta) · pick (elegir y razonar). */
const LABURL = { juice: "http://localhost:3000", dvwa: "http://localhost:4280" };

/** Parte un comando como la terminal. Devuelve { a: [argumentos] } o { err }. */
function shSplit(src) {
  const s = String(src).replace(/\\\r?\n/g, " ").trim(), a = []; let cur = "", has = false, q = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q === "'") { if (c === "'") q = ""; else cur += c; }
    else if (q === '"') { if (c === '"') q = ""; else if (c === "\\" && /["\\$`]/.test(s[i + 1] || "")) cur += s[++i]; else cur += c; }
    else if (c === "'" || c === '"') { q = c; has = true; }
    else if (c === "\\") { cur += s[++i] || ""; has = true; }
    else if (/\s/.test(c)) { if (has || cur) a.push(cur); cur = ""; has = false; }
    else if ("|;&<>".includes(c)) { if (has || cur) a.push(cur); cur = ""; has = false; let op = c; while (s[i + 1] === c || (c === ">" && s[i + 1] === "&")) op += s[++i]; a.push({ op }); }
    else cur += c;
  }
  if (q) return { err: q === "'" ? L("Falta cerrar una comilla simple.", "A single quote is not closed.") : L("Falta cerrar una comilla doble.", "A double quote is not closed.") };
  if (/[“”‘’]/.test(s)) return { err: L("Hay comillas tipográficas (“ ” ‘ ’): la terminal no las entiende. Usa ' o \".", "There are curly quotes (“ ” ‘ ’): the shell does not understand them. Use ' or \".") };
  if (has || cur) a.push(cur); return { a };
}
/* Opciones de curl con valor: así «-xhttp://…», «-x http://…» y «--proxy=…» se leen igual, y «-sI» son dos opciones. */
const CURL_V = { x: "proxy", b: "cookie", c: "cookie-jar", d: "data", H: "header", X: "request", o: "output", D: "dump-header", w: "write-out", A: "user-agent", u: "user", e: "referer", m: "max-time" };
const CURL_F = { I: "head", G: "get", k: "insecure", s: "silent", S: "show-error", i: "include", v: "verbose", L: "location", f: "fail" };
const CURL_LV = [...Object.values(CURL_V), "cacert", "data-urlencode", "data-raw", "data-binary", "json", "url", "resolve", "connect-to", "noproxy", "retry", "url-query", "cert", "key", "capath"];
/** Lee un curl: { o: { opción: [valores] }, u: [urls], rest: [lo que va detrás de la tubería], bad: [opciones desconocidas] }. */
function curlRead(args) {
  const o = {}, u = [], bad = [], put = (k, v) => (o[k] = o[k] || []).push(v); let i = 1;
  for (; i < args.length; i++) {
    const t = args[i]; if (typeof t === "object") break;
    if (t.startsWith("--")) { const [k, ...r] = t.slice(2).split("="); if (CURL_LV.includes(k)) put(k, r.length ? (bad.push("--" + k + "="), r.join("=")) : typeof args[i + 1] === "string" ? args[++i] : ""); else if (Object.values(CURL_F).includes(k) || ["compressed", "http1.1", "http2", "path-as-is", "fail-with-body", "no-progress-meter"].includes(k)) put(k, true); else bad.push(t); }
    else if (t[0] === "-" && t.length > 1) { for (let j = 1; j < t.length; j++) { const c = t[j]; if (CURL_V[c]) { put(CURL_V[c], t.slice(j + 1) || (typeof args[i + 1] === "string" ? args[++i] : "")); break; } if (CURL_F[c]) put(CURL_F[c], true); else bad.push("-" + c); } }
    else u.push(t);
  }
  (o.url || []).forEach(x => u.push(x));
  return { o, u, rest: args.slice(i), bad };
}
/** Une la URL con los datos de -G para comparar lo que de verdad recibe el servidor. */
function curlUrl(c) {
  const enc = v => { const k = v.indexOf("="); return k < 0 ? encodeURIComponent(v) : (k ? v.slice(0, k) + "=" : "") + encodeURIComponent(v.slice(k + 1)); };
  let s = c.u[0] || ""; if (s && !/^\w+:\/\//.test(s)) s = "http://" + s;
  const q = c.o.get ? [...(c.o.data || []), ...(c.o["data-urlencode"] || []).map(enc)] : []; if (q.length) s += (s.includes("?") ? "&" : "?") + q.join("&");
  try { return new URL(s); } catch { return null; }
}
const isGrep = (rest, re) => rest.length >= 3 && rest[0].op === "|" && /^(grep|egrep|rg)$/.test(rest[1]) && (!re || rest.slice(2).some(x => typeof x === "string" && re.test(x)));

/* ---------- lo que devuelve un corrector ---------- */
const no = (es, en) => ({ ok: false, m: L(es, en) });
const YES = { ok: true };
const curlTask = fn => a => {
  if (a[0] !== "curl") return no("Empieza por curl.", "Start with curl.");
  const c = curlRead(a); if (c.bad.length) return no(`curl no entiende ${c.bad[0]} así. ${c.bad[0].endsWith("=") ? "En curl, las opciones largas llevan un espacio, no un igual." : "Revisa la opción."}`, `curl does not understand ${c.bad[0]} like that. ${c.bad[0].endsWith("=") ? "In curl, long options take a space, not an equals sign." : "Check the option."}`);
  if (!c.u.length) return no("Falta la URL.", "The URL is missing.");
  if (c.u.length > 1) return no(`Hay más de una URL (${c.u.join(" · ")}): puede que a una opción le falte su valor o que un & esté sin comillas.`, `There is more than one URL (${c.u.join(" · ")}): an option may be missing its value or an & may be unquoted.`);
  const url = curlUrl(c); if (!url) return no(`«${c.u[0]}» no es una URL válida.`, `«${c.u[0]}» is not a valid URL.`);
  if (c.rest[0]?.op === "&") return no("Hay un & fuera de comillas: la terminal corta ahí el comando. Pon la URL entre comillas.", "There is an & outside quotes: the shell cuts the command there. Quote the URL.");
  return fn(c, url);
};
const at = (url, host, path) => url.host === host && (path === undefined || url.pathname.replace(/\/$/, "") === path.replace(/\/$/, ""));
const viaZap = c => { const p = (c.o.proxy || [])[0]; if (p === undefined) return no("Así la petición no pasa por ZAP: falta decirle a curl qué proxy usar.", "This request does not go through ZAP: curl needs to be told which proxy to use."); return /^(https?:\/\/)?(localhost|127\.0\.0\.1):8080\/?$/.test(p) ? null : no(`El proxy «${p}» no es el de ZAP: escucha en localhost:8080.`, `The proxy «${p}» is not ZAP's: it listens on localhost:8080.`); };
const labTask = (...want) => a => {
  if (!/(^|\/)lab\.sh$/.test(a[0]) && !(a[0] === "bash" && /lab\.sh$/.test(a[1] || ""))) return no("Se hace con el gestor del laboratorio: ./lab/lab.sh …", "Use the lab manager: ./lab/lab.sh …");
  const r = a.slice(a[0] === "bash" ? 2 : 1); if (r[0] !== want[0]) return no(`La orden no es «${r[0] || "(ninguna)"}». Mira ./lab/lab.sh help.`, `The command is not «${r[0] || "(none)"}». See ./lab/lab.sh help.`);
  return r[1] === want[1] && r.length === want.length ? YES : no(`Falta decir cuál: «${want[0]}» espera un nombre después.`, `Say which one: «${want[0]}» expects a name after it.`);
};
const oneOf = (...ok) => s => (ok.some(x => (x instanceof RegExp ? x.test(s.trim()) : fold(s.trim()) === fold(x))) ? YES : null);
const setOf = (...want) => s => {
  const got = [...new Set(s.split(/[\s,;]+/).map(x => x.replace(/^["'`]|["'`]$/g, "")).filter(Boolean))], miss = want.filter(w => !got.some(g => g.toLowerCase() === w.toLowerCase())), extra = got.filter(g => !want.some(w => w.toLowerCase() === g.toLowerCase()));
  if (!miss.length && !extra.length) return YES;
  return miss.length ? no(`Vas ${want.length - miss.length} de ${want.length}. ${extra.length ? `«${extra[0]}» no es uno de ellos.` : "Falta alguno."}`, `You have ${want.length - miss.length} of ${want.length}. ${extra.length ? `«${extra[0]}» is not one of them.` : "Some are missing."}`) : no(`Sobra «${extra[0]}».`, `«${extra[0]}» should not be there.`);
};
/* Un trozo de plan: se cuelga de un plan mínimo y se le pasa el mismo revisor que en el Taller. */
const jobTask = (type, fn) => y => {
  const list = y && y.t === "seq" ? y.i : y && y.t === "map" ? (yGet(y, "jobs")?.t === "seq" ? yGet(y, "jobs").i : [y]) : [];
  if (!list.length) return no("Escribe un trabajo: empieza por «- type: …».", "Write a job: start with «- type: …».");
  const j = list.find(x => yStr(yGet(x, "type")) === type);
  if (!j) { const t = yStr(yGet(list[0], "type")); return t ? no(`El trabajo «${t}» no es el que se pide.`, `Job «${t}» is not the one asked for.`) : no("Falta «type»: qué trabajo es.", "«type» is missing: which job it is."); }
  const pa = yGet(j, "parameters"), k = pa && pa.t === "map" ? pa.e.find(e => !AF_JOBS[type].split(" ").includes(e.k)) : null;
  const loose = AF_JOBS[type].split(" ").find(x => yEnt(j, x));
  if (loose) return no(`«${loose}» va dentro de «parameters», con dos espacios más.`, `«${loose}» goes inside «parameters», two spaces further in.`);
  if (k) { const s = nearest(k.k, AF_JOBS[type].split(" ")); return no(`«${type}» no tiene «${k.k}»${s ? `: ¿querías «${s}»?` : ""}`, `«${type}» has no «${k.k}»${s ? `: did you mean «${s}»?` : ""}`); }
  return fn(j, n => yStr(yGet(pa, n)));
};
const want = (g, k, v) => { const x = g(k); if (!x) return no(`Falta «${k}» en parameters.`, `«${k}» is missing from parameters.`); return x === String(v) ? null : no(`«${k}» vale «${x}» y no es lo que se pide.`, `«${k}» is «${x}», which is not what was asked.`); };
/** Petición HTTP en crudo → { m, t, h: Map, body } */
function reqRead(s) {
  const [top, ...b] = String(s).replace(/\r/g, "").split(/\n\s*\n/), ls = top.split("\n").filter(x => x.trim()), m = /^([A-Z]+)\s+(\S+)\s+HTTP\/[\d.]+$/.exec((ls[0] || "").trim());
  if (!m) return null; const h = new Map(); for (const l of ls.slice(1)) { const i = l.indexOf(":"); if (i < 1) return null; h.set(l.slice(0, i).trim().toLowerCase(), l.slice(i + 1).trim()); }
  return { m: m[1], t: m[2], h, body: b.join("\n\n").trim() };
}

const DRILLS = [
  /* ---------- S01 ---------- */
  { id: "s01-1", k: "cmd", t: L("Levanta Juice Shop", "Start Juice Shop"),
    q: L("Levanta Juice Shop con el gestor del laboratorio del repositorio, sin publicarlo a tu red.", "Start Juice Shop with the repository's lab manager, without publishing it to your network."),
    hint: L("El gestor es ./lab/lab.sh. La orden para levantar es «up» y detrás va el nombre corto del laboratorio.", "The manager is ./lab/lab.sh. The command to start is «up», followed by the lab's short name."),
    sol: "./lab/lab.sh up juice", check: labTask("up", "juice"),
    why: L("Un «docker run -p 3000:3000» escucha en todas las interfaces: cualquiera de tu red podría atacarlo. El gestor publica solo en 127.0.0.1 y deja la aplicación en una red sin salida.", "«docker run -p 3000:3000» listens on every interface: anyone on your network could attack it. The manager publishes on 127.0.0.1 only and keeps the app on a network with no way out.") },
  { id: "s01-2", k: "cmd", t: L("¿Quién escucha en el 3000?", "Who is listening on 3000?"),
    q: L("Comprueba en qué dirección escucha el puerto 3000: lista con ss los puertos TCP a la escucha, en números, y quédate con el 3000.", "Check which address port 3000 listens on: list listening TCP ports in numbers with ss and keep the one for 3000."),
    hint: L("Tres letras: -l (a la escucha), -t (TCP) y -n (números). Después, una tubería y grep.", "Three letters: -l (listening), -t (TCP) and -n (numbers). Then a pipe and grep."),
    sol: "ss -ltn | grep 3000",
    check: a => {
      const i = a[0] === "sudo" ? 1 : 0; if (a[i] !== "ss") return no("Se pide con ss.", "Use ss.");
      const p = a.findIndex(x => typeof x === "object"), own = a.slice(i + 1, p < 0 ? undefined : p), fl = own.filter(x => /^-[a-z]+$/i.test(x)).join(""), lf = own.join(" ");
      for (const [c, lg, es, en] of [["l", "--listening", "los que están a la escucha", "listening ones"], ["t", "--tcp", "TCP", "TCP"], ["n", "--numeric", "números en vez de nombres", "numbers instead of names"]]) if (!fl.includes(c) && !lf.includes(lg)) return no(`Falta -${c}: ${es}.`, `-${c} is missing: ${en}.`);
      return isGrep(a.slice(p < 0 ? a.length : p), /3000/) || /sport\s*(=|==|eq)?\s*:3000/.test(lf) ? YES : no("Salen todos los puertos: quédate con el 3000.", "Every port is listed: keep only 3000.");
    },
    why: L("Tiene que salir 127.0.0.1:3000. Si sale 0.0.0.0:3000 o [::]:3000, tu laboratorio vulnerable está abierto a toda la red.", "It must show 127.0.0.1:3000. If it shows 0.0.0.0:3000 or [::]:3000, your vulnerable lab is open to the whole network.") },
  { id: "s01-3", k: "pick", t: L("El modo que no se escapa", "The mode that stays put"),
    q: L("Quieres lanzar ataques contra Juice Shop y que ZAP no pueda atacar por error otro sitio que abras en el mismo navegador. ¿Qué modo pones?", "You want to attack Juice Shop and make sure ZAP cannot attack another site you open in the same browser by mistake. Which mode do you set?"),
    opts: [[L("Safe", "Safe"), L("Safe no deja hacer nada peligroso: tampoco podrías atacar Juice Shop.", "Safe allows nothing dangerous: you could not attack Juice Shop either.")], [L("Protected", "Protected"), null], [L("Standard", "Standard"), L("Standard deja atacar cualquier cosa, esté o no en alcance.", "Standard lets you attack anything, in scope or not.")], [L("Attack", "Attack"), L("Attack empieza a atacar en cuanto descubre algo nuevo en alcance: es más agresivo, no más seguro.", "Attack starts attacking as soon as it finds something new in scope: more aggressive, not safer.")]], sol: 1,
    why: L("Protected solo permite acciones peligrosas contra lo que está en alcance. Define el contexto primero: sin alcance, no hay nada que atacar.", "Protected only allows dangerous actions on what is in scope. Set the context first: with no scope there is nothing to attack.") },
  { id: "s01-4", k: "cmd", t: L("Las cabeceras de la portada", "The home page headers"),
    q: L("Pide a Juice Shop (`http://localhost:3000`) solo las cabeceras de la portada, sin la barra de progreso.", "Ask Juice Shop (`http://localhost:3000`) for the home page headers only, with no progress bar."),
    hint: L("-I pide solo cabeceras y -s quita la barra. Se pueden escribir juntas.", "-I requests headers only and -s hides the bar. You can write them together."),
    sol: "curl -sI http://localhost:3000/", check: curlTask((c, u) => (!at(u, "localhost:3000", "/") ? no("Esa no es la portada de Juice Shop.", "That is not Juice Shop's home page.") : !c.o.head && !(c.o["dump-header"] && c.o.output) ? no("Así baja también la página entera: pide solo las cabeceras.", "This also downloads the whole page: request the headers only.") : !c.o.silent ? no("Falta quitar la barra de progreso (-s).", "The progress bar is still there (-s).") : YES)),
    why: L("Sale «Server: nginx», y no es Juice Shop: es el gateway del laboratorio. La huella que ves es la del último que contesta, y puede ser un proxy. Es justo lo que hay que cuestionar en WSTG-INFO-02.", "You get «Server: nginx», and that is not Juice Shop: it is the lab gateway. The fingerprint you see belongs to whoever answers last, which may be a proxy. That is exactly what WSTG-INFO-02 asks you to question.") },
  /* ---------- S02 ---------- */
  { id: "s02-1", k: "cmd", t: L("Un curl que pasa por ZAP", "A curl that goes through ZAP"),
    q: L("Pide la portada de Juice Shop con curl y que la petición quede en el historial de ZAP, que escucha en su puerto por defecto.", "Request Juice Shop's home page with curl so that the request lands in ZAP's history. ZAP listens on its default port."),
    hint: L("La opción es -x (o --proxy) y ZAP escucha en localhost:8080.", "The option is -x (or --proxy) and ZAP listens on localhost:8080."),
    sol: "curl -x http://localhost:8080 http://localhost:3000/", check: curlTask((c, u) => viaZap(c) || (at(u, "localhost:3000", "/") ? YES : no("El proxy está bien, pero esa URL no es la portada de Juice Shop.", "The proxy is right, but that URL is not Juice Shop's home page."))),
    why: L("-x dice por dónde pasar; la URL dice adónde ir. Todo lo que mandes así aparece en History y lo revisa el escaneo pasivo.", "-x says where to go through; the URL says where to go. Everything sent this way shows up in History and is checked by the passive scan.") },
  { id: "s02-2", k: "cmd", t: L("HTTPS sin apagar la comprobación", "HTTPS without turning off checks"),
    q: L("Has exportado la Root CA de ZAP a zap_root_ca.cer. Pide `https://tienda.lab/` a través de ZAP haciendo que curl se fíe de esa CA, sin desactivar la comprobación del certificado.", "You exported ZAP's Root CA to zap_root_ca.cer. Request `https://tienda.lab/` through ZAP making curl trust that CA, without turning certificate checking off."),
    hint: L("--cacert recibe el fichero de la autoridad en la que confías.", "--cacert takes the file of the authority you trust."),
    sol: "curl -x http://localhost:8080 --cacert zap_root_ca.cer https://tienda.lab/", check: curlTask((c, u) => (c.o.insecure ? no("-k acepta cualquier certificado, también el de un atacante. Se pide confiar solo en la CA de ZAP.", "-k accepts any certificate, an attacker's included. You are asked to trust only ZAP's CA.") : viaZap(c) || (!/(^|\/)zap_root_ca\.cer$/.test((c.o.cacert || [""])[0]) ? no("curl no confía todavía en ZAP: falta indicarle el fichero de la CA.", "curl does not trust ZAP yet: point it to the CA file.") : u.protocol !== "https:" || u.host !== "tienda.lab" ? no("La URL es https://tienda.lab/.", "The URL is https://tienda.lab/.") : YES))),
    why: L("Con -k funcionaría, pero dejarías de enterarte de un certificado falso. Esa CA puede firmar por cualquier web: guárdala solo en un perfil de laboratorio.", "-k would work, but you would stop noticing a forged certificate. That CA can sign for any site: keep it in a lab-only profile.") },
  { id: "s02-3", k: "text", t: L("Firefox se salta el proxy", "Firefox skips the proxy"),
    q: L("Tienes el proxy bien puesto en tu Firefox, pero las visitas a localhost no llegan a ZAP. ¿Qué preferencia de about:config tienes que poner en true?", "The proxy is set up properly in your Firefox, but visits to localhost never reach ZAP. Which about:config preference must be true?"),
    hint: L("Empieza por network.proxy. y habla de «secuestrar» localhost.", "It starts with network.proxy. and is about «hijacking» localhost."),
    sol: "network.proxy.allow_hijacking_localhost", check: oneOf(/^network\.proxy\.allow_hijacking_localhost(\s*=\s*true)?$/),
    why: L("Firefox no manda localhost al proxy por seguridad. El navegador que abre ZAP desde Manual Explore ya lo trae resuelto.", "Firefox does not send localhost to the proxy for safety. The browser ZAP opens from Manual Explore already handles it.") },
  { id: "s02-4", k: "cmd", t: L("El fichero que dice dónde no mirar", "The file that says where not to look"),
    q: L("A través de ZAP, pide a Juice Shop el fichero que indica a los buscadores qué no deben visitar.", "Through ZAP, request from Juice Shop the file that tells search engines what not to visit."),
    hint: L("Está siempre en la raíz y se llama robots.txt.", "It always lives at the root and is called robots.txt."),
    sol: "curl -x http://localhost:8080 http://localhost:3000/robots.txt", check: curlTask((c, u) => (!at(u, "localhost:3000", "/robots.txt") ? no("Ese no es el fichero, o no está en la raíz de Juice Shop.", "That is not the file, or it is not at Juice Shop's root.") : viaZap(c) || YES)),
    why: L("Responde «Disallow: /ftp». No protege nada: solo pide a los buscadores que no entren, y de paso te enseña una carpeta interesante (WSTG-INFO-03).", "It answers «Disallow: /ftp». It protects nothing: it only asks search engines to stay out, and shows you an interesting folder on the way (WSTG-INFO-03).") },
  /* ---------- S03 ---------- */
  { id: "s03-1", k: "regex", t: L("El contexto exacto", "The exact context"),
    q: L("Escribe la expresión que mete en el contexto todo Juice Shop y nada más. ZAP la compara con la URL completa.", "Write the expression that puts all of Juice Shop in the context and nothing else. ZAP matches it against the full URL."),
    yes: ["http://localhost:3000", "http://localhost:3000/", "http://localhost:3000/rest/products/search?q=apple", "http://localhost:3000/assets/public/main.js"], not: ["http://localhost:30001/", "http://localhost:4280/login.php", "https://ejemplo.com/?u=http://localhost:3000/"],
    hint: L("«http://localhost:3000.*» casi vale, pero también acepta el puerto 30001. Haz que lo que sigue al puerto sea una barra y lo que sea, o nada: (…)?", "«http://localhost:3000.*» almost works, but it also accepts port 30001. Make what follows the port a slash and anything, or nothing: (…)?"),
    sol: "http://localhost:3000(/.*)?",
    why: L("ZAP propone «http://localhost:3000.*», que mete también el puerto 30001. En tu equipo da igual; en un encargo, atacar el puerto de al lado es salirse del alcance.", "ZAP suggests «http://localhost:3000.*», which also takes port 30001. On your machine it does not matter; on a job, attacking the port next door is out of scope.") },
  { id: "s03-2", k: "text", t: L("Puntos de entrada de una petición", "Entry points in a request"),
    q: L("Has buscado «apple» y has entrado en tu cuenta. Escribe los nombres de los tres parámetros que el usuario controla en estas dos peticiones, separados por comas.", "You searched for «apple» and logged in. Write the names of the three parameters the user controls in these two requests, separated by commas."),
    ctx: "GET /rest/products/search?q=apple HTTP/1.1\nHost: localhost:3000\n\nPOST /rest/user/login HTTP/1.1\nHost: localhost:3000\nContent-Type: application/json\n\n{\"email\":\"ana@lab.test\",\"password\":\"secreta\"}",
    hint: L("Uno viaja en la URL, detrás de la interrogación. Los otros dos, en el cuerpo JSON.", "One travels in the URL, after the question mark. The other two, in the JSON body."),
    sol: "q, email, password", check: setOf("q", "email", "password"),
    why: L("Cada uno es un sitio donde probar entradas. Esta lista es la base de WSTG-INFO-06: lo que no apuntas aquí, luego no lo pruebas.", "Each one is a place to try inputs. This list is the base of WSTG-INFO-06: what you do not write down here, you will not test later.") },
  { id: "s03-3", k: "pick", t: L("El HUD no aparece", "The HUD does not show up"),
    q: L("Abres Juice Shop en Firefox desde Manual Explore con el HUD activado. ZAP registra el tráfico, pero los botones no salen. ¿Qué miras primero?", "You open Juice Shop in Firefox from Manual Explore with the HUD enabled. ZAP logs the traffic, but the buttons do not show. What do you check first?"),
    opts: [[L("El puerto del proxy", "The proxy port"), L("Si el tráfico llega a ZAP, el proxy está bien.", "If traffic reaches ZAP, the proxy is fine.")], [L("La Root CA", "The Root CA"), L("El navegador lanzado por ZAP ya acepta sus certificados, y Juice Shop va por HTTP.", "The browser ZAP launches already accepts its certificates, and Juice Shop runs over HTTP.")], [L("La protección contra rastreo mejorada", "Enhanced Tracking Protection"), null], [L("El modo de ZAP", "ZAP's mode"), L("El modo limita los ataques, no lo que se dibuja en la página.", "The mode limits attacks, not what is drawn on the page.")]], sol: 2,
    why: L("El HUD se dibuja con marcos de otro origen dentro de la página, y esa protección de Firefox puede bloquearlos. Quítala solo en el perfil de laboratorio.", "The HUD is drawn with frames from another origin inside the page, and that Firefox protection can block them. Turn it off in the lab profile only.") },
  { id: "s03-4", k: "text", t: L("El parámetro que señala a otro", "The parameter that points to someone else"),
    q: L("Quieres saber si puedes meter cosas en la cesta de otra persona. ¿Qué parámetro cambiarías?", "You want to know whether you can put things in someone else's basket. Which parameter would you change?"),
    ctx: "POST /api/BasketItems/ HTTP/1.1\nHost: localhost:3000\nAuthorization: Bearer eyJ0eXAi…\nContent-Type: application/json\n\n{\"ProductId\":24,\"BasketId\":\"6\",\"quantity\":1}",
    hint: L("Busca el identificador de algo que pertenece a un usuario concreto.", "Look for the identifier of something that belongs to a specific user."),
    sol: "BasketId", check: s => (/^["']?basketid["']?$/i.test(s.trim()) ? YES : /^["']?(productid|quantity)["']?$/i.test(s.trim()) ? no("Ese cambia qué compras o cuánto, no de quién es la cesta.", "That one changes what or how much you buy, not whose basket it is.") : /authorization/i.test(s) ? no("Esa cabecera dice quién eres: si la cambias, entras como otro y ya no pruebas el control de acceso.", "That header says who you are: change it and you log in as someone else, so you no longer test access control.") : null),
    why: L("Sigues siendo tú (el Bearer no cambia) y pides algo de otro: así se busca una referencia directa insegura.", "You are still you (the Bearer does not change) and you ask for something that belongs to someone else: that is how you look for an insecure direct object reference.") },
  /* ---------- S04 ---------- */
  { id: "s04-1", k: "pick", t: L("Siete páginas y ninguna ruta", "Seven pages and no routes"),
    q: L("El spider tradicional termina en segundos contra una aplicación Angular y apenas encuentra ficheros .js e imágenes. ¿Qué haces?", "The traditional spider finishes in seconds against an Angular app and finds little more than .js files and images. What do you do?"),
    opts: [[L("Subir la profundidad máxima", "Raise the maximum depth"), L("No es cuestión de profundidad: en el HTML no hay enlaces que seguir.", "Depth is not the issue: there are no links to follow in the HTML.")], [L("Lanzar además el Client Spider", "Run the Client Spider as well"), null], [L("Pasar ya al escaneo activo", "Move on to the active scan"), L("El escaneo activo ataca lo que hay en el árbol: con el árbol vacío no prueba casi nada.", "The active scan attacks what is in the tree: with an empty tree it tests almost nothing.")], [L("Darlo por bueno: la aplicación es pequeña", "Accept it: the app is small"), L("Lo pequeño es lo que ha visto el spider, no la aplicación.", "What is small is what the spider saw, not the app.")]], sol: 1,
    why: L("El menú lo pinta JavaScript, así que hace falta un navegador que pulse. El tradicional sigue sirviendo: es rápido y mira robots.txt, sitemap y comentarios.", "JavaScript draws the menu, so you need a browser that clicks. The traditional one is still useful: it is fast and reads robots.txt, sitemap and comments.") },
  { id: "s04-2", k: "regex", t: L("Que el spider no cierre la sesión", "Do not let the spider log out"),
    q: L("Escribe la expresión que excluye el logout de DVWA, con o sin parámetros, sin excluir nada más.", "Write the expression that excludes DVWA's logout, with or without parameters, and nothing else."),
    yes: ["http://localhost:4280/logout.php", "http://localhost:4280/logout.php?x=1"], not: ["http://localhost:4280/", "http://localhost:4280/index.php", "http://localhost:4280/logoutXphp", "http://localhost:4280/vulnerabilities/sqli/?id=logout.php"],
    hint: L("En una expresión, el punto vale por cualquier carácter: para un punto de verdad, \\. — y al final, algo que admita parámetros.", "In an expression, a dot matches any character: for a real dot, \\. — and at the end, something that allows parameters."),
    sol: "http://localhost:4280/logout\\.php.*",
    why: L("Si el spider visita el logout, el resto del escaneo va sin sesión y nadie avisa. Es lo primero que se excluye en un contexto con usuario.", "If the spider visits logout, the rest of the scan runs without a session and nobody tells you. It is the first thing to exclude in a context with a user.") },
  { id: "s04-3", k: "yaml", t: L("El spider en un plan", "The spider in a plan"),
    q: L("Escribe el trabajo que pasa el spider tradicional por el contexto juice-shop con un máximo de 2 minutos.", "Write the job that runs the traditional spider over the juice-shop context for 2 minutes at most."),
    hint: L("- type: spider, debajo parameters: y, dentro, context y maxDuration (en minutos).", "- type: spider, then parameters: and, inside it, context and maxDuration (in minutes)."),
    sol: "- type: spider\n  parameters:\n    context: juice-shop\n    maxDuration: 2", check: jobTask("spider", (j, g) => want(g, "context", "juice-shop") || want(g, "maxDuration", 2) || YES),
    why: L("Sin maxDuration el valor es 0, que significa sin límite. En una tarea automática, un tope evita que se quede toda la noche.", "Without maxDuration the value is 0, which means no limit. In an automated run, a cap stops it from going on all night.") },
  { id: "s04-4", k: "yaml", t: L("El Client Spider en un plan", "The Client Spider in a plan"),
    q: L("Ahora el Client Spider sobre el contexto juice-shop, con Firefox sin ventana y 3 minutos como máximo.", "Now the Client Spider over the juice-shop context, with windowless Firefox and 3 minutes at most."),
    hint: L("El trabajo se llama spiderClient. El navegador va en browserId y Firefox sin ventana es firefox-headless.", "The job is called spiderClient. The browser goes in browserId and windowless Firefox is firefox-headless."),
    sol: "- type: spiderClient\n  parameters:\n    context: juice-shop\n    browserId: firefox-headless\n    maxDuration: 3", check: jobTask("spiderClient", (j, g) => want(g, "context", "juice-shop") || want(g, "browserId", "firefox-headless") || want(g, "maxDuration", 3) || YES),
    why: L("El nombre no es clientSpider: ojo, porque un tipo que no existe hace fallar el plan entero. En un servidor sin pantalla, el navegador tiene que ser headless.", "The name is not clientSpider: careful, because a type that does not exist fails the whole plan. On a server with no screen, the browser has to be headless.") },
  /* ---------- S05 ---------- */
  { id: "s05-1", k: "cmd", t: L("Las cookies que te da DVWA", "The cookies DVWA gives you"),
    q: L("Pide las cabeceras de `http://localhost:4280/login.php` y enseña solo las líneas Set-Cookie, sin importar mayúsculas.", "Request the headers of `http://localhost:4280/login.php` and show only the Set-Cookie lines, ignoring case."),
    hint: L("curl -sI …, una tubería y grep -i.", "curl -sI …, a pipe and grep -i."),
    sol: "curl -sI http://localhost:4280/login.php | grep -i set-cookie",
    check: curlTask((c, u) => (!at(u, "localhost:4280", "/login.php") ? no("La página es http://localhost:4280/login.php.", "The page is http://localhost:4280/login.php.") : !c.o.head && !c.o.include && !c.o["dump-header"] ? no("Así solo ves el cuerpo: faltan las cabeceras (-I).", "This only shows the body: the headers are missing (-I).") : !isGrep(c.rest, /^\^?set-cookie:?$/i) ? no("Falta filtrar la salida por set-cookie con una tubería y grep.", "Filter the output by set-cookie with a pipe and grep.") : !c.rest.some(x => typeof x === "string" && /^-[a-z]*i|^--ignore-case$/.test(x)) ? no("El servidor escribe «Set-Cookie» y HTTP/2 lo manda en minúsculas: usa -i para que valgan las dos.", "The server writes «Set-Cookie» and HTTP/2 sends it in lowercase: use -i so both match.") : YES)),
    why: L("Salen dos: «security», que solo guarda el nivel, y «PHPSESSID», la sesión. Ninguna lleva HttpOnly ni SameSite, pero el hallazgo que importa es el de PHPSESSID.", "You get two: «security», which only stores the level, and «PHPSESSID», the session. Neither has HttpOnly or SameSite, but the finding that matters is PHPSESSID's.") },
  { id: "s05-2", k: "pick", t: L("Falta HSTS… en HTTP", "HSTS missing… over HTTP"),
    q: L("Un compañero anota como hallazgo que `http://localhost:3000` no envía Strict-Transport-Security. ¿Qué le dices?", "A colleague files as a finding that `http://localhost:3000` does not send Strict-Transport-Security. What do you tell them?"),
    opts: [[L("Es un hallazgo medio", "It is a medium finding"), L("La cabecera no haría nada: el navegador la ignora cuando llega por HTTP.", "The header would do nothing: browsers ignore it when it arrives over HTTP.")], [L("Se arregla añadiendo la cabecera", "Adding the header fixes it"), L("Sobre HTTP el navegador la descarta. Antes hace falta HTTPS.", "Over HTTP the browser discards it. HTTPS has to come first.")], [L("No aplica: el problema previo es que no hay HTTPS", "Not applicable: the earlier issue is that there is no HTTPS"), null], [L("Es un falso positivo de ZAP", "It is a ZAP false positive"), L("ZAP ni siquiera lo alerta en HTTP: lo ha escrito tu compañero.", "ZAP does not even raise it over HTTP: your colleague wrote it.")]], sol: 2,
    why: L("HSTS solo cuenta si llega por HTTPS. En una web real, el hallazgo sería que no hay HTTPS, y HSTS vendría después (WSTG-CONF-07).", "HSTS only counts when it arrives over HTTPS. On a real site the finding would be the lack of HTTPS, and HSTS would come next (WSTG-CONF-07).") },
  { id: "s05-3", k: "pick", t: L("Un número con pinta de fecha", "A number that looks like a date"),
    q: L("ZAP avisa de «Timestamp Disclosure - Unix» en phpinfo.php de DVWA, con riesgo bajo y confianza baja. ¿Cómo lo tratas?", "ZAP reports «Timestamp Disclosure - Unix» on DVWA's phpinfo.php, low risk and low confidence. How do you handle it?"),
    ctx: "GET http://dvwa/phpinfo.php\nevidence: 1798035669\nother:    1798035669, which evaluates to: 2026-12-23 14:21:09.",
    opts: [[L("Se anota como fuga de información baja", "File it as a low information leak"), L("Saber la hora del servidor no da nada a un atacante.", "Knowing the server's time gives an attacker nothing.")], [L("Es ruido, pero la página que lo enseña sí es un hallazgo", "It is noise, but the page showing it is a finding"), null], [L("Es un falso positivo: no es una fecha", "It is a false positive: it is not a date"), L("Sí lo es: es la hora de la petición. ZAP acierta; lo que pasa es que no importa.", "It is one: the time of the request. ZAP is right; it just does not matter.")], [L("Se borra la alerta y se sigue", "Delete the alert and move on"), L("Te pierdes lo que tienes delante: un phpinfo.php abierto.", "You miss what is in front of you: an exposed phpinfo.php.")]], sol: 1,
    why: L("La alerta es verdad y no sirve. Pero te ha llevado a phpinfo.php, que enseña versiones, rutas y variables del servidor: eso sí va al informe.", "The alert is true and useless. But it led you to phpinfo.php, which shows versions, paths and server variables: that does go in the report.") },
  { id: "s05-4", k: "text", t: L("La cookie bien puesta", "The cookie done right"),
    q: L("Escribe la cabecera completa con la que DVWA debería enviar la cookie PHPSESSID con valor abc123: solo por HTTPS, sin acceso desde JavaScript y sin viajar en peticiones POST que vengan de otra web.", "Write the full header DVWA should use to send the PHPSESSID cookie with value abc123: HTTPS only, no JavaScript access, and not sent on POST requests coming from another site."),
    hint: L("Set-Cookie: nombre=valor; y tres atributos: Secure, HttpOnly y SameSite.", "Set-Cookie: name=value; and three attributes: Secure, HttpOnly and SameSite."),
    sol: "Set-Cookie: PHPSESSID=abc123; Secure; HttpOnly; SameSite=Lax",
    check: s => {
      const m = /^set-cookie\s*:\s*(.*)$/i.exec(s.trim()); if (!m) return no("La cabecera empieza por «Set-Cookie:».", "The header starts with «Set-Cookie:»."); const p = m[1].split(";").map(x => x.trim()).filter(Boolean);
      if (p[0] !== "PHPSESSID=abc123") return no("Lo primero es nombre=valor: PHPSESSID=abc123.", "First comes name=value: PHPSESSID=abc123."); const a = p.slice(1).map(x => x.toLowerCase().replace(/\s*=\s*/, "="));
      if (!a.includes("secure")) return no("Todavía viajaría por HTTP.", "It would still travel over HTTP."); if (!a.includes("httponly")) return no("JavaScript todavía puede leerla con document.cookie.", "JavaScript can still read it with document.cookie.");
      const ss = a.find(x => x.startsWith("samesite")); if (!ss) return no("Falta decir qué pasa cuando la petición viene de otra web.", "Say what happens when the request comes from another site.");
      if (ss === "samesite=none") return no("SameSite=None es justo lo contrario: la manda siempre.", "SameSite=None is the opposite: it is always sent."); if (!/^samesite=(lax|strict)$/.test(ss)) return no("SameSite admite Lax, Strict o None.", "SameSite accepts Lax, Strict or None.");
      const x = a.find(y => !/^(secure|httponly|samesite=.*|path=.*|max-age=\d+|expires=.*|domain=.*|partitioned)$/.test(y)); return x ? no(`«${x}» no es un atributo de cookie.`, `«${x}» is not a cookie attribute.`) : YES;
    },
    why: L("Cada atributo tapa una vía: Secure, la escucha; HttpOnly, el robo por XSS; SameSite, parte del CSRF. Ninguno arregla el XSS ni sustituye al token (WSTG-SESS-02).", "Each attribute closes one path: Secure, eavesdropping; HttpOnly, theft through XSS; SameSite, part of CSRF. None fixes the XSS or replaces the token (WSTG-SESS-02).") },
  /* ---------- S06 ---------- */
  { id: "s06-1", k: "pick", t: L("Todo en verde y nada atacado", "All green and nothing attacked"),
    q: L("Lanzas un escaneo activo sobre `http://dvwa/vulnerabilities/sqli/` y termina sin alertas en menos de un segundo. En zap.log lees esto. ¿Qué ha pasado?", "You run an active scan on `http://dvwa/vulnerabilities/sqli/` and it ends with no alerts in under a second. This is in zap.log. What happened?"),
    ctx: "Scanning 1 node(s) from http://dvwa as admin\nstart host http://dvwa | SqlInjectionScanRule strength MEDIUM threshold MEDIUM\ncompleted host/plugin http://dvwa | SqlInjectionScanRule\n  in 0.002s with 0 message(s) sent and 0 alert(s) raised.",
    opts: [[L("La página no es vulnerable", "The page is not vulnerable"), L("No se puede saber: no ha enviado ni una petición.", "You cannot tell: it did not send a single request.")], [L("Ha escaneado un nodo sin parámetros: no había nada donde inyectar", "It scanned a node with no parameters: there was nowhere to inject"), null], [L("El umbral es demasiado alto", "The threshold is too high"), L("El umbral decide cuándo avisar, no si se ataca. Aquí hay 0 mensajes enviados.", "The threshold decides when to alert, not whether to attack. Here 0 messages were sent.")], [L("La sesión ha caducado", "The session expired"), L("Entró como admin y habría enviado peticiones igual, aunque acabaran en el login.", "It logged in as admin and would have sent requests anyway, even if they ended at the login.")]], sol: 1,
    why: L("Nos pasó de verdad al escribir el plan de este laboratorio. Con …/sqli/?id=1&Submit=Submit encontró la inyección al momento. «0 alertas» solo vale si «message(s) sent» no es 0.", "This really happened while writing this lab's plan. With …/sqli/?id=1&Submit=Submit it found the injection at once. «0 alerts» only counts if «message(s) sent» is not 0.") },
  { id: "s06-2", k: "yaml", t: L("Una política con una sola regla", "A policy with a single rule"),
    q: L("Escribe el bloque policyDefinition que apaga todas las reglas y enciende solo la 40018 (inyección SQL) con fuerza y umbral medios.", "Write the policyDefinition block that turns every rule off and turns on only 40018 (SQL injection) with medium strength and threshold."),
    hint: L("defaultThreshold: \"off\" apaga todo. Después, rules: con una lista cuyo elemento lleva id, strength y threshold.", "defaultThreshold: \"off\" turns everything off. Then rules: with a list whose item has id, strength and threshold."),
    sol: "policyDefinition:\n  defaultThreshold: \"off\"\n  rules:\n    - id: 40018\n      strength: medium\n      threshold: medium",
    check: y => {
      const p = yGet(y, "policyDefinition") || y, d = yStr(yGet(p, "defaultThreshold")), r = yList(yGet(p, "rules"));
      if (!d) return no("Falta «defaultThreshold»: sin él, todas las reglas siguen encendidas.", "«defaultThreshold» is missing: without it every rule stays on."); if (!/^off$/i.test(d)) return no(`Con «${d}» las demás reglas siguen encendidas.`, `With «${d}» the other rules stay on.`);
      if (!r.length) return no("Has apagado todo y no has encendido nada: falta la lista «rules».", "You turned everything off and nothing on: the «rules» list is missing."); if (r.length > 1) return no("Se pide una sola regla.", "Only one rule is asked for.");
      if (yStr(yGet(r[0], "id")) !== "40018") return no("La regla de inyección SQL es la 40018.", "The SQL injection rule is 40018."); for (const k of ["strength", "threshold"]) if (!/^medium$/i.test(yStr(yGet(r[0], k)))) return no(`Falta «${k}: medium» en la regla.`, `«${k}: medium» is missing from the rule.`);
      return YES;
    },
    why: L("Una política pequeña tarda segundos, hace menos ruido y te deja entender qué manda ZAP. El «off» va entre comillas porque algunos lectores de YAML lo toman por un «no».", "A small policy takes seconds, makes less noise and lets you see what ZAP sends. Quote «off», because some YAML readers take it for a «no».") },
  { id: "s06-3", k: "yaml", t: L("Un ataque con sesión y con tope", "An attack with a session and a cap"),
    q: L("Escribe el trabajo de escaneo activo sobre el contexto dvwa, como el usuario admin y con un tope total de 5 minutos.", "Write the active scan job for the dvwa context, as user admin and with a total cap of 5 minutes."),
    hint: L("El tope de todo el escaneo es maxScanDurationInMins; maxRuleDurationInMins es el de cada regla.", "The cap for the whole scan is maxScanDurationInMins; maxRuleDurationInMins is per rule."),
    sol: "- type: activeScan\n  parameters:\n    context: dvwa\n    user: admin\n    maxScanDurationInMins: 5", check: jobTask("activeScan", (j, g) => want(g, "context", "dvwa") || want(g, "user", "admin") || (!g("maxScanDurationInMins") && g("maxRuleDurationInMins") ? no("Eso limita cada regla, no el escaneo entero.", "That limits each rule, not the whole scan.") : want(g, "maxScanDurationInMins", 5)) || YES),
    why: L("Sin «user» atacaría la página de login. Sin tope, un escaneo completo puede durar horas y molestar a quien use la aplicación.", "Without «user» it would attack the login page. Without a cap, a full scan may take hours and bother whoever uses the app.") },
  { id: "s06-4", k: "cmd", t: L("Confirma la inyección a mano", "Confirm the injection by hand"),
    q: L("ZAP dice que el parámetro id de `http://localhost:4280/vulnerabilities/sqli/` es inyectable. Demuéstralo con curl: usa la sesión de `cookies.txt`, manda `id` con `1' OR '1'='1` y también `Submit=Submit`.", "ZAP says the id parameter of `http://localhost:4280/vulnerabilities/sqli/` is injectable. Prove it with curl: use the session in `cookies.txt`, send `id` as `1' OR '1'='1` and also `Submit=Submit`."),
    hint: L("Con -G y --data-urlencode curl codifica por ti. El valor lleva comillas simples: enciérralo entre comillas dobles.", "With -G and --data-urlencode curl does the encoding. The value has single quotes: wrap it in double quotes."),
    sol: "curl -s -b cookies.txt -G --data-urlencode \"id=1' OR '1'='1\" -d Submit=Submit http://localhost:4280/vulnerabilities/sqli/",
    check: curlTask((c, u) => {
      if (!at(u, "localhost:4280", "/vulnerabilities/sqli/")) return no("La página es http://localhost:4280/vulnerabilities/sqli/.", "The page is http://localhost:4280/vulnerabilities/sqli/.");
      if (!c.o.get && (c.o.data || c.o["data-urlencode"])) return no("Sin -G, curl lo manda por POST y esta página lee la URL.", "Without -G, curl sends it as POST and this page reads the URL.");
      if (!(c.o.cookie || []).some(x => /cookies\.txt$/.test(x))) return no("Sin la sesión, DVWA te manda al login: falta -b cookies.txt.", "Without the session, DVWA sends you to the login: -b cookies.txt is missing.");
      if (/ /.test(c.u[0]) || (c.o.data || []).some(x => / /.test(x))) return no("Hay espacios sin codificar: usa --data-urlencode.", "There are unencoded spaces: use --data-urlencode.");
      const id = u.searchParams.get("id"); if (id == null) return no("Falta el parámetro id.", "The id parameter is missing."); if (!/^\d*'\s*or\s*'1'\s*=\s*'1$/i.test(id)) return no(`Al servidor le llega id=${id}. Revisa las comillas.`, `The server receives id=${id}. Check the quotes.`);
      return u.searchParams.get("Submit") === "Submit" ? YES : no("DVWA no hace la consulta si no llega Submit=Submit.", "DVWA does not run the query unless Submit=Submit arrives.");
    }),
    why: L("En vez de un usuario salen los cinco. Eso es la prueba: tu texto ha cambiado la consulta. Compárala con id=1, que devuelve uno. La sesión se guarda con ./lab/lab.sh cookies.", "Instead of one user you get all five. That is the proof: your text changed the query. Compare with id=1, which returns one. Save the session with ./lab/lab.sh cookies.") },
  /* ---------- S07 ---------- */
  { id: "s07-1", k: "regex", find: true, t: L("¿Cómo sabe ZAP que sigue dentro?", "How does ZAP know it is still in?"),
    q: L("Escribe un indicador de sesión iniciada para DVWA: algo que aparezca en las páginas con sesión y nunca en el login. ZAP lo busca dentro de la respuesta.", "Write a logged-in indicator for DVWA: something that appears on pages with a session and never on the login. ZAP searches for it inside the response."),
    yes: ["<li class=\"\"><a href=\"logout.php\">Logout</a></li>", "<div id=\"menu\">…<a href=\"../../logout.php\">Logout</a>…"], not: ["<form action=\"login.php\" method=\"post\">", "<title>Login :: Damn Vulnerable Web Application (DVWA)</title>"],
    hint: L("El enlace para salir solo se pinta cuando has entrado. \\Q y \\E marcan un texto literal, con sus puntos.", "The link to leave is only drawn once you are in. \\Q and \\E mark literal text, dots included."),
    sol: "\\Qlogout.php\\E",
    why: L("Elige algo que solo exista con sesión. «Damn Vulnerable» sale también en el login: ZAP creería que está dentro cuando no lo está.", "Pick something that only exists with a session. «Damn Vulnerable» is on the login too: ZAP would think it is in when it is not.") },
  { id: "s07-2", k: "yaml", t: L("El usuario del contexto", "The context's user"),
    q: L("Escribe el bloque users con un usuario llamado admin y sus credenciales de DVWA: usuario admin y contraseña password.", "Write the users block with a user named admin and its DVWA credentials: username admin and password password."),
    hint: L("users: es una lista. Cada elemento tiene name y credentials, y dentro de credentials van username y password.", "users: is a list. Each item has name and credentials, and credentials holds username and password."),
    sol: "users:\n  - name: admin\n    credentials:\n      username: admin\n      password: password",
    check: y => { const u = yList(yGet(y, "users") || y)[0]; if (!u) return no("«users» es una lista: cada usuario empieza por un guion.", "«users» is a list: each user starts with a dash."); if (yStr(yGet(u, "name")) !== "admin") return no("Falta «name: admin»: es como lo llamarán los trabajos.", "«name: admin» is missing: it is how the jobs will call it."); const c = yGet(u, "credentials"); if (!c) return no(yGet(u, "username") ? "El usuario y la contraseña van dentro de «credentials»." : "Falta «credentials».", yGet(u, "username") ? "Username and password go inside «credentials»." : "«credentials» is missing."); return yStr(yGet(c, "username")) !== "admin" ? no("Falta «username: admin».", "«username: admin» is missing.") : yStr(yGet(c, "password")) !== "password" ? no("Falta «password: password».", "«password: password» is missing.") : YES; },
    why: L("«name» es la etiqueta que usan los trabajos (user: admin); «username», lo que se escribe en el login. En un encargo real, la contraseña va en una variable de entorno: ${DVWA_PASS}.", "«name» is the label jobs use (user: admin); «username» is what gets typed in the login. On a real job, keep the password in an environment variable: ${DVWA_PASS}.") },
  { id: "s07-3", k: "yaml", t: L("Preguntar cada 30 peticiones", "Ask every 30 requests"),
    q: L("Escribe el bloque verification que pregunta a `http://dvwa/index.php` cada 30 peticiones y busca logout.php para saber si la sesión sigue viva.", "Write the verification block that polls `http://dvwa/index.php` every 30 requests and looks for logout.php to know whether the session is alive."),
    hint: L("method: poll, pollUrl, pollFrequency, pollUnits: requests y loggedInRegex. Usa comillas simples si pones una barra invertida.", "method: poll, pollUrl, pollFrequency, pollUnits: requests and loggedInRegex. Use single quotes if you write a backslash."),
    sol: "verification:\n  method: poll\n  pollUrl: http://dvwa/index.php\n  pollFrequency: 30\n  pollUnits: requests\n  loggedInRegex: '\\Qlogout.php\\E'",
    check: y => { const v = yGet(y, "verification") || y, g = k => yStr(yGet(v, k)); for (const [k, w] of [["method", "poll"], ["pollUrl", "http://dvwa/index.php"], ["pollFrequency", "30"], ["pollUnits", "requests"]]) { if (!g(k)) return no(`Falta «${k}».`, `«${k}» is missing.`); if (g(k) !== w) return no(`«${k}» vale «${g(k)}» y no es lo que se pide.`, `«${k}» is «${g(k)}», which is not what was asked.`); } const r = g("loggedInRegex"); if (!r) return no("Falta «loggedInRegex»: qué texto demuestra que estás dentro.", "«loggedInRegex» is missing: which text proves you are in."); const x = javaRegex(r, true); return x && x.test('<a href="logout.php">Logout</a>') && !x.test('<form action="login.php">') ? YES : no("Esa expresión no encuentra el enlace a logout.php, o también acierta en el login.", "That expression does not find the logout.php link, or it also matches the login."); },
    why: L("Con «poll» ZAP pregunta a una página fija, así que no depende de lo que esté escaneando. Si la respuesta dice que está fuera, vuelve a entrar.", "With «poll» ZAP asks a fixed page, so it does not depend on what it is scanning. If the answer says it is out, it logs back in.") },
  { id: "s07-4", k: "pick", t: L("La misma sesión antes y después", "The same session before and after"),
    q: L("Comparas la cookie de sesión antes de entrar y justo después de poner la contraseña correcta. ¿Qué te preocupa?", "You compare the session cookie before logging in and right after entering the correct password. What worries you?"),
    ctx: "antes  · before   Cookie: PHPSESSID=9f1c2ab7…\nlogin  · login    302 Found   Location: index.php\ndespués · after   Cookie: PHPSESSID=9f1c2ab7…",
    opts: [[L("Nada: es la misma sesión", "Nothing: it is the same session"), L("Ese es el fallo: al subir de privilegios, el identificador debe cambiar.", "That is the flaw: when privileges go up, the identifier must change.")], [L("Fijación de sesión", "Session fixation"), null], [L("Que la cookie es corta", "The cookie is short"), L("Aquí se ha recortado para enseñarla. La longitud no es lo que se compara.", "It is trimmed for display. Length is not what you are comparing.")], [L("El código 302", "The 302 status"), L("Redirigir después de entrar es lo normal.", "Redirecting after login is normal.")]], sol: 1,
    why: L("Si alguien consigue que uses un identificador que ya conoce, cuando entres tendrá tu sesión. Se arregla generando uno nuevo en cada login (WSTG-SESS-03).", "If someone gets you to use an identifier they already know, they own your session once you log in. The fix is a new one on every login (WSTG-SESS-03).") },
  /* ---------- S08 ---------- */
  { id: "s08-1", k: "req", t: L("Baja el nivel de seguridad", "Lower the security level"),
    q: L("Has parado esta petición con un breakpoint. Cámbiala para que DVWA la trate con el nivel «low», sin perder tu sesión.", "You stopped this request with a breakpoint. Change it so that DVWA handles it at the «low» level, without losing your session."),
    pre: "GET /vulnerabilities/sqli/?id=1&Submit=Submit HTTP/1.1\nHost: localhost:4280\nCookie: security=impossible; PHPSESSID=98ba62b49ba4da84\n",
    hint: L("El nivel viaja en una cookie que controlas tú.", "The level travels in a cookie you control."),
    sol: "GET /vulnerabilities/sqli/?id=1&Submit=Submit HTTP/1.1\nHost: localhost:4280\nCookie: security=low; PHPSESSID=98ba62b49ba4da84\n",
    check: r => { const c = Object.fromEntries((r.h.get("cookie") || "").split(";").map(x => x.trim().split("="))); if (r.m !== "GET" || r.t !== "/vulnerabilities/sqli/?id=1&Submit=Submit") return no("Has tocado la primera línea: el nivel no está ahí.", "You changed the first line: the level is not there."); if (c.PHPSESSID !== "98ba62b49ba4da84") return no("Has roto la sesión: PHPSESSID tiene que quedarse igual.", "You broke the session: PHPSESSID must stay as it was."); return c.security === "low" ? YES : no(`La cookie security vale «${c.security ?? "(nada)"}».`, `The security cookie is «${c.security ?? "(nothing)"}».`); },
    why: L("El servidor se fía de un ajuste que guarda el navegador. Todo lo que viaja en la petición lo controla quien la manda: así se busca un permiso o un precio puesto en el cliente.", "The server trusts a setting the browser keeps. Whoever sends the request controls everything in it: that is how you look for a permission or a price kept on the client.") },
  { id: "s08-2", k: "req", t: L("La cesta de al lado", "The basket next door"),
    q: L("Esta es la petición que pide tu cesta (la 6). Cámbiala para comprobar si puedes ver la 1 siendo el mismo usuario.", "This request asks for your basket (number 6). Change it to check whether you can see number 1 as the same user."),
    pre: "GET /rest/basket/6 HTTP/1.1\nHost: localhost:3000\nAuthorization: Bearer eyJ0eXAi.miToken.firma\nAccept: application/json\n",
    hint: L("Solo cambia el número de la ruta. Si tocas el Bearer, ya no eres el mismo usuario.", "Only the number in the path changes. Touch the Bearer and you are no longer the same user."),
    sol: "GET /rest/basket/1 HTTP/1.1\nHost: localhost:3000\nAuthorization: Bearer eyJ0eXAi.miToken.firma\nAccept: application/json\n",
    check: r => (r.h.get("authorization") !== "Bearer eyJ0eXAi.miToken.firma" ? no("Has cambiado quién eres: el Authorization tiene que quedarse igual.", "You changed who you are: Authorization must stay as it was.") : r.m !== "GET" ? no("Se trata de leerla: sigue siendo GET.", "The point is to read it: it is still GET.") : r.t === "/rest/basket/1" ? YES : no(`Pides ${r.t} y la cesta es la 1.`, `You ask for ${r.t} and the basket is number 1.`)),
    why: L("Si responde 200 con productos que no son tuyos, el servidor comprueba que has entrado, pero no que la cesta sea tuya. Un escáner no lo ve: para él es una respuesta normal.", "If it answers 200 with products that are not yours, the server checks that you are logged in but not that the basket is yours. A scanner cannot see it: to it, that is a normal response.") },
  { id: "s08-3", k: "text", t: L("Ese texto acabado en =", "That text ending in ="),
    q: L("En una cabecera Authorization: Basic encuentras este valor. ¿Qué dice al decodificarlo en Encode/Decode/Hash?", "You find this value in an Authorization: Basic header. What does it say once decoded in Encode/Decode/Hash?"),
    ctx: "Authorization: Basic YWRtaW46cGFzc3dvcmQ=",
    hint: L("Es Base64. En la terminal: echo 'YWRtaW46cGFzc3dvcmQ=' | base64 -d", "It is Base64. In the terminal: echo 'YWRtaW46cGFzc3dvcmQ=' | base64 -d"),
    sol: "admin:password", check: oneOf(/^admin:password$/),
    why: L("Base64 no cifra: cualquiera lo deshace sin clave. Por HTTP, mandar Basic es mandar la contraseña en claro.", "Base64 does not encrypt: anyone can undo it without a key. Over HTTP, sending Basic means sending the password in the clear.") },
  { id: "s08-4", k: "cmd", t: L("El login de Juice Shop, a mano", "Juice Shop's login, by hand"),
    q: L("Repite con curl el login de Juice Shop: manda a `http://localhost:3000/rest/user/login` un JSON con `email` `ana@lab.test` y `password` `secreta`.", "Replay Juice Shop's login with curl: send to `http://localhost:3000/rest/user/login` a JSON with `email` `ana@lab.test` and `password` `secreta`."),
    hint: L("-H 'Content-Type: application/json' y -d con el JSON entre comillas simples. Con -d ya es POST.", "-H 'Content-Type: application/json' and -d with the JSON in single quotes. -d already makes it a POST."),
    sol: "curl -H 'Content-Type: application/json' -d '{\"email\":\"ana@lab.test\",\"password\":\"secreta\"}' http://localhost:3000/rest/user/login",
    check: curlTask((c, u) => {
      if (!at(u, "localhost:3000", "/rest/user/login")) return no("La ruta es /rest/user/login en el puerto 3000.", "The path is /rest/user/login on port 3000."); const d = (c.o.json || c.o.data || c.o["data-raw"] || c.o["data-binary"] || [])[0]; if (!d) return no("Falta el cuerpo de la petición (-d).", "The request body is missing (-d).");
      if (c.o.request && c.o.request[0] !== "POST") return no("El login va por POST.", "Login uses POST."); if (c.o.head || c.o.get) return no("Con esa opción deja de ser un POST con cuerpo.", "With that option it is no longer a POST with a body.");
      let j; try { j = JSON.parse(d); } catch { return no(`Al servidor le llega ${d.slice(0, 60)}, que no es JSON válido: las claves y los textos llevan comillas dobles.`, `The server receives ${d.slice(0, 60)}, which is not valid JSON: keys and strings need double quotes.`); }
      if (j?.email !== "ana@lab.test" || j?.password !== "secreta") return no("El JSON es válido, pero email o password no son los que se piden.", "The JSON is valid, but email or password are not the ones asked for.");
      return c.o.json || (c.o.header || []).some(h => /^content-type:\s*application\/json/i.test(h)) ? YES : no("Sin Content-Type, curl dice que es un formulario y el servidor no lee el JSON.", "Without Content-Type, curl says it is a form and the server does not read the JSON.");
    }),
    why: L("Ese usuario no existe, así que responde 401: también es evidencia. Ahora puedes cambiar una sola cosa cada vez y comparar.", "That user does not exist, so you get a 401: that is evidence too. Now you can change one thing at a time and compare.") },
  /* ---------- S09 ---------- */
  { id: "s09-1", k: "text", t: L("La fila que canta", "The odd one out"),
    q: L("Has pasado el fuzzer por el parámetro id. ¿Qué fila mirarías primero? Escribe su número.", "You ran the fuzzer on the id parameter. Which row would you look at first? Write its number."),
    ctx: " #  payload        code  time   size\n 1  2              200    12ms  4 531\n 2  99             200    11ms  4 470\n 3  abc            200    12ms  4 470\n 4  1' OR '1'='1   200    13ms  4 895\n 5  <b>x</b>       200    12ms  4 470\n 6  -1             200    11ms  4 470",
    hint: L("Todas dan 200 y tardan igual. Queda una columna.", "They all return 200 and take the same time. One column is left."),
    sol: "4", check: s => (/^#?\s*4$/.test(s.trim()) ? YES : /^#?\s*1$/.test(s.trim()) ? no("Esa es la respuesta normal de un usuario que existe. Hay una más grande.", "That is the normal answer for a user that exists. There is a bigger one.") : null),
    why: L("4 470 es «no hay nadie», 4 531 es «un usuario» y 4 895 son varios. El código no cambia: el tamaño es lo que delata la inyección. (Valores de ejemplo.)", "4,470 means «nobody», 4,531 «one user» and 4,895 several. The status does not change: the size is what gives the injection away. (Sample values.)") },
  { id: "s09-2", k: "text", t: L("¿Cuántas peticiones van a salir?", "How many requests will go out?"),
    q: L("Marcas dos posiciones, usuario y contraseña, con una lista de 10 y otra de 200. ¿Cuántas peticiones manda el fuzzer?", "You mark two positions, user and password, with a list of 10 and another of 200. How many requests does the fuzzer send?"),
    hint: L("Prueba cada usuario con cada contraseña.", "It tries each user with each password."),
    sol: "2000", check: s => (/^2[.,\s]?000$/.test(s.trim()) ? YES : /^210$/.test(s.trim()) ? no("Eso sería probar las listas por separado. Combina todas con todas.", "That would be trying the lists separately. It combines all with all.") : null),
    why: L("Se multiplican, no se suman. Calcúlalo antes de pulsar: con bloqueo de cuentas, 200 intentos por usuario dejan a gente fuera.", "They multiply, not add up. Work it out before you click: with account lockout, 200 tries per user lock people out.") },
  { id: "s09-3", k: "cmd", t: L("¿Vuelve la etiqueta sin escapar?", "Does the tag come back unescaped?"),
    q: L("Comprueba el XSS reflejado de `http://localhost:4280/vulnerabilities/xss_r/` sin lanzar nada: con la sesión de `cookies.txt`, manda `name` con `<b>zap7</b>` y busca ese mismo texto en la respuesta.", "Check the reflected XSS on `http://localhost:4280/vulnerabilities/xss_r/` without firing anything: with the session in `cookies.txt`, send `name` as `<b>zap7</b>` and look for that same text in the response."),
    hint: L("-G y --data-urlencode 'name=…' para mandarlo; una tubería y grep '<b>zap7</b>' para buscarlo.", "-G and --data-urlencode 'name=…' to send it; a pipe and grep '<b>zap7</b>' to look for it."),
    sol: "curl -s -b cookies.txt -G --data-urlencode 'name=<b>zap7</b>' http://localhost:4280/vulnerabilities/xss_r/ | grep '<b>zap7</b>'",
    check: curlTask((c, u) => (!at(u, "localhost:4280", "/vulnerabilities/xss_r/") ? no("La página es /vulnerabilities/xss_r/ en el puerto 4280.", "The page is /vulnerabilities/xss_r/ on port 4280.") : !c.o.get && (c.o.data || c.o["data-urlencode"]) ? no("Sin -G va por POST y esta página lee la URL.", "Without -G it goes as POST and this page reads the URL.") : u.searchParams.get("name") !== "<b>zap7</b>" ? no(`Al servidor le llega name=${u.searchParams.get("name") ?? "(nada)"}.`, `The server receives name=${u.searchParams.get("name") ?? "(nothing)"}.`) : !(c.o.cookie || []).some(x => /cookies\.txt$/.test(x)) ? no("Falta la sesión: -b cookies.txt.", "The session is missing: -b cookies.txt.") : !isGrep(c.rest, /<b>zap7<\/b>/) ? no("Falta buscar la etiqueta entera en la respuesta: si buscas solo zap7, también saldría escapada.", "Look for the whole tag in the response: if you only search for zap7, it would also show up escaped.") : YES)),
    why: L("Si vuelve <b>zap7</b> tal cual, tu HTML entra en la página y hay XSS. Si vuelve &lt;b&gt;, está escapado. Una etiqueta inofensiva basta para demostrarlo.", "If <b>zap7</b> comes back as is, your HTML gets into the page and there is XSS. If &lt;b&gt; comes back, it is escaped. A harmless tag is enough to prove it.") },
  { id: "s09-4", k: "pick", t: L("Una respuesta tarda 5 segundos", "One response takes 5 seconds"),
    q: L("Con `id=1' AND SLEEP(5)-- -` una petición ha tardado 5,1 s. Las demás, 12 ms. ¿Qué haces antes de escribir el hallazgo?", "With `id=1' AND SLEEP(5)-- -` one request took 5.1 s. The others, 12 ms. What do you do before writing the finding?"),
    opts: [[L("Nada: 5 segundos es prueba suficiente", "Nothing: 5 seconds is proof enough"), L("Una sola medida puede ser casualidad: el servidor pudo estar ocupado.", "A single measurement may be chance: the server could have been busy.")], [L("Repetir con SLEEP(0), SLEEP(2) y SLEEP(5) varias veces", "Repeat with SLEEP(0), SLEEP(2) and SLEEP(5) several times"), null], [L("Probar con SLEEP(60)", "Try SLEEP(60)"), L("Dejas una conexión colgada un minuto y sigues sin tener con qué comparar.", "You leave a connection hanging for a minute and still have nothing to compare with.")], [L("Descartarla: el tamaño no cambia", "Dismiss it: the size does not change"), L("En una inyección a ciegas el tamaño no cambia: el tiempo es la única señal.", "In a blind injection the size does not change: time is the only signal.")]], sol: 1,
    why: L("Si la espera sigue al número que tú pones, y con 0 no hay espera, la controlas tú. Eso ya no es casualidad.", "If the wait follows the number you set, and there is no wait with 0, you control it. That is no longer chance.") },
  /* ---------- S10 ---------- */
  { id: "s10-1", k: "pick", t: L("Un error de SQL en un README", "An SQL error in a README"),
    q: L("Esta alerta salió de verdad al escanear DVWA: «Application Error Disclosure», riesgo medio. ¿Qué veredicto le das?", "This alert really came up when scanning DVWA: «Application Error Disclosure», medium risk. What is your verdict?"),
    ctx: "GET http://dvwa/README.ar.md\nevidence: Can't connect to local",
    opts: [[L("Confirmada: el servidor enseña errores", "Confirmed: the server shows errors"), L("El servidor no ha fallado: ese texto está escrito en un fichero de ayuda.", "The server did not fail: that text is written in a help file.")], [L("Falso positivo: es documentación que explica ese error", "False positive: it is documentation explaining that error"), null], [L("Confirmada, pero de riesgo bajo", "Confirmed, but low risk"), L("Bajar el riesgo no lo arregla: el fallo que describe la alerta no existe.", "Lowering the risk does not fix it: the flaw the alert describes does not exist.")], [L("No se puede saber sin el código fuente", "You cannot tell without the source code"), L("Basta con abrir la página y leer lo que rodea a la evidencia.", "Opening the page and reading around the evidence is enough.")]], sol: 1,
    why: L("ZAP busca frases típicas de error y esa estaba en las instrucciones. Lo que sí puedes anotar es otra cosa: que el servidor publica sus README.", "ZAP looks for typical error phrases and that one was in the instructions. What you can note is something else: the server publishes its README files.") },
  { id: "s10-2", k: "text", t: L("¿En qué prueba de la WSTG va?", "Which WSTG test is it?"),
    q: L("Confirmas «Cookie No HttpOnly Flag» en PHPSESSID. ¿Con qué identificador de la WSTG v4.2 la clasificas?", "You confirm «Cookie No HttpOnly Flag» on PHPSESSID. Which WSTG v4.2 identifier do you file it under?"),
    hint: L("Categoría de gestión de sesiones, la prueba de los atributos de las cookies.", "Session management category, the test about cookie attributes."),
    sol: "WSTG-SESS-02", check: s => (/^(wstg[-\s]?)?(v42[-\s]?)?sess[-\s]?0?2$/i.test(s.trim()) ? YES : /sess/i.test(s) ? no("La categoría es esa, pero el número no.", "The category is right, but the number is not.") : null),
    why: L("Agrupa por causa: HttpOnly, Secure y SameSite de la misma cookie son un hallazgo, no tres.", "Group by cause: HttpOnly, Secure and SameSite on the same cookie are one finding, not three.") },
  { id: "s10-3", k: "cmd", t: L("Solo las altas, desde el JSON", "Just the high ones, from the JSON"),
    q: L("Con jq, saca el nombre de las alertas de riesgo alto de lab/reports/dvwa-inyeccion.json, sin comillas. En ZAP, alto es `riskcode` `\"3\"`, y es un texto.", "With jq, print the names of the high-risk alerts in lab/reports/dvwa-inyeccion.json, without quotes. In ZAP, high is `riskcode` `\"3\"`, and it is a string."),
    hint: L("Recorre .site[].alerts[], filtra con select(.riskcode == \"3\") y quédate con .alert. -r quita las comillas.", "Walk .site[].alerts[], filter with select(.riskcode == \"3\") and keep .alert. -r drops the quotes."),
    sol: "jq -r '.site[].alerts[] | select(.riskcode == \"3\") | .alert' lab/reports/dvwa-inyeccion.json",
    check: a => {
      if (a[0] !== "jq") return no("Se pide con jq.", "Use jq."); const x = a.slice(1).filter(s => typeof s === "string"), f = x.filter(s => !/^-/.test(s)), q = (f[0] || "").replace(/\s+/g, "");
      if (a.some(s => typeof s === "object" && s.op === "|") && !/\|/.test(f[0] || "")) return no("La tubería de jq va dentro de las comillas; fuera, la interpreta la terminal.", "jq's pipe goes inside the quotes; outside, the shell takes it.");
      if (!/dvwa-inyeccion\.json$/.test(f[1] || "") && !a.some((s, i) => s?.op === "<" && /dvwa-inyeccion\.json$/.test(a[i + 1] || ""))) return no("Falta el fichero: lab/reports/dvwa-inyeccion.json.", "The file is missing: lab/reports/dvwa-inyeccion.json.");
      if (/riskcode==3/.test(q)) return no("riskcode es un texto: 3 sin comillas es un número y no coincide con ninguno.", "riskcode is a string: 3 without quotes is a number and matches none."); if (!/^\.site\[\](\||)\.?\.?alerts\[\]/.test(q.replace("|.alerts", ".alerts"))) return no("Empieza recorriendo los sitios y sus alertas: .site[].alerts[]", "Start by walking the sites and their alerts: .site[].alerts[]");
      if (!/select\(\.riskcode=="3"\)/.test(q)) return no("Falta el filtro: select(.riskcode == \"3\").", "The filter is missing: select(.riskcode == \"3\")."); if (!/\|\.(alert|name)$/.test(q)) return no("Falta quedarte solo con el nombre: | .alert", "Keep only the name: | .alert");
      return x.some(s => /^-[a-z]*r|^--raw-output$/.test(s)) ? YES : no("Sale entre comillas: falta -r.", "It comes out in quotes: -r is missing.");
    },
    why: L("Salen dos: «Cross Site Scripting (Reflected)» y «SQL Injection - MySQL». Con esto puedes comparar el escaneo de hoy con el de ayer.", "You get two: «Cross Site Scripting (Reflected)» and «SQL Injection - MySQL». With this you can compare today's scan with yesterday's.") },
  { id: "s10-4", k: "pick", t: L("De alerta a hallazgo", "From alert to finding"),
    q: L("Tienes «SQL Injection - MySQL», riesgo alto y confianza media, con la evidencia «You have an error in your SQL syntax». ¿Qué le falta para ir al informe?", "You have «SQL Injection - MySQL», high risk and medium confidence, with the evidence «You have an error in your SQL syntax». What does it need to go in the report?"),
    opts: [[L("Nada: el riesgo es alto", "Nothing: the risk is high"), L("El riesgo dice cuánto dolería si fuera verdad. Que lo sea lo tienes que demostrar tú.", "Risk says how much it would hurt if true. Proving it is true is up to you.")], [L("Subir la confianza a alta en ZAP", "Raise the confidence to high in ZAP"), L("Cambiar la etiqueta no prueba nada.", "Changing the label proves nothing.")], [L("Repetirla a mano, ver qué permite y explicar cómo se arregla", "Repeat it by hand, see what it allows and explain the fix"), null], [L("Volcar la base de datos entera", "Dump the whole database"), L("No hace falta para demostrarlo y te llevas datos que no necesitas. Con enseñar que la consulta cambia, basta.", "It is not needed to prove it and you take data you do not need. Showing that the query changes is enough.")]], sol: 2,
    why: L("Un hallazgo son cuatro cosas: dónde, la prueba que otra persona puede repetir, qué consigue un atacante y cómo se arregla. El Taller te da la primera y la segunda; las otras las escribes tú.", "A finding is four things: where, proof someone else can repeat, what an attacker gains and how to fix it. The Workshop gives you the first two; you write the rest.") },
  /* ---------- S11 ---------- */
  { id: "s11-1", k: "plan", t: L("Un plan que no arranca", "A plan that will not start"),
    q: L("Este plan tiene dos errores que ZAP no perdona. Corrígelos sin quitar ningún trabajo.", "This plan has two errors ZAP will not forgive. Fix them without removing any job."),
    pre: "env:\n  contexts:\n    - name: juice-shop\n      urls: [\"http://juice-shop:3000\"]\njobs:\n  - type: spider\n    parameters:\n      context: juiceshop\n      maxDuration: 2\n  - type: pasiveScan-wait\n    parameters:\n      maxDuration: 5\n  - type: report\n    parameters:\n      template: traditional-html\n      reportFile: informe.html\n",
    hint: L("Compara el nombre del contexto con el que usa el spider y lee despacio el segundo type.", "Compare the context name with the one the spider uses, and read the second type slowly."),
    sol: "env:\n  contexts:\n    - name: juice-shop\n      urls: [\"http://juice-shop:3000\"]\njobs:\n  - type: spider\n    parameters:\n      context: juice-shop\n      maxDuration: 2\n  - type: passiveScan-wait\n    parameters:\n      maxDuration: 5\n  - type: report\n    parameters:\n      template: traditional-html\n      reportFile: informe.html\n", need: ["spider", "passiveScan-wait", "report"],
    why: L("Los nombres van exactos: ZAP no adivina. zap.sh -cmd -autocheck plan.yaml avisa del trabajo mal escrito en segundos, pero el contexto equivocado solo lo dice al ejecutar. El Taller ve los dos.", "Names must be exact: ZAP does not guess. zap.sh -cmd -autocheck plan.yaml flags the misspelt job in seconds, but it only reports the wrong context when it runs. The Workshop catches both.") },
  { id: "s11-2", k: "plan", t: L("Funciona, pero miente", "It works, but it lies"),
    q: L("ZAP ejecuta este plan sin quejarse, pero el informe sale casi vacío. Recoloca los trabajos para que tenga sentido.", "ZAP runs this plan without complaint, but the report comes out almost empty. Reorder the jobs so it makes sense."),
    pre: "env:\n  contexts:\n    - name: juice-shop\n      urls: [\"http://juice-shop:3000\"]\njobs:\n  - type: report\n    parameters:\n      template: traditional-html\n      reportFile: informe.html\n  - type: spider\n    parameters:\n      context: juice-shop\n      maxDuration: 2\n  - type: passiveScan-config\n    parameters:\n      maxAlertsPerRule: 10\n  - type: passiveScan-wait\n    parameters:\n      maxDuration: 5\n",
    hint: L("Se ejecutan de arriba abajo: configurar, explorar, esperar al pasivo y, lo último, el informe.", "They run top to bottom: configure, explore, wait for passive and, last of all, the report."),
    sol: "env:\n  contexts:\n    - name: juice-shop\n      urls: [\"http://juice-shop:3000\"]\njobs:\n  - type: passiveScan-config\n    parameters:\n      maxAlertsPerRule: 10\n  - type: spider\n    parameters:\n      context: juice-shop\n      maxDuration: 2\n  - type: passiveScan-wait\n    parameters:\n      maxDuration: 5\n  - type: report\n    parameters:\n      template: traditional-html\n      reportFile: informe.html\n", need: ["passiveScan-config", "spider", "passiveScan-wait", "report"],
    why: L("El plan es una lista de órdenes, no una descripción: el informe solo cuenta lo que ha pasado antes que él.", "The plan is a list of orders, not a description: the report only covers what happened before it.") },
  { id: "s11-3", k: "cmd", t: L("El baseline de Docker", "The Docker baseline"),
    q: L("Lanza el baseline scan oficial con Docker contra `https://www.example.com` (la dirección de ejemplo de la documentación): monta la carpeta actual en `/zap/wrk` y guarda el informe en `informe.html`.", "Run the official baseline scan with Docker against `https://www.example.com` (the docs' sample address): mount the current folder at `/zap/wrk` and save the report to `informe.html`."),
    hint: L("docker run -v \"$(pwd)\":/zap/wrk/:rw -t zaproxy/zap-stable zap-baseline.py, y después -t con la dirección y -r con el informe.", "docker run -v \"$(pwd)\":/zap/wrk/:rw -t zaproxy/zap-stable zap-baseline.py, then -t with the address and -r with the report."),
    sol: "docker run --rm -v \"$(pwd)\":/zap/wrk/:rw -t zaproxy/zap-stable zap-baseline.py -t https://www.example.com -r informe.html",
    check: a => {
      if (a[0] === "sudo") a = a.slice(1); if (a[0] !== "docker" || a[1] !== "run") return no("Empieza por docker run.", "Start with docker run."); const im = a.findIndex(x => /^((ghcr\.io\/)?zaproxy\/(zap-stable|zaproxy|zap-weekly)|ghcr\.io\/zaproxy\/zaproxy)(:[\w.-]+)?$/.test(x)); if (im < 0) return no("Falta la imagen oficial: zaproxy/zap-stable.", "The official image is missing: zaproxy/zap-stable.");
      const d = a.slice(2, im), r = a.slice(im + 1), vol = d.flatMap((x, i) => (x === "-v" || x === "--volume" ? [d[i + 1]] : /^(-v|--volume=)./.test(x) ? [x.replace(/^(-v|--volume=)/, "")] : /^--mount/.test(x) ? [d[i + 1] || x] : []));
      if (!vol.some(x => /:\/zap\/wrk\/?(:rw)?$/.test(x || "") || /(target|dst|destination)=\/zap\/wrk/.test(x || ""))) return no("Falta montar tu carpeta en /zap/wrk antes del nombre de la imagen: sin eso, el informe se queda dentro del contenedor.", "Mount your folder at /zap/wrk before the image name: without it, the report stays inside the container.");
      if (r[0] !== "zap-baseline.py") return no(/full/.test(r[0] || "") ? "Ese es el full scan, y ataca. Se pide el baseline." : "Detrás de la imagen va el script: zap-baseline.py.", /full/.test(r[0] || "") ? "That is the full scan, and it attacks. The baseline is asked for." : "After the image comes the script: zap-baseline.py.");
      const t = r[r.indexOf("-t") + 1], o = r[r.indexOf("-r") + 1]; if (!r.includes("-t") || !/^https:\/\/www\.example\.com\/?$/.test(t || "")) return no("Falta el objetivo: -t https://www.example.com (después del script).", "The target is missing: -t https://www.example.com (after the script)."); return r.includes("-r") && /^informe\.html$/.test(o || "") ? YES : no("Falta el informe: -r informe.html.", "The report is missing: -r informe.html.");
    },
    why: L("Hay dos -t distintos: el de docker pide una terminal y el del script es el objetivo. El baseline no ataca: spider un minuto y escaneo pasivo.", "There are two different -t: docker's asks for a terminal and the script's is the target. The baseline does not attack: one minute of spider plus passive scan.") },
  { id: "s11-4", k: "text", t: L("El trabajo de CI sale con un 2", "The CI job exits with 2"),
    q: L("zap-baseline.py termina con código 2 y la CI se pone en rojo. Según la documentación, ¿qué hay en el informe: avisos (WARN) o fallos (FAIL)?", "zap-baseline.py ends with code 2 and CI turns red. According to the docs, what is in the report: warnings (WARN) or failures (FAIL)?"),
    hint: L("0 es todo bien, 1 es al menos un FAIL y 3 es cualquier otro problema.", "0 is all good, 1 is at least one FAIL and 3 is any other problem."),
    sol: "WARN", check: s => (/^(warn(ing)?s?|avisos?|advertencias?)(\s*\(warn\))?$/i.test(s.trim()) ? YES : /fail|fallo/i.test(s) ? no("Con al menos un FAIL el código sería 1.", "With at least one FAIL the code would be 1.") : null),
    why: L("2 significa al menos un WARN y ningún FAIL. Con -I los avisos no rompen la CI; con el fichero de reglas decides cuáles son FAIL y cuáles IGNORE.", "2 means at least one WARN and no FAIL. With -I warnings do not break CI; with the rules file you decide which are FAIL and which IGNORE.") },
  /* ---------- S12 ---------- */
  { id: "s12-1", k: "text", t: L("Del Repeater de Burp a ZAP", "From Burp's Repeater to ZAP"),
    q: L("En el temario dicen «mándalo al Repeater». ¿Qué add-on de ZAP hace lo mismo: reenviar una petición tantas veces como quieras cambiando algo?", "The course says «send it to Repeater». Which ZAP add-on does the same: resend a request as often as you like with changes?"),
    hint: L("El nombre es casi el verbo «pedir» en inglés.", "The name is almost the verb «request»."),
    sol: "Requester", check: s => (/^(the\s+)?(requester|(manual\s+)?request editor|manual request editor.*)$/i.test(s.trim()) ? YES : /fuzz/i.test(s) ? no("El Fuzzer es el equivalente de Intruder.", "The Fuzzer is Intruder's equivalent.") : /break/i.test(s) ? no("Break es el equivalente de Intercept.", "Break is Intercept's equivalent.") : null),
    why: L("Clic derecho en una petición → «Open in Requester Tab». Intercept es Break, Intruder es el Fuzzer y Repeater es Requester.", "Right-click a request → «Open in Requester Tab». Intercept is Break, Intruder is the Fuzzer and Repeater is Requester.") },
  { id: "s12-2", k: "pick", t: L("Un script que solo mira", "A script that only looks"),
    q: L("Quieres un script que avise cada vez que una respuesta lleve la cabecera X-Debug, sin mandar ninguna petición nueva. ¿Qué tipo eliges en la Script Console?", "You want a script that alerts whenever a response has the X-Debug header, without sending any new request. Which type do you pick in the Script Console?"),
    opts: [[L("Active Rules", "Active Rules"), L("Esos envían peticiones propias: atacan.", "Those send their own requests: they attack.")], [L("Passive Rules", "Passive Rules"), null], [L("Standalone", "Standalone"), L("Se ejecutan a mano cuando los lanzas, no con cada respuesta.", "They run by hand when you launch them, not on every response.")], [L("Authentication", "Authentication"), L("Sirven para iniciar sesión en una aplicación.", "They are for logging in to an app.")]], sol: 1,
    why: L("Una regla pasiva recibe cada mensaje que pasa por ZAP y puede lanzar una alerta. No toca el tráfico, así que es segura en producción.", "A passive rule gets every message that goes through ZAP and can raise an alert. It does not touch traffic, so it is safe in production.") },
  { id: "s12-3", k: "cmd", t: L("Un add-on sin abrir la ventana", "An add-on without the window"),
    q: L("Instala desde la terminal el add-on con identificador graaljs, sin abrir la interfaz de ZAP.", "Install the add-on with ID graaljs from the terminal, without opening ZAP's interface."),
    hint: L("-cmd es el modo sin ventana y -addoninstall recibe el identificador.", "-cmd is the windowless mode and -addoninstall takes the ID."),
    sol: "zap.sh -cmd -addoninstall graaljs",
    check: a => (!/(^|\/)zap\.(sh|bat)$/.test(a[0]) ? no("El programa es zap.sh (zap.bat en Windows).", "The program is zap.sh (zap.bat on Windows).") : !a.includes("-cmd") ? no(a.includes("-daemon") ? "-daemon deja ZAP funcionando de fondo; aquí basta con hacer la tarea y salir." : "Sin -cmd se abre la ventana.", a.includes("-daemon") ? "-daemon leaves ZAP running in the background; here it only has to do the task and exit." : "Without -cmd the window opens.") : a[a.indexOf("-addoninstall") + 1] === "graaljs" && a.includes("-addoninstall") ? YES : no("Falta -addoninstall con el identificador detrás.", "-addoninstall followed by the ID is missing.")),
    why: L("Sirve para preparar una imagen de CI. Ese add-on trae el motor de JavaScript de los scripts; -addonupdate pone al día los que ya tienes.", "Handy to prepare a CI image. That add-on brings the JavaScript engine for scripts; -addonupdate updates the ones you have.") },
  { id: "s12-4", k: "cmd", t: L("Lanza tu plan desde la terminal", "Run your plan from the terminal"),
    q: L("Ejecuta plan.yaml con ZAP sin interfaz y que termine solo al acabar.", "Run plan.yaml with ZAP without the interface, and make it exit when it is done."),
    hint: L("-cmd y -autorun con el fichero.", "-cmd and -autorun with the file."),
    sol: "zap.sh -cmd -autorun plan.yaml",
    check: a => (!/(^|\/)zap\.(sh|bat)$/.test(a[0]) ? no("El programa es zap.sh (zap.bat en Windows).", "The program is zap.sh (zap.bat on Windows).") : a.includes("-autocheck") ? no("-autocheck solo revisa el plan, no lo ejecuta.", "-autocheck only checks the plan, it does not run it.") : !a.includes("-cmd") ? no("Sin -cmd, ZAP se queda abierto al terminar.", "Without -cmd, ZAP stays open when it finishes.") : /(^|\/)plan\.yaml$/.test(a[a.indexOf("-autorun") + 1] || "") && a.includes("-autorun") ? YES : no("Falta -autorun con el fichero detrás.", "-autorun followed by the file is missing.")),
    why: L("Es lo mismo que hace ./lab/lab.sh scan por dentro. El código de salida es 0 si todo va bien, 1 con errores y 2 con avisos: justo lo que lee una CI.", "It is what ./lab/lab.sh scan does inside. The exit code is 0 when all goes well, 1 with errors and 2 with warnings: just what CI reads.") },
];
const drillsOf = sid => DRILLS.filter(d => d.id.startsWith(sid + "-"));

/** Corrige una respuesta. Devuelve { ok, m?: texto bilingüe }. Nunca lanza: lo que no entiende, lo explica. */
function checkDrill(d, val) {
  if (d.k === "pick") { const i = +val; return !d.opts[i] ? no("Elige una opción.", "Pick an option.") : i === d.sol ? YES : { ok: false, m: d.opts[i][1] }; }
  const s = String(val ?? ""); if (!s.trim()) return no("Escribe tu respuesta.", "Write your answer."); if (s.length > 4000) return no("Es demasiado largo para este ejercicio.", "That is too long for this exercise.");
  const miss = no("No es eso. Vuelve a leer el enunciado o pide una pista.", "Not quite. Read the task again or ask for a hint.");
  if (d.k === "text") return d.check(s) || miss;
  if (d.k === "cmd") { const p = shSplit(s.replace(/^\s*\$\s+/, "")); return p.err ? { ok: false, m: p.err } : typeof p.a[0] !== "string" ? miss : d.check(p.a) || miss; }
  if (d.k === "req") { const r = reqRead(s); return r ? d.check(r) || miss : no("Ya no parece una petición HTTP: la primera línea es «MÉTODO ruta HTTP/1.1» y después van las cabeceras.", "It no longer looks like an HTTP request: the first line is «METHOD path HTTP/1.1», then the headers."); }
  if (d.k === "regex") {
    if (/\n/.test(s.trim())) return no("La expresión va en una sola línea.", "The expression goes on a single line."); const x = s.length <= 200 ? javaRegex(s.trim(), d.find) : null; if (!x) return no("La expresión no es válida: revisa paréntesis, corchetes y barras.", "The expression is not valid: check parentheses, brackets and backslashes.");
    const a = d.yes.find(u => !x.test(u)), b = d.not.find(u => x.test(u)); return a !== undefined ? no(`No acepta «${a}», y debería.`, `It does not match «${a}», and it should.`) : b !== undefined ? no(`Acepta también «${b}», y no debería.`, `It also matches «${b}», and it should not.`) : YES;
  }
  if (d.k === "plan") {
    const r = lintPlan(s), bad = r.items.find(x => x.lv === "error") || r.items.find(x => x.lv === "warn"); if (bad) return { ok: false, m: L(`Línea ${bad.line}: ${bad.es}`, `Line ${bad.line}: ${bad.en}`) };
    const types = yList(yGet(yamlParse(s), "jobs")).map(j => yStr(yGet(j, "type"))), lost = d.need.find(t => !types.includes(t)); return lost ? no(`Has quitado el trabajo «${lost}», y hace falta.`, `You removed the «${lost}» job, and it is needed.`) : YES;
  }
  let y; try { y = yamlParse(s); } catch (e) { if (!(e instanceof YamlError)) throw e; return { ok: false, m: L(`Línea ${e.line}: ${e.m.es}`, `Line ${e.line}: ${e.m.en}`) }; }
  return (y && d.check(y)) || miss;
}
