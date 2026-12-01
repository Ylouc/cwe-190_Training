"use strict";
/* =====================================================================
   Sprint de l'Ambassadeur — serveur (Node natif, zéro dépendance)
   - Fichiers statiques : public/  (version injectée dans index.html)
   - API d'état + notation des exercices et du triage (Act 1)
   - La clé de réponses vit dans answers.json (HORS git) — sans elle,
     l'app tourne en mode "practice" : tout est jouable, rien n'est noté.
   - Mot de passe plateforme : APP_PASS (mdp animateur — jamais renvoyé)
   ===================================================================== */

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const M = require("./public/math.js");
const G = require("./public/grade.js");

const PORT = Number(process.env.PORT || 8080);
const APP_PASS = process.env.APP_PASS || "sprint190";
const PUB = path.join(__dirname, "public");
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "data");
const STATE_FILE = path.join(DATA_DIR, "state.json");
const VERSION = "0.4.5";
const CONF_START = 50, CONF_CAP = 100;
const SESSION_TTL_MS = 48 * 3600 * 1000; // anonymous leftovers are purged after 48 h

/* ------------------------------------------------------------------ */
/* Clé de réponses (answers.json) — distribute at session start         */
/* ------------------------------------------------------------------ */
function loadAnswers() {
  const candidates = [
    process.env.ANSWERS_FILE,
    path.join(DATA_DIR, "answers.json"),
    path.join(__dirname, "answers.json")
  ].filter(Boolean);
  for (const f of candidates) {
    try {
      const data = JSON.parse(fs.readFileSync(f, "utf8"));
      if (data && data.exercises && data.alerts) return { data, file: f };
    } catch (e) { /* try next */ }
  }
  return { data: null, file: null };
}
let ANSWERS = loadAnswers();
const GRADED = () => !!(ANSWERS.data && ANSWERS.data.exercises && ANSWERS.data.alerts);

/* ------------------------------------------------------------------ */
/* État persistant                                                     */
/* ------------------------------------------------------------------ */
let STATE = { sessions: {} };
try { STATE = JSON.parse(fs.readFileSync(STATE_FILE, "utf8")) || STATE; } catch (e) {}
STATE.sessions = STATE.sessions || {};

let saveTimer = null;
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const tmp = STATE_FILE + ".tmp";
      fs.writeFileSync(tmp, JSON.stringify(STATE));
      fs.renameSync(tmp, STATE_FILE);
    } catch (e) { console.error("[state] save failed:", e.message); }
  }, 250);
}
function purgeSessions() {
  const now = Date.now();
  let dropped = 0;
  Object.keys(STATE.sessions).forEach(sid => {
    const s = STATE.sessions[sid];
    const touched = s.updated || s.created || 0;
    const empty = !s.name && !(s.lab && Object.keys(s.lab).length) && !(s.acts && Object.keys(s.acts).length);
    if ((empty && now - touched > SESSION_TTL_MS) || now - touched > 90 * 24 * 3600 * 1000) {
      delete STATE.sessions[sid]; dropped++;
    }
  });
  if (dropped) { console.log("[state] purged", dropped, "stale session(s)"); scheduleSave(); }
}
function newSession() {
  const sid = "s_" + crypto.randomBytes(18).toString("hex");
  STATE.sessions[sid] = { name: "", conf: CONF_START, lab: {}, acts: {}, created: Date.now(), updated: Date.now() };
  scheduleSave();
  return sid;
}
function sessionOf(sid) {
  const s = STATE.sessions[sid];
  if (s) s.updated = Date.now();
  return s || null;
}

/* Jetons plateforme (en mémoire — expirent au restart, sans gravité) */
const PLAT_TOKENS = new Map();

/* Rate-limit minimal sur /api/unlock (10 essais / minute / IP) */
const UNLOCK_HITS = new Map();
function unlockAllowed(ip) {
  const now = Date.now();
  const hits = (UNLOCK_HITS.get(ip) || []).filter(t => now - t < 60000);
  if (hits.length >= 10) return false;
  hits.push(now);
  UNLOCK_HITS.set(ip, hits);
  return true;
}

/* ------------------------------------------------------------------ */
/* Helpers HTTP                                                        */
/* ------------------------------------------------------------------ */
function send(res, code, obj, extraHeaders) {
  const body = JSON.stringify(obj);
  res.writeHead(code, Object.assign({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Content-Length": Buffer.byteLength(body)
  }, extraHeaders || {}));
  res.end(body);
}
function readBody(req) {
  return new Promise((resolve) => {
    let size = 0; const chunks = [];
    req.on("data", (c) => { size += c.length; if (size > 100000) { resolve(null); req.destroy(); } else chunks.push(c); });
    req.on("end", () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}")); }
      catch (e) { resolve({}); }
    });
    req.on("error", () => resolve(null));
  });
}
function parseCookies(req) {
  const out = {}; const raw = req.headers.cookie || "";
  raw.split(";").forEach(p => { const i = p.indexOf("="); if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim()); });
  return out;
}
const SID_COOKIE = "spr_sid"; const PLAT_COOKIE = "spr_plat";
function cookieHeader(name, value, maxAge) {
  return name + "=" + value + "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" + maxAge;
}

/* ------------------------------------------------------------------ */
/* Router                                                              */
/* ------------------------------------------------------------------ */
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const route = url.pathname;
  try {
    if (route.startsWith("/api/")) return await api(req, res, route);
    return staticFile(req, res, route);
  } catch (e) {
    console.error("[req] error on", route, e);
    send(res, 500, { ok: false, messageKey: "err.server" });
  }
});

async function api(req, res, route) {
  const method = req.method;
  const cookies = parseCookies(req);
  const sid = cookies[SID_COOKIE];
  const session = sid ? sessionOf(sid) : null;

  /* ----- GET /api/state : crée la session si besoin, renvoie l'état ----- */
  if (method === "GET" && route === "/api/state") {
    let s = session, extra = {};
    if (!s) {
      const nsid = newSession(); s = sessionOf(nsid);
      extra.headers = { "Set-Cookie": cookieHeader(SID_COOKIE, nsid, 60 * 60 * 24 * 30) };
    }
    const plat = !!cookies[PLAT_COOKIE] && PLAT_TOKENS.has(cookies[PLAT_COOKIE]);
    return send(res, 200, {
      ok: true, name: s.name, conf: s.conf,
      lab: Object.keys(s.lab), acts: s.acts || {},
      platform: plat, graded: GRADED(), version: VERSION
    }, extra.headers);
  }

  /* ----- POST /api/name ----- */
  if (method === "POST" && route === "/api/name") {
    const body = await readBody(req);
    if (!session) return send(res, 400, { ok: false, messageKey: "err.noSession" });
    const name = String(body.name || "").trim().slice(0, 40);
    if (name.length < 2) return send(res, 400, { ok: false, messageKey: "err.nameShort" });
    session.name = name; scheduleSave();
    return send(res, 200, { ok: true, name });
  }

  /* ----- POST /api/check : notation serveur d'un exercice (Act 0) ----- */
  if (method === "POST" && route === "/api/check") {
    const body = await readBody(req);
    if (!session) return send(res, 400, { ok: false, messageKey: "err.noSession" });
    if (!GRADED()) return send(res, 200, { ok: true, graded: false, solved: false, messageKey: "practice.on" });
    const exId = String(body.exId || "");
    const key = ANSWERS.data.exercises[exId];
    if (!key) return send(res, 400, { ok: false, messageKey: "err.unknownExercise" });

    const payload = { a: body.a, b: body.b, x: body.x, choice: body.choice };
    let verdict;
    try { verdict = G.evaluateExercise(key.rule, payload); } catch (e) { verdict = { ok: false, code: "format" }; }
    if (!verdict.ok) return send(res, 200, { ok: true, graded: true, solved: false, code: verdict.code });

    let first = false;
    if (!session.lab[exId]) {
      session.lab[exId] = Date.now();
      session.conf = Math.min(CONF_CAP, session.conf + (key.points || 2));
      first = true; scheduleSave();
    }
    return send(res, 200, {
      ok: true, graded: true, solved: true, first,
      conf: session.conf, points: first ? (key.points || 2) : 0,
      explain: key.explain || { en: "", fr: "" }
    });
  }

  /* ----- POST /api/triage/submit : Act 1 (5 tickets, ordre de priorité) ----- */
  if (method === "POST" && route === "/api/triage/submit") {
    const body = await readBody(req);
    if (!session) return send(res, 400, { ok: false, messageKey: "err.noSession" });
    if (!GRADED()) return send(res, 200, { ok: true, graded: false, practice: true, messageKey: "practice.on" });
    const answersAlerts = ANSWERS.data.alerts;
    const ids = Object.keys(answersAlerts);
    const order = (Array.isArray(body.order) ? body.order : []).map(String);
    const justifs = (body.justifs && typeof body.justifs === "object") ? body.justifs : {};
    const uniq = new Set(order);
    if (uniq.size !== ids.length || order.some(id => !answersAlerts[id])) {
      return send(res, 400, { ok: false, messageKey: "err.triageIncomplete" });
    }

    const result = G.gradePriorityOrder(answersAlerts, order);
    session.acts.a1 = {
      at: Date.now(),
      total: result.total,
      max: result.max,
      percent: result.percent,
      picks: result.per.map(p => ({ id: p.id, r: p.pts, why: String(justifs[p.id] || "").trim().slice(0, 240) }))
    };
    scheduleSave();
    return send(res, 200, { ok: true, graded: true, result });
  }

  /* ----- GET /api/triage/result : dernier résultat Act 1 ----- */
  if (method === "GET" && route === "/api/triage/result") {
    if (!session) return send(res, 400, { ok: false, messageKey: "err.noSession" });
    return send(res, 200, { ok: true, graded: GRADED(), result: (session.acts && session.acts.a1) || null });
  }

  /* ----- POST /api/unlock : mot de passe plateforme ----- */
  if (method === "POST" && route === "/api/unlock") {
    const ip = req.socket.remoteAddress || "?";
    if (!unlockAllowed(ip)) return send(res, 429, { ok: false, messageKey: "err.tooMany" });
    const body = await readBody(req);
    const pass = String(body.pass || "");
    const good = pass.length === APP_PASS.length && crypto.timingSafeEqual(Buffer.from(pass), Buffer.from(APP_PASS));
    if (!good) return send(res, 401, { ok: false, messageKey: "err.wrongPass" });
    const token = "p_" + crypto.randomBytes(20).toString("hex");
    PLAT_TOKENS.set(token, Date.now());
    return send(res, 200, { ok: true }, { "Set-Cookie": cookieHeader(PLAT_COOKIE, token, 60 * 60 * 12) });
  }

  /* ----- POST /api/lock ----- */
  if (method === "POST" && route === "/api/lock") {
    if (cookies[PLAT_COOKIE]) PLAT_TOKENS.delete(cookies[PLAT_COOKIE]);
    return send(res, 200, { ok: true }, { "Set-Cookie": cookieHeader(PLAT_COOKIE, "", 0) });
  }

  /* ----- GET /api/platform : données réservées animateur ----- */
  if (method === "GET" && route === "/api/platform") {
    if (!cookies[PLAT_COOKIE] || !PLAT_TOKENS.has(cookies[PLAT_COOKIE])) {
      return send(res, 403, { ok: false, messageKey: "err.platformLocked" });
    }
    if (!GRADED()) return send(res, 200, { ok: true, graded: false, alerts: [], solutions: {} });
    const d = ANSWERS.data;
    const solutions = {};
    Object.keys(d.exercises).forEach(id => { solutions[id] = d.exercises[id].explain; });
    return send(res, 200, { ok: true, graded: true, alerts: d.alerts, solutions });
  }

  /* ----- POST /api/reset : réinit. du progrès de la session courante ----- */
  if (method === "POST" && route === "/api/reset") {
    if (!session) return send(res, 400, { ok: false, messageKey: "err.noSession" });
    session.conf = CONF_START; session.lab = {}; session.acts = {}; scheduleSave();
    return send(res, 200, { ok: true, conf: session.conf });
  }

  return send(res, 404, { ok: false, messageKey: "err.unknownRoute" });
}

/* ------------------------------------------------------------------ */
/* Fichiers statiques                                                  */
/* ------------------------------------------------------------------ */
const MIME = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".json": "application/json" };
function staticFile(req, res, route) {
  let p = route === "/" ? "/index.html" : route;
  p = path.normalize(path.join(PUB, p));
  if (!p.startsWith(PUB + path.sep) && p !== PUB) { send(res, 403, { ok: false, messageKey: "err.forbidden" }); return; }
  fs.readFile(p, (err, data) => {
    if (err) {
      if (!route.startsWith("/api")) { // fallback SPA
        fs.readFile(path.join(PUB, "index.html"), (e2, idx) => {
          if (e2) return send(res, 404, { ok: false, messageKey: "err.notFound" });
          res.writeHead(200, { "Content-Type": MIME[".html"], "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
          res.end(String(idx).split("__APP_VERSION__").join(VERSION));
        });
        return;
      }
      send(res, 404, { ok: false, messageKey: "err.notFound" }); return;
    }
    const ext = path.extname(p).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
    res.end(ext === ".html" ? String(data).split("__APP_VERSION__").join(VERSION) : data);
  });
}

server.listen(PORT, () => {
  purgeSessions();
  setInterval(purgeSessions, 60 * 60 * 1000);
  console.log("[sprint-app] v" + VERSION + " ready on http://localhost:" + PORT);
  console.log("[sprint-app] answer key: " + (ANSWERS.file ? "loaded (" + path.basename(ANSWERS.file) + ") — grading ON" : "MISSING — practice mode (see answers.sample.json)"));
  console.log("[sprint-app] platform password: from APP_PASS env (default set — change it)");
});
process.on("SIGTERM", () => { scheduleSave(); setTimeout(() => process.exit(0), 400); });
process.on("SIGINT", () => { scheduleSave(); setTimeout(() => process.exit(0), 400); });
