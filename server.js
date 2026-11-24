"use strict";
/* =====================================================================
   Sprint de l'Ambassadeur — serveur (Node natif, zéro dépendance)
   - Fichiers statiques : public/
   - API d'état + validation des exercices (les solutions restent ici)
   - Mot de passe plateforme : APP_PASS (mdP animateur — jamais renvoyé)
   ===================================================================== */

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = Number(process.env.PORT || 8080);
const APP_PASS = process.env.APP_PASS || "sprint190";
const PUB = path.join(__dirname, "public");
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "data");
const STATE_FILE = path.join(DATA_DIR, "state.json");
const CONF_START = 50, CONF_CAP = 100;
const M32 = 4294967296n, U32MAX = 4294967295n;

/* ------------------------------------------------------------------ */
/* Exercices — ÉNONCÉS publics, SOLUTIONS/LOGIQUE côté serveur         */
/* ------------------------------------------------------------------ */
function isInt(s){ return /^\d+$/.test(String(s == null ? "" : s).trim()); }
function toBig(s){ try{ return BigInt(String(s).trim()); }catch(e){ return null; } }
function wrapI32(b){ let w = ((b % M32) + M32) % M32; if(w >= 2147483648n) w -= M32; return w; }

const D4_OK = "A uint16 ring-buffer counter that wraps at 65 535 and indexes nothing";
const D5_OK = "The too-short buffer during decryption yields a shorter session key → the search space collapses (easy brute force)";

const EXERCISES = {
  D1: { points: 2,
    check: (p) => isInt(p.a) && isInt(p.b) && (toBig(p.a) >= 1n) && (toBig(p.b) >= 1n) && wrapI32(toBig(p.a) * toBig(p.b)) < 0n,
    explain: "The product lands in [2^31 ; 2^32−1]: the int32 register truncates it modulo 2^32 and the sign bit makes it negative. E.g. 215 × 9 999 999 = 2 149 999 850 → −2 144 967 446 (−€21 449 674.46). The credit note is written negative."
  },
  D2: { points: 2,
    check: (p) => isInt(p.a) && isInt(p.b) && (toBig(p.a) > 0n) && (toBig(p.b) > 0n) && (toBig(p.a) < M32) && (toBig(p.b) < M32) && (((toBig(p.a) * toBig(p.b)) % M32) === 0n),
    explain: "65 536 = 2^16, so 65 536 × 65 536 = 2^32 — the exact value a 32-bit register cannot represent: bit 32 does not exist, the register keeps 0. malloc(0), then the loop writes the rows at the real volume — out-of-bounds from the first write. That is the pattern of backlog alert AL-1082."
  },
  D3: { points: 2,
    check: (p) => isInt(p.x) && parseInt(p.x, 10) === 21474,
    explain: "(2^31 − 1) / 100 000 = 21 474.83 → 21 474. Beyond that, the product goes negative. A business cap (or a promotion to long) closes the hole."
  },
  D4: { points: 2,
    check: (p) => String(p.choice || "").trim() === D4_OK,
    explain: "The ring buffer: the modulo is the design (head uses %len), the counter indexes nothing and consumers read deltas. A “// intentional wrap” comment avoids re-detections. The two other cases corrupt real data."
  },
  D5: { points: 2,
    check: (p) => String(p.choice || "").trim() === D5_OK,
    explain: "The too-short buffer truncates the SM2 decryption output: the derived key becomes short (~2^25 instead of ~2^384) — brute-forceable in minutes, no crash, no trace. Hence P1 on the backlog OpenSSL image."
  }
};

/* ------------------------------------------------------------------ */
/* Plateforme — criticité + risque /1000, UNIQUEMENT via /api/platform */
/* ------------------------------------------------------------------ */
const PLATFORM_ALERTS = [
  { id:"AL-1042", kind:"SAST", sev:"High",     risk:780, epss:null,   verdict:"Fix · P1",             why:"Direct financial impact (money amounts); trivial fix — impact, not the score, drives priority." },
  { id:"AL-1049", kind:"SAST", sev:"Medium",    risk:240, epss:null,   verdict:"False positive",              why:"0x7FFFFFFF mask bounding the index + a slab of exactly 2^31 entries." },
  { id:"AL-1055", kind:"SAST", sev:"Medium",    risk:320, epss:null,   verdict:"False positive",              why:"Canonical guard at lines 43-45 running BEFORE the allocation." },
  { id:"AL-1063", kind:"SAST", sev:"High",     risk:640, epss:null,   verdict:"Fix · P2",             why:"Real financial corruption past 4 GB; internal nightly service." },
  { id:"AL-1077", kind:"SAST", sev:"Medium",    risk:180, epss:null,   verdict:"Closed (+ scanner hygiene)",  why:"File deleted in v2.9, project archived: archive the scanner project and re-scan." },
  { id:"AL-1082", kind:"SAST", sev:"Critical", risk:965, epss:null,   verdict:"Fix · P1",             why:"Public PoC + Internet + client input + dead vendored library: never accept." },
  { id:"AL-2101", kind:"SCA",  sev:"High",     risk:760, epss:"0,1 %", verdict:"Fix · P1",            why:"CVE-2021-3711: centralized Platform fix, one image protects 2 services." },
  { id:"AL-2102", kind:"SCA",  sev:"High",     risk:760, epss:"0,1 %", verdict:"Deduplicate → AL-2101",    why:"Same root cause: one Platform ticket only." },
  { id:"AL-2107", kind:"SCA",  sev:"High",     risk:985, epss:"97 %",  verdict:"Fix · P1",            why:"CVE-2023-4863: exploited in the wild, client uploads." },
  { id:"AL-2113", kind:"SCA",  sev:"Medium",    risk:440, epss:"1,1 %", verdict:"Accept (instructed)",      why:"Expiry = service retirement, network controls, named owner, review." },
  { id:"AL-2118", kind:"SCA",  sev:"Medium",    risk:420, epss:"2,0 %", verdict:"Fix · P3",            why:"Unreachable + trivial bump: maintenance wave, not an acceptance." },
  { id:"AL-2122", kind:"SCA",  sev:"Low",   risk:200, epss:null,   verdict:"False positive",              why:"0 remaining imports (grep), vulnerable path removed in v3." }
];

/* ------------------------------------------------------------------ */
/* État persistant                                                     */
/* ------------------------------------------------------------------ */
let STATE = { sessions:{} };
try{ STATE = JSON.parse(fs.readFileSync(STATE_FILE, "utf8")) || STATE; }catch(e){}
STATE.sessions = STATE.sessions || {};
let saveTimer = null;
function scheduleSave(){
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try{
      fs.mkdirSync(DATA_DIR, { recursive:true });
      const tmp = STATE_FILE + ".tmp";
      fs.writeFileSync(tmp, JSON.stringify(STATE));
      fs.renameSync(tmp, STATE_FILE);
    }catch(e){ console.error("[state] save failed:", e.message); }
  }, 250);
}
function newSession(){
  const sid = "s_" + crypto.randomBytes(18).toString("hex");
  STATE.sessions[sid] = { name:"", conf:CONF_START, lab:{}, created:Date.now() };
  scheduleSave();
  return sid;
}
function sessionOf(sid){ return STATE.sessions[sid] || null; }

/* Jetons plateforme (en mémoire — expirent au restart, sans gravité) */
const PLAT_TOKENS = new Map();

/* ------------------------------------------------------------------ */
/* Helpers HTTP                                                        */
/* ------------------------------------------------------------------ */
function send(res, code, obj, extraHeaders){
  const body = JSON.stringify(obj);
  res.writeHead(code, Object.assign({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Content-Length": Buffer.byteLength(body)
  }, extraHeaders || {}));
  res.end(body);
}
function readBody(req){
  return new Promise((resolve) => {
    let size = 0; const chunks = [];
    req.on("data", (c) => { size += c.length; if(size > 100000){ resolve(null); req.destroy(); } else chunks.push(c); });
    req.on("end", () => {
      try{ resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}")); }
      catch(e){ resolve({}); }
    });
    req.on("error", () => resolve(null));
  });
}
function parseCookies(req){
  const out = {}; const raw = req.headers.cookie || "";
  raw.split(";").forEach(p => { const i = p.indexOf("="); if(i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim()); });
  return out;
}
const SID_COOKIE = "spr_sid"; const PLAT_COOKIE = "spr_plat";
function cookieHeader(name, value, maxAge){
  return name + "=" + value + "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" + maxAge;
}

/* ------------------------------------------------------------------ */
/* Router                                                              */
/* ------------------------------------------------------------------ */
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const route = url.pathname;

  try{
    if(route.startsWith("/api/")) return await api(req, res, route);
    return staticFile(req, res, route);
  }catch(e){
    console.error("[req] error on", route, e);
    send(res, 500, { ok:false, message:"Server error" });
  }
});

async function api(req, res, route){
  const method = req.method;

  /* ----- GET /api/state : crée la session si besoin, renvoie l'état ----- */
  if(method === "GET" && route === "/api/state"){
    const cookies = parseCookies(req);
    let sid = cookies[SID_COOKIE];
    let session = sid ? sessionOf(sid) : null;
    let extra = {};
    if(!session){
      sid = newSession(); session = sessionOf(sid);
      extra.headers = { "Set-Cookie": cookieHeader(SID_COOKIE, sid, 60 * 60 * 24 * 30) };
    }
    const plat = !!cookies[PLAT_COOKIE] && PLAT_TOKENS.has(cookies[PLAT_COOKIE]);
    return send(res, 200, {
      ok:true, name:session.name, conf:session.conf,
      lab:Object.keys(session.lab), platform:plat
    }, extra.headers);
  }

  /* ----- POST /api/name ----- */
  if(method === "POST" && route === "/api/name"){
    const body = await readBody(req);
    const cookies = parseCookies(req);
    const sid = cookies[SID_COOKIE]; const session = sid ? sessionOf(sid) : null;
    if(!session) return send(res, 400, { ok:false, message:"Unknown session — reload the page" });
    const name = String(body.name || "").trim().slice(0, 40);
    if(name.length < 2) return send(res, 400, { ok:false, message:"Name too short" });
    session.name = name; scheduleSave();
    return send(res, 200, { ok:true, name:name });
  }

  /* ----- POST /api/check : validation serveur d'un exercice ----- */
  if(method === "POST" && route === "/api/check"){
    const body = await readBody(req);
    const cookies = parseCookies(req);
    const sid = cookies[SID_COOKIE]; const session = sid ? sessionOf(sid) : null;
    if(!session) return send(res, 400, { ok:false, message:"Unknown session — reload the page" });
    const ex = EXERCISES[body.exId];
    if(!ex) return send(res, 400, { ok:false, message:"Unknown exercise" });
    let ok = false;
    const payload = { a:body.a, b:body.b, x:body.x, i:body.i, choice:body.choice };
    try{ ok = !!ex.check(payload); }catch(e){ ok = false; }
    if(!ok){
      return send(res, 200, { ok:false, solved:false, message:"Not yet — look at what the register stores (and the sign bit)." });
    }
    let first = false;
    if(!session.lab[body.exId]){
      session.lab[body.exId] = Date.now();
      session.conf = Math.min(CONF_CAP, session.conf + ex.points);
      first = true; scheduleSave();
    }
    return send(res, 200, { ok:true, solved:true, first, conf:session.conf, points:first ? ex.points : 0, explain:ex.explain });
  }

  /* ----- POST /api/unlock : mot de passe plateforme ----- */
  if(method === "POST" && route === "/api/unlock"){
    const body = await readBody(req);
    const pass = String(body.pass || "");
    const good = (pass.length === APP_PASS.length) && crypto.timingSafeEqual(Buffer.from(pass), Buffer.from(APP_PASS));
    if(!good){
      return send(res, 401, { ok:false, message:"Wrong password" });
    }
    const token = "p_" + crypto.randomBytes(20).toString("hex");
    PLAT_TOKENS.set(token, Date.now());
    return send(res, 200, { ok:true }, { "Set-Cookie": cookieHeader(PLAT_COOKIE, token, 60 * 60 * 12) });
  }

  /* ----- POST /api/lock ----- */
  if(method === "POST" && route === "/api/lock"){
    const cookies = parseCookies(req);
    if(cookies[PLAT_COOKIE]) PLAT_TOKENS.delete(cookies[PLAT_COOKIE]);
    return send(res, 200, { ok:true }, { "Set-Cookie": cookieHeader(PLAT_COOKIE, "", 0) });
  }

  /* ----- GET /api/platform : données réservées animateur ----- */
  if(method === "GET" && route === "/api/platform"){
    const cookies = parseCookies(req);
    if(!cookies[PLAT_COOKIE] || !PLAT_TOKENS.has(cookies[PLAT_COOKIE])){
      return send(res, 403, { ok:false, message:"Platform locked — facilitator password required" });
    }
    const solutions = {};
    Object.keys(EXERCISES).forEach(id => { solutions[id] = EXERCISES[id].explain; });
    return send(res, 200, { ok:true, alerts:PLATFORM_ALERTS, solutions });
  }

  /* ----- POST /api/reset : réinit. du progrès de la session courante ----- */
  if(method === "POST" && route === "/api/reset"){
    const cookies = parseCookies(req);
    const sid = cookies[SID_COOKIE]; const session = sid ? sessionOf(sid) : null;
    if(!session) return send(res, 400, { ok:false, message:"Session inconnue" });
    session.conf = CONF_START; session.lab = {}; scheduleSave();
    return send(res, 200, { ok:true, conf:session.conf });
  }

  return send(res, 404, { ok:false, message:"Unknown route" });
}

/* ------------------------------------------------------------------ */
/* Fichiers statiques                                                  */
/* ------------------------------------------------------------------ */
const MIME = { ".html":"text/html; charset=utf-8", ".css":"text/css; charset=utf-8", ".js":"text/javascript; charset=utf-8", ".svg":"image/svg+xml", ".png":"image/png", ".ico":"image/x-icon", ".json":"application/json" };
function staticFile(req, res, route){
  let p = route === "/" ? "/index.html" : route;
  p = path.normalize(path.join(PUB, p));
  if(!p.startsWith(PUB + path.sep) && p !== PUB){ send(res, 403, { ok:false, message:"Forbidden" }); return; }
  fs.readFile(p, (err, data) => {
    if(err){ 
      // fallback SPA : renvoyer index.html pour toute page inconnue
      if(!route.startsWith("/api")){
        fs.readFile(path.join(PUB, "index.html"), (e2, idx) => {
          if(e2) return send(res, 404, { ok:false, message:"Not found" });
          res.writeHead(200, { "Content-Type": MIME[".html"], "Cache-Control": "no-store" });
          res.end(idx);
        });
        return;
      }
      send(res, 404, { ok:false, message:"Not found" }); return;
    }
    const ext = path.extname(p).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream", "Cache-Control": "no-store" });
    res.end(data);
  });
}

server.listen(PORT, () => {
  console.log("[sprint-app] ready on http://localhost:" + PORT + "  (platform: default APP_PASS \"sprint190\")");
});
process.on("SIGTERM", () => { scheduleSave(); setTimeout(() => process.exit(0), 400); });
process.on("SIGINT",  () => { scheduleSave(); setTimeout(() => process.exit(0), 400); });
