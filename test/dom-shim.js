"use strict";
/* =====================================================================
   test/dom-shim.js — a tiny DOM (no dependencies) so public/*.js can be
   smoke-tested in Node from the REAL public/index.html markup.
   Reused by test/dom-smoke.js.
   ===================================================================== */

const fs = require("node:fs");
const path = require("node:path");

"use strict";
/* =====================================================================
   test/dom-smoke.js — DOM smoke for the whole app (recreatable, in repo).
   A tiny DOM implementation (no dependencies) + the real public/ scripts.
   Catches the bugs a pure unit-test cannot see: mounts, gates, keyboard
   guards, light/heavy render split, demo timeline, chapter flow.
   Run by `node --test test/` (node ≥ 18).
   ===================================================================== */




/* ------------------------------------------------------------------ */
/* Tiny DOM — only what public/*.js actually use                       */
/* ------------------------------------------------------------------ */

const TIMERS = new Set(); // every fake timer registered by the scripts

const NODE_TIMERS = new Set();
const VOID = new Set(["br", "img", "meta", "link", "input", "hr", "source", "col", "area", "base", "embed", "param", "track", "wbr"]);

function parseAttrs(str, el) {
  const re = /([a-zA-Z0-9_:.-]+)(?:\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(str))) {
    const name = m[1];
    const value = m[3] != null ? m[3] : m[4] != null ? m[4] : m[5] != null ? m[5] : "";
    el.setAttribute(name, value);
  }
}

function makeClassList(el) {
  return {
    contains(c) { return (el.className || "").split(/\s+/).indexOf(c) >= 0; },
    add(...cs) { for (const c of cs) if (!this.contains(c)) el.className = (el.className ? el.className + " " : "") + c; },
    remove(...cs) { el.className = (el.className || "").split(/\s+/).filter(c => cs.indexOf(c) < 0).join(" "); },
    toggle(c, force) {
      const has = this.contains(c);
      const want = force === undefined ? !has : !!force;
      if (want && !has) this.add(c);
      if (!want && has) this.remove(c);
      return want;
    }
  };
}

function parseFragment(html, parentEl) {
  const frag = [];
  let i = 0;
  const stack = [parentEl || null];     // top-level elements attach to parentEl when given
  while (i < html.length) {
    const lt = html.indexOf("<", i);
    if (lt < 0) {
      const txt = html.slice(i);
      if (txt.trim() || stack[stack.length - 1]) addText(stack[stack.length - 1], txt);
      break;
    }
    if (lt > i) addText(stack[stack.length - 1], html.slice(i, lt));
    if (html.startsWith("<!--", lt)) { i = html.indexOf("-->", lt); if (i < 0) break; i += 3; continue; }
    i = lt + 1;
    if (html[i] === "/") {                                  // closing
      const end = html.indexOf(">", i);
      if (end < 0) break;
      stack.pop(); if (stack.length === 0) stack.push(parentEl || null);
      i = end + 1; continue;
    }
    const m = /^([a-zA-Z][a-zA-Z0-9-]*)([^>]*)>/.exec(html.slice(i));
    if (!m) { i++; continue; }
    i += m[0].length;
    const tag = m[1].toLowerCase();
    const el = new Element(tag);
    parseAttrs(m[2] || "", el);
    const parent = stack[stack.length - 1];
    if (parent) parent.appendChild(el); else frag.push(el);
    const selfClosed = html[i - 1] === "/";
    if (VOID.has(tag) || selfClosed) continue;
    stack.push(el);
  }
  return frag;
}
function addText(el, txt) {
  if (!el || !txt || !el.children) return;
  if (el.tagName === "TEXTAREA") el.value = (el.value || "") + txt;   // like a real <textarea>
  el.childNodes.push(newTextNode(txt));
}

class TextNode {
  constructor(t) { this.nodeType = 3; this.textContent = t; this.childNodes = []; }
}
function newTextNode(t) { return new TextNode(t); }

class Element {
  constructor(tag) {
    this.nodeType = 1;
    this.tagName = (tag || "div").toUpperCase();
    this.childNodes = [];
    this.parentNode = null;
    this.attributes = {};
    this.dataset = {};
    this.handlers = {};
    this.style = {};
    if (this.tagName === "SELECT" && this.options === undefined) {
      Object.defineProperty(this, "value", {
        get: () => {
          const opts = this.childNodes.filter(c => c.tagName === "OPTION");
          const sel = opts.find(o => o.hasAttribute("selected"));
          const o = sel || opts[0];
          return o ? o.attributes.value || "" : "";
        },
        set: (v) => { /* UI-only */ },
        configurable: true
      });
    }

    this.classList = makeClassList(this);
    this.hidden = false;
    this.disabled = false;
    this.checked = false;
    this.value = "";
    this.id = "";
    this.className = "";
    this._html = "";
  }
  set id(v) { this._id = v; if (v && GLOBALS.byIdMap) GLOBALS.byIdMap.set(v, this); }
  get id() { return this._id || ""; }
  set className(v) { this._cls = String(v || ""); }
  get children() { return (this.childNodes || []).filter(c => c.nodeType === 1); }
  get selectValue() {
    const opts = (this.childNodes || []).filter(c => c.tagName === "OPTION");
    const sel = opts.find(o => o.hasAttribute("selected"));
    return (sel || opts[0] || { attributes: {} });
  }
  get parentElement() { return this.parentNode && this.parentNode.nodeType === 1 ? this.parentNode : null; }
  get className() { return this._cls || ""; }
  appendChild(child) {
    if (child && child.nodeType) { child.parentNode = this; this.childNodes.push(child); if (child.id && GLOBALS.byIdMap) GLOBALS.byIdMap.set(child.id, child); }
    return child;
  }
  remove() {
    if (!this.parentNode) return;
    const i = this.parentNode.childNodes.indexOf(this);
    if (i >= 0) this.parentNode.childNodes.splice(i, 1);
  }
  set innerHTML(html) {
    this.childNodes = [];
    this._html = html || "";
    parseFragment(html || "", this).forEach(n => this.appendChild(n));
  }
  get innerHTML() { return this._html || this.childText(); }
  childText() {
    return this.childNodes.map(c => (c.nodeType === 3 ? c.textContent : (c.textContent != null ? c.textContent : ""))).join("");
  }
  get textContent() { return this.childText(); }
  set textContent(v) { this.childNodes = [newTextNode(v)]; }
  setAttribute(k, v) {
    this.attributes[k] = String(v);
    if (k === "id") this.id = String(v);
    else if (k === "class") this.className = String(v);
    else if (k === "hidden") this.hidden = true;
    else if (k === "disabled") this.disabled = true;
    else if (k === "value") this.value = String(v);
    else if (k.indexOf("data-") === 0) this.dataset[k.slice(5)] = String(v);
  }
  getAttribute(k) { return this.attributes[k] != null ? this.attributes[k] : null; }
  removeAttribute(k) { delete this.attributes[k]; }
  hasAttribute(k) { return this.attributes[k] != null; }
  addEventListener(type, fn) { (this.handlers[type] = this.handlers[type] || []).push(fn); }
  removeEventListener(type, fn) {
    const l = this.handlers[type] || [];
    const i = l.indexOf(fn); if (i >= 0) l.splice(i, 1);
  }
  getBoundingClientRect() { return { top: 0, left: 0, width: 100, height: 40, right: 100, bottom: 40 }; }
  scrollIntoView() {}
  focus() {}
  removeAttributeNS() {}  insertAdjacentHTML(pos, html) {
    const frag = parseFragment(html || "", null);
    (frag || []).forEach(n => this.appendChild(n));
  }
  append(el) { return this.appendChild(el); }
  closest(sel) {
    let n = this;
    while (n) { if (matchesSel(n, sel)) return n; n = n.parentNode; }
    return null;
  }
  querySelector(sel) { return queryAll(this, sel)[0] || null; }
  querySelectorAll(sel) { return queryAll(this, sel); }
  dispatch(type, ev) {
    const e = Object.assign({ stopPropagation() {}, preventDefault() {} }, ev || {});
    (this.handlers[type] || []).forEach(fn => fn(e));
  }
  get lastChild() { return this.childNodes[this.childNodes.length - 1] || null; }
  get firstChild() { return this.childNodes[0] || null; }
  get ownerDocument() { return GLOBALS.document; }
}

function walk(el, fn) {
  (el.childNodes || []).forEach(c => { if (c.nodeType === 1) { fn(c); walk(c, fn); } });
}
function matchesSel(el, selRaw) {
  let sel = selRaw.trim();
  /* [attr] / [attr='v'] modifiers can be attached to a class/tag stem */
  const bi = sel.indexOf("[");
  if (bi >= 0) {
    const end = sel.lastIndexOf("]");
    if (end >= bi) {
      const attr = sel.slice(bi, end + 1);
      const stem = sel.slice(0, bi).trim();
      const m = /^\[([a-zA-Z0-9:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\]\[]*)))?\]$/.exec(attr);
      if (m) {
        const v = el.attributes[m[1]];
        if (v == null) return false;
        const want = m[2] != null ? m[2] : m[3] != null ? m[3] : m[4];
        if (want != null && want !== "" && v !== want) return false;
        sel = stem.trim();
      }
    }
  }
  if (sel.startsWith("#")) return el.id === sel.slice(1);
  if (!sel || sel === "*") return true;
  if (sel.startsWith(".")) {
    const classes = sel.slice(1).split(".");
    return classes.every(c => el.className.split(/\s+/).indexOf(c) >= 0);
  }
  const cm = /^([a-zA-Z][a-zA-Z0-9-]*)((?:\.[a-zA-Z0-9_-]+)*)$/.exec(sel);
  if (cm) {
    if (el.tagName.toLowerCase() !== cm[1].toLowerCase()) return false;
    const classes = cm[2] ? cm[2].slice(1).split(".") : [];
    return classes.every(c => el.className.split(/\s+/).indexOf(c) >= 0);
  }
  return el.tagName.toLowerCase() === sel.toLowerCase();
}
function queryAll(root, sel) {
  const parts = sel.split(",").map(s => s.trim());
  const out = [];
  walk(root, el => { if (parts.some(p => matchesSel(el, p))) out.push(el); });
  return out;
}

/* ------------------------------------------------------------------ */
/* Globals the scripts expect                                          */
/* ------------------------------------------------------------------ */

const documentEl = new Element("html");
const body = new Element("body");

const GLOBALS = { document: null, byIdMap: new Map(), body };

function makeDocument() {
  const doc = new Element("#document");
  doc.documentElement = documentEl;
  doc.body = body;
  doc.getElementById = (id) => {
    let hit = null;
    const seen = new Set();
    const go = (el) => {
      if (!el || seen.has(el)) return;
      seen.add(el);
      if (el.id === id) { hit = el; return; }
      (el.childNodes || []).forEach(go);
    };
    go(body);
    return hit;
  };
  doc.querySelector = (sel) => queryAllWithBody(sel)[0] || null;
  doc.querySelectorAll = (sel) => queryAllWithBody(sel);
  doc.createElement = (tag) => new Element(tag);
  doc.createTextNode = (t) => newTextNode(t);
  doc.addEventListener = (type, fn) => { (doc.handlers[type] = doc.handlers[type] || []).push(fn); };
  doc.removeEventListener = (type, fn) => {
    const l = doc.handlers[type] || []; const i = l.indexOf(fn); if (i >= 0) l.splice(i, 1);
  };
  doc.hidden = false;
  doc.activeElement = null;
  doc.dispatchEvent = (type, ev) => { (doc.handlers[type] || []).forEach(fn => fn(ev || {})); };
  return doc;
}
function queryAllWithBody(sel) {
  const out = [];
  walk(body, el => { if (matchesSel(el, sel)) out.push(el); });
  walk(documentEl, el => { if (matchesSel(el, sel)) out.push(el); });
  return out;
}

const storageMap = {};
const shimWindow = {
  matchMedia: () => ({ matches: false }),
  addEventListener: () => {}, removeEventListener: () => {},
  requestAnimationFrame: () => 0,
  innerHeight: 800, scrollY: 0, scrollHeight: 900, clientHeight: 700,
  location: { pathname: "/", href: "http://localhost:8080/" },
  scrollTo: () => {},
  setTimeout: (fn, ms) => { const id = setTimeout(fn, ms); TIMERS.add(id); return id; },
  clearTimeout: (id) => { TIMERS.delete(id); return clearTimeout(id); },
  setInterval: () => ({ fake: true }),
  clearInterval: () => {},
  IntersectionObserver: undefined
};
shimWindow.window = shimWindow;

function boot() {
  /* build the document from the REAL public/index.html (the app's markup) */
  const html = fs.readFileSync(path.join(__dirname, "..", "public", "index.html"), "utf8");
  GLOBALS.document = makeDocument();
  body.innerHTML = html.replace(/^[\s\S]*?<body[^>]*>/i, "").replace(/<\/body>\s*<\/html>\s*$/i, "");
  shimWindow.document = GLOBALS.document;
  GLOBALS.window = shimWindow;
  GLOBALS.self = shimWindow;
  GLOBALS.navigator = { language: "en" };
  GLOBALS.localStorage = {
    getItem: (k) => (storageMap[k] != null ? storageMap[k] : null),
    setItem: (k, v) => { storageMap[k] = String(v); },
    removeItem: (k) => { delete storageMap[k]; }
  };
  global.document = GLOBALS.document;
  global.window = shimWindow;
  global.self = shimWindow;
  try { global.navigator = GLOBALS.navigator; } catch (e) { /* node ≥ 21 exposes a read-only navigator */ }
  global.localStorage = GLOBALS.localStorage;
  global.fetch = stubFetch;
  global.performance = global.performance || { now: () => Date.now() };

  /* registry for REAL node timers started by /public scripts (the 20 s poll…) */
  const rST = global.setTimeout, rSI = global.setInterval;
  global.setTimeout = (fn, ms, ...a) => { const id = rST((...args) => { NODE_TIMERS.delete(id); try { fn(...args); } catch (e) {} }, Math.min(ms || 1, 2147480000), ...a); NODE_TIMERS.add(id); return id; };
  global.setInterval = (fn, ms, ...a) => { const id = rSI(fn, Math.max(ms, 5), ...a); NODE_TIMERS.add(id); return id; };
  global.document.documentElement.lang = "en";

  /* canned API responses (the facilitator answer key lives outside git) */
  const lastIgnore = {};     // the participant's Act 2 picks (stub correction echoes them)
  const lastReview = {};     // the participant's Act 3 decisions (same trick)
  const lastFix = {};        // the participant's Act 4 picks (same trick)
  const CHECK = {
    A0Q1: { graded: true, solved: true, first: true, points: 2, conf: 54, explain: { en: "32 bits kept, the rest thrown away.", fr: "32 bits tenus, le reste jeté." } },
    A0Q2: { graded: true, solved: true, first: true, points: 2, conf: 56, explain: { en: "The loop iterates on nmemb.", fr: "La boucle itère sur nmemb." } },
    A0Q3: { graded: true, solved: true, first: true, points: 2, conf: 58, explain: { en: "The division tests without overflowing.", fr: "La division teste sans déborder." } }
  };
  stubFetch = (url, opts) => {
    let data = { ok: true };
    const u = String(url || "");
    if (u.indexOf("/api/state") >= 0) {
      data = { ok: true, name: "Gas", conf: 50, lab: [], acts: {}, graded: true, version: "0.5.0" };
    } else if (u.indexOf("/api/check") >= 0) {
      let exId = "";
      try { exId = JSON.parse(opts.body).exId; } catch (e) {}
      const r = CHECK[exId] || { graded: true, solved: true, first: true, points: 2, conf: 51, explain: { en: "ok", fr: "ok" } };
      data = Object.assign({ ok: true, graded: true, solved: false, messageKey: "" }, r);
      data.explain = data.explain || { en: "", fr: "" };
    } else if (u.indexOf("/api/triage/submit") >= 0) {
      data = { ok: true, graded: true, submitted: true };   // no answer in the response
    } else if (u.indexOf("/api/triage/correction") >= 0) {
      const whys = {
        "AL-1082": { en: "Public PoC, internet-facing, unmaintained vendor: the Lab 1 guard closes it.", fr: "PoC public, exposé, vendor non maintenue : la garde du Lab 1 la ferme." },
        "AL-1042": { en: "Exposed, financial, at scale: a wrapped total lands in the ledger. One-line fix.", fr: "Exposé, financier, à grande échelle : un total qui boucle atterrit dans le grand livre. Correctif d'une ligne." },
        "AL-2101": { en: "Tiny EPSS, huge leverage: one rebuild, two services.", fr: "EPSS minuscule, levier énorme : un rebuild, deux services." },
        "AL-1063": { en: "Real and financial — but internal, nightly, no client input.", fr: "Vrai et financier — mais interne, nocturne, sans entrée client." },
        "AL-1055": { en: "The guard already sits BEFORE the malloc. Verify, then close.", fr: "La garde est déjà AVANT le malloc. Vérifier, puis clôturer." }
      };
      const plat = ["AL-1082", "AL-1042", "AL-2101", "AL-1063", "AL-1055"];
      const risks = { "AL-1082": 918, "AL-1042": 715, "AL-2101": 640, "AL-1063": 420, "AL-1055": 55 };
      const per = plat.map((id, i) => ({ id, you: i + 1, platform: i + 1, delta: 0, pts: 2, risk: risks[id], why: whys[id] }));
      data = { ok: true, graded: true, result: {
        per, yourOrder: plat, platformOrder: plat, total: 10, max: 10, percent: 100
      } };    } else if (u.indexOf("/api/review/submit") >= 0) {
      try {
        const b = JSON.parse(opts.body);
        Object.assign(lastReview, (b && b.verdicts) || {});
      } catch (e) {}
      data = { ok: true, graded: true, submitted: true };   // no answer in the response
    } else if (u.indexOf("/api/review/correction") >= 0) {
      /* FAKE key (uniform truths) — the real answers.json never enters git */
      const ids = ["IR-401", "IR-402", "IR-403", "IR-404", "IR-405", "IR-406"];
      const per = ids.map(id => {
        const you = lastReview[id] || "";
        const ok = you === "accept";
        return { id, you, truth: "accept", ok, pts: ok ? 2 : 0,
                 why: { en: "FAKE ANALYSIS — smoke stub.", fr: "ANALYSE FACTICE — stub smoke." } };
      });
      const total = per.reduce((s, p) => s + p.pts, 0);
      data = { ok: true, graded: true, result: { per, total, max: 12, percent: Math.round(100 * total / 12) } };
    } else if (u.indexOf("/api/ignore/submit") >= 0) {
      try {
        const b = JSON.parse(opts.body);
        Object.assign(lastIgnore, (b && b.verdicts) || {});
      } catch (e) {}
      data = { ok: true, graded: true, submitted: true };   // no answer in the response
    } else if (u.indexOf("/api/ignore/correction") >= 0) {
      /* FAKE key (uniform truths) — the real answers.json never enters git */
      const ids = ["IGN-301", "IGN-302", "IGN-303", "IGN-304", "IGN-305", "IGN-306"];
      const per = ids.map(id => {
        const you = lastIgnore[id] || "";
        const ok = you === "fp";
        return { id, you, truth: "fp", ok, pts: ok ? 2 : 0,
                 why: { en: "FAKE REQUEST — smoke stub.", fr: "DEMANDE FACTICE — stub smoke." } };
      });
      const total = per.reduce((s, p) => s + p.pts, 0);
      data = { ok: true, graded: true, result: { per, total, max: 12, percent: Math.round(100 * total / 12) } };
    } else if (u.indexOf("/api/fix/submit") >= 0) {
      try {
        const b = JSON.parse(opts.body);
        Object.assign(lastFix, (b && b.verdicts) || {});
      } catch (e) {}
      data = { ok: true, graded: true, submitted: true };   // no answer in the response
    } else if (u.indexOf("/api/fix/correction") >= 0) {
      /* FAKE key (uniform truths) — the real answers.json never enters git */
      const ids = ["FIX-501", "FIX-502", "FIX-503", "FIX-504", "FIX-505"];
      const per = ids.map(id => {
        const you = lastFix[id] || "";
        const ok = you === "b";
        const whyNot = { en: "FAKE TRAP — smoke stub.", fr: "PIÈGE FACTICE — stub smoke." };
        return { id, you, truth: "b", ok, pts: ok ? 2 : 0,
                 why: { en: "FAKE FIX — smoke stub.", fr: "CORRECTIF FACTICE — stub smoke." },
                 whyNot: { a: whyNot, c: whyNot, d: whyNot } };
      });
      const total = per.reduce((s, p) => s + p.pts, 0);
      data = { ok: true, graded: true, result: { per, total, max: 10, percent: Math.round(100 * total / 10) } };
    }
    return makeResponse(data);
  };
  global.fetch = stubFetch;

  /* load modules IN BROWSER ORDER */
  shimWindow.SPRINT_MATH = require("../public/math.js");
  shimWindow.SPRINT_CODE = require("../public/codelang.js");
  shimWindow.SPRINT_I18N = require("../public/i18n.js");
  shimWindow.SPRINT_GRADE = require("../public/grade.js");
  shimWindow.SPRINT_CONTENT = require("../public/content.js");
  shimWindow.SPRINT_CAROUSEL = require("../public/carousel.js");
  shimWindow.SPRINT_DATAPATH = require("../public/datapath.js");
  return shimWindow;
}

const appSrc = path.join(__dirname, "..", "public", "app.js");
const sceneSrc = path.join(__dirname, "..", "public", "act0scene.js");
const act1Src = path.join(__dirname, "..", "public", "act1.js");

let booted = false, apiStubState = {};

function makeResponse(data) {
  return { status: 200, ok: true, json: async () => data };
}

function stubFetch(url, opts) { return makeResponse({ ok: true }); }

function fireDCL() {
  GLOBALS.document.dispatchEvent("DOMContentLoaded", {});
}

/* wait one macrotask (async submit chains) */
const tick = () => new Promise(r => setTimeout(r, 30));
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

/* ------------------------------------------------------------------ */
/* Suites                                                              */
/* ------------------------------------------------------------------ */



module.exports = { GLOBALS, boot, fireDCL, tick, sleep, killTimers };

if (typeof module !== "undefined" && module.exports) { module.exports.GLOBALS = GLOBALS; }
if (typeof module !== "undefined" && module.exports) { module.exports.body = body; }

function killTimers() { NODE_TIMERS.forEach(id => { try { clearTimeout(id); } catch (e) {} try { clearInterval(id); } catch (e) {} }); NODE_TIMERS.clear(); }
if (typeof module !== "undefined" && module.exports) { module.exports.GLOBALS = GLOBALS; }
if (typeof module !== "undefined" && module.exports) { module.exports.body = body; }
module.exports.killTimers = killTimers;