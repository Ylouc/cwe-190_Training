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
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const PORT_A = 8917, PORT_B = 8918;

let childA = null, childB = null;
let dir = "";
let cookie = "";

function fakeKey() {
  return {
    exercises: { FAKE: { points: 2, rule: { type: "choice", value: "x" }, explain: { en: "", fr: "" } } },
    alerts: {
      "AL-FAKE-1": { risk: 500, why: { en: "w", fr: "w" } },
      "AL-FAKE-2": { risk: 900, why: { en: "w", fr: "w" } }
    },
    tickets: {
      "TCK-FAKE-1": { verdict: "tp", points: 2, why: { en: "WHY-ONE", fr: "WHY-ONE" } },
      "TCK-FAKE-2": { verdict: "fp", points: 2, why: { en: "WHY-TWO", fr: "WHY-TWO" } }
    },
    ignore: {
      "IGN-FAKE-1": { verdict: "fp", points: 2, why: { en: "HOLDS-ONE", fr: "HOLDS-ONE" } },
      "IGN-FAKE-2": { verdict: "tp", points: 2, why: { en: "HOLDS-TWO", fr: "HOLDS-TWO" } }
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
});

after(() => {
  if (childA) childA.kill("SIGKILL");
  if (childB) childB.kill("SIGKILL");
});

test("server — Act 2 submit answers NOTHING, the correction reveals ONCE and locks", async () => {
  cookie = "";
  const st = await call(PORT_A, "/api/state");
  assert.equal(st.data.ok, true);
  assert.equal(st.data.graded, true, "fake key loaded → grading ON");

  /* submit: verdicts + proofs go in, no answer comes back */
  const sub = await call(PORT_A, "/api/validity/submit", {
    method: "POST",
    body: JSON.stringify({
      verdicts: { "TCK-FAKE-1": "tp", "TCK-FAKE-2": "tp" },
      proofs: { "TCK-FAKE-1": "line 3", "TCK-FAKE-2": "line 3" }
    })
  });
  assert.equal(sub.data.ok, true);
  assert.deepEqual(Object.keys(sub.data).sort(), ["graded", "ok", "submitted"], "a silent submit");
  assert.ok(!("result" in sub.data) && !("total" in sub.data) && !("per" in sub.data), "no grading payload");

  /* state before the correction: submitted, but NO score */
  const st2 = await call(PORT_A, "/api/state");
  const a2 = st2.data.acts.a2;
  assert.equal(a2.submitted, true);
  assert.equal(a2.revealed, false);
  assert.ok(!("total" in a2), "the score does not travel before the correction");
  assert.equal(a2.reasons.length, 2, "the participant's verdicts and proofs are kept");
  assert.equal(a2.reasons[0].verdict, "tp");
  assert.equal(a2.reasons[0].why, "line 3");

  /* incomplete verdicts are refused */
  const bad = await call(PORT_A, "/api/validity/submit", {
    method: "POST", body: JSON.stringify({ verdicts: { "TCK-FAKE-1": "tp" }, proofs: {} })
  });
  assert.equal(bad.data.messageKey, "err.validityIncomplete");
  const bad2 = await call(PORT_A, "/api/validity/submit", {
    method: "POST", body: JSON.stringify({ verdicts: { "TCK-FAKE-1": "yes", "TCK-FAKE-2": "fp" }, proofs: {} })
  });
  assert.equal(bad2.data.messageKey, "err.validityIncomplete", "only fp/tp are verdicts");

  /* the correction = THE reveal (fake key: tp + fp) */
  const corr = await call(PORT_A, "/api/validity/correction", { method: "POST", body: "{}" });
  assert.equal(corr.data.ok, true);
  const res = corr.data.result;
  assert.equal(res.max, 4);
  assert.equal(res.total, 2, "1 of 2 correct with the fake key");
  assert.equal(res.per[0].truth, "tp");
  assert.equal(res.per[0].ok, true);
  assert.equal(res.per[1].ok, false);
  assert.equal(res.per[1].why.en, "WHY-TWO", "the facilitator's proof is revealed");

  /* after the reveal: the score is in the state — and the submit is locked */
  const st3 = await call(PORT_A, "/api/state");
  assert.equal(st3.data.acts.a2.revealed, true);
  assert.equal(st3.data.acts.a2.total, 2);
  const locked = await call(PORT_A, "/api/validity/submit", {
    method: "POST", body: JSON.stringify({ verdicts: { "TCK-FAKE-1": "fp", "TCK-FAKE-2": "fp" }, proofs: {} })
  });
  assert.equal(locked.data.messageKey, "err.locked", "no re-judging after the correction");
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

test("server — Act 3 ignore requests: silent submit, ONE reveal, then locked", async () => {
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
  const a3 = st.data.acts.a3;
  assert.equal(a3.submitted, true);
  assert.ok(!("total" in a3), "the score does not travel before the correction");
  assert.equal(a3.reasons[0].verdict, "fp");
  assert.equal(a3.reasons[0].why, "the guard on line 88", "the dev's reason is kept");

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
  assert.equal(st2.data.acts.a3.total, 2, "the score travels only after the reveal");
  const locked = await call(PORT_A, "/api/ignore/submit", {
    method: "POST", body: JSON.stringify({ verdicts: { "IGN-FAKE-1": "tp", "IGN-FAKE-2": "tp" }, proofs: {} })
  });
  assert.equal(locked.data.messageKey, "err.locked", "no rewriting after the correction");
});

test("server — PRACTICE=1: playable, graded:false, no answer ever", async () => {
  cookie = "";
  const st = await call(PORT_B, "/api/state");
  assert.equal(st.data.graded, false, "forced practice mode");
  const sub = await call(PORT_B, "/api/validity/submit", {
    method: "POST",
    body: JSON.stringify({ verdicts: { "TCK-FAKE-1": "tp", "TCK-FAKE-2": "fp" }, proofs: { "TCK-FAKE-1": "x" } })
  });
  assert.equal(sub.data.practice, true, "playable and accepted");
  const corr = await call(PORT_B, "/api/validity/correction", { method: "POST", body: "{}" });
  assert.equal(corr.data.practice, true, "the correction explains itself instead of revealing");
  assert.ok(!("result" in corr.data), "no answer without a key");
  const sub3 = await call(PORT_B, "/api/ignore/submit", {
    method: "POST", body: JSON.stringify({ verdicts: { "IGN-FAKE-1": "fp", "IGN-FAKE-2": "tp" }, proofs: { "IGN-FAKE-1": "x" } })
  });
  assert.equal(sub3.data.practice, true, "Act 3 playable too");
  const corr3 = await call(PORT_B, "/api/ignore/correction", { method: "POST", body: "{}" });
  assert.ok(corr3.data.practice === true && !("result" in corr3.data), "Act 3 reveals nothing without a key");
});
