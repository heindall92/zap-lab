/* ZAP Lab · vistas de práctica: Entreno (48 ejercicios), Taller (triaje de informes y revisor de planes), Más y perfil.
   La lógica vive en drills.js, triage.js y plan.js; aquí solo se pinta y se guarda. */

/* ---------- perfil: un nombre y un objetivo, solo en este navegador ---------- */
const profile = () => settings.profile || { name: "", goal: "" };
const initials = n => n.split(/\s+/).filter(Boolean).slice(0, 2).map(w => [...w][0].toUpperCase()).join("");
const avatar = () => `<span class="av" aria-hidden="true">${profile().name ? esc(initials(profile().name)) : ic("user-round", "sm")}</span>`;
const goalLabel = () => { const g = GOALS.find(x => x[0] === profile().goal); return g ? T(g[1]) : tx("Elige tu objetivo", "Pick your goal"); };
const meHtml = () => `<button type="button" class="me" data-act="profile" title="${tx("Editar tu perfil", "Edit your profile")}">${avatar()}<span class="sr">${tx("Editar perfil:", "Edit profile:")}</span><span class="grow"><b>${esc(profile().name || tx("Tu perfil", "Your profile"))}</b><span class="faint small">${esc(goalLabel())}</span></span>${ic("pencil", "sm")}</button>`;
function openProfile(first = false) {
  const p = profile(); let saved = false;
  const m = openModal(`<form id="pf">${mhead(first ? tx("Te damos la bienvenida a ZAP Lab", "Welcome to ZAP Lab") : tx("Tu perfil", "Your profile"), first ? "radar" : "user-round")}
    <p class="muted">${first ? tx("Dinos cómo te llamas y para qué practicas. El nombre firma los informes que saques del Taller. Se queda en este navegador.", "Tell us your name and why you practise. The name signs the reports you export from the Workshop. It stays in this browser.") : tx("El nombre firma los informes que sacas del Taller. Se queda en este navegador.", "The name signs the reports you export from the Workshop. It stays in this browser.")}</p>
    <div class="field" data-sty="margin-top:16px"><label for="pf-n">${tx("Nombre", "Name")}</label><input class="input soft" id="pf-n" maxlength="60" autocomplete="name" value="${esc(p.name)}" autofocus></div>
    <fieldset class="goals"><legend>${tx("Objetivo", "Goal")}</legend>${GOALS.map(([k, l]) => `<label class="optn"><input type="radio" name="goal" value="${k}" ${p.goal === k ? "checked" : ""}><span>${esc(T(l))}</span></label>`).join("")}</fieldset>
    <div class="mfoot"><button type="button" class="btn btn-ghost" data-close>${first ? tx("Ahora no", "Not now") : tx("Cancelar", "Cancel")}</button><button class="btn primary">${first ? tx("Empezar", "Start") : tx("Guardar", "Save")}</button></div></form>`,
  { label: tx("Tu perfil", "Your profile"), onClose: () => { if (first && !saved) { settings.profile = cleanProfile({}); saveSettings(); } } });
  $("#pf", m.sc).addEventListener("submit", e => {
    e.preventDefault(); saved = true;
    settings.profile = cleanProfile({ name: $("#pf-n", m.sc).value, goal: $("input[name=goal]:checked", m.sc)?.value }); const ok = saveSettings();
    m.close(); refreshMe(); if (["home", "more", "settings"].includes(route().name)) render({ keepScroll: true });
    if (!first) toast(ok ? tx("Perfil guardado", "Profile saved") : tx("No se pudo guardar", "Could not save"), ok ? "check" : "triangle-alert");
  });
}
function refreshMe() { const f = $(".side-foot"); if (f) f.innerHTML = meHtml(); }

/* ---------- Entreno ---------- */
const rich = s => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>");   // en los enunciados, `así` se ve como código
const DSTAT = { todo: ["gray", () => tx("Pendiente", "To do"), "circle-dashed"], review: ["amber", () => tx("Por repasar", "To review"), "rotate-ccw"], done: ["green", () => tx("Hecho", "Done"), "circle-check"] };
const dStat = id => { const d = S.drills[id]; return !d ? "todo" : d.seen ? "review" : d.ok ? "done" : "todo"; };
const dCount = st => DRILLS.filter(d => dStat(d.id) === st).length;
const nextDrill = () => DRILLS.find(d => dStat(d.id) === "todo") || DRILLS.find(d => dStat(d.id) === "review") || null;
const DK = { cmd: () => tx("Comando", "Command"), regex: () => tx("Expresión", "Expression"), yaml: () => "YAML", plan: () => tx("Arreglar un plan", "Fix a plan"), req: () => tx("Petición", "Request"), text: () => tx("Respuesta corta", "Short answer"), pick: () => tx("Elegir", "Choose") };
const drillRow = (d, cur) => { const st = dStat(d.id), [tone, lab, icon] = DSTAT[st]; return `<li><a class="rowi drow" href="#/e/${d.id}" ${cur === d.id ? 'aria-current="page"' : ""}><span class="ico tone-${tone}">${ic(icon, "sm")}</span><span class="tx"><b>${esc(T(d.t))}</b><span>${DK[d.k]()}<span class="${st === "todo" ? "sr" : ""}"> · ${lab()}</span></span></span>${ic("chevron-right", "sm")}</a></li>`; };
function viewTrain() {
  const f = UI.drillFilter, nx = nextDrill(), done = dCount("done"), n = DRILLS.length;
  const groups = SESSIONS.map(x => [x, drillsOf(x.id).filter(d => f === "all" || dStat(d.id) === f)]).filter(([, l]) => l.length);
  return `${head("dumbbell", tx("Teclea, falla, corrige", "Type, fail, fix"), tx("Entreno", "Drills"), tx(`${n} ejercicios cortos, cuatro por sesión. Escribes el comando, la expresión o el plan y se corrige al momento, diciendo qué falta o qué sobra. Aquí no se ejecuta nada.`, `${n} short drills, four per session. You write the command, expression or plan and it is checked on the spot, telling you what is missing or extra. Nothing runs here.`))}
  <section class="card trainsum" aria-label="${tx("Tu entreno", "Your drills")}"><div class="grow"><b class="num">${done} ${tx("de", "of")} ${n}</b> <span class="muted">${tx("resueltos sin mirar la solución", "solved without looking at the solution")}</span>${meter(done / n, tx("Ejercicios resueltos", "Drills solved"))}</div>
    ${nx ? `<a class="btn primary" href="#/e/${nx.id}">${dStat(nx.id) === "review" ? tx("Repasar el siguiente", "Review the next one") : done ? tx("Seguir", "Continue") : tx("Empezar", "Start")}${ic("arrow-right", "sm")}</a>` : `<span class="pill ok">${ic("trophy", "sm")}${tx("Todo resuelto", "All solved")}</span>`}</section>
  ${ltabsHtml({ id: "df", label: tx("Filtrar ejercicios", "Filter drills"), act: "drill-filter", cur: f, items: [["all", tx("Todos", "All"), n], ["todo", tx("Pendientes", "To do"), dCount("todo")], ["review", tx("Por repasar", "To review"), dCount("review")], ["done", tx("Hechos", "Done"), done]].map(([v, label, count]) => ({ v, label, count })) })}
  <div class="lt-card">${groups.length ? groups.map(([x, l]) => `<section class="dgroup" aria-labelledby="dg-${x.id}"><h2 id="dg-${x.id}"><span class="mono faint">${sNum(x)}</span> ${esc(T(x.title))}</h2><ul class="rows dlist">${l.map(d => drillRow(d)).join("")}</ul></section>`).join("")
    : `<div class="empty">${ic("dumbbell")}<h2>${f === "review" ? tx("Nada por repasar", "Nothing to review") : f === "done" ? tx("Aún no has resuelto ninguno", "You have not solved any yet") : tx("No queda ninguno", "None left")}</h2><p>${f === "review" ? tx("Aquí caen los ejercicios en los que miras la solución, hasta que los resuelvas sin ella.", "Drills where you look at the solution land here until you solve them without it.") : tx("Cambia de pestaña para ver los demás.", "Switch tabs to see the others.")}</p></div>`}</div>`;
}
const drillLab = d => (/4280|dvwa/i.test(d.sol + d.id) && d.k === "cmd" ? "dvwa" : /localhost:3000/.test(d.sol) && d.k === "cmd" ? "juice" : "");
function fieldHtml(d) {
  const v = UI.draft[d.id] ?? d.pre ?? "", at = `id="dr-in" data-draft="${d.id}" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off"`;
  if (d.k === "pick") return `<fieldset class="picks"><legend class="sr">${tx("Opciones", "Options")}</legend>${d.opts.map(([l], i) => `<label class="optn"><input type="radio" name="dr-pick" value="${i}" data-draft="${d.id}" ${String(v) === String(i) ? "checked" : ""}><span>${esc(T(l))}</span></label>`).join("")}</fieldset>`;
  const lab = { cmd: tx("Tu comando", "Your command"), regex: tx("Tu expresión", "Your expression"), yaml: tx("Tu YAML", "Your YAML"), plan: tx("El plan", "The plan"), req: tx("La petición", "The request"), text: tx("Tu respuesta", "Your answer") }[d.k];
  const big = ["yaml", "plan", "req"].includes(d.k), rows = big ? Math.max(6, (d.pre || d.sol).split("\n").length + 1) : 2;
  return `<label class="lbl" for="dr-in">${lab}</label>${d.k === "regex" || d.k === "text" ? `<input class="input code" ${at} value="${esc(v)}">` : `<textarea class="input code ${big ? "nowrap" : ""}" ${at} rows="${rows}" ${big ? "data-indent" : "data-enter"}>${esc(v)}</textarea>`}`;
}
function urlTable(d) {
  const s = (UI.draft[d.id] || "").trim(), x = s && s.length <= 200 ? javaRegex(s, d.find) : null;
  const row = (u, want) => { const hit = x ? x.test(u) : null, ok = hit === want; return `<li class="${x ? (ok ? "ok" : "ko") : ""}">${ic(x ? (ok ? "circle-check" : "circle-x") : "circle-dashed", "sm")}<code>${esc(u)}</code><span class="small">${x ? (hit ? tx("entra", "matches") : tx("no entra", "no match")) : ""}</span></li>`; };
  return `<div class="urls" id="dr-urls"><div><h3>${tx("Tiene que aceptar", "Must match")}</h3><ul>${d.yes.map(u => row(u, true)).join("")}</ul></div><div><h3>${tx("No puede aceptar", "Must not match")}</h3><ul>${d.not.map(u => row(u, false)).join("")}</ul></div></div>`;
}
const solHtml = d => `<div class="sol"><p class="lbl">${tx("Solución", "Solution")}</p><pre class="nocopy" tabindex="0" aria-label="${tx("Solución", "Solution")}">${esc(d.k === "pick" ? T(d.opts[d.sol][0]) : d.sol)}</pre><p class="small muted">${d.k === "pick" ? tx("El ejercicio queda por repasar: vuelve otro día y elígela sin mirar.", "The drill stays to review: come back another day and pick it without looking.") : tx("No se puede copiar: tecléala. El ejercicio queda por repasar hasta que lo resuelvas sin mirar.", "It cannot be copied: type it. The drill stays to review until you solve it without looking.")}</p></div>`;
function viewDrill(id) {
  const d = DRILLS.find(x => x.id === id), i = DRILLS.indexOf(d), x = SESSIONS.find(s => id.startsWith(s.id + "-")), own = drillsOf(x.id), prev = DRILLS[i - 1], next = DRILLS[i + 1], st = dStat(id), lab = drillLab(d);
  return `${head("dumbbell", `${sNum(x)} · ${tx("ejercicio", "drill")} ${own.indexOf(d) + 1} ${tx("de", "of")} ${own.length}`, esc(T(d.t)), "", `<div class="facts"><span class="pill">${DK[d.k]()}</span><span class="tpill tone-${DSTAT[st][0]}" data-dst>${ic(DSTAT[st][2], "sm")}${DSTAT[st][1]()}</span></div>`)}
  <div class="split">
    <form class="card drill" id="drill" data-id="${id}" novalidate>
      <h2 class="sr">${tx("Enunciado", "Task")}</h2><p class="dq">${rich(T(d.q))}</p>
      ${d.ctx ? `<pre class="ctx" tabindex="0" aria-label="${tx("Datos del ejercicio", "Drill data")}">${esc(d.ctx)}</pre>` : ""}
      <div class="field">${fieldHtml(d)}</div>
      ${d.k === "regex" ? urlTable(d) : ""}
      <div id="dr-res" role="status" aria-live="polite"></div>
      <div class="row dacts"><button class="btn primary">${ic("check", "sm")}${tx("Comprobar", "Check")}</button>${d.hint ? `<button type="button" class="btn" data-act="drill-hint" aria-expanded="false">${ic("lightbulb", "sm")}${tx("Pista", "Hint")}</button>` : ""}<button type="button" class="btn btn-ghost" data-act="drill-sol" aria-expanded="false">${ic("eye", "sm")}${tx("Ver solución", "Show solution")}</button>${d.pre ? `<button type="button" class="btn btn-ghost" data-act="drill-undo">${ic("undo-2", "sm")}${tx("Empezar de nuevo", "Start over")}</button>` : ""}<span class="grow"></span><span class="small faint kb">${["yaml", "plan", "req"].includes(d.k) ? `<kbd>${isMac ? "⌘" : "Ctrl"}</kbd> <kbd>Enter</kbd>` : "<kbd>Enter</kbd>"} ${tx("para comprobar", "to check")}</span></div>
      <div id="dr-help" aria-live="polite"></div>
    </form>
    <div class="stack">
      <section class="card" aria-labelledby="h-own"><div class="h2row">${ic(x.icon)}<h2 id="h-own">${esc(T(x.title))}</h2></div><ul class="rows dlist">${own.map(o => drillRow(o, id)).join("")}</ul><a class="btn btn-ghost btn-sm" href="#/s/${x.id}">${ic("book-open", "sm")}${tx("Volver a la teoría de la sesión", "Back to the session's theory")}</a></section>
      ${lab ? `<section class="card" aria-labelledby="h-real"><div class="h2row">${ic("terminal")}<h2 id="h-real">${tx("Pruébalo de verdad", "Try it for real")}</h2></div><p class="small muted">${lab === "dvwa" ? tx("Levanta DVWA y guarda tu sesión en cookies.txt. Después, lanza tu comando en la terminal.", "Start DVWA and save your session in cookies.txt. Then run your command in the terminal.") : tx("Levanta Juice Shop y lanza tu comando en la terminal.", "Start Juice Shop and run your command in the terminal.")}</p><pre class="ctx" tabindex="0" aria-label="${tx("Órdenes del laboratorio", "Lab commands")}">./lab/lab.sh up ${lab}${lab === "dvwa" ? "\n./lab/lab.sh cookies" : ""}</pre></section>` : ""}
    </div>
  </div>
  <nav class="pager" aria-label="${tx("Otros ejercicios", "Other drills")}">${prev ? `<a class="pg" href="#/e/${prev.id}" rel="prev"><small>${tx("Anterior", "Previous")}</small><b>${esc(T(prev.t))}</b></a>` : ""}${next ? `<a class="pg nx" href="#/e/${next.id}" rel="next"><small>${tx("Siguiente", "Next")}</small><b>${esc(T(next.t))}</b></a>` : ""}</nav>`;
}
/* Mirar la solución deja el ejercicio por repasar. Solo lo quita resolverlo en otra visita, sin tenerla delante. */
function drillSubmit(form) {
  const id = form.dataset.id, d = DRILLS.find(x => x.id === id), v = d.k === "pick" ? $("input[name=dr-pick]:checked", form)?.value : $("#dr-in", form).value;
  const r = checkDrill(d, v), box = $("#dr-res", form), o = S.drills[id] || { ok: false, seen: false, n: 0 }, peek = UI.peek === id;
  S.drills[id] = { ok: o.ok || r.ok, seen: r.ok && !peek ? false : o.seen, n: Math.min(o.n + 1, 9999) }; save();
  const next = DRILLS[DRILLS.indexOf(d) + 1];
  box.innerHTML = r.ok ? `<div class="verdict ok">${ic("circle-check")}<div><b>${peek ? tx("Correcto, con la solución delante", "Correct, with the solution in view") : tx("Correcto", "Correct")}</b><p>${esc(T(d.why))}</p>${next ? `<a class="btn btn-sm" href="#/e/${next.id}">${tx("Siguiente ejercicio", "Next drill")}${ic("arrow-right", "sm")}</a>` : `<a class="btn btn-sm" href="#/entreno">${tx("Volver al Entreno", "Back to the drills")}</a>`}</div></div>`
    : `<div class="verdict ko">${ic("circle-x")}<div><b>${tx("Todavía no", "Not yet")}</b><p>${esc(T(r.m))}</p></div></div>`;
  if (!REDUCED.matches) box.firstElementChild.animate([{ opacity: 0, transform: "translateY(-4px)" }, { opacity: 1, transform: "none" }], { duration: 180, easing: EASE_OUT });
  drillPaint(id);
}
function drillPaint(id) {
  const st = dStat(id), p = $("[data-dst]"); if (p) { p.className = `tpill tone-${DSTAT[st][0]}`; p.innerHTML = ic(DSTAT[st][2], "sm") + DSTAT[st][1](); }
  const l = $("#main .dlist"); if (l) l.innerHTML = drillsOf(id.slice(0, 3)).map(o => drillRow(o, id)).join("");
  $("#nav").innerHTML = navHtml();
}
function drillHelp(b, kind) {
  const id = $("#drill").dataset.id, d = DRILLS.find(x => x.id === id), box = $("#dr-help"), key = `[data-help="${kind}"]`, open = $(key, box);
  if (open) { open.remove(); b.setAttribute("aria-expanded", "false"); return; }
  const el = document.createElement("div"); el.dataset.help = kind; el.innerHTML = kind === "hint" ? `<div class="callout info">${ic("lightbulb")}<p>${esc(T(d.hint))}</p></div>` : solHtml(d);
  box.append(el); b.setAttribute("aria-expanded", "true");
  if (kind === "sol") { UI.peek = id; const o = S.drills[id] || { ok: false, n: 0 }; S.drills[id] = { ok: o.ok, seen: true, n: o.n }; save(); drillPaint(id); }
}
function sessDrills(x) {
  const l = drillsOf(x.id), n = l.filter(d => dStat(d.id) === "done").length;
  return `<section class="card" aria-labelledby="h-dr"><div class="h2row">${ic("dumbbell")}<h2 id="h-dr">${tx("Entreno de esta sesión", "This session's drills")}</h2><span class="grow"></span><span class="num small muted">${n}/${l.length}</span></div><ul class="rows dlist">${l.map(d => drillRow(d)).join("")}</ul></section>`;
}
function homeDrills() {
  const n = dCount("done"), r = dCount("review"), nx = nextDrill();
  return `<section class="card" aria-labelledby="h-hd"><div class="h2row">${ic("dumbbell")}<h2 id="h-hd">${tx("Entreno", "Drills")}</h2><span class="grow"></span><span class="num small muted">${n}/${DRILLS.length}</span></div>${meter(n / DRILLS.length, tx("Ejercicios resueltos", "Drills solved"))}
    <p class="small muted" data-sty="margin-top:10px">${r ? tx(`${r} por repasar: ahí miraste la solución.`, `${r} to review: you looked at the solution there.`) : tx("Comandos, expresiones y planes que tecleas y se corrigen solos.", "Commands, expressions and plans you type, checked on the spot.")}</p>
    ${nx ? `<a class="rowi drow" href="#/e/${nx.id}"><span class="ico">${ic("arrow-right", "sm")}</span><span class="tx"><b>${esc(T(nx.t))}</b><span>${sNum(SESSIONS.find(s => nx.id.startsWith(s.id)))} · ${DK[nx.k]()}</span></span></a>` : ""}</section>`;
}

/* ---------- Taller: informe ---------- */
const TKEY = "zaplab:triage";
let TRI = cleanTriage(store.get(TKEY));
const saveTri = () => { saveOk = TRI ? store.set(TKEY, TRI) : (() => { try { localStorage.removeItem(TKEY); return true; } catch { return false; } })(); setSave(); return saveOk; };
const RTONE = ["gray", "blue", "amber", "red"];
const shopTab = () => (/^#\/taller\/plan/.test(location.hash) ? "plan" : "report");
function viewShop() {
  const tab = shopTab();
  return `${head("clipboard-check", tx("Con tus propios escaneos", "With your own scans"), tx("Taller", "Workshop"), tx("Abre un informe de ZAP y decide qué es un hallazgo y qué es ruido, o revisa un plan antes de lanzarlo. Los archivos se leen aquí mismo: no salen de tu equipo.", "Open a ZAP report and decide what is a finding and what is noise, or check a plan before running it. Files are read right here: they never leave your machine."))}
  ${ltabsHtml({ id: "sh", label: tx("Herramienta", "Tool"), act: "shop-tab", cur: tab, items: [{ v: "report", label: tx("Informe", "Report"), icon: "file-text" }, { v: "plan", label: tx("Plan", "Plan"), icon: "workflow" }] })}
  <div class="lt-card" id="shop">${tab === "plan" ? planHtml() : TRI ? triHtml() : triEmpty()}</div>`;
}
function triEmpty() {
  return `<h2>${tx("Abre un informe de ZAP", "Open a ZAP report")}</h2>
  ${dzHtml({ kind: "zap", title: tx("Suelta aquí el informe en JSON", "Drop the JSON report here"), hint: tx("o pulsa para elegirlo · plantilla «Traditional JSON» · máx. 20 MB", "or click to choose it · «Traditional JSON» template · max 20 MB") })}
  <div class="row"><button type="button" class="btn" data-act="tri-demo">${ic("flask-conical", "sm")}${tx("Abrir el informe de ejemplo", "Open the example report")}</button><span class="small muted">${tx("26 alertas de un escaneo real de DVWA en local.", "26 alerts from a real scan of a local DVWA.")}</span></div>
  <div class="prose"><h3>${tx("Cómo se saca", "How to get one")}</h3><ul><li>${tx("Con el laboratorio:", "With the lab:")} <code>./lab/lab.sh scan dvwa-inyeccion</code> → <code>lab/reports/dvwa-inyeccion.json</code></li><li>${tx("En ZAP: Report → Generate Report…, plantilla «Traditional JSON Report».", "In ZAP: Report → Generate Report…, «Traditional JSON Report» template.")}</li></ul></div>`;
}
const triLeft = () => TRI.alerts.filter(a => !TRI.vd[a.key]?.v).length;
function triSum() {
  const n = TRI.alerts.length, done = n - triLeft(), c = v => TRI.alerts.filter(a => TRI.vd[a.key]?.v === v).length;
  return `<div class="row"><b class="num">${done} ${tx("de", "of")} ${n}</b><span class="muted">${tx("alertas revisadas", "alerts reviewed")}</span><span class="grow"></span>${VERDICTS.map(([v, l]) => `<span class="pill ${v === "ok" ? "ok" : ""}">${esc(T(l))} <b class="num">${c(v)}</b></span>`).join("")}</div>${meter(n ? done / n : 0, tx("Alertas revisadas", "Alerts reviewed"))}`;
}
const wLink = id => { const w = wstgOf(id); return `<a class="pill mono" href="${esc(w.u)}" target="_blank" rel="noopener noreferrer" title="${esc(T(w.n))}">WSTG-${id}<span class="sr"> · ${esc(T(w.n))}</span>${NEWTAB()}</a>`; };
const vPill = v => { const x = VERDICTS.find(y => y[0] === v); return `<span class="pill ${v === "ok" ? "ok" : x ? "" : "warn"}" data-vp>${x ? esc(T(x[1])) : tx("Sin revisar", "Not reviewed")}</span>`; };
const instHtml = i => `<pre class="ctx" tabindex="0" aria-label="${tx("Petición", "Request")}">${esc(`${i.method} ${i.uri}${i.param ? `\n${tx("parámetro", "parameter")}: ${i.param}` : ""}${i.attack ? `\n${tx("ataque", "attack")}: ${i.attack}` : ""}${i.evidence ? `\n${tx("evidencia", "evidence")}: ${i.evidence}` : ""}`)}</pre>`;
function alertBody(a, i) {
  const r = ruleOf(a), f = FAM[r.fam], c = curlFor(a), v = TRI.vd[a.key] || {};
  return `<div class="al-b">
    ${a.inst[0] ? instHtml(a.inst[0]) : ""}
    ${a.inst.length > 1 ? `<details class="more"><summary>${tx(`Otras ${a.inst.length - 1} de ${a.count} apariciones`, `${a.inst.length - 1} more of ${a.count} occurrences`)}</summary>${a.inst.slice(1).map(instHtml).join("")}</details>` : ""}
    <div class="al-q"><div><h4>${tx("Cómo se comprueba", "How to check it")}</h4><p>${esc(T(f.how))}</p></div><div><h4>${tx("Cuándo es ruido", "When it is noise")}</h4><p>${esc(T(f.fp))}</p></div></div>
    ${c ? `<div class="cmdline"><pre tabindex="0" aria-label="${tx("Comando para comprobarla", "Command to check it")}">${esc(c)}</pre><button type="button" class="iconbtn" data-act="copy" data-copy="${esc(c)}" aria-label="${tx("Copiar el comando", "Copy the command")}" title="${tx("Copiar el comando", "Copy the command")}">${ic("copy", "sm")}</button></div>${needsCookie(a) ? `<p class="small muted">${tx("Necesita tu sesión de DVWA:", "It needs your DVWA session:")} <code>./lab/lab.sh cookies</code></p>` : ""}` : ""}
    ${a.desc || a.sol ? `<details class="more"><summary>${tx("Qué dice ZAP (en inglés)", "What ZAP says")}</summary><div lang="en">${a.desc ? `<p>${esc(a.desc)}</p>` : ""}${a.sol ? `<h4>Solution</h4><p>${esc(a.sol)}</p>` : ""}</div></details>` : ""}
    <div class="row">${r.w ? wLink(r.w) : `<span class="small muted">${tx("Sin prueba propia en la WSTG v4.2", "No test of its own in WSTG v4.2")}</span>`}${a.cwe ? `<a class="pill mono" href="https://cwe.mitre.org/data/definitions/${a.cwe}.html" target="_blank" rel="noopener noreferrer">CWE-${a.cwe}${NEWTAB()}</a>` : ""}<span class="small muted">${tx("Confianza de ZAP:", "ZAP's confidence:")} ${esc(T(CONFS[a.conf]).toLowerCase())}</span></div>
    <div class="al-v"><div class="seg" role="group" aria-label="${tx("Veredicto", "Verdict")}">${VERDICTS.map(([k, l]) => `<button type="button" data-act="verdict" data-i="${i}" data-v="${k}" aria-pressed="${v.v === k}">${esc(T(l))}</button>`).join("")}</div>
    <div class="field"><label for="vn-${i}">${tx("Qué has comprobado y qué permite", "What you checked and what it allows")}</label><textarea class="input soft" id="vn-${i}" data-vnote="${i}" rows="3" maxlength="4000" placeholder="${tx("Con id=1' OR '1'='1 salen los cinco usuarios…", "With id=1' OR '1'='1 all five users come out…")}">${esc(v.n || "")}</textarea></div></div></div>`;
}
const alertHtml = (a, i) => `<details class="al" data-al="${i}" ${UI.openAl === i ? "open" : ""}><summary><span class="tpill tone-${RTONE[a.risk]}">${esc(T(RISKS[a.risk][1]))}</span><span class="al-n">${esc(a.name)}</span><span class="small muted num">×${a.count}</span>${vPill(TRI.vd[a.key]?.v)}</summary>${UI.openAl === i ? alertBody(a, i) : ""}</details>`;
function triHtml() {
  const g = [3, 2, 1, 0].map(k => [k, TRI.alerts.map((a, i) => [a, i]).filter(([a]) => a.risk === k)]).filter(([, l]) => l.length);
  return `<div class="tri-h"><div class="grow"><h2>${esc(TRI.demo ? tx("Informe de ejemplo", "Example report") : TRI.file || tx("Informe de ZAP", "ZAP report"))}</h2><p class="small muted">${esc([TRI.sites.join(", "), TRI.ver && "ZAP " + TRI.ver, TRI.gen].filter(Boolean).join(" · "))}</p></div>
    <div class="row"><button type="button" class="btn primary" data-act="tri-md">${ic("download", "sm")}${tx("Descargar hallazgos (.md)", "Download findings (.md)")}</button><button type="button" class="btn" data-act="tri-copy">${ic("copy", "sm")}${tx("Copiar", "Copy")}</button><button type="button" class="btn btn-ghost" data-act="tri-del">${ic("trash-2", "sm")}${tx("Quitar informe", "Remove report")}</button></div></div>
  <div id="tri-sum" class="tri-sum">${triSum()}</div>
  ${g.map(([k, l]) => `<section aria-labelledby="rg-${k}"><h3 class="lbl" id="rg-${k}">${tx("Riesgo según ZAP", "Risk per ZAP")}: ${esc(T(RISKS[k][1]).toLowerCase())} · ${l.length}</h3>${l.map(([a, i]) => alertHtml(a, i)).join("")}</section>`).join("")}`;
}
const paintShop = () => { const s = $("#shop"); if (!s) return; s.innerHTML = shopTab() === "plan" ? planHtml() : TRI ? triHtml() : triEmpty(); applySty(s); };
function openReport(json, file, demo = false) {
  const r = readZapReport(json, file); if (r.err) return r.err;
  TRI = { ...r, demo, vd: {} }; UI.openAl = 0; const ok = saveTri(); if (!ok) toast(tx("El informe no cabe en el almacenamiento: se perderá al cerrar.", "The report does not fit in storage: it will be lost on close."), "triangle-alert"); return "";
}
function setVerdict(b) {
  const i = +b.dataset.i, a = TRI.alerts[i], o = TRI.vd[a.key] || {}, v = o.v === b.dataset.v ? "" : b.dataset.v;
  if (v || o.n) TRI.vd[a.key] = { v, n: o.n || "" }; else delete TRI.vd[a.key]; saveTri();
  const el = b.closest(".al"); $$('[data-act="verdict"]', el).forEach(x => x.setAttribute("aria-pressed", String(x.dataset.v === v)));
  $("[data-vp]", el).outerHTML = vPill(v); $("#tri-sum").innerHTML = triSum(); applySty($("#tri-sum"));
}
const triDoc = () => triageMd(TRI, { author: profile().name, date: new Date().toLocaleDateString(locale(), { day: "numeric", month: "long", year: "numeric" }) });
function saveFile(name, text, type) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
async function copyText(s) {
  let ok = false; try { await navigator.clipboard.writeText(s); ok = true; } catch { const t = document.createElement("textarea"); t.value = s; t.className = "sr"; document.body.append(t); t.select(); try { ok = document.execCommand("copy"); } catch { /* sin portapapeles */ } t.remove(); }
  toast(ok ? tx("Copiado", "Copied") : tx("El navegador no deja copiar: selecciona el texto.", "The browser does not allow copying: select the text."), ok ? "copy" : "triangle-alert");
}
document.addEventListener("toggle", e => {                    // el cuerpo de una alerta se pinta al abrirla: un informe grande no pesa
  const d = e.target; if (!d.matches?.(".al") || !d.open || d.querySelector(".al-b")) return;
  const i = +d.dataset.al; d.insertAdjacentHTML("beforeend", alertBody(TRI.alerts[i], i));
}, true);

/* ---------- Taller: plan ---------- */
const PLV = { error: ["ko", "circle-x", () => tx("Error", "Error")], warn: ["wa", "triangle-alert", () => tx("Aviso", "Warning")], info: ["", "info", () => tx("Nota", "Note")], ok: ["ok", "circle-check", () => tx("Bien", "Good")] };
function lintHtml() {
  const s = UI.plan; if (!s.trim()) return `<p class="muted">${tx("Pega un plan, suéltalo o carga uno del laboratorio.", "Paste a plan, drop one or load one from the lab.")}</p>`;
  const r = lintPlan(s), e = r.items.filter(x => x.lv === "error").length, w = r.items.filter(x => x.lv === "warn").length;
  return `<p class="verdict ${e ? "ko" : w ? "wa" : "ok"}">${ic(e ? "circle-x" : w ? "triangle-alert" : "circle-check")}<b>${e ? tx(`${e} ${e === 1 ? "error" : "errores"}: ZAP no lo ejecutará bien`, `${e} ${e === 1 ? "error" : "errors"}: ZAP will not run it properly`) : w ? tx(`Sin errores, con ${w} ${w === 1 ? "aviso" : "avisos"}`, `No errors, ${w} ${w === 1 ? "warning" : "warnings"}`) : tx("Listo para lanzar", "Ready to run")}</b></p>
  <ul class="lints">${r.items.map(x => { const [c, i, l] = PLV[x.lv]; return `<li class="${c}">${ic(i, "sm")}<div><span class="small"><b>${l()}</b>${x.line ? ` · <button type="button" class="linkbtn" data-act="plan-line" data-n="${x.line}">${tx("línea", "line")} ${x.line}</button>` : ""}</span><p>${esc(T(x))}</p></div></li>`; }).join("")}</ul>`;
}
const planNums = () => Array.from({ length: UI.plan.split("\n").length }, (_, i) => i + 1).join("\n");
function planHtml() {
  return `<div class="plan-h"><h2>${tx("Revisa un plan de automatización", "Check an automation plan")}</h2><div class="row" role="group" aria-label="${tx("Planes del laboratorio", "Lab plans")}">${Object.keys(LAB_PLANS).map(k => `<button type="button" class="btn btn-sm" data-act="plan-load" data-v="${k}">${k}.yaml</button>`).join("")}</div></div>
  <div class="split plan"><div class="stack"><div><label class="lbl" for="plan-in">plan.yaml</label><div class="editor"><pre class="gut" id="plan-g" aria-hidden="true">${planNums()}</pre><textarea id="plan-in" class="code" wrap="off" spellcheck="false" autocapitalize="off" autocomplete="off" data-indent placeholder="env:&#10;  contexts:&#10;    - name: juice-shop&#10;      urls: [&quot;http://juice-shop:3000&quot;]&#10;jobs:&#10;  - type: spider">${esc(UI.plan)}</textarea></div></div>
    ${dzHtml({ kind: "plan", title: tx("Suelta aquí tu plan", "Drop your plan here"), hint: tx("o pulsa para elegirlo · .yaml o .yml · máx. 200 KB", "or click to choose it · .yaml or .yml · max 200 KB") })}</div>
    <div><h3>${tx("Revisión", "Review")}</h3><div id="plan-out" aria-live="polite">${lintHtml()}</div>
    <p class="small muted">${tx("El plan no se guarda, porque puede llevar contraseñas. Quien tiene la última palabra es ZAP:", "The plan is not saved, because it may hold passwords. ZAP has the final say:")} <code>zap.sh -cmd -autocheck plan.yaml</code></p></div></div>`;
}
let planTimer;
function planChanged(now) {
  $("#plan-g").textContent = planNums(); clearTimeout(planTimer);
  planTimer = setTimeout(() => { const o = $("#plan-out"); if (o) o.innerHTML = lintHtml(); }, now ? 0 : 250);
}
function planLine(n) {
  const t = $("#plan-in"), ls = t.value.split("\n"), a = ls.slice(0, n - 1).reduce((s, l) => s + l.length + 1, 0);
  t.focus(); t.setSelectionRange(a, a + (ls[n - 1] || "").length); t.scrollTop = Math.max(0, (n - 4) * parseFloat(getComputedStyle(t).lineHeight)); t.scrollLeft = 0;
}

/* ---------- Más (móvil) ---------- */
function viewMore() {
  const li = id => { const p = PAGES.find(x => x.id === id); return `<li><a class="rowi" href="${p.hash}"><span class="ico">${ic(p.icon, "sm")}</span><span class="tx"><b>${p.label()}</b><span>${p.sub()}</span></span>${ic("chevron-right", "sm")}</a></li>`; };
  return `${head("ellipsis", "ZAP Lab", tx("Más", "More"), "")}<div class="stack"><section class="card" aria-label="${tx("Tu perfil", "Your profile")}">${meHtml()}</section><section class="card" aria-label="${tx("Otras secciones", "Other sections")}"><ul class="rows dlist">${["res", "wstg", "settings", "about"].map(li).join("")}</ul></section></div>`;
}

/* ---------- eventos de estas vistas ---------- */
const PRACTICE_ACTS = {
  "profile": () => openProfile(),
  "drill-filter": b => tabSwitch(b, () => { UI.drillFilter = b.dataset.v; }),
  "drill-hint": b => drillHelp(b, "hint"), "drill-sol": b => drillHelp(b, "sol"),
  "drill-undo": () => { const id = $("#drill").dataset.id, d = DRILLS.find(x => x.id === id), t = $("#dr-in"); UI.draft[id] = d.pre; t.value = d.pre; t.focus(); $("#dr-res").innerHTML = ""; },
  "shop-tab": b => { history.replaceState(null, "", b.dataset.v === "plan" ? "#/taller/plan" : "#/taller"); tabSwitch(b, () => {}); },
  "tri-demo": () => { openReport(JSON.parse(EJEMPLO), "dvwa-inyeccion.json", true); paintShop(); $("#shop h2").scrollIntoView({ block: "nearest" }); $("#shop summary")?.focus(); },
  "tri-md": () => { saveFile(`hallazgos-zap-${ymd(new Date())}.md`, triDoc(), "text/markdown"); const n = triLeft(); toast(n ? tx(`Descargado, con ${n} alertas sin revisar`, `Downloaded, with ${n} alerts not reviewed`) : tx("Hallazgos descargados", "Findings downloaded"), "download"); },
  "tri-copy": () => copyText(triDoc()),
  "tri-del": async () => { const n = Object.keys(TRI.vd).length; if (n && !(await confirmBox(tx("Se quitará el informe con sus veredictos y notas. Descarga antes los hallazgos si los quieres conservar.", "The report will be removed with its verdicts and notes. Download the findings first if you want to keep them."), { okLabel: tx("Quitar informe", "Remove report") }))) return; TRI = null; saveTri(); paintShop(); $("#shop .dz")?.focus(); },
  "verdict": setVerdict, "copy": b => copyText(b.dataset.copy),
  "plan-load": b => { UI.plan = LAB_PLANS[b.dataset.v]; const t = $("#plan-in"); t.value = UI.plan; t.scrollTop = 0; planChanged(true); },
  "plan-line": b => planLine(+b.dataset.n),
};
document.addEventListener("submit", e => { if (e.target.id === "drill") { e.preventDefault(); drillSubmit(e.target); } });
let vnTimer;
document.addEventListener("input", e => {
  const t = e.target;
  if (t.dataset?.draft) { UI.draft[t.dataset.draft] = t.value; const d = DRILLS.find(x => x.id === t.dataset.draft); if (d.k === "regex") $("#dr-urls").outerHTML = urlTable(d); }
  else if (t.id === "plan-in") { UI.plan = t.value; planChanged(); }
  else if (t.dataset?.vnote) { const k = TRI.alerts[+t.dataset.vnote].key, o = TRI.vd[k] || {}; if (t.value.trim() || o.v) TRI.vd[k] = { v: o.v || "", n: t.value }; else delete TRI.vd[k]; clearTimeout(vnTimer); vnTimer = setTimeout(saveTri, 300); }
});
document.addEventListener("scroll", e => { if (e.target.id === "plan-in") $("#plan-g").scrollTop = e.target.scrollTop; }, true);
document.addEventListener("copy", e => { const s = getSelection(), n = s && s.rangeCount && s.getRangeAt(0).commonAncestorContainer; if (n && $$(".nocopy").some(x => x.contains(n) || (s.containsNode && s.containsNode(x, true)))) { e.preventDefault(); toast(tx("La solución se teclea, no se copia", "Type the solution, do not copy it"), "hand"); } });
document.addEventListener("keydown", e => {
  if (e.key !== "Enter" || e.isComposing) return; const t = e.target;
  if ((e.ctrlKey || e.metaKey) && t.closest?.("#drill") && t.tagName === "TEXTAREA") { e.preventDefault(); t.form.requestSubmit(); return; }
  if (t.matches?.("[data-enter]") && !e.shiftKey && !/\\\s*$/.test(t.value.slice(0, t.selectionStart))) { e.preventDefault(); t.form.requestSubmit(); return; }
  if (t.matches?.("[data-indent]") && !e.shiftKey && !e.ctrlKey && !e.metaKey) {   // en YAML, la línea nueva conserva la sangría
    const l = t.value.slice(0, t.selectionStart).split("\n").pop(), pad = /^ */.exec(l)[0]; if (!pad) return;
    e.preventDefault(); t.setRangeText("\n" + pad, t.selectionStart, t.selectionEnd, "end"); t.dispatchEvent(new Event("input", { bubbles: true }));
  }
});
