"use strict";
/* =====================================================================
   Server contract — boots the REAL server.js on throw-away ports with a
   FAKE answer key (the real answers.json never enters git) and checks:
   - the submit routes return NO answer, NO score
   - /api/state only carries the score AFTER the correction reveal
   - the correction reveals ONCE and then the submit is locked (err.locked)
   - PRACTICE=1 forces practice mode (rehearsal instance)
   Run with: node --test test/*.js
   ===================================================================== */
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { seal } = require("../answers-crypto.js");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const PORT_A = 8917, PORT_B = 8918, PORT_C = 8919, PORT_D = 8920;

let childA = null, childB = null, childC = null, childD = null;
let dir = "";
let cookie = "";

function fakeKey() {
  return {
    exercises: { FAKE: { points: 2, rule: { type: "choice", value: "x" }, explain: { en: "", fr: "" } } },
    alerts: {
      "AL-FAKE-1": { risk: 500, why: { en: "w", fr: "w" } },
      "AL-FAKE-2": { risk: 900, why: { en: "w", fr: "w" } }
    },
    reviews: {
      "IR-FAKE-1": { decision: "accept", points: 2, why: { en: "ANALYSIS-ONE", fr: "ANALYSIS-ONE" } },
      "IR-FAKE-2": { decision: "reject", points: 2, why: { en: "ANALYSIS-TWO", fr: "ANALYSIS-TWO" } }
    },
    ignore: {
      "IGN-FAKE-1": { verdict: "fp", points: 2, why: { en: "HOLDS-ONE", fr: "HOLDS-ONE" } },
      "IGN-FAKE-2": { verdict: "tp", points: 2, why: { en: "HOLDS-TWO", fr: "HOLDS-TWO" } }
    },
    fixes: {
      "FIX-FAKE-1": { decision: "c", points: 2, why: { en: "MERGE-C", fr: "MERGE-C" }, whyNot: { a: { en: "n", fr: "n" } } },
      "FIX-FAKE-2": { decision: "a", points: 2, why: { en: "MERGE-A", fr: "MERGE-A" } }
    }
  };
}

function startServer(port, env) {
  return new Promise((resolve, reject) => {
    const p = spawn(process.execPath, ["server.js"], {
      cwd: ROOT,
      env: Object.assign({}, process.env, { PORT: String(port) }, env || {}),
      stdio: ["ignore", "pipe", "pipe"]
    });
    let out = "";
    p.stdout.on("data", d => {
      out += String(d);
      if (out.indexOf("ready") >= 0) resolve(p);
    });
    p.on("error", reject);
    setTimeout(() => reject(new Error("server did not start: " + out)), 5000).unref();
  });
}

async function call(port, route, opts) {
  const r = await fetch("http://127.0.0.1:" + port + route, Object.assign({
    headers: { "Content-Type": "application/json", Cookie: cookie }
  }, opts || {}));
  const sc = r.headers.get("set-cookie");
  if (sc) cookie = sc.split(";")[0];
  return { status: r.status, data: await r.json().catch(() => ({})) };
}

before(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "sprint-srv-"));
  const keyFile = path.join(dir, "answers.json");
  fs.writeFileSync(keyFile, JSON.stringify(fakeKey()));
  childA = await startServer(PORT_A, { DATA_DIR: path.join(dir, "dataA"), ANSWERS_FILE: keyFile });
  childB = await startServer(PORT_B, { DATA_DIR: path.join(dir, "dataB"), ANSWERS_FILE: keyFile, PRACTICE: "1" });

  /* the COMMITTED form: a sealed key + a passphrase held by the facilitator */
  const encFile = path.join(dir, "answers.enc.json");
  fs.writeFileSync(encFile, JSON.stringify(seal(fakeKey(), "sprint-2026")));
  childC = await startServer(PORT_C, { DATA_DIR: path.join(dir, "dataC"), ANSWERS_ENC_FILE: encFile, ANSWERS_PASS: "sprint-2026", ANSWERS_FILE: "", ANSWERS_PASS_OK: "" });
  /* the dev's clone: same repo, NO passphrase → practice, nothing to spoil */
  childD = await startServer(PORT_D, { DATA_DIR: path.join(dir, "dataD"), ANSWERS_ENC_FILE: encFile, ANSWERS_PASS: "not-the-pass", ANSWERS_FILE: "" });
});

after(() => {
  if (childA) childA.kill("SIGKILL");
  if (childB) childB.kill("SIGKILL");
  if (childC) childC.kill("SIGKILL");
  if (childD) childD.kill("SIGKILL");
});

test("server — Act 3 review answers NOTHING, the analysis reveals ONCE and locks", async () => {
  cookie = "";
  const st = await call(PORT_A, "/api/state");
  assert.equal(st.data.ok, true);
  assert.equal(st.data.graded, true, "fake key loaded → grading ON");

  /* submit: the six decisions go in, no answer comes back */
  const sub = await call(PORT_A, "/api/review/submit", {
    method: "POST",
    body: JSON.stringify({ verdicts: { "IR-FAKE-1": "accept", "IR-FAKE-2": "accept" } })
  });
  assert.equal(sub.data.ok, true);
  assert.deepEqual(Object.keys(sub.data).sort(), ["graded", "ok", "submitted"], "a silent submit");
  assert.ok(!("result" in sub.data) && !("total" in sub.data) && !("per" in sub.data), "no grading payload");

  /* state before the correction: decided, but NO score */
  const st2 = await call(PORT_A, "/api/state");
  const a3 = st2.data.acts.a3;
  assert.equal(a3.submitted, true);
  assert.equal(a3.revealed, false);
  assert.ok(!("total" in a3), "the score does not travel before the correction");
  assert.equal(a3.reasons.length, 2, "the participant's decisions are kept");
  assert.equal(a3.reasons[0].verdict, "accept");

  /* incomplete decisions are refused */
  const bad = await call(PORT_A, "/api/review/submit", {
    method: "POST", body: JSON.stringify({ verdicts: { "IR-FAKE-1": "accept" } })
  });
  assert.equal(bad.data.messageKey, "err.reviewIncomplete");
  const bad2 = await call(PORT_A, "/api/review/submit", {
    method: "POST", body: JSON.stringify({ verdicts: { "IR-FAKE-1": "fp", "IR-FAKE-2": "reject" } })
  });
  assert.equal(bad2.data.messageKey, "err.reviewIncomplete", "only accept/reject are decisions");

  /* the correction = THE reveal (fake key: accept + reject) */
  const corr = await call(PORT_A, "/api/review/correction", { method: "POST", body: "{}" });
  assert.equal(corr.data.ok, true);
  const res = corr.data.result;
  assert.equal(res.max, 4);
  assert.equal(res.total, 2, "1 of 2 correct with the fake key");
  assert.equal(res.per[0].truth, "accept");
  assert.equal(res.per[1].ok, false);
  assert.equal(res.per[1].why.en, "ANALYSIS-TWO", "the lead's analysis is revealed");

  /* after the reveal: the score is in the state — and the submit is locked */
  const st3 = await call(PORT_A, "/api/state");
  assert.equal(st3.data.acts.a3.revealed, true);
  assert.equal(st3.data.acts.a3.total, 2);
  const locked = await call(PORT_A, "/api/review/submit", {
    method: "POST", body: JSON.stringify({ verdicts: { "IR-FAKE-1": "reject", "IR-FAKE-2": "reject" } })
  });
  assert.equal(locked.data.messageKey, "err.locked", "no re-deciding after the correction");
});

test("server — Act 1 keeps the same silent-submit contract", async () => {
  const sub = await call(PORT_A, "/api/triage/submit", {
    method: "POST",
    body: JSON.stringify({ order: ["AL-FAKE-2", "AL-FAKE-1"], justifs: { "AL-FAKE-2": "EPSS first" } })
  });
  assert.equal(sub.data.ok, true);
  assert.ok(!("result" in sub.data), "the triage submit answers nothing either");
  const st = await call(PORT_A, "/api/state");
  assert.ok(!("total" in (st.data.acts.a1 || {})), "no Act 1 score before its correction");
});

test("server — Act 2 ignore requests: silent submit, ONE reveal, then locked", async () => {
  cookie = "";
  await call(PORT_A, "/api/state");

  const sub = await call(PORT_A, "/api/ignore/submit", {
    method: "POST",
    body: JSON.stringify({
      verdicts: { "IGN-FAKE-1": "fp", "IGN-FAKE-2": "fp" },
      proofs: { "IGN-FAKE-1": "the guard on line 88" }
    })
  });
  assert.deepEqual(Object.keys(sub.data).sort(), ["graded", "ok", "submitted"], "a silent submit");
  assert.ok(!("result" in sub.data) && !("total" in sub.data), "no grading payload");

  const st = await call(PORT_A, "/api/state");
  const a2 = st.data.acts.a2;
  assert.equal(a2.submitted, true);
  assert.ok(!("total" in a2), "the score does not travel before the correction");
  assert.equal(a2.reasons[0].verdict, "fp");
  assert.equal(a2.reasons[0].why, "the guard on line 88", "the dev's reason is kept");

  const bad = await call(PORT_A, "/api/ignore/submit", {
    method: "POST", body: JSON.stringify({ verdicts: { "IGN-FAKE-1": "fp" }, proofs: {} })
  });
  assert.equal(bad.data.messageKey, "err.ignoreIncomplete");

  const corr = await call(PORT_A, "/api/ignore/correction", { method: "POST", body: "{}" });
  const res = corr.data.result;
  assert.equal(res.total, 2, "1 of 2 correct with the fake key");
  assert.equal(res.per[0].truth, "fp");
  assert.equal(res.per[1].why.en, "HOLDS-TWO", "the request that holds is revealed");

  const st2 = await call(PORT_A, "/api/state");
  assert.equal(st2.data.acts.a2.total, 2, "the score travels only after the reveal");
  const locked = await call(PORT_A, "/api/ignore/submit", {
    method: "POST", body: JSON.stringify({ verdicts: { "IGN-FAKE-1": "tp", "IGN-FAKE-2": "tp" }, proofs: {} })
  });
  assert.equal(locked.data.messageKey, "err.locked", "no rewriting after the correction");
});

test("server — Act 4 sprint fix: silent submit, ONE reveal, then locked", async () => {
  cookie = "";
  await call(PORT_A, "/api/state");

  const sub = await call(PORT_A, "/api/fix/submit", {
    method: "POST", body: JSON.stringify({ verdicts: { "FIX-FAKE-1": "c", "FIX-FAKE-2": "c" } })
  });
  assert.deepEqual(Object.keys(sub.data).sort(), ["graded", "ok", "submitted"], "a silent submit");

  const st = await call(PORT_A, "/api/state");
  const a4 = st.data.acts.a4;
  assert.equal(a4.submitted, true);
  assert.ok(!("total" in a4), "the score does not travel before the correction");
  assert.equal(a4.reasons[0].verdict, "c");

  const bad = await call(PORT_A, "/api/fix/submit", {
    method: "POST", body: JSON.stringify({ verdicts: { "FIX-FAKE-1": "e" }, })
  });
  assert.equal(bad.data.messageKey, "err.fixIncomplete", "only a/b/c/d are picks");

  const corr = await call(PORT_A, "/api/fix/correction", { method: "POST", body: "{}" });
  const res = corr.data.result;
  assert.equal(res.max, 4);
  assert.equal(res.total, 2, "1 of 2 correct with the fake key");
  assert.equal(res.per[0].truth, "c");
  assert.equal(res.per[0].why.en, "MERGE-C", "the fix that holds is revealed");
  assert.equal(res.per[0].whyNot.a.en, "n", "the traps come with one-liners");

  const locked = await call(PORT_A, "/api/fix/submit", {
    method: "POST", body: JSON.stringify({ verdicts: { "FIX-FAKE-1": "a", "FIX-FAKE-2": "a" } })
  });
  assert.equal(locked.data.messageKey, "err.locked", "no re-picking after the correction");
});

test("server — POST /api/lab marks Act 0 done, and the state remembers it", async () => {
  cookie = "";
  let st = await call(PORT_A, "/api/state");
  assert.ok(!st.data.labDone, "the lab is not done at first");
  await call(PORT_A, "/api/lab", { method: "POST", body: "{}" });
  st = await call(PORT_A, "/api/state");
  assert.equal(st.data.labDone, true, "Act 0 completion is remembered (the recap gates on it)");
});

test("server — the sealed key (answers.enc.json) grades ONLY with the passphrase", async () => {
  cookie = "";
  /* the facilitator: sealed key + passphrase → grading ON */
  let st = await call(PORT_C, "/api/state");
  assert.equal(st.data.graded, true, "sealed key opens with the passphrase");
  const sub = await call(PORT_C, "/api/ignore/submit", {
    method: "POST",
    body: JSON.stringify({ verdicts: { "IGN-FAKE-1": "fp", "IGN-FAKE-2": "tp" }, proofs: { "IGN-FAKE-1": "the guard" } })
  });
  assert.deepEqual(Object.keys(sub.data).sort(), ["graded", "ok", "submitted"], "still a silent submit");
  const corr = await call(PORT_C, "/api/ignore/correction", { method: "POST", body: "{}" });
  assert.equal(corr.data.result.total, 4, "both verdicts right with the fake key = 4/4 — the sealed answers grade exactly like the plaintext ones");

  /* the dev: the same repo, the wrong passphrase → practice, nothing to spoil */
  cookie = "";
  st = await call(PORT_D, "/api/state");
  assert.equal(st.data.graded, false, "no passphrase, no key: practice mode");
  const corrD = await call(PORT_D, "/api/ignore/correction", { method: "POST", body: "{}" });
  assert.ok(corrD.data.practice === true && !("result" in corrD.data), "and nothing is ever revealed");
});

test("server — PRACTICE=1: playable, graded:false, no answer ever", async () => {
  cookie = "";
  const st = await call(PORT_B, "/api/state");
  assert.equal(st.data.graded, false, "forced practice mode");
  const sub = await call(PORT_B, "/api/review/submit", {
    method: "POST",
    body: JSON.stringify({ verdicts: { "IR-FAKE-1": "accept", "IR-FAKE-2": "reject" }, proofs: { "IGN-FAKE-1": "x" } })
  });
  assert.equal(sub.data.practice, true, "playable and accepted");
  const corr = await call(PORT_B, "/api/review/correction", { method: "POST", body: "{}" });
  assert.equal(corr.data.practice, true, "the correction explains itself instead of revealing");
  assert.ok(!("result" in corr.data), "no answer without a key");
  const sub2 = await call(PORT_B, "/api/ignore/submit", {
    method: "POST", body: JSON.stringify({ verdicts: { "IGN-FAKE-1": "fp", "IGN-FAKE-2": "tp" }, proofs: { "IGN-FAKE-1": "x" } })
  });
  assert.equal(sub2.data.practice, true, "Act 2 playable too");
  const corr2 = await call(PORT_B, "/api/ignore/correction", { method: "POST", body: "{}" });
  assert.ok(corr2.data.practice === true && !("result" in corr2.data), "Act 2 reveals nothing without a key");
  const sub3 = await call(PORT_B, "/api/review/submit", {
    method: "POST", body: JSON.stringify({ verdicts: { "IR-FAKE-1": "accept", "IR-FAKE-2": "reject" } })
  });
  assert.equal(sub3.data.practice, true, "Act 3 playable too");
  const corr3 = await call(PORT_B, "/api/review/correction", { method: "POST", body: "{}" });
  assert.ok(corr3.data.practice === true && !("result" in corr3.data), "Act 3 reveals nothing without a key");
});
