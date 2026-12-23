/* ZAP Lab · aplicación. Un único ámbito compartido (sin módulos): data.js y los iconos van antes en el HTML compilado.
   La CSP solo admite el script y el estilo incrustados por su hash: aquí no hay atributos style ni manejadores en línea.
   Los estilos dinámicos viajan en data-sty y se aplican con CSSOM (el.style.cssText), que la CSP no bloquea. */
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ic = (n, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ""}</svg>`;
const fold = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const pad2 = n => String(n).padStart(2, "0");

/* ---------- ajustes e idioma ---------- */
const SKEY = "zaplab:settings", DKEY = "zaplab:v1";
const ACCENTS = [["azul", "Azul eléctrico", "Electric blue"], ["rosa", "Rosa", "Pink"], ["solar", "Solar", "Solar"], ["glaciar", "Glaciar", "Glacier"], ["orquidea", "Orquídea", "Orchid"], ["verde", "Verde", "Green"], ["rojo", "Rojo", "Red"]];
const store = {
  ok: (() => { try { localStorage.setItem("zaplab:t", "1"); localStorage.removeItem("zaplab:t"); return true; } catch { return false; } })(),
  get(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
};
const settings = Object.assign({ theme: matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark", accent: "azul", lang: (navigator.language || "es").toLowerCase().startsWith("es") ? "es" : "en", themeFx: "drop", recent: [] }, store.get(SKEY) || {});
if (!ACCENTS.some(a => a[0] === settings.accent)) settings.accent = "azul";
/* Perfil: un nombre y un objetivo. null = todavía no se ha preguntado. */
const GOALS = [["ewpt", L("Preparar el eWPT", "Prepare for the eWPT")], ["curro", L("Auditar webs en el trabajo", "Audit sites at work")], ["ctf", L("CTF y laboratorios", "CTFs and labs")], ["libre", L("Aprender a mi ritmo", "Learn at my own pace")]];
const cleanProfile = p => (p && typeof p === "object" ? { name: String(typeof p.name === "string" ? p.name : "").replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, "").trim().slice(0, 60), goal: GOALS.some(g => g[0] === p.goal) ? p.goal : "" } : null);
settings.profile = cleanProfile(settings.profile);
let LANG = settings.lang === "en" ? "en" : "es";
const saveSettings = () => store.set(SKEY, settings);
const tx = (es, en) => (LANG === "es" ? es : en);
const T = o => (o && typeof o === "object" ? o[LANG] ?? o.es : o ?? "");

/* ---------- progreso: pasos, notas, plan y actividad (solo lo que marca el usuario) ---------- */
const emptyState = () => ({ v: 1, steps: {}, notes: {}, plan: {}, drills: {}, log: [], updated: 0 });
function cleanState(raw) {
  const s = emptyState(); if (!raw || typeof raw !== "object") return s;
  const sid = new Set(SESSIONS.map(x => x.id));
  for (const x of SESSIONS) {
    const a = raw.steps && raw.steps[x.id];
    if (Array.isArray(a)) s.steps[x.id] = x.steps.map((_, i) => a[i] === true);
    const n = raw.notes && raw.notes[x.id];
    if (typeof n === "string" && n) s.notes[x.id] = n.slice(0, 20000);
  }
  if (raw.plan && typeof raw.plan === "object") for (const [d, l] of Object.entries(raw.plan)) if (/^\d{4}-\d{2}-\d{2}$/.test(d) && Array.isArray(l)) { const ok = [...new Set(l.filter(i => sid.has(i)))]; if (ok.length) s.plan[d] = ok; }
  if (Array.isArray(raw.log)) s.log = raw.log.filter(e => e && sid.has(e.s) && Number.isFinite(e.t) && Number.isInteger(e.i)).slice(-400).map(e => ({ t: e.t, s: e.s, i: e.i, on: !!e.on }));
  if (raw.drills && typeof raw.drills === "object") for (const d of DRILLS) { const x = Object.hasOwn(raw.drills, d.id) ? raw.drills[d.id] : null; if (x && typeof x === "object") s.drills[d.id] = { ok: x.ok === true, seen: x.seen === true, n: Number.isInteger(x.n) && x.n > 0 ? Math.min(x.n, 9999) : 0 }; }
  s.updated = Number.isFinite(raw.updated) ? raw.updated : 0;
  return s;
}
let S = cleanState(store.get(DKEY));
let saveOk = true;
function save() { S.updated = Date.now(); saveOk = store.set(DKEY, S); setSave(); }
const stepsOf = id => S.steps[id] || SESSIONS.find(x => x.id === id).steps.map(() => false);
function sStat(x) { const a = stepsOf(x.id), d = a.filter(Boolean).length, n = x.steps.length; return { d, n, pct: n ? d / n : 0, st: d === 0 ? "todo" : d >= n ? "done" : "doing" }; }
function totals() {
  let d = 0, n = 0, done = 0, doing = 0, mins = 0, minsDone = 0;
  for (const x of SESSIONS) { const s = sStat(x); d += s.d; n += s.n; mins += x.mins; if (s.st === "done") { done++; minsDone += x.mins; } if (s.st === "doing") doing++; }
  const days = new Set(S.log.filter(e => e.on).map(e => ymd(new Date(e.t)))).size;
  return { d, n, done, doing, mins, minsDone, days, pct: n ? d / n : 0 };
}
const nextSession = () => SESSIONS.find(x => sStat(x).st === "doing") || SESSIONS.find(x => sStat(x).st !== "done") || null;
const sNum = x => "S" + pad2(SESSIONS.indexOf(x) + 1);
// Espacios duros dentro de «1 h» y «45 min»: si la cifra no cabe, parte entre horas y minutos y nunca deja una unidad suelta.
const fmtMins = m => (m >= 60 ? `${Math.floor(m / 60)}\u00a0h${m % 60 ? " " + (m % 60) + "\u00a0min" : ""}` : `${m}\u00a0min`);

/* ---------- utilidades de movimiento (como WSTG Auditor) ---------- */
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)");
const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)", EASE_DRAWER = "cubic-bezier(0.32, 0.72, 0, 1)";
function springLinear(dur, bounce) {                       // oscilador amortiguado muestreado en una curva linear()
  const zeta = 1 - bounce, w = 2 * Math.PI / dur, wd = w * Math.sqrt(1 - zeta * zeta), pts = [];
  for (let i = 0, n = 40; i <= n; i++) { const t = dur * i / n; pts.push(i === n ? "1" : (1 - Math.exp(-zeta * w * t) * (Math.cos(wd * t) + (zeta * w / wd) * Math.sin(wd * t))).toFixed(4)); }
  return `linear(${pts.join(", ")})`;
}
const HAS_LINEAR = !!(window.CSS && CSS.supports("transition-timing-function", "linear(0, 1)"));
const SPRING = HAS_LINEAR ? springLinear(0.5, 0.18) : EASE_OUT;
const SPRING_SOFT = HAS_LINEAR ? springLinear(0.55, 0.08) : EASE_OUT;
const animDone = an => an.finished.then(() => {}, () => {});
function applySty(root) {
  if (!root || root.nodeType !== 1) return;
  if (root.hasAttribute("data-sty")) root.style.cssText = root.getAttribute("data-sty");
  root.querySelectorAll("[data-sty]").forEach(el => { el.style.cssText = el.getAttribute("data-sty"); });
}
new MutationObserver(ms => { for (const m of ms) { if (m.type === "attributes") applySty(m.target); else m.addedNodes.forEach(applySty); } })
  .observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-sty"] });
function rollNum(el, v, dir = 1) {
  el.textContent = v;
  if (!REDUCED.matches) el.animate([{ transform: `translateY(${dir * 60}%)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 220, easing: EASE_OUT });
}

/* ---------- avisos, modales e indicador de guardado ---------- */
function toast(msg, icon = "check") {
  const box = $("#toasts"), el = document.createElement("div");
  el.className = "toast"; el.setAttribute("role", "status"); el.innerHTML = `${ic(icon)}<span>${esc(msg)}</span>`;
  box.append(el); while (box.children.length > 3) box.firstElementChild.remove();
  setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 220); }, 3200);
}
let modalStack = [];
function openModal(html, { label = "", onClose, raw = false } = {}) {
  const prev = document.activeElement, sc = document.createElement("div"); sc.className = "scrim";
  sc.innerHTML = raw ? html : `<div class="modal" role="dialog" aria-modal="true" aria-label="${esc(label)}">${html}</div>`;
  document.body.appendChild(sc); $("#app").inert = true;
  const m = { sc, close() { if (sc.classList.contains("closing")) return; sc.classList.add("closing"); modalStack = modalStack.filter(x => x !== m); if (!modalStack.length) $("#app").inert = false; setTimeout(() => sc.remove(), 160); onClose && onClose(); prev && prev.focus && prev.focus(); } };
  sc.addEventListener("mousedown", e => { if (e.target === sc) m.close(); });
  sc.addEventListener("click", e => { if (e.target.closest("[data-close]")) m.close(); });
  modalStack.push(m);
  requestAnimationFrame(() => { if (sc.contains(document.activeElement)) return; const f = sc.querySelector("[autofocus]") || sc.querySelector("input,select,textarea,button:not([data-close])"); f && f.focus(); });
  return m;
}
const mhead = (title, icon) => `<div class="mhead">${icon ? `<span class="logo">${ic(icon)}</span>` : ""}<h2>${esc(title)}</h2><button class="iconbtn" data-close aria-label="${tx("Cerrar", "Close")}">${ic("x")}</button></div>`;
function confirmBox(msg, { okLabel, typed } = {}) {
  return new Promise(res => {
    let done = false;
    const m = openModal(`${mhead(tx("Confirmar", "Confirm"), "triangle-alert")}<p class="muted">${esc(msg)}</p>
      ${typed ? `<div class="field" data-sty="margin-top:14px"><label for="cTyped">${tx(`Escribe ${typed} para confirmar`, `Type ${typed} to confirm`)}</label><input class="input" id="cTyped" autocomplete="off" spellcheck="false" autofocus></div>` : ""}
      <div class="mfoot"><button class="btn btn-ghost" data-close>${tx("Cancelar", "Cancel")}</button><button class="btn danger" id="cOk" ${typed ? "disabled" : "autofocus"}>${esc(okLabel)}</button></div>`, { label: tx("Confirmar", "Confirm"), onClose: () => { if (!done) res(false); } });
    const ok = $("#cOk", m.sc), inp = $("#cTyped", m.sc);
    inp && inp.addEventListener("input", () => { ok.disabled = inp.value.trim().toUpperCase() !== typed; });
    inp && inp.addEventListener("keydown", e => { if (e.key === "Enter" && !ok.disabled) ok.click(); });
    ok.addEventListener("click", () => { done = true; m.close(); res(true); });
  });
}
let saveTimer;
function setSave() {
  const el = $("#saved"); if (!el) return;
  el.className = "saved" + (saveOk ? "" : " bad");
  el.innerHTML = saveOk ? `${ic("check", "sm")}<span class="t">${tx("Guardado en este navegador", "Saved in this browser")}</span>` : `${ic("triangle-alert", "sm")}<span class="t">${tx("No se pudo guardar", "Could not save")}</span>`;
  if (saveOk && !REDUCED.matches) { el.classList.add("pulse"); clearTimeout(saveTimer); saveTimer = setTimeout(() => el.classList.remove("pulse"), 600); }
}

/* ---------- Theme Switch (Pin UI): gota, lluvia o fundido. Igual que en Megalodon y WSTG Auditor ---------- */
const FX_KINDS = ["drop", "rain", "fade"];
const FX_THEME = { light: { drop: "#ffffff", ink: "rgba(20,63,148,0.55)", ring: "rgba(15,23,42,0.22)" }, dark: { drop: "#151a21", ink: "rgba(12,16,24,0.85)", ring: "rgba(255,255,255,0.28)" } };
const FX_DROP = { g: 2400, v0: 160, lead: 90, maxStretch: 0.2, perV: 1 / 10000, w: 22, h: 30, squash: 220, floodDelay: 40, flood: 900, ripple: 800, stagger: 110 };
const FX_RAIN = { cell: 210, window: 560, grow: 660, total: 1300, keys: 32 };
let FX_RUN = null;
const fxKind = () => (FX_KINDS.includes(settings.themeFx) ? settings.themeFx : "drop");
const themeLabel = () => (settings.theme === "dark" ? tx("Cambiar a tema claro", "Switch to light theme") : tx("Cambiar a tema oscuro", "Switch to dark theme"));
const themeBtnHtml = () => `<button class="iconbtn themesw" data-act="theme" data-theme-btn role="switch" aria-checked="${settings.theme === "dark"}" aria-label="${themeLabel()}" title="${themeLabel()} (Shift+T)"><span class="tsw" aria-hidden="true"><svg class="ic tsw-moon" viewBox="0 0 24 24">${ICONS.moon}</svg><svg class="ic tsw-sun" viewBox="0 0 24 24">${ICONS.sun}</svg></span></button>`;
function applyTheme(th) {
  settings.theme = th; document.documentElement.dataset.theme = th; saveSettings();
  $$("[data-theme-btn]").forEach(b => { b.setAttribute("aria-checked", String(th === "dark")); b.setAttribute("aria-label", themeLabel()); b.title = themeLabel() + " (Shift+T)"; });
  $$("[data-set-theme]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.setTheme === th)));
  const mc = $('meta[name="theme-color"]'); mc && mc.setAttribute("content", th === "dark" ? "#08090b" : "#f2f4f7");
}
const toggleTheme = () => switchTheme(settings.theme === "dark" ? "light" : "dark");
function fxOrigin() { const b = $$("[data-theme-btn]").find(x => x.getBoundingClientRect().width), r = b && b.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2, btn: b } : { x: innerWidth - 48, y: 30, btn: null }; }
function switchTheme(next, { instant = false } = {}) {
  const busy = !!FX_RUN;
  if (busy) { const r = FX_RUN; FX_RUN = null; r.vt.skipTransition(); r.layer.remove(); document.documentElement.classList.remove("fx-vt"); }
  const kind = fxKind();
  if (instant || busy || kind === "fade" || REDUCED.matches || !document.startViewTransition || document.visibilityState !== "visible") {
    const root = document.documentElement;
    if (kind === "fade" && !instant && !REDUCED.matches) { root.classList.add("theming"); setTimeout(() => root.classList.remove("theming"), 320); }
    applyTheme(next); return;
  }
  const o = fxOrigin(), root = document.documentElement, layer = document.createElement("div");
  layer.className = "fx-layer"; layer.setAttribute("aria-hidden", "true"); document.body.append(layer);
  let drop = null, k = null;
  if (kind === "drop") { drop = fxMakeDrop(FX_THEME[next].drop); drop.style.left = `${o.x - FX_DROP.w / 2}px`; drop.style.top = `${o.y - FX_DROP.h}px`; k = fxFall(o.y); drop.style.transform = k.frames[0].transform; layer.append(drop); }
  root.classList.add("fx-vt");
  const vt = document.startViewTransition(() => applyTheme(next));
  const run = FX_RUN = { vt, layer };
  const watchdog = setTimeout(() => vt.skipTransition(), 4000);
  const effect = vt.ready.then(() => (kind === "drop" ? fxDropRun(next, o, drop, k, layer) : fxRainRun(next, o, layer)), () => {});
  Promise.allSettled([vt.finished, effect]).then(() => { clearTimeout(watchdog); layer.remove(); if (!FX_RUN || FX_RUN === run) root.classList.remove("fx-vt"); if (o.btn) o.btn.getAnimations().forEach(a => a.cancel()); if (FX_RUN === run) FX_RUN = null; });
}
let fxId = 0;
function fxMakeDrop(color) {
  const el = document.createElement("div"), id = `fx-shade-${++fxId}`, body = "M12 0.5C12 0.5 2 12.6 2 21a10 10 0 0 0 20 0C22 12.6 12 0.5 12 0.5Z";
  el.className = "fx-drop";
  el.innerHTML = `<svg viewBox="0 0 24 32" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0.45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.3"/></linearGradient></defs><path d="${body}" fill="${color}" stroke="rgba(127,127,127,0.35)" stroke-width="0.6"/><path d="${body}" fill="url(#${id})" opacity="0.5"/><ellipse cx="8.2" cy="20" rx="2" ry="3.6" transform="rotate(18 8.2 20)" fill="#fff" opacity="0.4"/></svg>`;
  return el;
}
function fxFall(cy) {
  const dist = cy + FX_DROP.lead, { g, v0 } = FX_DROP, T = (-v0 + Math.sqrt(v0 * v0 + 2 * g * dist)) / g, frames = []; let sy = 1;
  for (let i = 0, n = 30; i <= n; i++) { const t = T * i / n, s = v0 * t + 0.5 * g * t * t; sy = 1 + Math.min(FX_DROP.maxStretch, (v0 + g * t) * FX_DROP.perV); frames.push({ offset: i / n, transform: `translateY(${(s - dist).toFixed(2)}px) scale(${(1 / Math.sqrt(sy)).toFixed(4)}, ${sy.toFixed(4)})` }); }
  return { frames, ms: T * 1000, sy };
}
function fxPress(btn) {
  if (!btn) return Promise.resolve();
  const down = btn.animate([{ transform: "scale(1)" }, { transform: "scale(0.92)" }], { duration: 90, easing: EASE_OUT, fill: "forwards" });
  return animDone(down).then(() => { const up = btn.animate([{ transform: "scale(0.92)" }, { transform: "scale(1)" }], { duration: 500, easing: SPRING, fill: "forwards" }); down.cancel(); return animDone(up).then(() => up.cancel()); });
}
function fxRipples(layer, x, y, color) {
  return Promise.all([0, 1].map(i => { const r = document.createElement("div"); r.className = "fx-ripple"; r.style.left = `${x}px`; r.style.top = `${y}px`; r.style.color = color; layer.append(r); return animDone(r.animate([{ transform: "scale(1.1)", opacity: 1 }, { transform: `scale(${5 + i * 2.5})`, opacity: 0 }], { duration: FX_DROP.ripple, delay: i * FX_DROP.stagger, easing: EASE_OUT, fill: "both" })); }));
}
async function fxDropRun(next, o, drop, k, layer) {
  const R = Math.ceil(Math.hypot(Math.max(o.x, innerWidth - o.x), Math.max(o.y, innerHeight - o.y))) + 2, at = `at ${o.x.toFixed(1)}px ${o.y.toFixed(1)}px`;
  const flood = document.documentElement.animate({ clipPath: [`circle(0px ${at})`, `circle(${R}px ${at})`] }, { duration: FX_DROP.flood, delay: k.ms + FX_DROP.floodDelay, easing: EASE_DRAWER, fill: "both", pseudoElement: "::view-transition-new(root)" });
  await animDone(drop.animate(k.frames, { duration: k.ms, easing: "linear", fill: "forwards" }));
  const squash = drop.animate([{ transform: `translateY(0) scale(${(1 / Math.sqrt(k.sy)).toFixed(4)}, ${k.sy.toFixed(4)})`, opacity: 1 }, { transform: "translateY(0) scale(1.55, 0.5)", opacity: 1, offset: 0.3 }, { transform: "translateY(0) scale(2.4, 0.12)", opacity: 0 }], { duration: FX_DROP.squash, easing: EASE_OUT, fill: "forwards" });
  await Promise.all([animDone(squash), fxPress(o.btn), fxRipples(layer, o.x, o.y, FX_THEME[next].ring), animDone(flood)]);
}
const easeOut3 = p => 1 - Math.pow(1 - p, 3);
const fxCircle = (x, y, r) => `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0Z`;
async function fxRainRun(next, o, layer) {
  const W = innerWidth, H = innerHeight, cols = Math.max(2, Math.ceil(W / FX_RAIN.cell)), rows = Math.max(2, Math.ceil(H / FX_RAIN.cell)), cw = W / cols, ch = H / rows, reach = Math.hypot(cw, ch) * 1.03, spots = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) spots.push({ x: (c + 0.12 + Math.random() * 0.76) * cw, y: (r + 0.12 + Math.random() * 0.76) * ch, rmax: reach * (1 + Math.random() * 0.15) });
  const near = spots.reduce((b, s) => (Math.hypot(s.x - o.x, s.y - o.y) < Math.hypot(b.x - o.x, b.y - o.y) ? s : b)); near.x = o.x; near.y = o.y; near.land = 120; near.rmax = Math.max(near.rmax, Math.hypot(cw, ch) * 1.6);
  spots.filter(s => s !== near).sort(() => Math.random() - 0.5).forEach((s, i, a) => { s.land = 160 + FX_RAIN.window * Math.pow((i + 1) / a.length, 0.85) * (0.85 + Math.random() * 0.15); });
  const radius = (s, t) => s.rmax * easeOut3(Math.min(1, Math.max(0, (t - s.land) / FX_RAIN.grow))), frames = [];
  for (let i = 0; i <= FX_RAIN.keys; i++) { const t = FX_RAIN.total * i / FX_RAIN.keys; frames.push({ clipPath: `path('${spots.map(s => fxCircle(s.x, s.y, radius(s, t))).join("")}')` }); }
  const flood = document.documentElement.animate(frames, { duration: FX_RAIN.total, easing: "linear", fill: "both", pseudoElement: "::view-transition-new(root)" });
  const dpr = Math.min(devicePixelRatio || 1, 2), cv = document.createElement("canvas"); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.className = "fx-canvas"; layer.append(cv);
  const ctx = cv.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const wind = 0.22, col = FX_THEME[next].ink, ring = FX_THEME[next].ring;
  const streaks = [...spots.map(s => ({ x: s.x, y: s.y, land: s.land, z: 1, hit: true })), ...Array.from({ length: Math.round(W * H / 9000) }, () => ({ x: Math.random() * W * 1.1, y: Math.random() * H, land: 60 + Math.random() * (FX_RAIN.window + 380), z: 0.35 + Math.random() * 0.5, hit: false }))];
  streaks.forEach(d => { d.v = 1.6 + d.z * 1.6; d.len = 10 + d.z * 22; d.w = 0.8 + d.z * 1.1; d.a = 0.25 + d.z * 0.6; d.fall = d.y + 40; });
  if (o.btn) setTimeout(() => fxPress(o.btn), 120);
  const t0 = performance.now();
  await new Promise(res => {
    const frame = now => {
      const t = now - t0; ctx.clearRect(0, 0, W, H); ctx.lineCap = "round";
      for (const d of streaks) {
        const dt = d.land - t;
        if (dt > 0) { const dy = dt * d.v; if (dy > d.fall) continue; const y = d.y - dy, x = d.x - dy * wind; ctx.strokeStyle = col; ctx.globalAlpha = d.a; ctx.lineWidth = d.w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - d.len * wind, y - d.len); ctx.stroke(); }
        else if (d.hit && -dt < 520) { const p = -dt / 520; ctx.strokeStyle = ring; ctx.globalAlpha = 1 - p; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(d.x, d.y, 4 + p * 46, (4 + p * 46) * 0.55, 0, 0, Math.PI * 2); ctx.stroke(); }
      }
      ctx.globalAlpha = 1; if (t < FX_RAIN.total) requestAnimationFrame(frame); else res();
    };
    requestAnimationFrame(frame);
  });
  await animDone(flood);
}

/* ---------- Liquid Tabs (Pin UI): la pestaña activa y la tarjeta son una sola forma líquida (filtro goo) ---------- */
function ltabsHtml({ id, label, items, cur, act, attr = "v" }) {
  return `<div class="ltabs" data-lt="${id}"><div class="lt-goo" aria-hidden="true"><i class="lt-blob"></i><i class="lt-panel"></i></div>
    <div class="lt-bar" role="group" aria-label="${esc(label)}">${items.map(it => `<button type="button" class="lt-tab" aria-pressed="${it.v === cur}" data-act="${act}" data-${attr}="${it.v}">${it.icon ? ic(it.icon, "sm") : ""}<span class="lt-l">${esc(it.label)}</span>${it.count != null ? `<span class="lt-c num">${it.count}</span>` : ""}</button>`).join("")}</div></div>`;
}
function ltMove(root, animate = true) {
  if (!root) return;
  const act = root.querySelector('.lt-tab[aria-pressed="true"]'), blob = root.querySelector(".lt-blob"); if (!act || !blob) return;
  const bar = act.closest(".lt-bar");
  if (bar && bar.scrollWidth > bar.clientWidth) {
    if (act.offsetLeft < bar.scrollLeft) bar.scrollLeft = act.offsetLeft;
    else if (act.offsetLeft + act.offsetWidth > bar.scrollLeft + bar.clientWidth) bar.scrollLeft = act.offsetLeft + act.offsetWidth - bar.clientWidth;
  }
  const W = root.clientWidth, x = act.offsetLeft - (bar ? bar.scrollLeft : 0), Lx = Math.max(0, x), R = Math.max(0, W - (x + act.offsetWidth));
  const prev = parseFloat(blob.style.left || "NaN");
  if (!animate || REDUCED.matches || isNaN(prev)) { blob.style.transition = "none"; blob.style.left = Lx + "px"; blob.style.right = R + "px"; void blob.offsetWidth; blob.style.transition = ""; return; }
  blob.style.transitionDelay = Lx > prev ? "70ms, 0ms" : "0ms, 70ms";   // el borde que va delante sale primero
  blob.style.left = Lx + "px"; blob.style.right = R + "px";
}
function ltMount(scope = document) {
  scope.querySelectorAll(".ltabs").forEach(r => {
    ltMove(r, false);
    const bar = r.querySelector(".lt-bar");
    if (bar && !bar.dataset.ltScroll) { bar.dataset.ltScroll = "1"; bar.addEventListener("scroll", () => ltMove(r, false), { passive: true }); }
  });
}
function ltSelect(btn) { const root = btn.closest(".ltabs"); if (!root) return; root.querySelectorAll(".lt-tab").forEach(b => b.setAttribute("aria-pressed", String(b === btn))); ltMove(root); }
document.addEventListener("keydown", e => {
  const b = e.target.closest?.(".lt-tab"); if (!b || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
  const all = [...b.closest(".lt-bar").querySelectorAll(".lt-tab")]; let i = all.indexOf(b);
  i = e.key === "Home" ? 0 : e.key === "End" ? all.length - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + all.length) % all.length;
  e.preventDefault(); all[i].focus(); all[i].click();
});
let ltResize; addEventListener("resize", () => { clearTimeout(ltResize); ltResize = setTimeout(() => { ltMount(); calMount(); }, 120); });

/* ---------- Task Card (Pin UI): los pasos del ejercicio en un árbol de conectores ---------- */
const TSTAT = { todo: ["gray", () => tx("Por hacer", "To do")], doing: ["amber", () => tx("En curso", "In progress")], done: ["green", () => tx("Hecho", "Done")] };
const allLabel = all => `${ic(all ? "rotate-ccw" : "list-checks", "sm")}${all ? tx("Desmarcar todo", "Untick all") : tx("Marcar todo", "Tick all")}`;
function taskCardHtml(x) {
  const a = stepsOf(x.id), n = a.length, d = a.filter(Boolean).length, st = sStat(x).st, pct = Math.round(d / n * 100);
  return `<section class="task" data-task="${x.id}" aria-labelledby="tk-${x.id}">
    <header class="task-h"><div class="task-t"><h3 id="tk-${x.id}">${tx("Ejercicio práctico", "Hands-on exercise")}</h3><p class="small faint">${tx("Marca cada paso al terminarlo: el progreso se guarda en este navegador.", "Tick each step when you finish it: progress is saved in this browser.")}</p></div>
      <span class="task-prog ${d === n ? "all" : ""}" data-tprog>${ic("circle-check", "sm")}<span class="num"><b data-tdone>${d}</b> ${tx("de", "of")} ${n}</span><span class="task-bar" aria-hidden="true"><i data-tbar data-sty="transform:scaleX(${(d / n).toFixed(3)})"></i></span><b class="num" data-tpct>${pct}%</b></span></header>
    <ul class="task-tree">${x.steps.map((s, i) => `<li><label class="tsub check"><input type="checkbox" class="tchk" data-step="${x.id}:${i}" ${a[i] ? "checked" : ""}><svg class="tring" viewBox="0 0 20 20" aria-hidden="true"><circle class="tr-bg" cx="10" cy="10" r="8"/><circle class="tr-fill" cx="10" cy="10" r="8" pathLength="1"/><path class="tr-tick" d="M6.3 10.4l2.5 2.5 4.9-5.3" pathLength="1"/></svg><span class="tsub-l">${esc(T(s))}</span></label></li>`).join("")}</ul>
    <footer class="task-f"><span class="faint small">${tx("Estado", "Status")}</span><span class="tpill tone-${TSTAT[st][0]}" data-tstatus="${st}"><span class="tp-l">${TSTAT[st][1]()}</span></span><span class="grow"></span>
      <button type="button" class="btn btn-ghost btn-sm" data-act="steps-all" data-id="${x.id}">${allLabel(d === n)}</button></footer>
  </section>`;
}
function taskUpdate(card) {
  const boxes = [...card.querySelectorAll(".tchk")], n = boxes.length, d = boxes.filter(b => b.checked).length, st = d === 0 ? "todo" : d >= n ? "done" : "doing";
  const cnt = card.querySelector("[data-tdone]"), old = +cnt.textContent;
  if (old !== d) rollNum(cnt, d, d > old ? 1 : -1);
  card.querySelector("[data-tbar]").style.transform = `scaleX(${n ? (d / n).toFixed(3) : 0})`;
  card.querySelector("[data-tpct]").textContent = (n ? Math.round(d / n * 100) : 0) + "%";
  card.querySelector("[data-tprog]").classList.toggle("all", d === n && n > 0);
  const pill = card.querySelector("[data-tstatus]");
  if (pill.dataset.tstatus !== st) {
    pill.dataset.tstatus = st; pill.className = `tpill tone-${TSTAT[st][0]}`;
    const l = pill.querySelector(".tp-l"); l.textContent = TSTAT[st][1]();
    if (!REDUCED.matches) l.animate([{ transform: "translateY(70%)", opacity: 0, filter: "blur(2px)" }, { transform: "none", opacity: 1, filter: "blur(0)" }], { duration: 240, easing: EASE_OUT });
  }
  const all = card.querySelector('[data-act="steps-all"]'); if (all) all.innerHTML = allLabel(d === n);
}

/* ---------- Calendar Card (Pin UI): planifica qué día haces cada sesión ---------- */
const ymd = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const parseYmd = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
const locale = () => (LANG === "es" ? "es-ES" : "en-GB");
const cal = (() => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth(), sel: ymd(d) }; })();
const calEvents = day => (S.plan[day] || []).map(id => { const x = SESSIONS.find(s => s.id === id); return { id, x, tone: sStat(x).st === "done" ? "ok" : "acc" }; });
const planOf = id => Object.keys(S.plan).filter(d => S.plan[d].includes(id)).sort();
function calStatus() {
  const today = ymd(new Date()), up = Object.keys(S.plan).filter(d => d >= today).sort().flatMap(d => S.plan[d].map(id => [d, SESSIONS.find(s => s.id === id)])).filter(([, x]) => sStat(x).st !== "done");
  if (!up.length) return tx("Nada planificado: elige un día y añade una sesión.", "Nothing planned: pick a day and add a session.");
  const [d, x] = up[0], when = d === today ? tx("hoy", "today") : parseYmd(d).toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" });
  return tx(`Siguiente: ${sNum(x)} · ${T(x.title)}, ${when}.`, `Next: ${sNum(x)} · ${T(x.title)}, ${when}.`);
}
function calendarHtml() {
  const c = cal, first = new Date(c.y, c.m, 1), lead = (first.getDay() + 6) % 7, days = new Date(c.y, c.m + 1, 0).getDate(), today = ymd(new Date());
  const wd = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(locale(), { weekday: "narrow" }));
  const wdl = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(locale(), { weekday: "long" }));
  const cells = []; for (let i = 0; i < lead; i++) cells.push(null); for (let d = 1; d <= days; d++) cells.push(ymd(new Date(c.y, c.m, d))); while (cells.length % 7) cells.push(null);
  const rows = []; for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  const inSel = cells.includes(c.sel), focusDay = inSel ? c.sel : cells.find(Boolean), sd = parseYmd(c.sel) || new Date(), evs = calEvents(c.sel);
  const mname = (m => m.charAt(0).toUpperCase() + m.slice(1))(first.toLocaleDateString(locale(), { month: "long", year: "numeric" }));
  const free = SESSIONS.filter(x => !evs.some(e => e.id === x.id)), nx = nextSession();
  const cell = d => {
    if (!d) return `<td></td>`;
    const ev = calEvents(d), cls = ["cal-d", d === today ? "today" : "", d === c.sel ? "is-sel" : ""].filter(Boolean).join(" ");
    const lab = `${parseYmd(d).toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" })}${ev.length ? " · " + ev.map(e => sNum(e.x)).join(", ") : ""}${d === today ? " · " + tx("hoy", "today") : ""}`;
    return `<td><button type="button" class="${cls}" data-act="cal-day" data-d="${d}" tabindex="${d === focusDay ? 0 : -1}" aria-pressed="${d === c.sel}" aria-label="${esc(lab)}"><span class="num">${+d.slice(8)}</span>${ev.length ? `<i class="cal-dot tone-${ev.every(e => e.tone === "ok") ? "ok" : "acc"}" aria-hidden="true"></i>` : ""}</button></td>`;
  };
  return `<section class="card calcard" aria-labelledby="cal-h">
    <div class="cal-headrow"><div><h2 id="cal-h">${ic("calendar-days", "sm")} ${tx("Plan de estudio", "Study plan")}</h2><p class="small muted" data-cal-status>${esc(calStatus())}</p></div></div>
    <div class="cal-inner">
      <div class="cal-top"><div class="cal-big num" aria-hidden="true">${String(sd.getDate()).split("").map(x => `<span class="cal-dg">${x}</span>`).join("")}</div>
        <div class="cal-mon"><b class="cal-mname" id="cal-m">${esc(mname)}</b><span class="small faint">${esc(wdl[(sd.getDay() + 6) % 7])}</span></div>
        <div class="cal-nav"><button type="button" class="iconbtn sm" data-act="cal-nav" data-dir="-1" aria-label="${tx("Mes anterior", "Previous month")}">${ic("chevron-left", "sm")}</button><button type="button" class="btn btn-ghost btn-sm" data-act="cal-today">${tx("Hoy", "Today")}</button><button type="button" class="iconbtn sm" data-act="cal-nav" data-dir="1" aria-label="${tx("Mes siguiente", "Next month")}">${ic("chevron-right", "sm")}</button></div></div>
      <div class="cal-gridwrap"><span class="cal-sel ${inSel ? "" : "off"}" aria-hidden="true"></span>
        <table class="cal-grid" aria-labelledby="cal-m"><thead><tr>${wd.map((x, i) => `<th scope="col" abbr="${esc(wdl[i])}">${esc(x)}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(cell).join("")}</tr>`).join("")}</tbody></table></div>
      <div class="cal-legend small faint"><span><i class="cal-dot tone-acc"></i>${tx("Sesión planificada", "Planned session")}</span><span><i class="cal-dot tone-ok"></i>${tx("Sesión hecha", "Session done")}</span></div>
    </div>
    <div class="cal-agenda"><h3 class="lbl">${esc(sd.toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long", year: "numeric" }))}</h3>
      ${evs.length ? `<ul class="cal-ev">${evs.map(e => `<li><i class="cal-dot tone-${e.tone}" aria-hidden="true"></i><a href="#/s/${e.id}" class="${e.tone === "ok" ? "faint strike" : ""}">${sNum(e.x)} · ${esc(T(e.x.title))}</a><span class="grow"></span><button type="button" class="iconbtn sm" data-act="plan-del" data-id="${e.id}" aria-label="${tx("Quitar del plan", "Remove from plan")} ${sNum(e.x)}">${ic("x", "sm")}</button></li>`).join("")}</ul>` : `<p class="small faint">${tx("Nada planificado este día.", "Nothing planned on this day.")}</p>`}
      ${free.length ? `<form class="cal-add" data-cal-add><label class="sr" for="plan-in">${tx("Sesión para este día", "Session for this day")}</label><select id="plan-in" class="input">${free.map(x => `<option value="${x.id}" ${x === nx ? "selected" : ""}>${sNum(x)} · ${esc(T(x.title))}</option>`).join("")}</select><button class="btn btn-secondary btn-sm" type="submit">${ic("calendar-plus", "sm")}${tx("Planificar", "Plan")}</button></form>` : ""}
    </div>
  </section>`;
}
function calPlace(card, from) {
  const sel = card.querySelector(".cal-sel"), btn = card.querySelector(".cal-d.is-sel"), wrap = card.querySelector(".cal-gridwrap");
  if (!sel || !btn) { sel && sel.classList.add("off"); return; }
  const w = wrap.getBoundingClientRect(), b = btn.getBoundingClientRect(), x = b.left - w.left, y = b.top - w.top;
  sel.style.width = b.width + "px"; sel.style.height = b.height + "px";
  const to = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  sel.style.transform = to;
  if (from && !REDUCED.matches && from !== to) sel.animate([{ transform: from }, { transform: to }], { duration: 380, easing: SPRING_SOFT });
}
function calRefresh({ focus = false, dir = 0 } = {}) {
  const old = $(".calcard"); if (!old) return;
  const oldSel = old.querySelector(".cal-sel"), from = oldSel && !oldSel.classList.contains("off") ? oldSel.style.transform : null;
  const oldDigits = [...old.querySelectorAll(".cal-dg")].map(x => x.textContent).join(""), oldMonth = old.querySelector(".cal-mname").textContent;
  const tmp = document.createElement("div"); tmp.innerHTML = calendarHtml(); const card = tmp.firstElementChild; applySty(card);
  old.replaceWith(card);
  calPlace(card, dir ? null : from);
  if (!REDUCED.matches) {
    const nd = [...card.querySelectorAll(".cal-dg")];
    if (nd.map(x => x.textContent).join("") !== oldDigits) nd.forEach((el, i) => { if (el.textContent !== oldDigits[i]) el.animate([{ transform: "translateY(-55%)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 260, delay: i * 40, easing: EASE_OUT }); });
    const mn = card.querySelector(".cal-mname");
    if (mn.textContent !== oldMonth) mn.animate([{ filter: "blur(4px)", opacity: 0, transform: `translateX(${dir * 10}px)` }, { filter: "blur(0)", opacity: 1, transform: "none" }], { duration: 260, easing: EASE_OUT });
  }
  if (focus) { const b = card.querySelector(".cal-d[tabindex='0']"); b && b.focus(); }
}
function calSelect(day, opts) { const d = parseYmd(day); const dir = d.getMonth() !== cal.m || d.getFullYear() !== cal.y ? (d > new Date(cal.y, cal.m, 1) ? 1 : -1) : 0; cal.sel = day; cal.y = d.getFullYear(); cal.m = d.getMonth(); calRefresh({ ...opts, dir }); }
function calMount(scope = document) { scope.querySelectorAll(".calcard").forEach(card => calPlace(card, null)); }
document.addEventListener("keydown", e => {
  const b = e.target.closest?.(".cal-d"); if (!b) return;
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (!step) return;
  e.preventDefault(); const d = parseYmd(b.dataset.d); d.setDate(d.getDate() + step); calSelect(ymd(d), { focus: true });
});
document.addEventListener("submit", e => {
  const f = e.target.closest?.("[data-cal-add]"); if (!f) return; e.preventDefault();
  const id = f.querySelector("select").value, x = SESSIONS.find(s => s.id === id); if (!x) return;
  (S.plan[cal.sel] = S.plan[cal.sel] || []).push(id); save(); calRefresh();
  toast(tx(`${sNum(x)} planificada`, `${sNum(x)} planned`), "calendar-plus");
  const ni = $("#plan-in"); ni && ni.focus();
});

/* ---------- Dynamic Drop Zone (Pin UI): copia de progreso, informe de ZAP o plan ---------- */
function dzHtml({ title, hint, kind = "data" }) {
  return `<div class="dzwrap"><div class="dz" data-dz="${kind}" data-act="pick-data" role="button" tabindex="0" aria-describedby="dzh">
    <span class="dz-hole" aria-hidden="true"><span class="dz-rings">${Array.from({ length: 8 }, (_, i) => `<i class="r${i}"></i>`).join("")}</span><span class="dz-debris">${Array.from({ length: 10 }, (_, i) => `<b class="d${i}"></b>`).join("")}</span><span class="dz-core"></span></span>
    <span class="dz-copy"><b>${title}</b><span class="small" id="dzh">${hint}</span></span></div><p class="dz-msg small" role="status" aria-live="polite"></p></div>`;
}
const hasFiles = e => !!(e.dataTransfer && [...(e.dataTransfer.types || [])].includes("Files"));
function dzMsg(z, msg, bad) { const p = z.closest(".dzwrap")?.querySelector(".dz-msg"); if (p) { p.textContent = msg; p.classList.toggle("bad", !!bad); } }
function dzInk(z, on) { if (z.classList.contains("ink") === on) return; z.classList.toggle("ink", on); if (!on) z.querySelectorAll(".dz-rings i").forEach(r => { r.style.transform = ""; }); }
let dzRaf = 0;
function dzPull(z, x, y) {
  if (REDUCED.matches || dzRaf) return;
  dzRaf = requestAnimationFrame(() => {
    dzRaf = 0; const r = z.querySelector(".dz-hole").getBoundingClientRect(); if (!r.width) return;
    const dx = Math.max(-1, Math.min(1, (x - (r.left + r.width / 2)) / (r.width / 2))), dy = Math.max(-1, Math.min(1, (y - (r.top + r.height / 2)) / (r.height / 2)));
    z.querySelectorAll(".dz-rings i").forEach((ring, i) => { const k = Math.pow(i / 7, 1.4); ring.style.transform = `translate(${(dx * 22 * k).toFixed(1)}px, ${(dy * 14 * k).toFixed(1)}px)`; });
  });
}
function dzSwallow(z) {
  if (REDUCED.matches) { z.classList.add("flash"); setTimeout(() => z.classList.remove("flash"), 300); return; }
  z.classList.add("swallow");
  setTimeout(() => { z.classList.remove("swallow"); z.classList.add("flash", "stack"); }, 380);
  setTimeout(() => z.classList.remove("flash"), 700);
  setTimeout(() => z.classList.remove("stack"), 1200);
}
function dzReject(z, msg) {
  dzMsg(z, msg, true);
  if (!REDUCED.matches) z.animate([{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(5px)" }, { transform: "translateX(-3px)" }, { transform: "translateX(0)" }], { duration: 320, easing: EASE_OUT });
}
const MB = 1024 * 1024;
/* Qué admite cada zona, qué dice cuando no puede y qué hace con el texto leído. */
const DZ_KINDS = {
  data: { accept: ".json,application/json", ext: /\.json$/i, mime: "application/json", max: 6 * MB, bad: () => tx("Eso no es un .json de ZAP Lab.", "That is not a ZAP Lab .json file."), big: () => tx("El archivo pasa de 6 MB: no parece una copia de ZAP Lab.", "The file is over 6 MB: it does not look like a ZAP Lab backup."), take: takeBackup },
  zap: { accept: ".json,application/json", ext: /\.json$/i, mime: "application/json", max: 20 * MB, bad: () => tx("Hace falta el informe en JSON: el HTML y el XML no valen aquí.", "The JSON report is needed: HTML and XML do not work here."), big: () => tx("El informe pasa de 20 MB. Limita las alertas por regla o el alcance y vuelve a sacarlo.", "The report is over 20 MB. Limit alerts per rule or the scope and export it again."), take: takeReport },
  plan: { accept: ".yaml,.yml", ext: /\.ya?ml$/i, mime: "application/yaml", max: 200 * 1024, bad: () => tx("Un plan es un archivo .yaml o .yml.", "A plan is a .yaml or .yml file."), big: () => tx("El archivo pasa de 200 KB: no parece un plan.", "The file is over 200 KB: it does not look like a plan."), take: takePlan },
};
async function dzAccept(z, files) {
  dzMsg(z, "");
  const f = files[0], k = DZ_KINDS[z.dataset.dz]; if (!f) return;
  if (files.length > 1) return dzReject(z, tx("Suelta un solo archivo.", "Drop a single file."));
  if (!(k.ext.test(f.name) || f.type === k.mime)) return dzReject(z, k.bad());
  if (f.size > k.max) return dzReject(z, k.big());
  let text; try { text = await f.text(); } catch { return dzReject(z, tx("El archivo no se puede leer.", "The file cannot be read.")); }
  return k.take(z, text, f);
}
const parseJson = (z, text) => { try { return JSON.parse(text.replace(/^\ufeff/, "")); } catch { dzReject(z, tx("El JSON no se puede leer.", "The JSON cannot be parsed.")); } };
async function takeBackup(z, text) {
  const data = parseJson(z, text); if (data === undefined) return;
  if (!data || data.app !== "zap-lab" || !data.state) return dzReject(z, tx("Ese JSON no es una copia de ZAP Lab.", "That JSON is not a ZAP Lab backup."));
  const next = cleanState(data.state), n = SESSIONS.reduce((a, x) => a + (next.steps[x.id] || []).filter(Boolean).length, 0), nn = Object.keys(next.notes).length, nd = Object.values(next.drills).filter(d => d.ok).length, tri = cleanTriage(data.triage);
  if (!(await confirmBox(tx(`La copia trae ${n} pasos marcados, ${nn} notas, ${nd} ejercicios resueltos y ${tri ? "un informe en el Taller" : "ningún informe en el Taller"}. Sustituirá tu progreso actual.`, `The backup has ${n} ticked steps, ${nn} notes, ${nd} solved drills and ${tri ? "a report in the Workshop" : "no report in the Workshop"}. It will replace your current progress.`), { okLabel: tx("Importar", "Import") }))) return dzMsg(z, tx("Importación cancelada.", "Import cancelled."));
  dzSwallow(z); S = next; TRI = tri; UI.draft = {}; UI.openAl = -1; saveTri(); save();
  const p = cleanProfile(data.profile); if (p && p.name && !profile().name) { settings.profile = p; saveSettings(); refreshMe(); }
  setTimeout(() => { render({ keepScroll: true }); toast(tx("Progreso importado", "Progress imported"), "upload"); }, REDUCED.matches ? 0 : 700);
}
function takeReport(z, text, f) {
  const data = parseJson(z, text); if (data === undefined) return;
  const err = openReport(data, f.name);
  if (err) return dzReject(z, err === "empty" ? tx("El informe no trae ninguna alerta. Revisa que el escaneo llegara a la aplicación.", "The report has no alerts. Check that the scan reached the application.") : tx("Ese JSON no es un informe «Traditional JSON» de ZAP.", "That JSON is not a ZAP «Traditional JSON» report."));
  dzSwallow(z); setTimeout(() => { paintShop(); $("#shop summary")?.focus(); toast(tx("Informe abierto", "Report opened"), "file-text"); }, REDUCED.matches ? 0 : 700);
}
function takePlan(z, text) { dzSwallow(z); UI.plan = text.replace(/^\ufeff/, "").replace(/\r\n?/g, "\n"); $("#plan-in").value = UI.plan; planChanged(true); }
function pickData(z) {
  const inp = document.createElement("input"); inp.type = "file"; inp.accept = DZ_KINDS[z.dataset.dz].accept;
  inp.addEventListener("change", () => dzAccept(z, [...inp.files])); inp.click();
}
document.addEventListener("dragenter", e => { if (hasFiles(e)) document.body.classList.add("dragging-files"); });
document.addEventListener("dragover", e => {
  if (!hasFiles(e)) return; e.preventDefault();
  const z = e.target.closest?.(".dz"); $$(".dz.ink").forEach(o => o !== z && dzInk(o, false));
  if (z) { dzInk(z, true); dzPull(z, e.clientX, e.clientY); e.dataTransfer.dropEffect = "copy"; } else e.dataTransfer.dropEffect = "none";
});
document.addEventListener("dragleave", e => { if (!e.relatedTarget) { document.body.classList.remove("dragging-files"); $$(".dz.ink").forEach(z => dzInk(z, false)); } });
document.addEventListener("drop", e => {
  if (!hasFiles(e)) return; e.preventDefault(); document.body.classList.remove("dragging-files");
  const z = e.target.closest?.(".dz"); $$(".dz.ink").forEach(o => dzInk(o, false));
  if (z) dzAccept(z, [...e.dataTransfer.files]);
});
document.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches?.(".dz")) { e.preventDefault(); e.target.click(); } });

/* ---------- exportar / borrar ---------- */
function exportJson() {
  saveFile(`zap-lab-progreso-${ymd(new Date())}.json`, JSON.stringify({ app: "zap-lab", version: APP_VERSION, exported: new Date().toISOString(), profile: settings.profile, state: S, triage: TRI }, null, 2), "application/json");
  toast(tx("Copia descargada", "Backup downloaded"), "download");
}
async function resetAll() {
  const word = tx("BORRAR", "RESET");
  if (!(await confirmBox(tx("Se borrarán los pasos marcados, las notas, el plan, el entreno y el informe del Taller. Tu perfil y tus ajustes se quedan. Exporta antes una copia si la quieres conservar.", "Your ticked steps, notes, plan, drills and Workshop report will be deleted. Your profile and settings stay. Export a backup first if you want to keep them."), { okLabel: tx("Borrar progreso", "Delete progress"), typed: word }))) return;
  S = emptyState(); TRI = null; UI.draft = {}; UI.plan = ""; saveTri(); save(); render({ keepScroll: true }); toast(tx("Progreso borrado", "Progress deleted"), "trash-2");
}

/* ---------- Search Card (Pin UI, Ctrl K): la píldora crece hasta ser la tarjeta ---------- */
const SC_CATS = [["session", () => tx("Sesiones", "Sessions"), "layers"], ["step", () => tx("Pasos", "Steps"), "list-checks"], ["drill", () => tx("Entreno", "Drills"), "dumbbell"], ["res", () => tx("Recursos", "Resources"), "library"], ["wstg", () => "WSTG", "shield-check"], ["page", () => tx("Páginas", "Pages"), "layout-dashboard"], ["action", () => tx("Acciones", "Actions"), "sliders-horizontal"]];
let scOn = new Set(SC_CATS.map(c => c[0])), scCleared = null;
const KIND_ICON = { doc: "book-open", video: "circle-play", lab: "flask-conical", wstg: "shield-check", tool: "wrench", course: "graduation-cap" };
function scItems() {
  const it = [], add = (key, cat, icon, label, sub, run) => it.push({ key, cat, icon, label, sub, run, hay: fold(label + " " + (sub || "")) });
  PAGES.filter(p => p.id !== "more").forEach(p => add("p:" + p.id, "page", p.icon, p.label(), "", () => go(p.hash)));
  SESSIONS.forEach(x => add("s:" + x.id, "session", x.icon, `${sNum(x)} · ${T(x.title)}`, T(x.goal), () => go("#/s/" + x.id)));
  SESSIONS.forEach(x => x.steps.forEach((s, i) => add(`st:${x.id}:${i}`, "step", stepsOf(x.id)[i] ? "circle-check" : "circle-dashed", T(s), `${sNum(x)} · ${T(x.title)}`, () => go("#/s/" + x.id, { focusStep: i }))));
  DRILLS.forEach(d => add("d:" + d.id, "drill", DSTAT[dStat(d.id)][2], T(d.t), `${sNum(SESSIONS.find(x => d.id.startsWith(x.id)))} · ${DK[d.k]()}`, () => go("#/e/" + d.id)));
  Object.entries(RES).forEach(([k, r]) => add("r:" + k, "res", KIND_ICON[r.k] || "link", T(r.t), r.s, () => window.open(r.u, "_blank", "noopener")));
  Object.entries(WSTG_T).forEach(([k, w]) => add("w:" + k, "wstg", "shield-check", `WSTG-${k} · ${T(w.n)}`, tx("Abrir en el mapa WSTG", "Open in the WSTG map"), () => go("#/wstg", { hl: k })));
  add("a:theme", "action", settings.theme === "dark" ? "sun" : "moon", themeLabel(), "Shift+T", toggleTheme);
  add("a:lang", "action", "languages", tx("Switch to English", "Cambiar a español"), "", () => setLang(LANG === "es" ? "en" : "es"));
  add("a:export", "action", "download", tx("Exportar progreso (.json)", "Export progress (.json)"), "", exportJson);
  add("a:profile", "action", "user-round", tx("Editar tu perfil", "Edit your profile"), "", () => openProfile());
  add("a:plan", "action", "workflow", tx("Revisar un plan YAML", "Check a YAML plan"), tx("Taller", "Workshop"), () => go("#/taller/plan"));
  add("a:import", "action", "upload", tx("Importar progreso", "Import progress"), "", () => go("#/ajustes", { focusDz: true }));
  return it;
}
const scRecent = () => (Array.isArray(settings.recent) ? settings.recent : []);
function scSetRecent(list) { settings.recent = list.slice(0, 8); saveSettings(); }
function openPalette(ev) {
  if ($(".scard")) return;
  const items = scItems(), byKey = new Map(items.map(x => [x.key, x]));
  const pill = $("[data-search-pill]"), fromPointer = !!(ev && ev.detail > 0 && pill && pill.getBoundingClientRect().width);
  const m = openModal(`<div class="scard" role="dialog" aria-modal="true" aria-label="${tx("Buscar", "Search")}">
    <div class="sc-bar">${ic("search")}<input id="pq" role="combobox" aria-expanded="true" aria-controls="plist" aria-autocomplete="list" aria-describedby="sc-help" autocomplete="off" spellcheck="false" placeholder="${tx("Busca sesiones, pasos, recursos o pruebas WSTG…", "Search sessions, steps, resources or WSTG tests…")}" aria-label="${tx("Buscar", "Search")}"><kbd>Esc</kbd></div>
    <div class="sc-body">
      <div class="sc-head"><span class="sc-label" id="sc-lab"></span><span class="sc-acts"></span></div>
      <div class="sc-listwrap" tabindex="0" aria-label="${tx("Resultados", "Results")}"><span class="sc-sheet" aria-hidden="true"></span><div id="plist" class="sc-list" role="listbox" aria-labelledby="sc-lab"></div></div>
      <div class="sc-chips" role="group" aria-label="${tx("Categorías de la búsqueda", "Search categories")}"></div>
      <p class="sc-foot small faint" id="sc-help"><kbd>↑</kbd><kbd>↓</kbd> ${tx("moverte", "move")} · <kbd>Enter</kbd> ${tx("abrir", "open")} · <kbd>${tx("Supr", "Del")}</kbd> ${tx("quitar reciente", "remove recent")} · <kbd>Esc</kbd> ${tx("borrar / cerrar", "clear / close")}</p>
    </div></div>`, { raw: true });
  m.sc.classList.add("sc-scrim");
  const card = $(".scard", m.sc), inp = $("#pq", m.sc), list = $("#plist", m.sc), wrap = $(".sc-listwrap", m.sc), sheet = $(".sc-sheet", m.sc);
  let shown = [], sel = 0, mode = "";
  const counts = () => { const q = fold(inp.value.trim()), w = q.split(/\s+/).filter(Boolean), c = {}; SC_CATS.forEach(([k]) => (c[k] = 0)); if (w.length) items.forEach(x => { if (w.every(y => x.hay.includes(y))) c[x.cat]++; }); else items.forEach(x => c[x.cat]++); return c; };
  const chips = () => { const c = counts(); $(".sc-chips", m.sc).innerHTML = SC_CATS.map(([k, l, i]) => `<button type="button" class="sc-chip" data-cat="${k}" aria-pressed="${scOn.has(k)}">${ic(i, "sm")}<span>${l()}</span><span class="sc-count num">${c[k]}</span></button>`).join(""); };
  const updCounts = () => { const c = counts(); $$(".sc-chip", m.sc).forEach(b => { const el = b.querySelector(".sc-count"), v = c[b.dataset.cat]; if (+el.textContent !== v) rollNum(el, v, v > +el.textContent ? 1 : -1); }); };
  const place = (anim = true) => {
    const row = list.querySelector(`[data-i="${sel}"]`); if (!row) { sheet.classList.add("off"); return; }
    sheet.classList.remove("off"); sheet.style.height = row.offsetHeight + "px";
    if (!anim || REDUCED.matches) sheet.style.transition = "none";
    sheet.style.transform = `translateY(${row.offsetTop}px)`; void sheet.offsetWidth; sheet.style.transition = "";
    const top = row.offsetTop, bot = top + row.offsetHeight; if (top < wrap.scrollTop) wrap.scrollTop = top - 4; else if (bot > wrap.scrollTop + wrap.clientHeight) wrap.scrollTop = bot - wrap.clientHeight + 4;
    inp.setAttribute("aria-activedescendant", "po-" + sel);
  };
  const draw = () => {
    const q = fold(inp.value.trim()), w = q.split(/\s+/).filter(Boolean);
    if (!w.length) {
      const rec = scRecent().map(k => byKey.get(k)).filter(Boolean).filter(x => scOn.has(x.cat));
      mode = rec.length ? "recent" : "suggest";
      shown = rec.length ? rec : items.filter(x => (x.cat === "page" || x.cat === "action") && scOn.has(x.cat)).slice(0, 9);
    } else { mode = "results"; shown = items.filter(x => scOn.has(x.cat) && w.every(y => x.hay.includes(y))).slice(0, 60); }
    sel = Math.min(sel, Math.max(0, shown.length - 1));
    $("#sc-lab", m.sc).textContent = mode === "recent" ? tx("Recientes", "Recent") : mode === "suggest" ? tx("Ir a…", "Go to…") : (shown.length === 1 ? tx("1 resultado", "1 result") : tx(`${shown.length} resultados`, `${shown.length} results`));
    $(".sc-acts", m.sc).innerHTML = mode === "recent" ? `<button type="button" class="btn btn-ghost btn-sm" data-sc="clear">${ic("trash-2", "sm")}${tx("Borrar todo", "Clear all")}</button>` : scCleared && mode === "suggest" ? `<button type="button" class="btn btn-ghost btn-sm" data-sc="restore">${ic("undo-2", "sm")}${tx("Restaurar recientes", "Restore recent")}</button>` : "";
    list.innerHTML = shown.map((x, i) => `<div class="sc-row" role="option" id="po-${i}" data-i="${i}" aria-selected="${i === sel}"><span class="sc-tile cat-${x.cat} ${x.tone ? "tone-" + x.tone : ""}" aria-hidden="true">${ic(x.icon, "sm")}</span><span class="sc-t"><span class="sc-l">${esc(x.label)}</span>${x.sub ? `<span class="sc-s">${esc(x.sub)}</span>` : ""}</span>${mode === "recent" ? `<span class="sc-rm" data-rm="${esc(x.key)}" aria-hidden="true" title="${tx("Quitar de recientes", "Remove from recent")}">${ic("x", "sm")}</span>` : ""}</div>`).join("") || `<p class="sc-empty small faint">${ic("search-x", "sm")} ${tx("Sin resultados. Prueba con otra palabra o activa más categorías.", "No results. Try another word or turn on more categories.")}</p>`;
    place(false);
  };
  const run = i => { const x = shown[i]; if (!x) return; scSetRecent([x.key, ...scRecent().filter(k => k !== x.key)]); m.close(); setTimeout(x.run, 10); };
  inp.addEventListener("input", () => { sel = 0; draw(); updCounts(); });
  inp.addEventListener("keydown", e => {
    if (e.key === "ArrowDown") { e.preventDefault(); sel = Math.min(sel + 1, shown.length - 1); $$(".sc-row", m.sc).forEach((r, i) => r.setAttribute("aria-selected", String(i === sel))); place(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(sel - 1, 0); $$(".sc-row", m.sc).forEach((r, i) => r.setAttribute("aria-selected", String(i === sel))); place(); }
    else if (e.key === "Enter") { e.preventDefault(); run(sel); }
    else if (e.key === "Delete" && mode === "recent" && shown[sel]) { e.preventDefault(); scSetRecent(scRecent().filter(k => k !== shown[sel].key)); draw(); }
    else if (e.key === "Escape" && inp.value) { e.preventDefault(); e.stopPropagation(); inp.value = ""; sel = 0; draw(); updCounts(); }
  });
  list.addEventListener("pointermove", e => { const r = e.target.closest(".sc-row"); if (r && +r.dataset.i !== sel) { sel = +r.dataset.i; $$(".sc-row", m.sc).forEach(x => x.setAttribute("aria-selected", String(x === r))); place(); } });
  list.addEventListener("click", e => { const rm = e.target.closest("[data-rm]"); if (rm) { scSetRecent(scRecent().filter(k => k !== rm.dataset.rm)); draw(); inp.focus(); return; } const r = e.target.closest(".sc-row"); if (r) run(+r.dataset.i); });
  m.sc.addEventListener("click", e => {
    const c = e.target.closest(".sc-chip"); if (c) { const k = c.dataset.cat; if (scOn.has(k) && scOn.size > 1) scOn.delete(k); else scOn.add(k); c.setAttribute("aria-pressed", String(scOn.has(k))); sel = 0; draw(); inp.focus(); return; }
    const b = e.target.closest("[data-sc]"); if (!b) return;
    if (b.dataset.sc === "clear") { scCleared = scRecent(); scSetRecent([]); } else { scSetRecent(scCleared || []); scCleared = null; }
    draw(); inp.focus();
  });
  chips(); draw(); inp.focus();
  /* Abrir con el ratón: la píldora crece hasta la tarjeta (misma superficie). Con el teclado no se anima: Ctrl K se usa cien veces al día. */
  if (fromPointer && !REDUCED.matches) {
    const p = pill.getBoundingClientRect(), r = card.getBoundingClientRect();
    const ins = `inset(${(p.top - r.top).toFixed(1)}px ${(r.right - p.right).toFixed(1)}px ${(r.bottom - p.bottom).toFixed(1)}px ${(p.left - r.left).toFixed(1)}px round 12px)`;
    card.animate([{ clipPath: ins }, { clipPath: "inset(0px 0px 0px 0px round 20px)" }], { duration: 300, easing: EASE_OUT });
    $(".sc-body", m.sc).animate([{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], { duration: 220, delay: 90, easing: EASE_OUT, fill: "backwards" });
  }
}

/* ---------- rutas ---------- */
const PAGES = [
  { id: "home", hash: "#/", icon: "layout-dashboard", tab: true, label: () => tx("Resumen", "Overview") },
  { id: "sessions", hash: "#/sesiones", icon: "layers", tab: true, label: () => tx("Sesiones", "Sessions") },
  { id: "train", hash: "#/entreno", icon: "dumbbell", tab: true, label: () => tx("Entreno", "Drills") },
  { id: "shop", hash: "#/taller", icon: "clipboard-check", tab: true, label: () => tx("Taller", "Workshop") },
  { id: "res", hash: "#/recursos", icon: "library", label: () => tx("Recursos", "Resources"), sub: () => tx("Documentación, vídeos y laboratorios", "Docs, videos and labs") },
  { id: "wstg", hash: "#/wstg", icon: "shield-check", label: () => tx("Mapa WSTG", "WSTG map"), sub: () => tx("Qué pruebas practica cada sesión", "Which tests each session practises") },
  { id: "settings", hash: "#/ajustes", icon: "settings", label: () => tx("Ajustes", "Settings"), sub: () => tx("Tema, acento, idioma y copia de tus datos", "Theme, accent, language and data backup") },
  { id: "about", hash: "#/acerca", icon: "info", label: () => tx("Acerca de", "About"), sub: () => tx("Autor, licencias y privacidad", "Author, licences and privacy") },
  { id: "more", hash: "#/mas", icon: "ellipsis", tab: true, label: () => tx("Más", "More") },
];
const tabOf = r => ({ session: "sessions", drill: "train", res: "more", wstg: "more", settings: "more", about: "more" }[r.name] || r.name);
function route() {
  const h = location.hash.replace(/^#\/?/, ""), [a, b] = h.split("/");
  if (a === "s" && SESSIONS.some(x => x.id === b)) return { name: "session", id: b };
  if (a === "e" && DRILLS.some(x => x.id === b)) return { name: "drill", id: b };
  return { name: { sesiones: "sessions", entreno: "train", taller: "shop", recursos: "res", wstg: "wstg", ajustes: "settings", acerca: "about", mas: "more" }[a] || "home" };
}
const VIEW = { home: () => viewHome(), sessions: () => viewSessions(), session: r => viewSession(r.id), train: () => viewTrain(), drill: r => viewDrill(r.id), shop: () => viewShop(), res: () => viewRes(), wstg: () => viewWstg(), settings: () => viewSettings(), about: () => viewAbout(), more: () => viewMore() };
let NAV_OPTS = {}, firstRender = true;
function go(hash, opts = {}) { NAV_OPTS = opts; const cur = location.hash || "#/"; if (cur === hash) render(); else location.hash = hash; }
addEventListener("hashchange", () => { UI.peek = ""; render(); });
const UI = { sessFilter: "all", resKind: "all", resQ: "", sessRes: {}, drillFilter: "all", draft: {}, peek: "", plan: "", openAl: -1 };

/* ---------- piezas comunes ---------- */
const meter = (p, label) => `<div class="meter ${p >= 1 ? "full" : ""}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(p * 100)}" aria-label="${esc(label)}"><i data-sty="--p:${p.toFixed(3)}"></i></div>`;
const shortDate = d => parseYmd(d).toLocaleDateString(locale(), { day: "numeric", month: "short" });
function sessCard(x) {
  const s = sStat(x), pl = planOf(x.id).filter(d => d >= ymd(new Date()))[0];
  return `<a class="sesc ${s.st}" href="#/s/${x.id}">
    <span class="top-r"><span class="n">${sNum(x)}</span>${s.st === "done" ? `<span class="pill ok">${ic("circle-check", "sm")}${tx("Hecha", "Done")}</span>` : s.st === "doing" ? `<span class="pill warn">${tx("En curso", "In progress")}</span>` : ""}<span class="si">${ic(x.icon)}</span></span>
    <h3>${esc(T(x.title))}</h3>
    ${meter(s.pct, `${sNum(x)}: ${s.d} ${tx("de", "of")} ${s.n} ${tx("pasos", "steps")}`)}
    <span class="meta"><span class="num">${s.d}/${s.n} ${tx("pasos", "steps")}</span><span class="num">${pl ? `${ic("calendar-days", "xs")} ${esc(shortDate(pl))} · ` : ""}${x.mins} min</span></span>
  </a>`;
}
const KIND_NAME = { doc: () => tx("Documentación", "Docs"), video: () => tx("Vídeos", "Videos"), lab: () => tx("Laboratorios", "Labs"), wstg: () => "WSTG", tool: () => tx("Herramientas", "Tools"), course: () => tx("Cursos", "Courses") };
const NEWTAB = () => `<span class="sr">${tx(" (se abre en otra pestaña)", " (opens in a new tab)")}</span>`;
const resRow = (r, extra = "") => `<a class="lk" href="${esc(r.u)}" target="_blank" rel="noopener noreferrer"><span class="ico">${ic(KIND_ICON[r.k] || "link", "sm")}</span><span class="tx"><b>${esc(T(r.t))}</b><span data-u="${esc(r.u)}">${extra}${esc(r.s)}</span></span><span class="ext">${ic("external-link", "sm")}</span>${NEWTAB()}</a>`;
const wstgLink = k => `<a class="pill mono" href="${esc(WSTG_T[k].u)}" target="_blank" rel="noopener noreferrer" title="${esc(T(WSTG_T[k].n))}">WSTG-${k}<span class="sr"> · ${esc(T(WSTG_T[k].n))}</span>${NEWTAB()}</a>`;
function wstgCov() {
  return WSTG_CATS.map(([c, name]) => {
    const ids = Object.keys(WSTG_T).filter(k => k.startsWith(c + "-")), done = ids.filter(k => SESSIONS.some(x => x.wstg.includes(k) && sStat(x).st === "done"));
    return { c, name, ids, done };
  }).filter(r => r.ids.length);
}
const head = (eyebrowIcon, eyebrow, title, lead, extra = "") => `<header class="ph"><div class="grow"><span class="eyebrow">${ic(eyebrowIcon, "sm")} ${eyebrow}</span><h1>${title}</h1>${lead ? `<p class="lead">${lead}</p>` : ""}${extra}</div></header>`;

/* ---------- vista: resumen ---------- */
function viewHome() {
  const t = totals(), nx = nextSession(), C = 2 * Math.PI * 62, cov = wstgCov(), pct = Math.round(t.pct * 100);
  const recent = S.log.filter(e => e.on).slice(-6).reverse();
  const hello = t.d === 0 ? tx("Empieza por la sesión 1: instalas ZAP y lanzas tu primer escaneo contra Juice Shop.", "Start with session 1: install ZAP and run your first scan against Juice Shop.")
    : t.done === SESSIONS.length ? tx("Has completado las 12 sesiones. Repasa tus notas antes del eWPT.", "You have completed all 12 sessions. Review your notes before the eWPT.")
    : tx(`Llevas ${t.d} de ${t.n} pasos. Sigue donde lo dejaste.`, `You have done ${t.d} of ${t.n} steps. Pick up where you left off.`);
  return `${head("radar", "ZAP Lab", tx("Aprende a auditar con ZAP", "Learn to audit with ZAP"), esc((profile().name ? tx("Hola, ", "Hi, ") + profile().name.split(/\s+/)[0] + ". " : "") + hello))}
  <div class="split">
    <div class="stack">
      <section class="card" aria-labelledby="h-prog">
        <h2 id="h-prog" class="sr">${tx("Tu progreso", "Your progress")}</h2>
        <div class="hero">
          <div class="ring" role="img" aria-label="${tx(`Progreso total: ${pct} %`, `Overall progress: ${pct}%`)}"><svg viewBox="0 0 148 148" aria-hidden="true"><circle class="trk" cx="74" cy="74" r="62"/><circle class="val" cx="74" cy="74" r="62" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${(C * (1 - t.pct)).toFixed(2)}"/></svg><div class="c" aria-hidden="true"><b>${pct}%</b><span>${tx("del ciclo", "of the path")}</span></div></div>
          <div class="stats">
            <div class="stat"><b>${t.done}<span class="muted small">/${SESSIONS.length}</span></b><span>${tx("Sesiones hechas", "Sessions done")}</span></div>
            <div class="stat"><b>${t.d}<span class="muted small">/${t.n}</span></b><span>${tx("Pasos marcados", "Steps ticked")}</span></div>
            <div class="stat"><b class="tm">${fmtMins(t.minsDone)}</b><span>${tx(`de ${fmtMins(t.mins)} estimadas`, `of ${fmtMins(t.mins)} estimated`)}</span></div>
            <div class="stat"><b>${t.days}</b><span>${t.days === 1 ? tx("Día con actividad", "Day with activity") : tx("Días con actividad", "Days with activity")}</span></div>
          </div>
        </div>
        ${nx ? `<a class="next" href="#/s/${nx.id}"><span class="ico">${ic(nx.icon)}</span><span class="grow"><small>${sStat(nx).st === "doing" ? tx("Sigue con", "Continue with") : tx("Siguiente sesión", "Next session")} · ${sNum(nx)} · ${nx.mins} min</small><b>${esc(T(nx.title))}</b></span>${ic("arrow-right")}</a>`
          : `<p class="next"><span class="ico">${ic("trophy")}</span><b>${tx("Ciclo completo", "Path complete")}</b></p>`}
      </section>
      <section aria-labelledby="h-cyc"><div class="h2row">${ic("layers")}<h2 id="h-cyc">${tx("Las 12 sesiones", "The 12 sessions")}</h2><span class="grow"></span><a class="btn btn-ghost btn-sm" href="#/sesiones">${tx("Ver por estado", "View by status")}${ic("chevron-right", "sm")}</a></div>
        <div class="cycle">${SESSIONS.map(sessCard).join("")}</div></section>
    </div>
    <div class="stack">
      ${calendarHtml()}
      ${homeDrills()}
      <section class="card" aria-labelledby="h-cov"><div class="h2row">${ic("shield-check")}<h2 id="h-cov">${tx("Pruebas WSTG practicadas", "WSTG tests practised")}</h2></div>
        <p class="small muted" data-sty="margin-bottom:8px">${tx("Una prueba cuenta cuando completas una sesión que la trabaja.", "A test counts once you complete a session that covers it.")}</p>
        ${cov.map(r => `<div class="cov"><a href="#/wstg" aria-label="${r.c} · ${esc(T(r.name))}">${r.c}</a><div>${meter(r.done.length / r.ids.length, `${r.c}: ${r.done.length} ${tx("de", "of")} ${r.ids.length}`)}<span class="nm">${esc(T(r.name))}</span></div><span class="num small muted">${r.done.length}/${r.ids.length}</span></div>`).join("")}
      </section>
      <section class="card" aria-labelledby="h-act"><div class="h2row">${ic("history")}<h2 id="h-act">${tx("Actividad reciente", "Recent activity")}</h2></div>
        ${recent.length ? `<div class="rows">${recent.map(e => { const x = SESSIONS.find(s => s.id === e.s); return `<a class="rowi" href="#/s/${x.id}"><span class="ico">${ic("circle-check", "sm")}</span><span class="tx"><b>${esc(T(x.steps[e.i]))}</b><span>${sNum(x)} · ${esc(new Date(e.t).toLocaleString(locale(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))}</span></span></a>`; }).join("")}</div>`
          : `<div class="empty">${ic("list-checks")}<p>${tx("Aún no has marcado ningún paso. Aquí verás lo último que completes.", "You have not ticked any step yet. Your latest steps will show here.")}</p></div>`}
      </section>
    </div>
  </div>`;
}

/* ---------- vista: sesiones ---------- */
function viewSessions() {
  const f = UI.sessFilter, cnt = st => SESSIONS.filter(x => st === "all" || sStat(x).st === st).length, list = SESSIONS.filter(x => f === "all" || sStat(x).st === f);
  return `${head("layers", tx("Ruta de estudio", "Study path"), tx("Sesiones", "Sessions"), tx("Doce sesiones en orden, de la instalación a la automatización. Cada una tiene objetivo, teoría, un ejercicio con pasos marcables, recursos y las pruebas WSTG que practica.", "Twelve sessions in order, from installation to automation. Each one has a goal, theory, an exercise with tickable steps, resources and the WSTG tests it practises."))}
  ${ltabsHtml({ id: "sf", label: tx("Filtrar sesiones", "Filter sessions"), act: "sess-filter", cur: f, items: [["all", tx("Todas", "All")], ["todo", tx("Por empezar", "Not started")], ["doing", tx("En curso", "In progress")], ["done", tx("Hechas", "Done")]].map(([v, label]) => ({ v, label, count: cnt(v) })) })}
  <div class="lt-card"><h2 class="sr">${tx("Lista de sesiones", "Session list")}</h2>${list.length ? `<div class="cycle">${list.map(sessCard).join("")}</div>` : `<div class="empty">${ic("layers")}<p>${tx("No hay sesiones en este estado.", "No sessions in this state.")}</p></div>`}</div>`;
}

/* ---------- vista: una sesión ---------- */
const WARN_ATTACK = { es: "Esta sesión ataca de verdad: ZAP envía cargas maliciosas a la aplicación. Úsalos solo contra tus laboratorios locales o contra sistemas con permiso por escrito, nunca contra webs de terceros.", en: "This session attacks for real: ZAP sends malicious payloads to the application. Only use them against your local labs or systems you have written permission to test, never against third-party sites." };
function viewSession(id) {
  const x = SESSIONS.find(s => s.id === id), i = SESSIONS.indexOf(x), prev = SESSIONS[i - 1], next = SESSIONS[i + 1];
  const res = x.res.map(k => RES[k]).filter(Boolean), kinds = Object.keys(KIND_NAME).filter(k => res.some(r => r.k === k)), cur = kinds.includes(UI.sessRes[id]) ? UI.sessRes[id] : "all";
  const shown = res.filter(r => cur === "all" || r.k === cur), labs = x.lab.map(k => RES[k]).filter(Boolean), pl = planOf(x.id);
  const facts = `<div class="facts"><span class="pill">${ic("clock", "sm")}${tx("Unos", "About")} ${x.mins} min</span>${pl.length ? `<span class="pill acc">${ic("calendar-days", "sm")}${pl.map(shortDate).join(", ")}</span>` : ""}${labs.map(r => `<a class="pill" href="${esc(r.u)}" target="_blank" rel="noopener noreferrer">${ic("flask-conical", "sm")}${esc(T(r.t))}${NEWTAB()}</a>`).join("")}${x.wstg.map(wstgLink).join("")}</div>`;
  return `${head(x.icon, `${tx("Sesión", "Session")} ${pad2(i + 1)} ${tx("de", "of")} ${SESSIONS.length}`, esc(T(x.title)), esc(T(x.goal)), facts)}
  ${x.warn ? `<div class="callout" data-sty="margin-bottom:16px" role="note">${ic("triangle-alert")}<p>${esc(T(x.warn === true ? WARN_ATTACK : x.warn))}</p></div>` : ""}
  <div class="split">
    <div class="stack">
      <section class="card theory" aria-labelledby="h-th"><div class="h2row">${ic("book-open")}<h2 id="h-th">${tx("Teoría", "Theory")}</h2></div>${x.theory.map(p => `<p>${esc(T(p))}</p>`).join("")}</section>
      ${taskCardHtml(x)}
      ${sessDrills(x)}
      <section class="card notes" aria-labelledby="h-nt"><div class="h2row">${ic("notebook-pen")}<h2 id="h-nt">${tx("Tus notas", "Your notes")}</h2><span class="grow"></span><span class="small faint" data-note-st aria-live="polite"></span></div>
        <label class="sr" for="note-${x.id}">${tx("Notas de la sesión", "Session notes")} ${sNum(x)}</label>
        <textarea id="note-${x.id}" data-note="${x.id}" maxlength="20000" placeholder="${tx("Alertas que encontraste, comandos que te sirvieron, dudas para repasar…", "Alerts you found, commands that worked, questions to review…")}">${esc(S.notes[x.id] || "")}</textarea></section>
    </div>
    <section aria-labelledby="h-rs"><div class="h2row">${ic("library")}<h2 id="h-rs">${tx("Recursos de esta sesión", "Resources for this session")}</h2></div>
      ${kinds.length > 1 ? ltabsHtml({ id: "sr", label: tx("Tipo de recurso", "Resource type"), act: "sess-res", cur, items: [{ v: "all", label: tx("Todos", "All"), count: res.length }, ...kinds.map(k => ({ v: k, label: KIND_NAME[k](), count: res.filter(r => r.k === k).length }))] }) : ""}
      <div class="${kinds.length > 1 ? "lt-card" : "card"}"><div class="links">${shown.map(r => resRow(r)).join("")}</div></div></section>
  </div>
  <nav class="pager" aria-label="${tx("Otras sesiones", "Other sessions")}">${prev ? `<a class="pg" href="#/s/${prev.id}" rel="prev"><small>${tx("Anterior", "Previous")} · ${sNum(prev)}</small><b>${esc(T(prev.title))}</b></a>` : ""}${next ? `<a class="pg nx" href="#/s/${next.id}" rel="next"><small>${tx("Siguiente", "Next")} · ${sNum(next)}</small><b>${esc(T(next.title))}</b></a>` : ""}</nav>`;
}

/* ---------- vista: recursos ---------- */
function resListHtml() {
  const all = Object.entries(RES), k = UI.resKind, w = fold(UI.resQ).split(/\s+/).filter(Boolean);
  const list = all.filter(([, r]) => (k === "all" || r.k === k) && w.every(y => fold(T(r.t) + " " + r.s + " " + r.u).includes(y)));
  const used = key => SESSIONS.filter(x => x.res.includes(key) || x.lab.includes(key)).map(sNum);
  return list.length ? `<div class="links">${list.map(([key, r]) => resRow(r, used(key).length ? `${used(key).join(" · ")} · ` : "")).join("")}</div>` : `<div class="empty">${ic("search-x")}<p>${tx("Ningún recurso coincide con el filtro.", "No resource matches the filter.")}</p></div>`;
}
function viewRes() {
  const all = Object.entries(RES), kinds = Object.keys(KIND_NAME).filter(k => all.some(([, r]) => r.k === k));
  return `${head("library", tx("Biblioteca", "Library"), tx("Recursos", "Resources"), tx(`${all.length} enlaces revisados: documentación oficial de ZAP, vídeos, laboratorios vulnerables, guías WSTG y tus propias herramientas.`, `${all.length} checked links: official ZAP docs, videos, vulnerable labs, WSTG guides and your own tools.`))}
  <div class="field" data-sty="max-width:420px;margin-bottom:16px"><label for="res-q">${tx("Filtrar por texto", "Filter by text")}</label><input id="res-q" class="input" type="search" autocomplete="off" value="${esc(UI.resQ)}" placeholder="${tx("p. ej. spider, docker, xss", "e.g. spider, docker, xss")}"></div>
  ${ltabsHtml({ id: "rk", label: tx("Tipo de recurso", "Resource type"), act: "res-kind", cur: UI.resKind, items: [{ v: "all", label: tx("Todos", "All"), count: all.length }, ...kinds.map(v => ({ v, label: KIND_NAME[v](), icon: KIND_ICON[v], count: all.filter(([, r]) => r.k === v).length }))] })}
  <div class="lt-card" id="res-list" aria-live="polite">${resListHtml()}</div>`;
}

/* ---------- vista: mapa WSTG ---------- */
function viewWstg() {
  const hl = NAV_OPTS.hl;
  return `${head("shield-check", "OWASP WSTG v4.2", tx("Mapa WSTG", "WSTG map"), tx("Qué pruebas de la Web Security Testing Guide practicas en cada sesión. Cada enlace abre la prueba en la versión 4.2.", "Which Web Security Testing Guide tests you practise in each session. Each link opens the test in version 4.2."))}
  ${wstgCov().map(r => `<section class="card" data-sty="margin-bottom:16px" aria-labelledby="wc-${r.c}"><div class="h2row"><span class="pill mono acc">${r.c}</span><h2 id="wc-${r.c}">${esc(T(r.name))}</h2><span class="grow"></span><span class="num small muted">${r.done.length}/${r.ids.length} ${tx("practicadas", "practised")}</span></div>
    <table class="tbl"><thead><tr><th scope="col">${tx("Prueba", "Test")}</th><th scope="col">${tx("Nombre", "Name")}</th><th scope="col">${tx("Sesiones", "Sessions")}</th><th scope="col">${tx("Estado", "Status")}</th></tr></thead><tbody>
    ${r.ids.map(k => { const ss = SESSIONS.filter(x => x.wstg.includes(k)), ok = r.done.includes(k); return `<tr id="w-${k}" class="${hl === k ? "hl" : ""}"><td>${wstgLink(k)}</td><td>${esc(T(WSTG_T[k].n))}</td><td><span class="row">${ss.map(x => `<a class="pill" href="#/s/${x.id}" title="${esc(T(x.title))}">${sNum(x)}</a>`).join("")}</span></td><td>${ok ? `<span class="pill ok">${ic("circle-check", "sm")}${tx("Practicada", "Practised")}</span>` : `<span class="pill">${tx("Pendiente", "Pending")}</span>`}</td></tr>`; }).join("")}
    </tbody></table></section>`).join("")}`;
}

/* ---------- vista: ajustes ---------- */
function viewSettings() {
  const fx = fxKind(), acc = ACCENTS.find(a => a[0] === settings.accent);
  const seg = (label, act, cur, opts, attr = "v") => `<div class="seg" role="group" aria-label="${esc(label)}">${opts.map(([v, l, lang]) => `<button type="button" data-act="${act}" data-${attr}="${v}" aria-pressed="${cur === v}"${lang ? ` lang="${lang}"` : ""}>${l}</button>`).join("")}</div>`;
  const row = (title, sub, ctl) => `<div class="set-row"><div class="tx"><b>${title}</b><span>${sub}</span></div>${ctl}</div>`;
  return `${head("settings", `ZAP Lab ${esc(APP_VERSION)}`, tx("Ajustes", "Settings"), tx("Todo se guarda solo en este navegador. No hay servidor ni cuentas: exporta una copia para pasarla a otro equipo.", "Everything is stored only in this browser. There is no server or account: export a backup to move it to another device."))}
  <div class="grid2">
    <section class="card" aria-labelledby="h-look"><div class="h2row">${ic("palette")}<h2 id="h-look">${tx("Perfil y apariencia", "Profile and appearance")}</h2></div>
      ${row(tx("Perfil", "Profile"), esc(profile().name ? `${profile().name} · ${goalLabel()}` : tx("Sin nombre todavía.", "No name yet.")), `<button type="button" class="btn" data-act="profile">${ic("pencil", "sm")}${tx("Editar", "Edit")}</button>`)}
      ${row(tx("Tema", "Theme"), tx("Claro u oscuro. Atajo: Shift+T.", "Light or dark. Shortcut: Shift+T."), seg(tx("Tema", "Theme"), "set-theme", settings.theme, [["light", tx("Claro", "Light")], ["dark", tx("Oscuro", "Dark")]], "set-theme"))}
      ${row(tx("Efecto al cambiar de tema", "Theme change effect"), tx("Con movimiento reducido el cambio es directo.", "With reduced motion the change is instant."), seg(tx("Efecto", "Effect"), "set-fx", fx, [["drop", tx("Gota", "Drop")], ["rain", tx("Lluvia", "Rain")], ["fade", tx("Fundido", "Fade")]]))}
      ${row(tx("Color de acento", "Accent colour"), esc(tx(acc[1], acc[2])), `<div class="swatches" role="group" aria-label="${tx("Color de acento", "Accent colour")}">${ACCENTS.map(([k, es, en]) => `<button type="button" class="swatch sw-${k}" data-act="accent" data-v="${k}" aria-pressed="${settings.accent === k}" aria-label="${esc(tx(es, en))}" title="${esc(tx(es, en))}"></button>`).join("")}</div>`)}
      ${row(tx("Idioma", "Language"), tx("La interfaz y el contenido.", "Interface and content."), seg(tx("Idioma", "Language"), "lang", LANG, [["es", "Español", "es"], ["en", "English", "en"]]))}
    </section>
    <section class="card" aria-labelledby="h-data"><div class="h2row">${ic("hard-drive")}<h2 id="h-data">${tx("Tus datos", "Your data")}</h2></div>
      ${store.ok ? "" : `<div class="callout" data-sty="margin-bottom:12px">${ic("triangle-alert")}<p>${tx("Este navegador no deja guardar datos (modo privado o almacenamiento bloqueado): el progreso se perderá al cerrar. Exporta una copia.", "This browser does not allow saving data (private mode or blocked storage): progress will be lost on close. Export a backup.")}</p></div>`}
      ${row(tx("Exportar progreso", "Export progress"), tx("Pasos, notas, plan, entreno e informe del Taller en un .json.", "Steps, notes, plan, drills and Workshop report as a .json file."), `<button type="button" class="btn primary" data-act="export">${ic("download", "sm")}${tx("Exportar", "Export")}</button>`)}
      ${row(tx("Importar progreso", "Import progress"), tx("Sustituye lo que hay ahora por la copia; antes te pide confirmación.", "Replaces what you have now with the backup; it asks for confirmation first."), "")}
      ${dzHtml({ title: tx("Suelta aquí tu copia", "Drop your backup here"), hint: tx("o pulsa para elegirla · .json exportado desde ZAP Lab · máx. 6 MB", "or click to choose it · .json exported from ZAP Lab · max 6 MB") })}
      ${row(tx("Borrar progreso", "Delete progress"), tx("Pasos, notas, plan, entreno e informe del Taller.", "Steps, notes, plan, drills and Workshop report."), `<button type="button" class="btn danger" data-act="reset">${ic("trash-2", "sm")}${tx("Borrar", "Delete")}</button>`)}
    </section>
  </div>
  <section class="card set-about" data-sty="margin-top:16px" aria-labelledby="h-about"><div class="h2row">${ic("info")}<h2 id="h-about">${tx("Acerca de", "About")}</h2></div>
    ${row(`ZAP Lab v${esc(APP_VERSION)}`, tx("Autor, el resto de laboratorios y herramientas, privacidad, licencias y aviso.", "Author, the other labs and tools, privacy, licences and notice."), `<a class="btn" href="#/acerca">${ic("info", "sm")}${tx("Ver «Acerca de»", "See “About”")}</a>`)}
  </section>`;
}

/* ---------- estructura ---------- */
function navHtml() {
  const r = route(), here = p => (r.name === p ? 'aria-current="page"' : "");
  return `${PAGES.slice(0, 6).map(p => `<a href="${p.hash}" ${r.name === p.id || (p.id === "train" && r.name === "drill") ? 'aria-current="page"' : ""}>${ic(p.icon)}<span class="nl">${p.label()}</span>${p.id === "train" ? `<span class="cnt num">${dCount("done")}/${DRILLS.length}</span>` : ""}</a>`).join("")}
    <p class="nav-h">${tx("Sesiones", "Sessions")}</p>
    ${SESSIONS.map(x => { const s = sStat(x); return `<a href="#/s/${x.id}" class="${s.st === "done" ? "done" : ""}" ${r.name === "session" && r.id === x.id ? 'aria-current="page"' : ""}><span class="sn" aria-hidden="true">${s.st === "done" ? ic("check", "xs") : pad2(SESSIONS.indexOf(x) + 1)}</span><span class="nl">${esc(T(x.title))}</span><span class="cnt num ${s.st === "done" ? "full" : ""}"><span aria-hidden="true">${s.d}/${s.n}</span><span class="sr">, ${s.d} ${tx("de", "of")} ${s.n} ${tx("pasos", "steps")}</span></span></a>`; }).join("")}
    <p class="nav-h">App</p><a href="#/ajustes" ${here("settings")}>${ic("settings")}<span class="nl">${tx("Ajustes", "Settings")}</span></a>
    <a href="#/acerca" ${here("about")}>${ic("info")}<span class="nl">${tx("Acerca de", "About")}</span></a>`;
}
function crumbs() {
  const r = route(), home = `<a href="#/">ZAP Lab</a>`, sep = ic("chevron-right", "xs");
  if (r.name === "home") return `<b aria-current="page">${tx("Resumen", "Overview")}</b>`;
  if (r.name === "session") { const x = SESSIONS.find(s => s.id === r.id); return `${home}${sep}<a href="#/sesiones">${tx("Sesiones", "Sessions")}</a>${sep}<b aria-current="page">${sNum(x)} · ${esc(T(x.title))}</b>`; }
  if (r.name === "drill") return `${home}${sep}<a href="#/entreno">${tx("Entreno", "Drills")}</a>${sep}<b aria-current="page">${esc(T(DRILLS.find(d => d.id === r.id).t))}</b>`;
  return `${home}${sep}<b aria-current="page">${PAGES.find(p => p.id === r.name).label()}</b>`;
}
const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
function shellHtml() {
  return `<a class="skip" href="#main" data-act="skip">${tx("Saltar al contenido", "Skip to content")}</a>
  <div class="app">
    <aside class="side" aria-label="${tx("Navegación", "Navigation")}"><div class="side-in">
      <a class="brand" href="#/"><span class="logo">${ic("radar")}</span><span><b>ZAP Lab</b><small>${tx("Estudio · eWPT", "Study · eWPT")}</small></span></a>
      <nav class="nav" id="nav" aria-label="${tx("Secciones", "Sections")}"></nav>
      <div class="side-foot">${meHtml()}</div>
    </div></aside>
    <div class="col">
      <header class="top"><div class="top-in">
        <a class="mtop" href="#/"><span class="logo">${ic("radar", "sm")}</span>ZAP Lab</a>
        <nav class="crumbs" id="crumbs" aria-label="${tx("Ruta", "Breadcrumb")}"></nav>
        <span class="saved" id="saved" role="status"></span>
        <div class="tacts">
          <button type="button" class="search-pill" data-act="search" data-search-pill aria-label="${tx("Buscar…", "Search…")} ${isMac ? "⌘" : "Ctrl"} K" aria-keyshortcuts="${isMac ? "Meta+K" : "Control+K"}">${ic("search", "sm")}<span class="t">${tx("Buscar…", "Search…")}</span><kbd>${isMac ? "⌘" : "Ctrl"} K</kbd></button>
          <div class="lang" role="group" aria-label="${tx("Idioma", "Language")}"><button type="button" data-act="lang" data-v="es" aria-pressed="${LANG === "es"}" lang="es" aria-label="ES · Español">ES</button><button type="button" data-act="lang" data-v="en" aria-pressed="${LANG === "en"}" lang="en" aria-label="EN · English">EN</button></div>
          ${themeBtnHtml()}
          <a class="iconbtn opt" href="#/ajustes" aria-label="${tx("Ajustes", "Settings")}" title="${tx("Ajustes", "Settings")}">${ic("settings")}</a>
          <a class="iconbtn" href="#/acerca" data-about-btn aria-label="${tx("Acerca de", "About")}" title="${tx("Acerca de", "About")}">${ic("info")}</a>
        </div></div></header>
      <main id="main" tabindex="-1"></main>
    </div>
  </div>
  <nav class="tabbar" id="tabbar" aria-label="${tx("Secciones", "Sections")}"></nav>
  <div id="toasts"></div>`;
}
function refreshShell() {
  const r = route();
  $("#nav").innerHTML = navHtml(); $("#crumbs").innerHTML = crumbs();
  const ab = $("[data-about-btn]"); if (r.name === "about") ab.setAttribute("aria-current", "page"); else ab.removeAttribute("aria-current");
  $("#tabbar").innerHTML = PAGES.filter(p => p.tab).map(p => `<a href="${p.hash}" ${tabOf(r) === p.id ? 'aria-current="page"' : ""}>${ic(p.icon)}<span>${p.label()}</span></a>`).join("");
  setSave();
}
function render({ keepScroll = false } = {}) {
  const r = route(), main = $("#main"), opts = NAV_OPTS, y = scrollY;
  main.innerHTML = VIEW[r.name](r);
  applySty(main);
  document.title = (r.name === "home" ? "" : (r.name === "about" ? tx("Acerca de", "About") : $("h1", main)?.textContent || "") + " · ") + "ZAP Lab";
  refreshShell(); ltMount(main); calMount(main);
  if (!REDUCED.matches && !keepScroll) { main.classList.remove("enter"); void main.offsetWidth; main.classList.add("enter"); }
  if (keepScroll) scrollTo(0, y);
  else if (!firstRender) { scrollTo(0, 0); main.focus({ preventScroll: true }); }
  if (opts.focusStep != null) { const b = $$(".tchk", main)[opts.focusStep]; if (b) { b.closest("li").scrollIntoView({ block: "center" }); b.focus({ preventScroll: true }); } }
  if (opts.hl) { const row = document.getElementById("w-" + opts.hl); if (row) { row.scrollIntoView({ block: "center" }); const a = row.querySelector("a"); a && a.focus({ preventScroll: true }); } }
  if (opts.focusDz) { const z = $(".dz", main); if (z) { z.scrollIntoView({ block: "center" }); z.focus({ preventScroll: true }); } }
  NAV_OPTS = {}; firstRender = false;
  const cur = $("#nav [aria-current='page']"); cur && cur.scrollIntoView({ block: "nearest" });
}
function setLang(l) {
  if (l === LANG) return; LANG = settings.lang = l; saveSettings(); document.documentElement.lang = l;
  const app = $("#app"); app.innerHTML = shellHtml(); applySty(app); render({ keepScroll: true });
  toast(tx("Idioma: español", "Language: English"), "languages");
}
function setAccent(k) {
  settings.accent = k; saveSettings(); document.documentElement.dataset.accent = k;
  if (route().name === "settings") render({ keepScroll: true });
  const b = $(`[data-act="accent"][data-v="${k}"]`); b && b.focus();
}

/* ---------- eventos ---------- */
const doneToast = x => toast(tx(`${sNum(x)} completada. ¡Bien hecho!`, `${sNum(x)} complete. Well done!`), "trophy");
function setStep(id, i, on) {
  const a = stepsOf(id).slice(); if (a[i] === on) return; a[i] = on; S.steps[id] = a;
  if (on) S.log.push({ t: Date.now(), s: id, i, on: true }); else S.log = S.log.filter(e => !(e.s === id && e.i === i));
  if (S.log.length > 400) S.log = S.log.slice(-400);
}
document.addEventListener("change", e => {
  const c = e.target.closest?.(".tchk"); if (!c) return;
  const [id, i] = c.dataset.step.split(":"), x = SESSIONS.find(s => s.id === id), before = sStat(x).st;
  setStep(id, +i, c.checked); save(); taskUpdate(c.closest(".task")); $("#nav").innerHTML = navHtml();
  if (sStat(x).st === "done" && before !== "done") doneToast(x);
});
let noteTimer;
document.addEventListener("input", e => {
  const t = e.target;
  if (t.matches?.("[data-note]")) {
    const id = t.dataset.note, st = $("[data-note-st]"); if (st) st.textContent = tx("Escribiendo…", "Typing…");
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => { if (t.value.trim()) S.notes[id] = t.value; else delete S.notes[id]; save(); if (st) st.textContent = saveOk ? tx("Nota guardada", "Note saved") : tx("No se pudo guardar", "Could not save"); }, 400);
  }
  if (t.id === "res-q") { UI.resQ = t.value; $("#res-list").innerHTML = resListHtml(); }
});
function tabSwitch(b, apply) {                               // la gota líquida se mueve y el contenido cambia al terminar el gesto
  ltSelect(b); apply();
  const swap = () => { const r = route(), main = $("#main"), card = b.closest(".ltabs").nextElementSibling;
    const html = VIEW[r.name](r);
    const tmp = document.createElement("div"); tmp.innerHTML = html; applySty(tmp);
    const fresh = tmp.querySelector(`.ltabs[data-lt="${b.closest(".ltabs").dataset.lt}"]`).nextElementSibling;
    card.replaceWith(fresh); $$(".ltabs .lt-c", main).forEach((el, i) => { const n = $$(".ltabs .lt-c", tmp)[i]; if (n && n.textContent !== el.textContent) el.textContent = n.textContent; });
    if (!REDUCED.matches) fresh.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 180, easing: EASE_OUT });
  };
  swap();
}
document.addEventListener("click", e => {
  const b = e.target.closest?.("[data-act]"); if (!b) return;
  const a = b.dataset.act;
  if (Object.hasOwn(PRACTICE_ACTS, a)) return PRACTICE_ACTS[a](b);
  if (a === "skip") { e.preventDefault(); $("#main").focus(); }
  else if (a === "theme") toggleTheme();
  else if (a === "set-theme") { if (settings.theme !== b.dataset.setTheme) switchTheme(b.dataset.setTheme); }
  else if (a === "set-fx") { settings.themeFx = b.dataset.v; saveSettings(); $$('[data-act="set-fx"]').forEach(x => x.setAttribute("aria-pressed", String(x === b))); }
  else if (a === "accent") setAccent(b.dataset.v);
  else if (a === "lang") setLang(b.dataset.v);
  else if (a === "search") openPalette(e);
  else if (a === "export") exportJson();
  else if (a === "reset") resetAll();
  else if (a === "pick-data") pickData(b);
  else if (a === "sess-filter") tabSwitch(b, () => { UI.sessFilter = b.dataset.v; });
  else if (a === "res-kind") tabSwitch(b, () => { UI.resKind = b.dataset.v; });
  else if (a === "sess-res") tabSwitch(b, () => { UI.sessRes[route().id] = b.dataset.v; });
  else if (a === "steps-all") {
    const card = b.closest(".task"), boxes = $$(".tchk", card), on = boxes.some(c => !c.checked), id = b.dataset.id, x = SESSIONS.find(s => s.id === id), before = sStat(x).st;
    boxes.forEach((c, i) => { c.checked = on; setStep(id, i, on); });
    save(); taskUpdate(card); $("#nav").innerHTML = navHtml();
    if (on && before !== "done") doneToast(x);
  }
  else if (a === "cal-day") calSelect(b.dataset.d);
  else if (a === "cal-nav") { const d = +b.dataset.dir; cal.m += d; if (cal.m < 0) { cal.m = 11; cal.y--; } if (cal.m > 11) { cal.m = 0; cal.y++; } calRefresh({ dir: d }); }
  else if (a === "cal-today") calSelect(ymd(new Date()));
  else if (a === "plan-del") { const l = (S.plan[cal.sel] || []).filter(i => i !== b.dataset.id); if (l.length) S.plan[cal.sel] = l; else delete S.plan[cal.sel]; save(); calRefresh(); toast(tx("Quitada del plan", "Removed from plan"), "x"); }
});
document.addEventListener("keydown", e => {
  if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "k") { e.preventDefault(); if ($(".scard")) modalStack.at(-1)?.close(); else openPalette(); return; }
  if (e.key === "Escape" && modalStack.length) { e.preventDefault(); modalStack.at(-1).close(); return; }
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
  if (!typing && !modalStack.length && e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === "t") { e.preventDefault(); toggleTheme(); }
});
addEventListener("storage", e => { if (e.key === DKEY) { S = cleanState(store.get(DKEY)); render({ keepScroll: true }); } if (e.key === TKEY) { TRI = cleanTriage(store.get(TKEY)); if (route().name === "shop") render({ keepScroll: true }); } });

/* ---------- arranque ---------- */
(function boot() {
  const root = document.documentElement;
  root.lang = LANG; root.dataset.accent = settings.accent; applyTheme(settings.theme);
  const app = $("#app"); app.innerHTML = shellHtml(); applySty(app);
  render();
  // El perfil se pide la primera vez. A quien ya tiene progreso no se le interrumpe: lo edita cuando quiera.
  if (!settings.profile && !S.updated) openProfile(true);
})();
