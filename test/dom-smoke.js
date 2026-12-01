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
  require(path.join(__dirname, "..", "public", "act4.js"));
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
  assert.strictEqual(scene.querySelectorAll(".lab-opt").length, 3, "the wrap check offers three options");
  assert.ok(scene.querySelector(".odo"), "scene 1: the odometer opens the lab");
  assert.strictEqual(scene.querySelectorAll(".odo-drum").length, 4, "four digit drums");
  assert.ok(scene.querySelector(".wbits"), "scene 2: the 32-bit register is the hero");
  assert.strictEqual(scene.querySelectorAll(".wbit").length, 33, "32 bits + the ghost bit 32");
  assert.ok(scene.querySelector(".wrap-proof"), "scene 3: exact vs kept, with the gap");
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

const A2_IDS = ["IGN-301", "IGN-302", "IGN-303", "IGN-304", "IGN-305", "IGN-306"];
const LONG = (tag) => tag + " — the guard on lines 88-90 refuses every wrapping pair before the multiply, so the scanner's claim cannot happen; we close as false positive with an intent comment.";
const A3_IDS = ["IR-401", "IR-402", "IR-403", "IR-404", "IR-405", "IR-406"];

test("smoke — Act 2: the dev's qualification IS the ticket", async () => {
  const S = window.ACT2._test;
  const lab = $("a2-lab");
  assert.ok(lab, "Act 2 lab mounts");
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
  assert.ok(cardTxt.indexOf("qualification") >= 0, "the card announces YOUR qualification");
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
  row = $("a2-lab").querySelector(".trow.open");
  help = text(row.querySelector(".ign-help"));
  assert.ok(help.indexOf("DECISION") >= 0 || help.indexOf("DÉCISION") >= 0, "TP → the guide asks for the proof AND the decision (fix or accept)");
  let ph = row.querySelector(".ign-desc").getAttribute("placeholder") || "";
  assert.ok(ph.indexOf("accept the risk") >= 0 || ph.indexOf("accepter le risque") >= 0, "TP → accept is offered");
  assert.ok(ph.indexOf("fix") >= 0 || ph.indexOf("corriger") >= 0, "TP → and so is the fix path: nothing is presupposed");
  row.querySelectorAll(".vbtn")[0].dispatch("click", {});
  row = $("a2-lab").querySelector(".trow.open");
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
  assert.ok(text($("a2-rail").querySelector(".creason")).length > 0, "the rail says what is missing");
  A2_IDS.forEach(id => S.judge(id, id === "IGN-302" ? "tp" : "fp"));
  A2_IDS.forEach(id => S.proof(id, LONG(id)));
  S.proof("IGN-303", "too thin");
  await S.submit();
  assert.strictEqual(S.state().submitted, false, "a thin description blocks the filing");
  assert.ok(text($("a2-rail").querySelector(".creason")).indexOf("2-3") >= 0, "the rail demands a real description");
  S.proof("IGN-303", LONG("IGN-303"));

  /* file → debrief = the six requests AS FILED, zero answer */
  await S.submit();
  assert.ok(S.state().submitted, "six explicit requests filed");
  const recap = text($("a2-stage"));
  assert.ok(recap.indexOf("your six qualifications") >= 0 || recap.indexOf("tes six qualifications") >= 0, "the qualifications panel");
  assert.strictEqual($("a2-stage").querySelectorAll(".ign-doc").length, 6, "six request documents, full width");
  assert.ok(recap.indexOf("the guard on lines 88-90") >= 0, "the dev's description IS the debrief content");
  assert.ok(recap.indexOf("FAKE REQUEST") < 0 && recap.indexOf("DEMANDE FACTICE") < 0, "the model request stays behind the correction");
  assert.ok(text($("a2-rail")).indexOf("/12") < 0, "no score in the debrief rail");

  /* the correction = THE request that holds — once, then locked */
  $("a2-rail").querySelector("[data-correction]").dispatch("click", {});
  await tick();
  assert.strictEqual(S.state().view, "correction", "correction view open");
  assert.strictEqual(S.state().locked, true, "opening the correction locks the requests");
  assert.ok($("a2-stage").querySelector(".ign-doc.model"), "the request that holds is shown as a document");
  const corr = text($("a2-stage"));
  assert.ok(corr.indexOf("the qualification that holds") >= 0 || corr.indexOf("la qualification qui tient") >= 0, "labelled as the model");
  assert.ok(corr.indexOf("FAKE REQUEST") >= 0 || corr.indexOf("DEMANDE FACTICE") >= 0, "the model request is revealed");
  assert.ok(text($("a2-rail")).indexOf("10/12") >= 0, "the score appears only with the correction");
  assert.strictEqual($("a2-rail").querySelector("[data-retry]"), null, "no rewrite once the correction is open");
});

test("smoke — Act 3: the lead dev reviews the request — code tabs, request, ACCEPT/REJECT", async () => {
  const S = window.ACT3._test;
  const lab = $("a3-lab");
  assert.ok(lab, "Act 3 lab mounts");
  assert.strictEqual(lab.querySelectorAll(".trow").length, 6, "six teammate requests");
  assert.ok(text($("a3-top")).indexOf("Lead") >= 0 || text($("a3-top")).indexOf("lead") >= 0, "act title in the top bar");

  S.open("IR-401");
  let row = lab.querySelector(".trow.open");
  assert.ok(row, "IR-401 expanded");

  /* layout: big code panel WITH FILE TABS on the left, the dev's request on the right */
  assert.ok(row.querySelector(".rev-grid"), "code | request layout");
  const codePanel = row.querySelector(".rev-code");
  const side = row.querySelector(".rev-side");
  assert.ok(codePanel && side, "code panel and request panel side by side");
  const tabs = codePanel.querySelectorAll(".ftab");
  assert.strictEqual(tabs.length, 2, "two file tabs on this request");
  assert.ok(text(codePanel.querySelector(".acode-head")).indexOf("frames.c") >= 0, "the first file is shown");
  assert.ok(codePanel.querySelector(".cl.hot"), "the flagged line is highlighted");
  assert.ok(codePanel.querySelector(".tsnip.big"), "a LARGE code panel");

  /* the teammate's request: explicit, in evidence */
  const card = side.querySelector(".ign-card");
  assert.ok(card, "the dev's request card");
  const reqTxt = text(side.querySelector(".req-text"));
  assert.ok(reqTxt.indexOf("safe_alloc") >= 0 && reqTxt.indexOf("alloc.c:31") >= 0, "an explicit request that cites its proof");
  assert.ok(text(side).indexOf("Nadia B.") >= 0, "the request names its author");
  assert.ok(text(side).toLowerCase().indexOf("false positive") >= 0 || text(side).toLowerCase().indexOf("faux positif") >= 0,
    "the claim is visible (what the dev says)");

  /* bottom-left: what Snyk raised — severity, EPSS, risk, each with a short description */
  const refStrip = row.querySelector(".ref-detail");
  assert.ok(refStrip, "the reference strip at the bottom of the ticket");
  const vuln = refStrip.querySelector(".adleft").querySelector(".vstats");
  assert.ok(vuln, "the Snyk summary block sits at the BOTTOM LEFT");
  assert.strictEqual(vuln.querySelectorAll(".vstat").length, 3, "three tiles: severity, EPSS, risk");
  const vulnTxt = text(vuln);
  assert.ok(vulnTxt.indexOf("High") >= 0, "the severity word");
  assert.ok(vulnTxt.indexOf("CVSS 8.0") >= 0, "severity description carries the CVSS");
  assert.ok(vulnTxt.indexOf("3 %") >= 0 && vulnTxt.indexOf("percentile") >= 0, "EPSS value and percentile");
  assert.ok(vulnTxt.indexOf("30 days") >= 0 || vulnTxt.indexOf("30 jours") >= 0, "EPSS description");
  assert.ok(vulnTxt.indexOf("RISK") >= 0 || vulnTxt.indexOf("RISQUE") >= 0, "the risk tile");
  assert.ok(vulnTxt.indexOf("heap overflow") >= 0 || vulnTxt.indexOf("débordement du tas") >= 0,
    "the risk tile describes what happens if exploited");
  assert.ok(refStrip.querySelector(".adleft").querySelector(".info-i"), "the ⓘ explains CWE/EPSS");
  const refTxt = refStrip.querySelector(".ref-txt");
  assert.ok(text(refTxt).indexOf("flows into") >= 0 || text(refTxt).indexOf("arrive dans") >= 0,
    "the scanner's claim stays on the right");
  /* aligned by construction: both descriptions live in SIBLING cards with the same padding */
  assert.strictEqual(refTxt.querySelectorAll(".ref-card").length, 2, "alert + context, two aligned cards");
  assert.strictEqual(refTxt.querySelector(".ref-card").querySelectorAll(".tsum.ref-sum").length, 1,
    "the claim is a card body (no Act-1 left margin)");
  assert.strictEqual(vuln.parentElement.className.indexOf("ref-card") >= 0, true,
    "the Snyk tiles sit in the same card style as the two descriptions");

  /* switching tabs swaps the code — the proof can live in the other file */
  tabs[1].dispatch("click", {});
  row = $("a3-lab").querySelector(".trow.open");
  assert.strictEqual(S.state().openFile["IR-401"], 1, "second file active");
  assert.ok(text(row.querySelector(".rev-code").querySelector(".acode-head")).indexOf("alloc.c") >= 0, "the guard file is now shown");
  assert.ok(text(row.querySelector(".rev-code")).indexOf("SIZE_MAX / itemsize") >= 0, "the guard line is in that tab");

  /* the call: two buttons */
  const btns = row.querySelector(".rev-side").querySelectorAll(".vbtn");
  assert.strictEqual(btns.length, 2, "exactly two decision buttons");
  assert.ok(text(btns[0]).indexOf("Accept") >= 0 || text(btns[0]).indexOf("Accepter") >= 0, "the ACCEPT button");
  assert.ok(text(btns[1]).indexOf("Reject") >= 0 || text(btns[1]).indexOf("Rejeter") >= 0, "the REJECT button");
  btns[0].dispatch("click", {});
  assert.strictEqual(S.state().decisions["IR-401"], "accept", "one click = the decision is stored");
  assert.ok($("a3-lab").querySelector(".trow.open").querySelector(".rev-side").querySelectorAll(".vbtn")[0].getAttribute("aria-pressed") === "true",
    "the chosen button is marked");

  /* gate: a decision on every request */
  await S.submit();
  assert.strictEqual(S.state().submitted, false, "not all requests decided");
  assert.ok(text($("a3-rail").querySelector(".creason")).length > 0, "the rail says what is missing");
  A3_IDS.forEach(id => S.decide(id, id === "IR-404" ? "reject" : "accept"));

  /* submit → debrief = the six DECISIONS, zero analysis */
  await S.submit();
  assert.ok(S.state().submitted, "six decisions submitted");
  const recap = text($("a3-stage"));
  assert.ok(recap.indexOf("your six decisions") >= 0 || recap.indexOf("tes six décisions") >= 0, "the decisions panel");
  assert.ok(recap.indexOf("FAKE ANALYSIS") < 0 && recap.indexOf("ANALYSE FACTICE") < 0, "the lead's analysis stays behind the correction");
  assert.ok(recap.toLowerCase().indexOf("accept") >= 0, "the participant's own decisions are the debrief content");
  assert.ok($("a3-stage").querySelector(".vchip.dec.accept"), "the ACCEPT chips carry the class the colours target");
  assert.ok($("a3-stage").querySelector(".vchip.dec.reject"), "same for REJECT (green/red come from .dec.accept/.dec.reject)");
  assert.ok(text($("a3-rail")).indexOf("/12") < 0, "no score in the debrief rail");
  assert.ok(text($("a3-top")).indexOf("DECIDED") >= 0 || text($("a3-top")).indexOf("DÉCIDÉES") >= 0, "the top bar says decided, not scored");

  /* the correction = THE analysis — once, then locked */
  $("a3-rail").querySelector("[data-correction]").dispatch("click", {});
  await tick();
  assert.strictEqual(S.state().view, "correction", "correction view open");
  assert.strictEqual(S.state().locked, true, "opening the correction locks the decisions");
  assert.ok($("a3-stage").querySelector(".ign-doc.model"), "the lead's analysis is shown as a document");
  const corr = text($("a3-stage"));
  assert.ok(corr.indexOf("FAKE ANALYSIS") >= 0 || corr.indexOf("ANALYSE FACTICE") >= 0, "the analysis is revealed");
  assert.ok(corr.toLowerCase().indexOf("accept") >= 0, "the right decision is shown");
  assert.ok(text($("a3-rail")).indexOf("10/12") >= 0, "the score appears only with the correction");
  assert.strictEqual($("a3-rail").querySelector("[data-retry]"), null, "no re-deciding once the correction is open");

  $("a3-rail").querySelector("[data-debrief]").dispatch("click", {});
  assert.strictEqual(S.state().view, "debrief", "back to the debrief");
  assert.strictEqual($("a3-rail").querySelector("[data-retry]"), null, "still locked in the debrief");
});

test("smoke — Acts 2 & 3 practice and failed correction: the button explains instead of dying", async () => {
  /* Act 2 — practice */
  const S2 = window.ACT2._test;
  S2.reset();
  A2_IDS.forEach(id => { S2.judge(id, "fp"); S2.proof(id, LONG(id)); });
  const realApi = window.APP.api;
  window.APP.api = (u, o) => (String(u).indexOf("/api/ignore/") >= 0
    ? Promise.resolve({ status: 200, data: { ok: true, graded: false, practice: true, submitted: true } })
    : realApi(u, o));
  await S2.submit();
  window.APP.api = realApi;
  assert.ok(S2.state().practice, "practice flag stored");
  $("a2-rail").querySelector("[data-correction]").dispatch("click", {});
  await tick();
  assert.strictEqual(S2.state().view, "debrief", "no correction without a key");
  assert.ok(text($("a2-rail").querySelector(".creason")).indexOf("answers.json") >= 0, "the button explains: no answer key");

  /* Act 3 — stale API (old server, new UI): the failure is announced, nothing gets locked */
  const S3 = window.ACT3._test;
  S3.reset();
  A3_IDS.forEach(id => S3.decide(id, "accept"));
  window.APP.api = (u, o) => (String(u).indexOf("/api/review/submit") >= 0
    ? Promise.resolve({ status: 200, data: { ok: true, graded: true, submitted: true } })
    : Promise.resolve({ status: 404, data: { ok: false, messageKey: "err.unknownRoute" } }));
  await S3.submit();
  await S3.correction();
  window.APP.api = realApi;
  assert.strictEqual(S3.state().view, "debrief", "no correction without a payload");
  assert.strictEqual(S3.state().locked, false, "a failed correction does not lock the decisions");
  const toastTxt = text($("toast"));
  assert.ok(toastTxt.indexOf("restart") >= 0 || toastTxt.indexOf("redémarre") >= 0, "the failure explains: restart the server");
});

test("smoke — the code-language selector switches every snippet, state intact", async () => {
  const CL = window.SPRINT_CODE;
  const S = window.ACT2._test;
  S.reset();
  S.open("IGN-306"); S.judge("IGN-306", "fp"); S.proof("IGN-306", "the guard lives in alloc.c:31");
  let row = $("a2-lab").querySelector(".trow.open");
  assert.ok(text(row.querySelector(".tsnip")).indexOf("safe_alloc") >= 0, "C by default");
  const sel = document.querySelector(".codesel");
  assert.ok(sel, "the selector sits in the top-right header");
  const btns = sel.querySelectorAll("[data-cl]");
  assert.strictEqual(btns.length, 3, "three languages: C, Java, C#");

  btns[1].dispatch("click", {});                       // Java
  assert.strictEqual(CL.getLang(), "java", "one click = the whole app follows");
  row = $("a2-lab").querySelector(".trow.open");
  assert.ok(text(row.querySelector(".tsnip")).indexOf("SafeAlloc.alloc") >= 0, "the Java snippet");
  assert.ok(text(row.querySelector(".tsnip")).indexOf("byte[]") >= 0, "the Java types");
  assert.ok(text(row.querySelector(".acode-head")).indexOf("Frames.java") >= 0, "the Java file name");
  assert.ok(text(row.querySelector(".tbody")).indexOf("Alloc.java:31") >= 0, "the prose citations follow");
  assert.strictEqual(S.state().verdicts["IGN-306"], "fp", "verdict kept across the switch");
  assert.strictEqual(S.state().proofs["IGN-306"], "the guard lives in alloc.c:31", "proof kept verbatim");

  btns[2].dispatch("click", {});                       // C#
  row = $("a2-lab").querySelector(".trow.open");
  assert.ok(text(row.querySelector(".tsnip")).indexOf("SafeAlloc.Alloc") >= 0, "the C# snippet");
  assert.ok(text(row.querySelector(".tbody")).indexOf("Alloc.cs:31") >= 0, "the C# citations");

  /* the lead-dev review follows too — code tabs included */
  const S3 = window.ACT3._test;
  S3.reset(); S3.open("IR-401");
  let r3 = $("a3-lab").querySelector(".trow.open");
  assert.ok(text(r3.querySelector(".ftabs")).indexOf("Alloc.cs") >= 0, "the Act 3 file tabs switch too");
  S3.reset();

  btns[0].dispatch("click", {});                       // back to C
  row = $("a2-lab").querySelector(".trow.open");
  assert.ok(text(row.querySelector(".tsnip")).indexOf("safe_alloc") >= 0, "back to C");
  S.reset();
});

const A4_IDS = ["FIX-501", "FIX-502", "FIX-503", "FIX-504", "FIX-505"];

test("smoke — Act 4: the fix sprint — vulnerable code, 4 candidate fixes, merge one", async () => {
  const S = window.ACT4._test;
  const lab = $("a4-lab");
  assert.ok(lab, "Act 4 lab mounts");
  assert.strictEqual(lab.querySelectorAll(".trow").length, 5, "five bugs in the sprint");
  assert.ok(text($("a4-top")).indexOf("Sprint fix") >= 0 || text($("a4-top")).indexOf("sprint fix") >= 0, "act title");

  S.open("FIX-501");
  let row = lab.querySelector(".trow.open");
  assert.ok(row, "FIX-501 expanded");

  /* the vulnerable code on top, flagged line highlighted */
  const vuln = row.querySelector(".fix-vuln");
  assert.ok(vuln, "THE VULNERABLE CODE panel");
  const vtxt = text(vuln.querySelector(".fix-vuln-head")).toUpperCase();
  assert.ok(vtxt.indexOf("VULNERABLE") >= 0 || vtxt.indexOf("VULNÉRABLE") >= 0, "labelled as vulnerable");
  assert.ok(vuln.querySelector(".cl.hot"), "the vulnerable line is highlighted");

  /* four candidate fixes below, neutrally labelled */
  const opts = row.querySelector(".fixgrid").querySelectorAll(".fixopt");
  assert.strictEqual(opts.length, 4, "four candidate fixes");
  assert.strictEqual(text(opts[0].querySelector(".fixletter")), "A", "neutrally labelled A");
  assert.ok(opts[0].childNodes[0].className.indexOf("fixletter") >= 0, "full-width rows: the letter is the left column");
  assert.strictEqual(opts[0].querySelectorAll(".tsnip.mini").length, 1, "one wrapped code block per row (no per-card scrollbar)");
  assert.ok(text(row.querySelector(".fix-k")).indexOf("merge") >= 0 || text(row.querySelector(".fix-k")).indexOf("merges") >= 0,
    "the question is: which fix do you merge?");

  /* one click = the pick */
  opts[2].dispatch("click", {});                       // C
  assert.strictEqual(S.state().picks["FIX-501"], "c", "the pick is stored");
  row = $("a4-lab").querySelector(".trow.open");
  assert.ok(row.querySelectorAll(".fixopt")[2].getAttribute("aria-checked") === "true", "the chosen fix is marked");

  /* gate: a pick on every bug */
  await S.submit();
  assert.strictEqual(S.state().submitted, false, "not all bugs decided");
  assert.ok(text($("a4-rail").querySelector(".creason")).length > 0, "the rail says what is missing");
  A4_IDS.slice(1).forEach(id => S.pick(id, "b"));      // 4 right (stub truth b), FIX-501 stays wrong (C)

  /* submit → debrief = YOUR five picks, zero answer */
  await S.submit();
  assert.ok(S.state().submitted, "five picks submitted");
  const recap = text($("a4-stage"));
  assert.ok(recap.indexOf("your five picks") >= 0 || recap.indexOf("tes cinq choix") >= 0, "the picks panel");
  assert.ok(recap.indexOf("FAKE FIX") < 0 && recap.indexOf("CORRECTIF FACTICE") < 0, "the winning fix stays behind the correction");
  assert.ok(text($("a4-rail")).indexOf("/10") < 0, "no score in the debrief rail");

  /* the correction = THE fix that holds + a line per trap — once, then locked */
  $("a4-rail").querySelector("[data-correction]").dispatch("click", {});
  await tick();
  assert.strictEqual(S.state().view, "correction", "correction view open");
  assert.strictEqual(S.state().locked, true, "opening the correction locks the picks");
  const corrStage = $("a4-stage");
  const good = corrStage.querySelectorAll(".fixres.good");
  const bad = corrStage.querySelectorAll(".fixres.bad");
  assert.strictEqual(good.length, 5, "one winning fix per bug");
  assert.strictEqual(bad.length, 15, "three traps per bug, each explained");
  assert.strictEqual(good[0].querySelectorAll(".fixres-body").length, 1, "correction rows follow the same wrapped layout");
  const corr = text(corrStage);
  assert.ok(corr.indexOf("FAKE FIX") >= 0 || corr.indexOf("CORRECTIF FACTICE") >= 0, "why the fix holds is revealed");
  assert.ok(corr.indexOf("FAKE TRAP") >= 0 || corr.indexOf("PIÈGE FACTICE") >= 0, "each trap gets its one-liner");
  assert.ok(text($("a4-rail")).indexOf("8/10") >= 0, "the score appears only with the correction");
  assert.strictEqual($("a4-rail").querySelector("[data-retry]"), null, "no re-doing the sprint once open");

  $("a4-rail").querySelector("[data-debrief]").dispatch("click", {});
  assert.strictEqual(S.state().view, "debrief", "back to the debrief");
  assert.ok(text($("a4-stage")).indexOf("B") >= 0, "your picks again");
});

test("smoke — Act 4 practice and failed correction: the button explains instead of dying", async () => {
  const S = window.ACT4._test;
  S.reset();
  A4_IDS.forEach(id => S.pick(id, "a"));
  const realApi = window.APP.api;
  window.APP.api = (u, o) => (String(u).indexOf("/api/fix/") >= 0
    ? Promise.resolve({ status: 200, data: { ok: true, graded: false, practice: true, submitted: true } })
    : realApi(u, o));
  await S.submit();
  window.APP.api = realApi;
  assert.ok(S.state().practice, "practice flag stored");
  $("a4-rail").querySelector("[data-correction]").dispatch("click", {});
  await tick();
  assert.strictEqual(S.state().view, "debrief", "no correction without a key");
  assert.ok(text($("a4-rail").querySelector(".creason")).indexOf("answers.json") >= 0, "the button explains: no answer key");

  /* stale API: the failure is announced, nothing gets locked */
  S.reset();
  A4_IDS.forEach(id => S.pick(id, "a"));
  window.APP.api = (u, o) => (String(u).indexOf("/api/fix/submit") >= 0
    ? Promise.resolve({ status: 200, data: { ok: true, graded: true, submitted: true } })
    : Promise.resolve({ status: 404, data: { ok: false, messageKey: "err.unknownRoute" } }));
  await S.submit();
  await S.correction();
  window.APP.api = realApi;
  assert.strictEqual(S.state().view, "debrief", "no correction without a payload");
  assert.strictEqual(S.state().locked, false, "a failed correction does not lock the picks");
  const toastTxt = text($("toast"));
  assert.ok(toastTxt.indexOf("restart") >= 0 || toastTxt.indexOf("redémarre") >= 0, "the failure explains: restart the server");
});

test("smoke — the recap (step 5) unlocks at the end, and the result card is gone", async () => {
  /* the exportable result card has been demolished */
  assert.strictEqual($("res"), null, "no result card anywhere");
  assert.strictEqual($("btn-res-copy"), null, "no export buttons");
  assert.strictEqual(window.APP_RES_MD, undefined, "no markdown export");

  /* locked while the session is incomplete */
  const tab = $("tab-a5");
  assert.ok(tab, "the recap tab exists");
  assert.strictEqual(tab.disabled, true, "locked before Acts 0-4 are done");
  const gateTxt = text($("a5-recap"));
  assert.ok(gateTxt.indexOf("unlocks") >= 0 || gateTxt.indexOf("s'ouvre") >= 0, "the gate explains");

  /* finish everything: the lab + the four acts */
  const MY = window.APP.state();
  MY.labDone = true;
  MY.acts = {
    a1: { submitted: true, revealed: true, total: 8, max: 10, reasons: [{ id: "AL-1082", why: "exploited first" }] },
    a2: { submitted: true, revealed: true, total: 10, max: 12, reasons: [{ id: "IGN-301", verdict: "fp", why: "the guard on lines 88-90" }] },
    a3: { submitted: true, revealed: false, reasons: [{ id: "IR-401", verdict: "accept" }] },
    a4: { submitted: true, revealed: false, reasons: [{ id: "FIX-501", verdict: "c" }] }
  };
  window.APP.rebuildAll();
  assert.strictEqual($("tab-a5").disabled, false, "unlocked once Acts 0-4 are done");
  assert.ok($("tab-a5").querySelector(".tablock").className.indexOf("hide-lock") >= 0, "the lock glyph goes away");

  $("tab-a5").dispatch("click", {});
  assert.strictEqual($("act-a5").hidden, false, "the recap opens");
  const recap = text($("a5-recap"));
  assert.ok(recap.indexOf("18 / 44") >= 0, "the total counts only the revealed acts (8+10), max 44");
  assert.ok(recap.indexOf("8/10") >= 0 && recap.indexOf("10/12") >= 0, "per-act scores");
  assert.ok(recap.indexOf("to reveal in the correction") >= 0 || recap.indexOf("à révéler dans la correction") >= 0,
    "unrevealed acts leak no score");
  assert.ok(recap.indexOf("8/12") < 0, "no hidden score number");
  assert.ok(recap.indexOf("exploited first") >= 0, "your Act 1 reason is in the recap");
  assert.ok(recap.indexOf("IR-401") >= 0 && recap.indexOf("FIX-501") >= 0, "your decisions and picks are in the recap");
  assert.ok(recap.indexOf("Lab 01") >= 0, "Act 0 sits there as the formative line");
});

test("smoke — beat 1: the odometer rolls over, then the register wraps at row 42,950", () => {
  const S = window.ACT0SCENE._test;
  const lab = () => $("a0-lab");

  /* scene 1 — the odometer: 9 997 → 9 999 → 0 000, the carry falls off */
  lab().querySelector("[data-odo]").dispatch("click", {});       // 9 998
  assert.strictEqual(S.state().odo, 9998, "the odometer advances on +1");
  S.odo(); S.odo();                                              // 9 999 → 0 000
  assert.strictEqual(S.state().odo, 0, "it rolls over");
  assert.strictEqual(S.state().odoRolled, true, "the extra 1 fell off");
  const odoTxt = text(lab().querySelector(".wrap-odo"));
  assert.ok(odoTxt.indexOf("10 000") >= 0, "the rollover is explained on the object");

  /* the check is locked until the wrap is seen with your own eyes */
  S.answer1("gap32");
  assert.strictEqual(S.state().a1ok, false, "the check stays locked before the wrap");

  /* scene 2 — 42 949 rows fit, 42 950 is one too many */
  assert.strictEqual(S.state().rows, 42949, "one row before the edge");
  let regTxt = text(lab().querySelector(".wrap-reg"));
  assert.ok(regTxt.indexOf("fits") >= 0 || regTxt.indexOf("tient") >= 0, "it still fits");
  assert.strictEqual(lab().querySelectorAll(".wbit.ghost.falling").length, 0, "no ghost bit yet");
  lab().querySelector("[data-plus1]").dispatch("click", {});      // 42 950
  assert.strictEqual(S.state().rows, 42950, "one row too many");
  assert.strictEqual(S.state().sawWrap, true, "the wrap is witnessed");
  assert.ok(lab().querySelector(".wbit.ghost.falling"), "bit 32 FALLS off the left edge");
  regTxt = text(lab().querySelector(".wrap-reg"));
  assert.ok(regTxt.indexOf("bit 32") >= 0, "the falling bit is named");
  assert.ok(regTxt.indexOf("WRAPPED") >= 0 || regTxt.indexOf("DÉBORDE") >= 0, "the seal stamps the wrap");

  /* scene 3 — the proof: exact vs kept, and the gap is 2^32, exactly */
  const proof = text(lab().querySelector(".wrap-proof"));
  assert.ok(proof.indexOf("4 295 000 000") >= 0, "the exact total");
  assert.ok(proof.indexOf("32 704") >= 0, "the register keeps 32,704");
  assert.ok(proof.indexOf("4 294 967 296") >= 0, "the gap is 2^32 = 4,294,967,296");
  assert.ok(proof.indexOf("2^32") >= 0, "named as 2^32");

  /* the check: wrong retries, right unlocks the beat */
  S.answer1("gap31");
  assert.strictEqual(S.state().a1ok, false, "wrong answer does not unlock");
  assert.ok(text($("lab-rail")).indexOf("4 294 967 296") >= 0, "wrong feedback names the capacity");
  assert.strictEqual(lab().querySelectorAll(".lab-opt").length, 3, "the three options stay");
  S.answer1("gap32");
  assert.strictEqual(S.state().a1ok, true, "the right answer unlocks the beat");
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
  assert.strictEqual(S.state().step, 0, "back to the wrap");
  assert.strictEqual(S.state().a1ok, false, "answers reset");
  assert.strictEqual(S.state().rows, 42949, "back to one row before the edge");
  assert.strictEqual(S.state().written, false, "write reset");
  assert.strictEqual($("a0-lab").querySelectorAll(".wbit").length, 33, "the register is back to its start state");
  assert.strictEqual($("a0-lab").querySelectorAll(".lab-opt").length, 3, "the three check options again");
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
