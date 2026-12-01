"use strict";
/* =====================================================================
   Sprint de l'Ambassadeur — serveur (Node natif, zéro dépendance)
   - Fichiers statiques : public/  (version injectée dans index.html)
   - API d'état + notation : exercices (Act 0), triage (Act 1), validité FP/TP (Act 2)
   - La clé de réponses vit dans answers.json (HORS git) — sans elle,
     l'app tourne en mode "practice" : tout est jouable, rien n'est noté.
   ===================================================================== */

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const M = require("./public/math.js");
const G = require("./public/grade.js");
const CRYPTO = require("./answers-crypto.js");

const PORT = Number(process.env.PORT || 8080);
const PUB = path.join(__dirname, "public");
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "data");
const STATE_FILE = path.join(DATA_DIR, "state.json");
const VERSION = "0.15.0";
const CONF_START = 50, CONF_CAP = 100;
const SESSION_TTL_MS = 48 * 3600 * 1000; // anonymous leftovers are purged after 48 h

/* ------------------------------------------------------------------ */
/* Clé de réponses (answers.json) — distribute at session start         */
/* ------------------------------------------------------------------ */
/* the passphrase never leaves the facilitator: env, or a one-line untracked file */
function loadPass() {
  if (process.env.ANSWERS_PASS) return String(process.env.ANSWERS_PASS);
  for (const f of [path.join(DATA_DIR, "answers.pass"), path.join(__dirname, "answers.pass")]) {
    try {
      const p = fs.readFileSync(f, "utf8").trim();
      if (p) return p;
    } catch (e) { /* try next */ }
  }
  return null;
}

function tryPlaintext(f) {
  try {
    const data = JSON.parse(fs.readFileSync(f, "utf8"));
    return (data && data.exercises && data.alerts) ? { data, file: f } : null;
  } catch (e) { return null; }
}

function trySealed(f, pass) {
  try {
    const env = JSON.parse(fs.readFileSync(f, "utf8"));
    const data = CRYPTO.open(env, pass || "");
    return (data && data.exercises && data.alerts) ? { data, file: f, sealed: true } : null;
  } catch (e) { return null; }
}

function loadAnswers() {
  if (process.env.PRACTICE === "1") return { data: null, file: null };  // forced practice (rehearsal)

  /* explicit setups are authoritative: no accidental fallback to another key */
  if (process.env.ANSWERS_ENC_FILE) return trySealed(process.env.ANSWERS_ENC_FILE, loadPass()) || { data: null, file: null };
  if (process.env.ANSWERS_FILE) return tryPlaintext(process.env.ANSWERS_FILE) || { data: null, file: null };

  /* discovery: the plaintext key if the facilitator left one… */
  const plain = [
    path.join(DATA_DIR, "answers.json"),
    path.join(__dirname, "answers.json")
  ];
  for (const f of plain) {
    const got = tryPlaintext(f);
    if (got) return got;
  }
  /* …otherwise the COMMITTED sealed key, if the passphrase is available */
  const pass = loadPass();
  const sealed = [
    path.join(DATA_DIR, "answers.enc.json"),
    path.join(__dirname, "answers.enc.json")
  ];
  for (const f of sealed) {
    const got = trySealed(f, pass);
    if (got) return got;
  }
  return { data: null, file: null };
}
let ANSWERS = loadAnswers();
const GRADED = () => !!(ANSWERS.data && ANSWERS.data.exercises && ANSWERS.data.alerts);
const GRADED_A2 = () => !!(ANSWERS.data && ANSWERS.data.ignore);    // Act 2 — the written requests
const GRADED_A3 = () => !!(ANSWERS.data && ANSWERS.data.reviews);   // Act 3 — the lead-dev review
const GRADED_A4 = () => !!(ANSWERS.data && ANSWERS.data.fixes);     // Act 4 — the fix sprint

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
const SID_COOKIE = "spr_sid";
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

function normReasons(order, justifs) {
  const src = (justifs && typeof justifs === "object") ? justifs : {};
  const ids = Array.isArray(order) && order.length ? order.map(String) : Object.keys(src);
  return ids.map(id => ({ id: String(id), why: String(src[id] == null ? "" : src[id]).trim().slice(0, 240) }));
}

/* the participant's picks + their text (Act 2: a dev description, Act 3: none) */
function normVerdictReasons(verdicts, proofs) {
  const V = (verdicts && typeof verdicts === "object") ? verdicts : {};
  const P = (proofs && typeof proofs === "object") ? proofs : {};
  return Object.keys(V).map(id => ({
    id: String(id),
    verdict: String(V[id] == null ? "" : V[id]).trim().toLowerCase().slice(0, 12),
    why: String(P[id] == null ? "" : P[id]).trim().slice(0, 600)   // Act 2: a real description
  }));
}

/* the score travels only after the correction is opened */
function sanitizeAct(a) {
  if (!a) return null;
  const r = a.result || null;
  return {
    at: a.at, submitted: true, revealed: !!a.revealed, practice: !!a.practice,
    reasons: a.reasons || [],
    total: (a.revealed && r) ? r.total : undefined,
    max: (a.revealed && r) ? r.max : undefined,
    percent: (a.revealed && r) ? r.percent : undefined
  };
}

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
    const actsOut = Object.assign({}, s.acts || {});
    if (actsOut.a1) actsOut.a1 = sanitizeAct(actsOut.a1);
    if (actsOut.a2) actsOut.a2 = sanitizeAct(actsOut.a2);
    if (actsOut.a3) actsOut.a3 = sanitizeAct(actsOut.a3);
    if (actsOut.a4) actsOut.a4 = sanitizeAct(actsOut.a4);
    return send(res, 200, {
      ok: true, name: s.name, conf: s.conf,
      lab: Object.keys(s.lab), labDone: !!s.labDone, acts: actsOut,
      graded: GRADED(), version: VERSION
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

  /* ----- POST /api/triage/submit : Act 1 — soumission, AUCUNE réponse renvoyée ----- */
  if (method === "POST" && route === "/api/triage/submit") {
    const body = await readBody(req);
    if (!session) return send(res, 400, { ok: false, messageKey: "err.noSession" });
    const reasons = normReasons(body.order, body.justifs);
    if (!GRADED()) {
      session.acts.a1 = { at: Date.now(), submitted: true, revealed: true, practice: true, reasons };
      scheduleSave();
      return send(res, 200, { ok: true, graded: false, practice: true, submitted: true });
    }
    const answersAlerts = ANSWERS.data.alerts;
    const ids = Object.keys(answersAlerts);
    const order = (Array.isArray(body.order) ? body.order : []).map(String);
    const uniq = new Set(order);
    if (uniq.size !== ids.length || order.some(id => !answersAlerts[id])) {
      return send(res, 400, { ok: false, messageKey: "err.triageIncomplete" });
    }
    if (session.acts.a1 && session.acts.a1.revealed) {
      return send(res, 400, { ok: false, messageKey: "err.locked" });   // correction ouverte = classement final
    }
    const graded = G.gradePriorityOrder(answersAlerts, order);
    session.acts.a1 = {
      at: Date.now(), submitted: true, revealed: false, reasons,
      result: {
        per: graded.per, yourOrder: graded.yourOrder, platformOrder: graded.platformOrder,
        total: graded.total, max: graded.max, percent: graded.percent
      }
    };
    scheduleSave();
    return send(res, 200, { ok: true, graded: true, submitted: true });
  }

  /* ----- POST /api/triage/correction : LA révélation (une fois, puis verrouillée) ----- */
  if (method === "POST" && route === "/api/triage/correction") {
    if (!session) return send(res, 400, { ok: false, messageKey: "err.noSession" });
    if (!GRADED()) return send(res, 200, { ok: true, graded: false, practice: true });
    const a1 = (session.acts || {}).a1;
    if (!a1 || !a1.result) return send(res, 400, { ok: false, messageKey: "err.triageIncomplete" });
    if (!a1.revealed) { a1.revealed = true; scheduleSave(); }
    return send(res, 200, { ok: true, graded: true, result: a1.result });
  }

  /* ----- GET /api/triage/result : dernier résultat Act 1 ----- */
  if (method === "GET" && route === "/api/triage/result") {
    if (!session) return send(res, 400, { ok: false, messageKey: "err.noSession" });
    return send(res, 200, { ok: true, graded: GRADED(), result: (session.acts && session.acts.a1) || null });
  }

  /* ----- POST /api/ignore/submit : Act 2 (the dev writes the request) — AUCUNE réponse ----- */
  if (method === "POST" && route === "/api/ignore/submit") {
    const body = await readBody(req);
    if (!session) return send(res, 400, { ok: false, messageKey: "err.noSession" });
    const reasons = normVerdictReasons(body.verdicts, body.proofs);
    if (!GRADED_A2()) {
      session.acts.a2 = { at: Date.now(), submitted: true, revealed: true, practice: true, reasons };
      scheduleSave();
      return send(res, 200, { ok: true, graded: false, practice: true, submitted: true });
    }
    const answersIgn = ANSWERS.data.ignore;
    const ids = Object.keys(answersIgn);
    const verdicts = (body.verdicts && typeof body.verdicts === "object") ? body.verdicts : {};
    const valid = (v) => v === "fp" || v === "tp";
    if (ids.length === 0 || ids.some(id => !valid(verdicts[id]))) {
      return send(res, 400, { ok: false, messageKey: "err.ignoreIncomplete" });
    }
    if (session.acts.a2 && session.acts.a2.revealed) {
      return send(res, 400, { ok: false, messageKey: "err.locked" });   // correction ouverte = demandes finales
    }
    const graded = G.gradeValidity(answersIgn, verdicts);
    session.acts.a2 = {
      at: Date.now(), submitted: true, revealed: false, reasons,
      result: {
        per: graded.per,
        total: graded.total, max: graded.max, percent: graded.percent
      }
    };
    scheduleSave();
    return send(res, 200, { ok: true, graded: true, submitted: true });
  }

  /* ----- POST /api/ignore/correction : LA révélation Act 2 (une fois, puis verrouillée) ----- */
  if (method === "POST" && route === "/api/ignore/correction") {
    if (!session) return send(res, 400, { ok: false, messageKey: "err.noSession" });
    if (!GRADED_A2()) return send(res, 200, { ok: true, graded: false, practice: true });
    const a2 = (session.acts || {}).a2;
    if (!a2 || !a2.result) return send(res, 400, { ok: false, messageKey: "err.ignoreIncomplete" });
    if (!a2.revealed) { a2.revealed = true; scheduleSave(); }
    return send(res, 200, { ok: true, graded: true, result: a2.result });
  }

  /* ----- POST /api/review/submit : Act 3 (lead dev) — AUCUNE réponse ----- */
  if (method === "POST" && route === "/api/review/submit") {
    const body = await readBody(req);
    if (!session) return send(res, 400, { ok: false, messageKey: "err.noSession" });
    const reasons = normVerdictReasons(body.verdicts, null);
    if (!GRADED_A3()) {
      session.acts.a3 = { at: Date.now(), submitted: true, revealed: true, practice: true, reasons };
      scheduleSave();
      return send(res, 200, { ok: true, graded: false, practice: true, submitted: true });
    }
    const answersRev = ANSWERS.data.reviews;
    const ids = Object.keys(answersRev);
    const decisions = (body.verdicts && typeof body.verdicts === "object") ? body.verdicts : {};
    const valid = (v) => v === "accept" || v === "reject";
    if (ids.length === 0 || ids.some(id => !valid(decisions[id]))) {
      return send(res, 400, { ok: false, messageKey: "err.reviewIncomplete" });
    }
    if (session.acts.a3 && session.acts.a3.revealed) {
      return send(res, 400, { ok: false, messageKey: "err.locked" });   // correction ouverte = décisions finales
    }
    const graded = G.gradeValidity(answersRev, decisions);
    session.acts.a3 = {
      at: Date.now(), submitted: true, revealed: false, reasons,
      result: {
        per: graded.per,
        total: graded.total, max: graded.max, percent: graded.percent
      }
    };
    scheduleSave();
    return send(res, 200, { ok: true, graded: true, submitted: true });
  }

  /* ----- POST /api/review/correction : LA révélation Act 3 (une fois, puis verrouillée) ----- */
  if (method === "POST" && route === "/api/review/correction") {
    if (!session) return send(res, 400, { ok: false, messageKey: "err.noSession" });
    if (!GRADED_A3()) return send(res, 200, { ok: true, graded: false, practice: true });
    const a3 = (session.acts || {}).a3;
    if (!a3 || !a3.result) return send(res, 400, { ok: false, messageKey: "err.reviewIncomplete" });
    if (!a3.revealed) { a3.revealed = true; scheduleSave(); }
    return send(res, 200, { ok: true, graded: true, result: a3.result });
  }

  /* ----- POST /api/fix/submit : Act 4 (sprint fix) — AUCUNE réponse ----- */
  if (method === "POST" && route === "/api/fix/submit") {
    const body = await readBody(req);
    if (!session) return send(res, 400, { ok: false, messageKey: "err.noSession" });
    const reasons = normVerdictReasons(body.verdicts, null);
    if (!GRADED_A4()) {
      session.acts.a4 = { at: Date.now(), submitted: true, revealed: true, practice: true, reasons };
      scheduleSave();
      return send(res, 200, { ok: true, graded: false, practice: true, submitted: true });
    }
    const answersFix = ANSWERS.data.fixes;
    const ids = Object.keys(answersFix);
    const picks = (body.verdicts && typeof body.verdicts === "object") ? body.verdicts : {};
    const valid = (v) => ["a", "b", "c", "d"].indexOf(String(v)) >= 0;
    if (ids.length === 0 || ids.some(id => !valid(picks[id]))) {
      return send(res, 400, { ok: false, messageKey: "err.fixIncomplete" });
    }
    if (session.acts.a4 && session.acts.a4.revealed) {
      return send(res, 400, { ok: false, messageKey: "err.locked" });   // correction ouverte = choix finaux
    }
    const graded = G.gradeValidity(answersFix, picks);
    session.acts.a4 = {
      at: Date.now(), submitted: true, revealed: false, reasons,
      result: {
        per: graded.per,
        total: graded.total, max: graded.max, percent: graded.percent
      }
    };
    scheduleSave();
    return send(res, 200, { ok: true, graded: true, submitted: true });
  }

  /* ----- POST /api/fix/correction : LA révélation Act 4 (une fois, puis verrouillée) ----- */
  if (method === "POST" && route === "/api/fix/correction") {
    if (!session) return send(res, 400, { ok: false, messageKey: "err.noSession" });
    if (!GRADED_A4()) return send(res, 200, { ok: true, graded: false, practice: true });
    const a4 = (session.acts || {}).a4;
    if (!a4 || !a4.result) return send(res, 400, { ok: false, messageKey: "err.fixIncomplete" });
    if (!a4.revealed) { a4.revealed = true; scheduleSave(); }
    return send(res, 200, { ok: true, graded: true, result: a4.result });
  }

  /* ----- POST /api/lab : le Lab 01 est terminé (Acte 0, formatif) ----- */
  if (method === "POST" && route === "/api/lab") {
    if (!session) return send(res, 400, { ok: false, messageKey: "err.noSession" });
    if (!session.labDone) { session.labDone = Date.now(); scheduleSave(); }
    return send(res, 200, { ok: true, labDone: true });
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
  console.log("[sprint-app] answer key: " + (ANSWERS && ANSWERS.file
    ? "loaded (" + path.basename(ANSWERS.file) + (ANSWERS.sealed ? ", sealed 🔒" : "") + ") — grading ON"
    : "MISSING or sealed without ANSWERS_PASS — practice mode (see answers.sample.json)"));
});
process.on("SIGTERM", () => { scheduleSave(); setTimeout(() => process.exit(0), 400); });
process.on("SIGINT", () => { scheduleSave(); setTimeout(() => process.exit(0), 400); });
