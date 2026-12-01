"use strict";
/* Notation & wrap arithmetic — run with: node --test test/  */
const test = require("node:test");
const assert = require("node:assert/strict");

const M = require("../public/math.js");
const G = require("../public/grade.js");

test("wrapI32 truncates modulo 2^32 then applies the sign bit", () => {
  // 215 × 9 999 999 = 2 149 999 785 → the incident (−21 449 675.11 €)
  assert.equal(M.wrapI32(215n * 9999999n), -2144967511n);
  // 65 536 × 65 536 = 2^32 → collapses to 0
  assert.equal(M.wrapU32(65536n * 65536n), 0n);
  assert.equal(M.wrapI32(2n ** 31n), -2147483648n);
  assert.equal(M.wrapI32(100n), 100n);
});

test("parseLooseNumber accepts human formatting", () => {
  assert.equal(M.parseLooseNumber("21 474"), 21474);
  assert.equal(M.parseLooseNumber("21474.83"), 21474.83);
  assert.equal(M.parseLooseNumber("21 474,83"), 21474.83);
  assert.equal(M.parseLooseNumber("21,474.83"), 21474.83);
  assert.equal(M.parseLooseNumber("21,474"), 21474);
  assert.equal(M.parseLooseNumber("abc"), null);
  assert.equal(M.parseLooseNumber(""), null);
});

test("D1 — pair that stores negative", () => {
  const rule = { type: "wrapNegative" };
  assert.equal(G.evaluateExercise(rule, { a: "215", b: "9999999" }).ok, true);
  assert.equal(G.evaluateExercise(rule, { a: "1", b: "1" }).code, "too-small");
  assert.equal(G.evaluateExercise(rule, { a: "x", b: "1" }).code, "format");
  // product in [2^32, 2^32+2^31) wraps positive again
  assert.equal(G.evaluateExercise(rule, { a: "65536", b: "65536" }).code, "sign");
});

test("D2 — product that wraps to exactly 0", () => {
  const rule = { type: "wrapZero" };
  assert.equal(G.evaluateExercise(rule, { a: "65536", b: "65536" }).ok, true);
  assert.equal(G.evaluateExercise(rule, { a: "4294967295", b: "4294967295" }).code, "residual");
  assert.equal(G.evaluateExercise(rule, { a: "100", b: "100" }).code, "too-small");
  assert.equal(G.evaluateExercise(rule, { a: "0", b: "65536" }).code, "format");
});

test("D3 — number rule with floor mode accepts formatting", () => {
  const rule = { type: "number", value: 21474, mode: "floor" };
  assert.equal(G.evaluateExercise(rule, { x: "21474" }).ok, true);
  assert.equal(G.evaluateExercise(rule, { x: "21 474" }).ok, true);
  assert.equal(G.evaluateExercise(rule, { x: "21 474,83" }).ok, true);
  assert.equal(G.evaluateExercise(rule, { x: "21475" }).code, "too-big");
  assert.equal(G.evaluateExercise(rule, { x: "20000" }).code, "too-small");
  assert.equal(G.evaluateExercise(rule, { x: "21 474 €" }).code, "format");
});

test("choice rule matches option ids only", () => {
  const rule = { type: "choice", value: "ring" };
  assert.equal(G.evaluateExercise(rule, { choice: "ring" }).ok, true);
  assert.equal(G.evaluateExercise(rule, { choice: "file-offset" }).code, "wrong-choice");
  assert.equal(G.evaluateExercise(rule, {}).code, "format");
});

test("priority order — exact position 2 pts, ±1 → 1 pt, else 0", () => {
  const alerts = {
    "A": { risk: 985, why: {} },
    "B": { risk: 918, why: {} },
    "C": { risk: 640, why: {} },
    "D": { risk: 420, why: {} },
    "E": { risk: 260, why: {} }
  };
  const perfect = G.gradePriorityOrder(alerts, ["A", "B", "C", "D", "E"]);
  assert.equal(perfect.total, 10);
  assert.equal(perfect.max, 10);
  assert.equal(perfect.platformOrder.join(","), "A,B,C,D,E");

  const swapped = G.gradePriorityOrder(alerts, ["B", "A", "C", "D", "E"]);
  assert.equal(swapped.per.map(p => p.pts).join(","), "1,1,2,2,2");
  assert.equal(swapped.total, 8);

  const near = G.gradePriorityOrder(alerts, ["A", "C", "B", "D", "E"]);
  assert.equal(near.per.map(p => p.pts).join(","), "2,1,1,2,2");
  assert.equal(near.total, 8);

  const far = G.gradePriorityOrder(alerts, ["E", "D", "C", "B", "A"]);
  assert.equal(far.per.map(p => p.pts).join(","), "0,0,2,0,0");
  assert.equal(far.total, 2);
  assert.equal(far.percent, 20);
});

test("priority order — platform order is risk DESC and tolerates an unknown id", () => {
  const alerts = { A: { risk: 100 }, B: { risk: 900 }, C: { risk: 500 } };
  const r = G.gradePriorityOrder(alerts, ["A", "B", "Z"]);
  assert.equal(r.platformOrder.join(","), "B,C,A");
  assert.deepEqual(r.yourOrder, ["A", "B", "C"]);   // unknown dropped, missing appended
  assert.equal(r.max, 6);
});
test("Act 2 validity — verdict scoring (fp/tp), 2 pts per correct verdict", () => {
  const key = {
    A: { verdict: "tp", points: 2, why: { en: "e", fr: "f" } },
    B: { verdict: "fp", points: 2 },
    C: { verdict: "fp", points: 1 }
  };
  const all = G.gradeValidity(key, { A: "tp", B: "fp", C: "fp" });
  assert.equal(all.total, 5);
  assert.equal(all.max, 5);
  assert.equal(all.percent, 100);
  assert.equal(all.per.map(p => p.ok ? 1 : 0).join(","), "1,1,1");

  const mixed = G.gradeValidity(key, { A: "fp", B: "fp", C: "fp" });
  assert.equal(mixed.per.map(p => p.ok ? 1 : 0).join(","), "0,1,1");
  assert.equal(mixed.total, 3);
  assert.equal(mixed.percent, 60);
  assert.equal(mixed.per[0].truth, "tp", "the truth is carried for the correction");

  const none = G.gradeValidity(key, { A: "fp", B: "tp", C: "tp" });
  assert.equal(none.total, 0);
  assert.equal(none.percent, 0);

  /* case/format tolerance, missing verdict = wrong, never a crash */
  const loose = G.gradeValidity(key, { A: " TP ", B: undefined, C: "fp" });
  assert.equal(loose.per[0].ok, true);
  assert.equal(loose.per[1].ok, false);
  assert.equal(loose.total, 3);
  assert.equal(G.gradeValidity(key, {}).max, 5);
  assert.equal(G.gradeValidity(null, {}).max, 0);
});

test("Act 3 decisions — accept/reject grading reuses the same engine", () => {
  const key = {
    "IR-1": { decision: "accept", points: 2, why: { en: "e", fr: "f" } },
    "IR-2": { decision: "reject", points: 2 }
  };
  const both = G.gradeValidity(key, { "IR-1": "accept", "IR-2": "reject" });
  assert.equal(both.total, 4);
  assert.equal(both.percent, 100);
  assert.equal(both.per[0].truth, "accept");
  const mixed = G.gradeValidity(key, { "IR-1": "reject", "IR-2": "reject" });
  assert.equal(mixed.total, 2);
  assert.equal(mixed.per[0].ok, false);
  assert.equal(mixed.per[0].why.fr, "f", "the lead's analysis travels with the result");
  assert.equal(G.gradeValidity(key, {}).total, 0);
});
