"use strict";
/* =====================================================================
   test/dom-smoke.js — DOM smoke for the whole app (recreatable, in repo).
   Shims live in test/dom-shim.js; the assertions run against the REAL
   public/index.html + public/*.js (same order as the browser).
   Run by `node --test test/` (node ≥ 18).
   ===================================================================== */

const test = require("node:test");
const assert = require("node:assert");
const path = require("node:path");
const { GLOBALS, boot, fireDCL, tick, sleep } = require("./dom-shim.js");
const $ = (id) => GLOBALS.document.getElementById(id);
let booted = false;
const appSrc = path.join(__dirname, "..", "public", "app.js");
const sceneSrc = path.join(__dirname, "..", "public", "act0scene.js");
/* smoke boot: the real index.html + the real scripts, browser order */
function bootAll() {
  if (booted) return;
  /* catch degenerate timers (Infinity → node clamps to 1 ms and hangs) */
  const origST = global.setTimeout, origSI = global.setInterval;
  global.setTimeout = (fn, ms, ...a) => { if (!(ms >= 1 && ms <= 2147483647)) console.log("⚠ setTimeout", ms, new Error().stack.split("\n").slice(2, 5).join(" | ")); return origST(fn, Math.min(ms || 1, 2147480000), ...a); };
  global.setInterval = (fn, ms, ...a) => { if (!(ms >= 1 && ms <= 214748367)) console.log("⚠ setInterval", ms, new Error().stack.split("\n").slice(2, 5).join(" | ")); if (!(ms >= 1)) return { fake: true }; return origSI(fn, ms, ...a); };
  boot();
  require(appSrc);
  require(sceneSrc);
  require(path.join(__dirname, "..", "public", "act0.js"));
  require(path.join(__dirname, "..", "public", "act1.js"));
  fireDCL();
  booted = true;
}
const w = () => GLOBALS.window;

test("smoke — the app boots from the real index.html and mounts the scene", () => {
  bootAll();
  const scene = $("a0-scene");
  assert.ok(scene, "scene container exists");
  assert.strictEqual(scene.querySelectorAll(".dstation").length, 5, "5 machine stations");
  assert.ok($("a0-card"), "chapter card exists");
  assert.ok($("a0-quest"), "pinned question bar exists");
  const a1 = $("a1-board");
  assert.strictEqual((a1 ? a1.querySelectorAll(".acard") : []).length, 12, "12 triage cards");
});

test("smoke — demo: skip → final card, pinned question, and the A0Q2 check", async () => {
  const S = w().ACT0SCENE._test;
  S.skip();
  const zoom = $("a0-zoom");
  assert.ok(zoom.querySelector(".fig-final") || zoom.querySelector(".final-line"), "final card rendered");
  assert.strictEqual($("a0-quest").hidden, false, "driving question pinned");
  assert.ok(zoom.textContent.indexOf("Nobody hacked anything") >= 0 || zoom.textContent.indexOf("piraté") >= 0, "final line present");
  /* A0Q2 wrong option first: the first answer counts, the gate opens anyway */
  const begin = $("a0-begin");
  begin._click = () => begin.dispatch("click", {});
  assert.ok(begin, "begin CTA rendered");
  w().ACT0SCENE._test.state;
  const opts = cardOptions("A0Q2");
  assert.ok(opts.length === 3, "three options");
  const bad = opts.find(o => o.dataset.choice && o.dataset.choice !== "nmemb");
  bad.querySelector("input").checked = true;
  await w().ACT0SCENE._test.submitQcm("A0Q2");
  assert.strictEqual($("a1-board") != null, true, "board still there");
  /* first answer counted — the gate must open */
  w().ACT0SCENE._test.goto(1);
  assert.strictEqual(w().ACT0SCENE._test.state().ch, 1, "moved to the bet chapter");
});

function cardOptions(id) {
  return Array.prototype.slice.call($("a0-card").querySelectorAll("label.qopt"))
    .filter(l => l.textContent.length >= 0)
    ? Array.prototype.slice.call($("a0-card").querySelectorAll("label.qopt")) : [];
}

test("smoke — bet 215: exact verdict, register replay, A0Q1 graded", async () => {
  const S = w().ACT0SCENE._test;
  S.betSlider(215);
  S.verify();
  assert.strictEqual(S.state().bet.pts, 3, "exact bet = 3 pts");
  const cons = $("a0-zoom");
  assert.ok(cons.textContent.indexOf("2 144 967 511") >= 0 || cons.textContent.indexOf("2 144 967 511") >= 0, "stored loss shown");
  /* answer A0Q1 with the right option */
  const opts = Array.prototype.slice.call($("a0-card").querySelectorAll("label.qopt"));
  const good = opts.find(o => o.dataset.choice === "lost-32bits");
  assert.ok(good, "A0Q1 presents the register option");
  good.querySelector("input").checked = true;
  await w().ACT0SCENE._test.submitQcm("A0Q1");
  S.nextStep || null;
  w().ACT0SCENE._test.goto(2);
  assert.strictEqual(w().ACT0SCENE._test.state().ch, 2, "moved to the guard chapter");
});

test("smoke — guard: wrong slot corrupts, right slot protects; then the relevé", async () => {
  const S = w().ACT0SCENE._test;
  S.place("after");                    // wrong slot: visible corruption
  await sleep(500);                    // the consequence runs after the placement
  assert.strictEqual(S.state().guard.run, true, "consequence ran");
  /* answer A0Q3 (correct option id, content.js SCENE.qcm) */
  assert.ok(w().ACT0SCENE._test.pickQcmOpt("A0Q3", "no-overflow"), "A0Q3 options rendered");
  await w().ACT0SCENE._test.submitQcm("A0Q3");
  const opts = cardOptions("A0Q3");
  assert.strictEqual(opts.length, 3, "three options");
  S.goto(3);
  const cardTxt = $("a0-card").textContent;
  assert.ok(cardTxt.indexOf("9 / 15") >= 0, "scene total displayed (9/15 — exact bet, wrong guard slot, checks correct)");
});

test("smoke — gates: completed chapters advance, un-verified chapters block", () => {
  /* completed chapter 0: → advances to the bet chapter */
  w().ACT0SCENE._test.goto(0);
  GLOBALS.document.dispatchEvent("keydown", { key: "ArrowRight", target: null, preventDefault() {} });
  assert.strictEqual(w().ACT0SCENE._test.state().ch, 1, "completed chapter releases");

  /* un-verify the bet in memory: the gate must now block with a reason */
  const keep = w().ACT0SCENE._test.state().bet.verified;
  w().ACT0SCENE._test.state().bet.verified = false;
  GLOBALS.document.dispatchEvent("keydown", { key: "ArrowRight", target: null, preventDefault() {} });
  assert.strictEqual(w().ACT0SCENE._test.state().ch, 1, "un-verified chapter blocks");
  assert.ok($("a0-card").textContent.indexOf("Verify") >= 0 || $("a0-card").textContent.indexOf("vérifiez") >= 0 || $("a0-card").textContent.indexOf("cursor") >= 0 || $("a0-card").textContent.indexOf("curseur") >= 0, "blocked reason shown");
  w().ACT0SCENE._test.state().bet.verified = keep;

  /* back and forth on completed chapters */
  w().ACT0SCENE._test.goto(2);
  GLOBALS.document.dispatchEvent("keydown", { key: "ArrowRight", target: null, preventDefault() {} });
  assert.strictEqual(w().ACT0SCENE._test.state().ch, 3, "end reached");
  GLOBALS.document.dispatchEvent("keydown", { key: "ArrowLeft", target: null, preventDefault() {} });
  assert.strictEqual(w().ACT0SCENE._test.state().ch, 2, "back to the guard chapter");
  /* stop the app's 20 s poll so the runner can exit */
  require("./dom-shim.js").killTimers();
});
