"use strict";
/* =====================================================================
   test/dom-smoke.js — DOM smoke for the whole app, against the REAL
   public/index.html + public/*.js (browser order). The shim lives in
   test/dom-shim.js. Focus: LAB 01 (Étape 0) boot, the three beats,
   the write animation, the chain, replay and language switch.
   Run by `node --test test/` (node ≥ 18).
   ===================================================================== */

const test = require("node:test");
const assert = require("node:assert");
const path = require("node:path");
const { GLOBALS, boot, fireDCL, tick, sleep, killTimers } = require("./dom-shim.js");

const $ = (id) => GLOBALS.document.getElementById(id);
const q = (sel) => GLOBALS.document.querySelector(sel);
const text = (el) => (el && el.textContent ? el.textContent : "").replace(/\s+/g, " ").trim();

let booted = false;
function bootAll() {
  if (booted) return;
  boot();
  require(path.join(__dirname, "..", "public", "app.js"));
  require(path.join(__dirname, "..", "public", "act0scene.js"));
  require(path.join(__dirname, "..", "public", "act0.js"));
  require(path.join(__dirname, "..", "public", "act1.js"));
  require(path.join(__dirname, "..", "public", "act2.js"));
  require(path.join(__dirname, "..", "public", "act3.js"));
  fireDCL();
  booted = true;
}

test("smoke — the app boots and mounts LAB 01 with one memory band", () => {
  bootAll();
  const scene = $("a0-scene");
  assert.ok(scene, "scene container exists");
  assert.ok($("a0-lab"), "lab root exists");
  assert.strictEqual(document.querySelector(".hero"), null, "no centered hero above the labs");
  assert.strictEqual($("btn-plat"), null, "no facilitator platform button");
  assert.strictEqual($("unlock-modal"), null, "no password modal");
  assert.ok($("name-modal"), "identity modal exists");
  assert.ok(($("a0") || {}).className.indexOf("lab-mode") >= 0, "Act 0 is full-bleed");
  assert.strictEqual(scene.querySelectorAll(".lab-step").length, 3, "three beats in the top bar");
  assert.strictEqual(scene.querySelectorAll(".lab-opt").length, 3, "three count options");
  assert.ok(scene.querySelector(".mem-band"), "memory band rendered");
  assert.ok(scene.querySelector(".mem-buffer"), "buffer segment rendered");
  assert.strictEqual(text(q("[data-size='buffer']")), "?", "buffer size hidden before the answer");
  assert.ok(scene.querySelector(".lab-row-token") === null, "the row appears only in beat 2");
  const act1 = $("a1-lab");
  assert.ok(act1, "Act 1 lab mounts");
  assert.strictEqual(act1.querySelectorAll(".trow").length, 5, "five Snyk-style alerts");
  assert.ok(($("a1") || {}).className.indexOf("lab-mode") >= 0, "Act 1 is full-bleed");
  assert.strictEqual(act1.querySelectorAll(".tsevbox").length, 5, "five severity squares");
  assert.strictEqual(act1.querySelectorAll(".tsum").length, 5, "five flow summaries");
});

test("smoke — Act 1: accordion, side arrows, submit and the server debrief", async () => {
  const S = window.ACT1._test;
  assert.strictEqual(S.state().order.length, 5, "arrival order initialised");

  /* open the first alert: the Snyk-style card reveals its inputs */
  S.open("AL-1082");
  const openRow = q(".trow.open");
  assert.ok(openRow, "AL-1082 expanded");
  assert.strictEqual(openRow.getAttribute("data-id"), "AL-1082");
  assert.strictEqual(S.state().openId, "AL-1082");
  assert.ok(q(".tsevbox.critical"), "severity letter square");
  assert.strictEqual(text(q(".tsevbox")), "C", "the square carries the letter only");
  assert.strictEqual(text(q("b.sv")), "Critical", "the severity tile carries the word only");
  assert.ok(text(q(".tsub")).indexOf("SNYK CODE") >= 0, "Snyk-style subtitle");
  assert.ok(q(".tcwe") && text(q(".tcwe")) === "CWE-190", "CWE-190 in the subtitle");
  assert.ok(text(openRow).indexOf("flows into") >= 0, "data-flow summary rendered");
  assert.ok(text(openRow).indexOf("918") < 0, "the priority score is NOT shown while ranking");
  assert.ok(q(".astep"), "data flow steps");
  assert.ok(text(openRow).indexOf("SOURCE") >= 0 && text(openRow).indexOf("SINK") >= 0, "source/sink tags");
  assert.ok(text(q(".aflow-head")).indexOf("4 steps in 1 file") >= 0, "flow header counts steps and files");
  assert.ok(q(".tsnip") && q(".cln"), "code panel with line numbers");
  assert.ok(q(".cl.hot"), "the flagged line is highlighted");
  assert.ok(q(".tok-f") && q(".tok-m"), "syntax coloured code");
  assert.ok(text(openRow).indexOf("61 %") >= 0, "EPSS displayed");
  const infos = Array.prototype.slice.call(document.querySelectorAll(".info-i"));
  assert.ok(infos.length >= 2, "info icons (CWE + EPSS)");
  assert.ok(infos.some(x => (x.getAttribute("data-tip") || "").indexOf("CWE-190") >= 0), "ⓘ explains CWE-190");
  assert.ok(infos.some(x => (x.getAttribute("data-tip") || "").indexOf("EPSS") >= 0), "ⓘ explains EPSS");
  assert.ok(text(openRow).indexOf("percentile") >= 0 && text(openRow).indexOf("0.998") >= 0, "EPSS percentile shown");
  assert.ok(q(".timpact") && text(openRow).indexOf("code execution") >= 0, "impact band rendered");
  assert.ok(text(openRow).indexOf("Guard before malloc") >= 0, "fix line rendered");

  /* read the remaining tickets */
  ["AL-2101", "AL-1042", "AL-1063", "AL-1055"].forEach(id => S.open(id));
  assert.strictEqual(Object.keys(S.state().opened).length, 5, "all five alerts read");
  assert.ok(text($("a1-stage")).indexOf("SIZE_MAX / sizeof") >= 0, "the guard alert reads as CWE-190 too");

  /* the side arrows reorder: move the last arrival to the top (dir -1 = up) */
  S.move("AL-1055", -1); S.move("AL-1055", -1); S.move("AL-1055", -1); S.move("AL-1055", -1);
  assert.strictEqual(S.state().order[0], "AL-1055", "arrows moved the alert to position 1");
  S.move("AL-1055", +1);
  assert.strictEqual(S.state().order[1], "AL-1055", "and one step back down");

  /* a one-line reason for the position (kept aside while reading) */
  S.open("AL-1082");
  const ta = q(".tjustif");
  assert.ok(ta, "justification field in the opened alert");
  ta.value = "exploited in the wild — fix first";
  ta.dispatch("input", {});

  /* submit → server debrief (stubbed answers.json) */
  await S.submit();
  assert.ok(S.state().submitted, "submitted");
  const recap = text($("a1-stage"));
  assert.ok(recap.indexOf("Your order") >= 0 || recap.indexOf("Ton ordre") >= 0, "the participant's own order panel");
  assert.ok(recap.indexOf("exploited in the wild — fix first") >= 0, "the participant's own reason is the debrief content");
  assert.ok(recap.indexOf("Verify, then close") < 0, "the platform's why stays behind the correction");
  assert.ok(recap.indexOf("918") < 0, "no priority score in the debrief");
  assert.ok(recap.indexOf("exact") < 0 && recap.indexOf("pile") < 0 && recap.indexOf("loin") < 0, "no per-place correctness chip before the correction");
  assert.ok(text($("a1-rail")).indexOf("/10") < 0, "no score in the debrief rail");
  assert.ok(text($("a1-top")).indexOf("SUBMITTED") >= 0 || text($("a1-top")).indexOf("SOUMIS") >= 0, "the top bar says submitted, not scored");

  /* retry resets the board (still allowed before the correction) */
  assert.ok($("a1-rail").querySelector("[data-retry]"), "reprioritise available before the correction");
  $("a1-rail").querySelector("[data-retry]").dispatch("click", {});
  assert.strictEqual(S.state().submitted, false, "replay resets the submission");
  assert.strictEqual($("a1-lab").querySelectorAll(".trow").length, 5, "five alerts back");

  /* play again → the correction explains each place and locks the ranking */
  ["AL-1082", "AL-1042", "AL-2101", "AL-1063", "AL-1055"].forEach(id => S.open(id));
  await S.submit();
  const corrBtn = $("a1-rail").querySelector("[data-correction]");
  assert.ok(corrBtn, "correction CTA in the debrief");
  corrBtn.dispatch("click", {});
  await tick();                              // the correction is fetched from the server
  assert.strictEqual(S.state().view, "correction", "correction view open");
  assert.strictEqual(S.state().locked, true, "opening the correction locks the ranking");
  const corr = text($("a1-stage"));
  assert.ok(corr.indexOf("why this order") >= 0 || corr.indexOf("pourquoi cet ordre") >= 0, "correction heading");
  assert.ok(corr.indexOf("you had ranked it #") >= 0, "the participant's own rank recalled under each place");
  assert.ok(corr.indexOf("Verify, then close") >= 0, "per-place rationale shown");
  assert.ok(corr.indexOf("918") >= 0, "priority scores revealed in the correction");
  assert.ok(corr.indexOf("exact") >= 0 || corr.indexOf("pile") >= 0, "score chips live in the correction");
  assert.ok(text($("a1-rail")).indexOf("10/10") >= 0, "the score appears only with the correction");
  assert.strictEqual($("a1-rail").querySelector("[data-retry]"), null, "no reprioritise once the correction is open");

  /* back to the debrief — still locked */
  $("a1-rail").querySelector("[data-debrief]").dispatch("click", {});
  assert.strictEqual(S.state().view, "debrief", "back to the debrief");
  assert.strictEqual($("a1-rail").querySelector("[data-retry]"), null, "still locked in the debrief");
  assert.ok(text($("a1-stage")).indexOf("Your order") >= 0 || text($("a1-stage")).indexOf("Ton ordre") >= 0, "the debrief shows your rows again");
});

test("smoke — Act 1 practice: the correction button explains itself instead of hiding", async () => {
  const S = window.ACT1._test;
  S.reset();
  ["AL-1082", "AL-1042", "AL-2101", "AL-1063", "AL-1055"].forEach(id => S.open(id));
  const realApi = window.APP.api;
  window.APP.api = (u, o) => (String(u).indexOf("/api/triage/") >= 0
    ? Promise.resolve({ status: 200, data: { ok: true, graded: false, practice: true, submitted: true } })
    : realApi(u, o));
  await S.submit();
  window.APP.api = realApi;
  assert.ok(S.state().practice, "practice flag stored");
  const btn = $("a1-rail").querySelector("[data-correction]");
  assert.ok(btn, "the correction button stays visible in practice");
  btn.dispatch("click", {});
  assert.notStrictEqual(S.state().view, "correction", "no correction view without a key");
  assert.ok(text($("a1-rail")).indexOf("answers.json") >= 0, "the button explains: load the key");
  assert.ok($("a1-rail").querySelector("[data-retry]"), "reprioritise still available in practice");
});

test("smoke — Act 1: a failed correction says why (stale API / offline)", async () => {
  const S = window.ACT1._test;
  S.reset();
  ["AL-1082", "AL-1042", "AL-2101", "AL-1063", "AL-1055"].forEach(id => S.open(id));
  const realApi = window.APP.api;
  window.APP.api = (u, o) => (String(u).indexOf("/api/triage/submit") >= 0
    ? Promise.resolve({ status: 200, data: { ok: true, graded: true, submitted: true } })
    : Promise.resolve({ status: 404, data: { ok: false, messageKey: "err.unknownRoute" } }));   // old server, new UI
  await S.submit();
  await S.correction();
  window.APP.api = realApi;
  assert.strictEqual(S.state().view, "debrief", "no correction without a payload");
  assert.strictEqual(S.state().locked, false, "a failed correction does not lock the ranking");
  const say = text($("toast"));
  assert.ok(say.indexOf("restart") >= 0 || say.indexOf("redémarre") >= 0, "the failure explains: restart the server");
});

const A2_IDS = ["TCK-201", "TCK-202", "TCK-203", "TCK-204", "TCK-205", "TCK-206"];

test("smoke — Act 2: six dev tickets, two buttons and one line of proof", async () => {
  const S = window.ACT2._test;
  const lab = $("a2-lab");
  assert.ok(lab, "Act 2 lab mounts");
  assert.ok(($("a2") || {}).className.indexOf("lab-mode") >= 0, "Act 2 is full-bleed");
  assert.strictEqual(lab.querySelectorAll(".trow").length, 6, "six dev tickets");
  assert.ok(text($("a2-top")).indexOf("FP or TP") >= 0, "act title in the top bar");

  S.open("TCK-201");
  const row = lab.querySelector(".trow.open");
  assert.ok(row, "TCK-201 expanded");
  assert.strictEqual(row.getAttribute("data-id"), "TCK-201");
  assert.ok(text(row).indexOf("TCK-201") >= 0, "the ticket key is on the card");
  assert.ok(text(row).indexOf("OPEN") >= 0 || text(row).indexOf("OUVERT") >= 0, "dev-ticket header");
  assert.ok(text(row).indexOf("SNYK CODE") >= 0, "cut from a Snyk issue");
  assert.ok(row.querySelector(".tsnip") && row.querySelector(".cl.hot"), "numbered code, flagged line");
  assert.ok(row.querySelector(".tok-f") && row.querySelector(".tok-m"), "syntax coloured code");
  assert.ok(text(row).indexOf("7.5") >= 0, "the Snyk tiles (CVSS)");
  const btns = row.querySelectorAll(".vbtn");
  assert.strictEqual(btns.length, 2, "exactly two verdict buttons");
  assert.ok(text(btns[0]).indexOf("False positive") >= 0 || text(btns[0]).indexOf("Faux positif") >= 0, "the FP button");
  assert.ok(text(btns[1]).indexOf("True positive") >= 0 || text(btns[1]).indexOf("Vrai positif") >= 0, "the TP button");
  assert.ok(row.querySelector(".tjustif"), "one line of proof");
  assert.ok(text(row).indexOf("FAKE KEY") < 0 && text(row).indexOf("CLÉ FACTICE") < 0, "no answer inside the ticket");

  /* the real gesture: click a button, type the proof */
  btns[1].dispatch("click", {});
  const row2 = $("a2-lab").querySelector(".trow.open");
  assert.strictEqual(S.state().verdicts["TCK-201"], "tp", "one click = the verdict is stored");
  assert.ok(row2.querySelectorAll(".vbtn")[1].getAttribute("aria-pressed") === "true", "the chosen button is marked");
  const p2 = row2.querySelector(".tjustif");
  p2.value = "line 97 only logs — line 98 writes anyway";
  p2.dispatch("input", {});

  /* gates: a verdict AND a proof on every ticket */
  await S.submit();
  assert.strictEqual(S.state().submitted, false, "not all tickets judged yet");
  assert.ok(text($("a2-rail").querySelector(".creason")).indexOf("verdict") >= 0, "the rail says what is missing");
  A2_IDS.forEach(id => S.judge(id, id === "TCK-204" ? "fp" : "tp"));
  A2_IDS.forEach(id => { if (id !== "TCK-201") S.proof(id, "preuve " + id); });
  S.proof("TCK-202", "");
  await S.submit();
  assert.strictEqual(S.state().submitted, false, "a missing proof blocks the submission");
  assert.ok(text($("a2-rail").querySelector(".creason")).indexOf("proof") >= 0
    || text($("a2-rail").querySelector(".creason")).indexOf("preuve") >= 0, "the rail says the proof is missing");
  S.proof("TCK-202", "the guard on 72-73 refuses every wrapping pair");

  /* submit → debrief = YOUR verdicts and YOUR proofs, zero answer */
  await S.submit();
  assert.ok(S.state().submitted, "submitted");
  const recap = text($("a2-stage"));
  assert.ok(recap.indexOf("Your verdicts") >= 0 || recap.indexOf("Tes verdicts") >= 0, "the participant's own panel");
  assert.ok(recap.indexOf("line 97 only logs") >= 0, "the participant's own proof is the debrief content");
  assert.ok(recap.indexOf("FAKE KEY") < 0 && recap.indexOf("CLÉ FACTICE") < 0, "the truth stays behind the correction");
  assert.ok(recap.indexOf("right") < 0 && recap.indexOf("wrong") < 0 && recap.indexOf("juste") < 0 && recap.indexOf("faux") < 0,
    "no correctness chip before the correction");
  assert.ok(text($("a2-rail")).indexOf("/12") < 0, "no score in the debrief rail");
  assert.ok(text($("a2-top")).indexOf("SUBMITTED") >= 0 || text($("a2-top")).indexOf("SOUMIS") >= 0, "the top bar says submitted, not scored");

  /* retry stays available before the correction */
  assert.ok($("a2-rail").querySelector("[data-retry]"), "re-judge available before the correction");

  /* the correction is a fetch — it reveals the truth AND locks the verdicts */
  const corrBtn = $("a2-rail").querySelector("[data-correction]");
  assert.ok(corrBtn, "correction CTA in the debrief");
  corrBtn.dispatch("click", {});
  await tick();                              // the correction is fetched from the server
  assert.strictEqual(S.state().view, "correction", "correction view open");
  assert.strictEqual(S.state().locked, true, "opening the correction locks the verdicts");
  const corr = text($("a2-stage"));
  assert.ok(corr.indexOf("FAKE KEY") >= 0 || corr.indexOf("CLÉ FACTICE") >= 0, "the proof that decides is revealed");
  assert.ok(corr.indexOf("True positive") >= 0 || corr.indexOf("Vrai positif") >= 0, "the real verdict is shown");
  assert.ok(text($("a2-rail")).indexOf("10/12") >= 0, "the score appears only with the correction");
  assert.strictEqual($("a2-rail").querySelector("[data-retry]"), null, "no re-judge once the correction is open");

  /* back to the debrief — your rows again, still locked */
  $("a2-rail").querySelector("[data-debrief]").dispatch("click", {});
  assert.strictEqual(S.state().view, "debrief", "back to the debrief");
  assert.strictEqual($("a2-rail").querySelector("[data-retry]"), null, "still locked in the debrief");
  assert.ok(text($("a2-stage")).indexOf("line 97 only logs") >= 0, "the debrief shows your proofs again");

  /* language switch keeps every verdict and proof */
  $("btn-lang").dispatch("click", {});
  assert.strictEqual(S.state().verdicts["TCK-201"], "tp", "verdict kept across the language switch");
  assert.strictEqual(S.state().proofs["TCK-201"], "line 97 only logs — line 98 writes anyway", "proof kept too");
  $("btn-lang").dispatch("click", {});
});

test("smoke — Act 2 practice: the correction button explains itself instead of hiding", async () => {
  const S = window.ACT2._test;
  S.reset();
  A2_IDS.forEach(id => { S.judge(id, "tp"); S.proof(id, "preuve " + id); });
  const realApi = window.APP.api;
  window.APP.api = (u, o) => (String(u).indexOf("/api/validity/") >= 0
    ? Promise.resolve({ status: 200, data: { ok: true, graded: false, practice: true, submitted: true } })
    : realApi(u, o));
  await S.submit();
  window.APP.api = realApi;
  assert.ok(S.state().practice, "practice flag stored");
  const btn = $("a2-rail").querySelector("[data-correction]");
  assert.ok(btn, "the correction button stays visible in practice");
  btn.dispatch("click", {});
  await tick();
  assert.strictEqual(S.state().view, "debrief", "no correction without a key");
  const say = text($("a2-rail").querySelector(".creason"));
  assert.ok(say.indexOf("answers.json") >= 0, "the button explains: no answer key on this instance");
});

test("smoke — Act 2: a failed correction says why (stale API / offline)", async () => {
  const S = window.ACT2._test;
  S.reset();
  A2_IDS.forEach(id => { S.judge(id, "tp"); S.proof(id, "preuve " + id); });
  const realApi = window.APP.api;
  window.APP.api = (u, o) => (String(u).indexOf("/api/validity/submit") >= 0
    ? Promise.resolve({ status: 200, data: { ok: true, graded: true, submitted: true } })
    : Promise.resolve({ status: 404, data: { ok: false, messageKey: "err.unknownRoute" } }));   // old server, new UI
  await S.submit();
  await S.correction();
  window.APP.api = realApi;
  assert.strictEqual(S.state().view, "debrief", "no correction without a payload");
  assert.strictEqual(S.state().locked, false, "a failed correction does not lock the verdicts");
  const say = text($("toast"));
  assert.ok(say.indexOf("restart") >= 0 || say.indexOf("redémarre") >= 0, "the failure explains: restart the server");
});

const A3_IDS = ["IGN-301", "IGN-302", "IGN-303", "IGN-304", "IGN-305", "IGN-306"];
const LONG = (tag) => tag + " — the guard on lines 88-90 refuses every wrapping pair before the multiply, so the scanner's claim cannot happen; we close as false positive with an intent comment.";

test("smoke — Act 3: the dev's ignore request IS the ticket", async () => {
  const S = window.ACT3._test;
  const lab = $("a3-lab");
  assert.ok(lab, "Act 3 lab mounts");
  assert.strictEqual(lab.querySelectorAll(".trow").length, 6, "six Snyk issues");

  S.open("IGN-301");
  let row = lab.querySelector(".trow.open");
  assert.ok(row, "IGN-301 expanded");

  /* the dev's request card is the centerpiece: at the TOP of the ticket */
  const card = row.querySelector(".ign-card");
  assert.ok(card, "the ignore-request card is on the ticket");
  const body = row.querySelector(".tbody");
  assert.ok(body.childNodes[0].className.indexOf("ign-card") >= 0, "the request card comes FIRST — above the Snyk issue");
  const cardTxt = text(card).toLowerCase();
  assert.ok(cardTxt.indexOf("ignore request") >= 0 || cardTxt.indexOf("demande d'ignore") >= 0, "the card announces YOUR request");
  assert.ok(text(row.querySelector(".ign-ref")).toLowerCase().indexOf("issue") >= 0, "the alert is demoted to a reference");
  const ta = card.querySelector(".ign-desc");
  assert.ok(ta, "a real description field");
  assert.strictEqual(ta.getAttribute("rows"), "6", "a big field, not a one-liner");
  assert.strictEqual(ta.getAttribute("maxlength"), "600", "up to 600 characters");
  assert.ok(row.querySelector(".tsnip") && row.querySelector(".cl.hot"), "the Snyk code is still there, below");

  /* the guide and the placeholder follow the verdict */
  let help = text(card.querySelector(".ign-help"));
  assert.ok(help.indexOf("Qualify first") >= 0 || help.indexOf("Qualifie d'abord") >= 0, "generic guide before the verdict");
  card.querySelectorAll(".vbtn")[1].dispatch("click", {});
  row = $("a3-lab").querySelector(".trow.open");
  help = text(row.querySelector(".ign-help"));
  assert.ok(help.indexOf("CONTRACT") >= 0 || help.indexOf("CONTRAT") >= 0, "TP → the acceptance-contract guide");
  let ph = row.querySelector(".ign-desc").getAttribute("placeholder") || "";
  assert.ok(ph.indexOf("accept the risk") >= 0 || ph.indexOf("accepte le risque") >= 0, "TP → the placeholder asks for control/owner/expiry");
  row.querySelectorAll(".vbtn")[0].dispatch("click", {});
  row = $("a3-lab").querySelector(".trow.open");
  help = text(row.querySelector(".ign-help"));
  assert.ok(help.indexOf("PROOF") >= 0 || help.indexOf("PREUVE") >= 0, "FP → the code-proof guide");
  ph = row.querySelector(".ign-desc").getAttribute("placeholder") || "";
  assert.ok(ph.indexOf("line of code") >= 0 || ph.indexOf("ligne de code") >= 0, "FP → the placeholder asks for the code line");
  assert.strictEqual(S.state().verdicts["IGN-301"], "fp", "the last click wins");

  /* the counter follows the typing live */
  const ta2 = row.querySelector(".ign-desc");
  ta2.value = "short";
  ta2.dispatch("input", {});
  assert.ok(text(row.querySelector(".ign-count")).indexOf("/600") >= 0, "live character counter");
  assert.ok(row.querySelector(".ign-count").className.indexOf("short") >= 0, "marked red while under the minimum");

  /* gates: a verdict, and a REAL description (2-3 sentences) everywhere */
  await S.submit();
  assert.strictEqual(S.state().submitted, false, "not all issues qualified");
  assert.ok(text($("a3-rail").querySelector(".creason")).length > 0, "the rail says what is missing");
  A3_IDS.forEach(id => S.judge(id, id === "IGN-302" ? "tp" : "fp"));
  A3_IDS.forEach(id => S.proof(id, LONG(id)));
  S.proof("IGN-303", "too thin");
  await S.submit();
  assert.strictEqual(S.state().submitted, false, "a thin description blocks the filing");
  const say = text($("a3-rail").querySelector(".creason"));
  assert.ok(say.indexOf("2-3") >= 0, "the rail demands a real description");
  S.proof("IGN-303", LONG("IGN-303"));

  /* file → debrief = the six requests AS FILED, zero answer */
  await S.submit();
  assert.ok(S.state().submitted, "six explicit requests filed");
  const recap = text($("a3-stage"));
  assert.ok(recap.indexOf("your six ignore requests") >= 0 || recap.indexOf("tes six demandes") >= 0, "the requests panel");
  assert.strictEqual($("a3-stage").querySelectorAll(".ign-doc").length, 6, "six request documents, full width");
  assert.ok(recap.indexOf("the guard on lines 88-90") >= 0, "the dev's description IS the debrief content");
  assert.ok(recap.indexOf("FAKE REQUEST") < 0 && recap.indexOf("DEMANDE FACTICE") < 0, "the model request stays behind the correction");
  assert.ok(text($("a3-rail")).indexOf("/12") < 0, "no score in the debrief rail");
  assert.ok(text($("a3-top")).indexOf("FILED") >= 0 || text($("a3-top")).indexOf("DÉPOSÉES") >= 0, "the top bar says filed, not scored");

  /* the correction = THE request that holds — once, then locked */
  $("a3-rail").querySelector("[data-correction]").dispatch("click", {});
  await tick();
  assert.strictEqual(S.state().view, "correction", "correction view open");
  assert.strictEqual(S.state().locked, true, "opening the correction locks the requests");
  assert.ok($("a3-stage").querySelector(".ign-doc.model"), "the request that holds is shown as a document");
  const corr = text($("a3-stage"));
  assert.ok(corr.indexOf("the request that holds") >= 0 || corr.indexOf("la demande qui tient") >= 0, "labelled as the model");
  assert.ok(corr.indexOf("FAKE REQUEST") >= 0 || corr.indexOf("DEMANDE FACTICE") >= 0, "the model request is revealed");
  assert.ok(text($("a3-rail")).indexOf("10/12") >= 0, "the score appears only with the correction");
  assert.strictEqual($("a3-rail").querySelector("[data-retry]"), null, "no rewrite once the correction is open");

  $("a3-rail").querySelector("[data-debrief]").dispatch("click", {});
  assert.strictEqual(S.state().view, "debrief", "back to the debrief");
  assert.ok(text($("a3-stage")).indexOf("the guard on lines 88-90") >= 0, "your requests again");
});

test("smoke — Act 3 practice and failed correction: the button explains instead of dying", async () => {
  const S = window.ACT3._test;
  S.reset();
  A3_IDS.forEach(id => { S.judge(id, "fp"); S.proof(id, LONG(id)); });
  const realApi = window.APP.api;
  window.APP.api = (u, o) => (String(u).indexOf("/api/ignore/") >= 0
    ? Promise.resolve({ status: 200, data: { ok: true, graded: false, practice: true, submitted: true } })
    : realApi(u, o));
  await S.submit();
  window.APP.api = realApi;
  assert.ok(S.state().practice, "practice flag stored");
  const btn = $("a3-rail").querySelector("[data-correction]");
  btn.dispatch("click", {});
  await tick();
  assert.strictEqual(S.state().view, "debrief", "no correction without a key");
  assert.ok(text($("a3-rail").querySelector(".creason")).indexOf("answers.json") >= 0, "the button explains: no answer key");

  /* stale API (old server, new UI): the failure is announced, nothing gets locked */
  S.reset();
  A3_IDS.forEach(id => { S.judge(id, "fp"); S.proof(id, LONG(id)); });
  window.APP.api = (u, o) => (String(u).indexOf("/api/ignore/submit") >= 0
    ? Promise.resolve({ status: 200, data: { ok: true, graded: true, submitted: true } })
    : Promise.resolve({ status: 404, data: { ok: false, messageKey: "err.unknownRoute" } }));
  await S.submit();
  await S.correction();
  window.APP.api = realApi;
  assert.strictEqual(S.state().view, "debrief", "no correction without a payload");
  assert.strictEqual(S.state().locked, false, "a failed correction does not lock the requests");
  const toastTxt = text($("toast"));
  assert.ok(toastTxt.indexOf("restart") >= 0 || toastTxt.indexOf("redémarre") >= 0, "the failure explains: restart the server");
});

test("smoke — beat 1: a wrong answer retries, the wrapped 32,704 reveals the buffer", () => {
  const S = window.ACT0SCENE._test;
  S.answer1("exact");
  assert.strictEqual(S.state().a1ok, false, "wrong answer does not unlock");
  assert.strictEqual($("a0-lab").querySelectorAll(".lab-opt").length, 3, "the three options stay");
  assert.ok(text($("lab-rail")).indexOf("Not yet") >= 0, "wrong feedback shown");
  assert.strictEqual(text(q("[data-size='buffer']")), "?", "buffer still unknown");

  S.answer1("wrapped");
  assert.strictEqual(S.state().a1ok, true, "wrapped answer unlocks the buffer");
  assert.strictEqual(text(q("[data-size='buffer']")), "32 704 o", "buffer size is 32,704 bytes");
  const next = $("lab-rail").querySelector("[data-next]");
  assert.ok(next, "continue CTA rendered");
  next.dispatch("click", {});
  assert.strictEqual(S.state().step, 1, "moved to the wall");
});

test("smoke — beat 2: the 100,000-byte row spills 67,296 bytes into the neighbour", async () => {
  const S = window.ACT0SCENE._test;
  const row = q(".lab-row-token");
  assert.ok(row, "the draggable row is on stage");
  assert.strictEqual(row.getAttribute("draggable"), "true", "the row is draggable");
  const write = q("[data-write]");
  assert.ok(write, "the accessible write button exists");
  assert.ok(q("[data-drop]"), "the buffer is a drop zone");

  write.dispatch("click", {});
  assert.strictEqual(S.state().writing, true, "write started");
  assert.strictEqual(q(".lab-stage").querySelectorAll(".mem-cell.bad").length, 16, "all neighbour cells turn red");

  await sleep(1350);                       // DUR = 1200 ms + margin
  assert.strictEqual(S.state().written, true, "write finished");
  assert.ok(q(".lab-stats"), "buffer/neighbour stats shown");
  assert.ok(/67[, ]296/.test(text(q(".lab-stats"))), "67,296 bytes land in the neighbour");
  const next = q("[data-next]");
  assert.ok(next, "see-the-chain CTA rendered");
  next.dispatch("click", {});
  assert.strictEqual(S.state().step, 2, "moved to the chain");
});

test("smoke — beat 3: the loop follows count, not the allocated size; replay resets", () => {
  const S = window.ACT0SCENE._test;
  assert.ok(q(".lab-chain"), "the chain is drawn");
  assert.ok(q(".lab-chain-item.pending"), "the written chip is still unknown");

  S.answer3("alloc");
  assert.strictEqual(S.state().a3ok, false, "the allocated size is not the loop bound");
  assert.ok(text($("lab-rail")).indexOf("No.") >= 0, "wrong feedback shown");

  S.answer3("rows");
  assert.strictEqual(S.state().a3ok, true, "count is the loop bound");
  assert.ok(q(".lab-chain-item.bad"), "the written chip is filled");
  assert.ok(q(".lab-chain-gap"), "the exact 2^32 gap is shown");
  assert.ok($("lab-rail").querySelector("[data-replay]"), "replay CTA rendered");

  $("lab-rail").querySelector("[data-replay]").dispatch("click", {});
  assert.strictEqual(S.state().step, 0, "back to the count");
  assert.strictEqual(S.state().a1ok, false, "answers reset");
  assert.strictEqual(S.state().written, false, "write reset");
  assert.strictEqual(text(q("[data-size='buffer']")), "?", "buffer unknown again");
  assert.strictEqual($("a0-lab").querySelectorAll(".lab-opt").length, 3, "three count options again");
});

test("smoke — language switch relabels the lab without losing its state", () => {
  const I = window.SPRINT_I18N;
  const before = I.langIs("fr") ? "fr" : "en";
  $("btn-lang").dispatch("click", {});
  const after = I.langIs("fr") ? "fr" : "en";
  assert.notStrictEqual(after, before, "language toggled");
  assert.ok($("a0-lab"), "lab still mounted");
  assert.strictEqual($("a0-lab").querySelectorAll(".lab-opt").length, 3, "lab state kept");
  assert.ok(
    text($("lab-top")).indexOf(after === "fr" ? "La ligne de trop" : "One row too many") >= 0,
    "lab title translated"
  );
  assert.ok(
    text($("a1-top")).indexOf(after === "fr" ? "Priorisation" : "Prioritise") >= 0,
    "Act 1 relabelled by the same toggle"
  );
  killTimers();                            // stop the app's 20 s poll
});
