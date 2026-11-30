"use strict";
/* =====================================================================
   Ambassador Sprint — core (state, i18n application, tabs, result card,
   platform drawer). Acts live in act0.js / act1.js.
   No solution and no risk score here: grading lives server-side.
   ===================================================================== */

const $ = (id) => document.getElementById(id);
const I = window.SPRINT_I18N;
const t = I.t, pick = I.pick;
const L = () => (I.langIs("fr") ? "fr" : "en");

function toast(msg, ms) {
  const el = $("toast"); el.textContent = msg; el.classList.add("show");
  clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove("show"), ms || 2800);
}
async function api(path, opts) {
  const r = await fetch(path, Object.assign({ headers: { "Content-Type": "application/json" }, credentials: "same-origin" }, opts || {}));
  const data = await r.json().catch(() => ({}));
  return { status: r.status, data };
}

/* =====================================================================
   i18n — static markup + dynamic re-render registry

   applyStatic() = LIGHT refresh (strings + state chips): safe at every
   state poll (every 20 s) — it must never rebuild user-filled DOM.
   rebuildAll()  = HEAVY re-render of the dynamic parts (story, guided
   steps, exercises…): only on a language change. Blurring the two used
   to wipe exercise inputs, feedback and solutions every 20 s.
   ===================================================================== */
const RENDERERS = [];          // fns called on language change ONLY
function onLang(fn) { RENDERERS.push(fn); }

function applyStatic() {
  document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-html]").forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
  document.querySelectorAll("[data-i18n-ph]").forEach(el => { el.setAttribute("placeholder", t(el.dataset.i18nPh)); });
  document.querySelectorAll("[data-i18n-title]").forEach(el => { el.setAttribute("title", t(el.dataset.i18nTitle)); });
  const sub = $("brand-sub");
  if (sub) sub.textContent = t("brand.sub", { v: MY.version || "—" });
  const meta3 = $("meta3");
  if (meta3) meta3.textContent = t("hero.meta3", { v: MY.version || "—" });
  const ringD = $("ring-d");
  if (ringD) ringD.textContent = t("hero.ringDen");
  const langBtn = $("btn-lang");
  if (langBtn) {
    langBtn.textContent = I.langIs("fr") ? "🇬🇧" : "🇫🇷";
    langBtn.setAttribute("title", t("btn.lang"));
  }
  const platBtn = $("btn-plat");
  if (platBtn) {
    platBtn.textContent = MY.platform ? t("btn.platOn") : t("btn.plat");
    platBtn.setAttribute("title", t("btn.platTitle"));
    platBtn.classList.toggle("ok", !!MY.platform);
  }
  paintState();
}

function rebuildAll() {
  applyStatic();
  RENDERERS.forEach(fn => { try { fn(); } catch (e) { console.error("[render]", e); } });
}

/* =====================================================================
   Participant state (score, challenges, name) — served by the backend
   ===================================================================== */
let MY = { name: "", conf: null, lab: [], acts: {}, platform: false, graded: true, version: "" };
const STATE_HOOKS = [];        // fns called on state refresh
function onState(fn) { STATE_HOOKS.push(fn); }

function paintState() {
  const solved = (MY.lab || []).length;
  if (MY.conf !== null && MY.conf !== undefined) {
    $("conf-val").textContent = MY.conf;
    $("hero-conf").textContent = MY.conf;
    $("conf-fill").style.width = MY.conf + "%";
    $("conf-fill2").style.width = MY.conf + "%";
  }
  $("ring-n").textContent = String(solved);
  const arc = $("ring-arc");
  if (arc) arc.style.strokeDashoffset = String(251.3 * (1 - Math.min(1, solved / 5)));
  $("name-val").textContent = MY.name || "—";
  if (MY.name) $("inp-name").value = MY.name;
  const g = $("hero-greet");
  if (g) g.textContent = MY.name ? t("hero.greet", { name: MY.name }) : "";
  const p0 = $("path0-state");
  if (p0) p0.textContent = solved >= 5 ? t("path.doneA0") : t("path.hereN", { n: solved });
  const p1 = $("path1-state");
  if (p1) p1.textContent = (MY.acts || {}).a1 ? t("path.a1done") : t("path.here");
  STATE_HOOKS.forEach(fn => { try { fn(); } catch (e) { console.error("[state]", e); } });
}

async function refreshState() {
  try {
    const r = await api("/api/state");
    if (r.status !== 200) throw new Error("state");
    MY = Object.assign(MY, r.data);
    $("api-dot").classList.remove("off");
    applyStatic();
  } catch (e) {
    $("api-dot").classList.add("off");
    toast(t("toast.offline"), 5000);
  }
}
async function saveName() {
  const name = $("inp-name").value.trim();
  if (name.length < 2) { toast(t("toast.nameShort")); return; }
  const r = await api("/api/name", { method: "POST", body: JSON.stringify({ name }) });
  if (r.data && r.data.ok) { MY.name = r.data.name; paintState(); toast(t("toast.saved", { name: MY.name })); }
  else toast((r.data && t(r.data.messageKey)) || t("toast.saveFail"));
}
async function resetScore() {
  if (!confirm(t("toast.confirmReset"))) return;
  const r = await api("/api/reset", { method: "POST" });
  if (r.data && r.data.ok) { toast(t("toast.reset")); await refreshState(); STATE_HOOKS.forEach(fn => fn()); }
}

/* =====================================================================
   Tabs — Act 0 / Act 1 playable, the rest is next iteration
   ===================================================================== */
function showAct(act) {
  ["a0", "a1"].forEach(a => {
    const pane = $("act-" + a);
    if (pane) pane.hidden = a !== act;
  });
  document.querySelectorAll(".tab[data-act]").forEach(b => b.classList.toggle("on", b.dataset.act === act));
  window.scrollTo({ top: 0, behavior: "auto" });
}

/* =====================================================================
   Result card — exportable (copy Markdown / download)
   ===================================================================== */
function resultCard() {
  const solved = (MY.lab || []).length;
  const name = MY.name || (L() === "fr" ? "anonyme" : "anonymous");
  const lines = [
    t("res.title", { name }),
    "",
    solved >= 5
      ? t("res.act0", { n: solved, conf: MY.conf })
      : t("res.act0none", { n: solved })
  ];
  const a1 = (MY.acts || {}).a1;
  if (a1 && a1.totals) {
    const x = a1.totals;
    lines.push(t("res.act1", {
      total: x.total, max: x.max, pct: x.percent,
      v: x.verdictsOk + "/" + x.verdictsTotal,
      t: x.top3Match + "/3",
      j: x.justifsOk + "/" + x.justifsTotal
    }));
  } else {
    lines.push(t("res.act1none"));
  }
  lines.push("", t("res.date", { date: new Date().toLocaleDateString(L() === "fr" ? "fr-FR" : "en-GB") }));
  return lines.join("\n");
}
function paintResultCard() {
  const out = $("res-text");
  if (out) out.textContent = resultCard();
}

/* =====================================================================
   Platform drawer (facilitator)
   ===================================================================== */
function openDrawer() { const d = $("plat-drawer"); d.hidden = false; d.classList.add("open"); }
function closeDrawer() { const d = $("plat-drawer"); d.hidden = true; d.classList.remove("open"); }

function verdictLabel(v, dupOf) {
  if (v === "dup") return t("a1.v.dup") + " " + (dupOf || "");
  return t("a1.v." + v);
}

async function loadPlatform() {
  const r = await api("/api/platform");
  if (r.status !== 200) { toast(t(r.data && r.data.messageKey) || t("err.platformLocked")); return; }
  const d = r.data;
  const body = $("plat-body");
  if (!d.graded) { body.innerHTML = "<p class='hint'>" + t("plat.none") + "</p>"; return; }

  const content = (window.SPRINT_CONTENT.ALERTS || []);
  const rows = content.map(a => {
    const ans = (d.alerts || {})[a.id] || {};
    return "<tr><td><b>" + a.id + "</b></td><td>" + a.kind + "</td><td>" + a.sev + "</td>"
      + "<td class='mono risk'>" + (ans.risk != null ? ans.risk : "—") + "</td><td>" + (a.epss || "—") + "</td>"
      + "<td><b>" + verdictLabel(ans.verdict, ans.dupOf) + "</b></td><td>" + pick(ans.why) + "</td></tr>";
  }).join("");
  const sols = (window.SPRINT_CONTENT.EX_META || []).map(m =>
    "<div class='psol'><b>" + pick(m.title) + "</b> — " + pick((d.solutions || {})[m.id]) + "</div>"
  ).join("");
  body.innerHTML =
    "<p class='hint'>" + t("plat.intro") + "</p>"
    + "<h3>" + t("plat.alerts") + "</h3>"
    + "<table><tr><th>" + t("plat.th.alert") + "</th><th>" + t("plat.th.type") + "</th><th>" + t("plat.th.sev") + "</th><th>"
    + t("plat.th.risk") + "</th><th>" + t("plat.th.epss") + "</th><th>" + t("plat.th.expected") + "</th><th>" + t("plat.th.why") + "</th></tr>"
    + rows + "</table>"
    + "<h3>" + t("plat.solutions") + "</h3>" + sols
    + "<div style='margin-top:14px'><button id='plat-lock' class='ghost2'>" + t("plat.lock") + "</button></div>";
  $("plat-lock").addEventListener("click", async () => {
    await api("/api/lock", { method: "POST" });
    MY.platform = false; closeDrawer(); applyStatic();
  });
}

/* =====================================================================
   Init
   ===================================================================== */
function initCore() {
  I.initLang();

  /* language toggle — the ONLY place that triggers the heavy re-render */
  $("btn-lang").addEventListener("click", () => {
    I.setLang(I.langIs("fr") ? "en" : "fr");
    rebuildAll();
  });

  /* theme */
  const savedTheme = (function () { try { return localStorage.getItem("spr_theme"); } catch (e) { return null; } })();
  const pref = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  const applyTheme = (th) => {
    document.documentElement.dataset.theme = th;
    $("btn-theme").textContent = th === "dark" ? "🌙" : "☀";
    $("btn-theme").setAttribute("title", t("btn.theme"));
  };
  applyTheme(savedTheme || pref);
  $("btn-theme").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("spr_theme", next); } catch (e) {}
    applyTheme(next);
  });

  /* identity */
  $("btn-name").addEventListener("click", saveName);
  $("inp-name").addEventListener("change", saveName);
  $("inp-name").addEventListener("keydown", e => { if (e.key === "Enter") saveName(); });
  $("name-chip").addEventListener("click", () => { $("inp-name").scrollIntoView({ behavior: "smooth", block: "center" }); $("inp-name").focus(); });
  $("btn-reset").addEventListener("click", resetScore);

  /* tabs */
  document.querySelectorAll(".tab[data-act]").forEach(b => {
    b.addEventListener("click", () => { if (!b.disabled) showAct(b.dataset.act); });
  });

  /* result card */
  onLang(paintResultCard);
  onState(paintResultCard);
  $("btn-res-copy").addEventListener("click", () => {
    const md = resultCard();
    if (navigator.clipboard) navigator.clipboard.writeText(md).then(() => toast(t("res.copied")));
    else toast(t("res.copied"));
  });
  $("btn-res-dl").addEventListener("click", () => {
    const md = resultCard();
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "ambassador-sprint-result.md";
    document.body.appendChild(a); a.click(); a.remove();
  });

  /* platform */
  $("btn-plat").addEventListener("click", () => {
    if (MY.platform) { openDrawer(); loadPlatform(); }
    else { $("unlock-modal").hidden = false; $("unlock-pass").focus(); }
  });
  $("unlock-close").addEventListener("click", () => { $("unlock-modal").hidden = true; $("unlock-err").textContent = ""; });
  $("unlock-pass").addEventListener("keydown", e => { if (e.key === "Enter") $("btn-unlock").click(); });
  $("btn-unlock").addEventListener("click", async () => {
    const r = await api("/api/unlock", { method: "POST", body: JSON.stringify({ pass: $("unlock-pass").value }) });
    if (r.data && r.data.ok) {
      $("unlock-modal").hidden = true; $("unlock-err").textContent = ""; $("unlock-pass").value = "";
      MY.platform = true; applyStatic(); openDrawer(); loadPlatform();
      toast(t("plat.unlocked"));
    } else {
      $("unlock-err").textContent = t((r.data && r.data.messageKey) || "err.wrongPass");
      $("btn-unlock").classList.add("shake"); setTimeout(() => $("btn-unlock").classList.remove("shake"), 400);
    }
  });
  $("plat-close").addEventListener("click", closeDrawer);

  showAct("a0");
}

document.addEventListener("DOMContentLoaded", () => {
  initCore();
  if (window.ACT0SCENE && window.ACT0SCENE.init) window.ACT0SCENE.init();
  if (window.ACT0 && window.ACT0.init) window.ACT0.init();
  if (window.ACT1 && window.ACT1.init) window.ACT1.init();
  refreshState();
  setInterval(refreshState, 20000);
  applyStatic();
});

/* small bridge for the act modules */
window.APP = {
  $, t, pick, L, toast, api, onLang, onState,
  state: () => MY,
  refresh: refreshState,
  applyStatic,
  rebuildAll,
  verdictLabel
};
window.APP_RES_MD = resultCard;
