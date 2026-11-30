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

test("triage grading — verdicts, dedup, top-3 vs risk, justifications", () => {
  const answers = {
    "AL-1042": { risk: 780, verdict: "fix-p1", why: {} },
    "AL-1049": { risk: 240, verdict: "fp", why: {} },
    "AL-2101": { risk: 760, verdict: "fix-p1", why: {} },
    "AL-2102": { risk: 760, verdict: "dup", dupOf: "AL-2101", why: {} },
    "AL-2107": { risk: 985, verdict: "fix-p1", why: {} },
    "AL-2113": { risk: 440, verdict: "accept", why: {} }
  };
  const submissions = [
    { id: "AL-2107", verdict: "fix-p1", justif: "", rank: 1 },
    { id: "AL-1042", verdict: "fix-p1", justif: "", rank: 2 },
    { id: "AL-2101", verdict: "fix-p1", justif: "", rank: 3 },
    { id: "AL-2102", verdict: "dup", dupOf: "AL-2101", justif: "", rank: 4 },
    { id: "AL-2113", verdict: "accept", justif: "retirement planned end of quarter, owner named", rank: 5 },
    { id: "AL-1049", verdict: "fp", justif: "too short", rank: 6 }
  ];
  const r = G.gradeTriage(submissions, answers);
  assert.equal(r.totals.verdictsOk, 6);        // all 6 verdicts right (justification scored apart)
  assert.equal(r.totals.justifsTotal, 2);      // fp + accept cards
  assert.equal(r.totals.justifsOk, 1);         // accept justified, fp justification < 20 chars
  assert.equal(r.ranking.top3Match, 3);        // 2107/2101/1042 in risk order
  assert.equal(r.totals.max, 6 + 3 + 2);
  const card = r.cards.find(c => c.id === "AL-2102");
  assert.equal(card.verdictOk, true);          // dup with the right parent
  const bad = G.gradeTriage([{ id: "AL-2102", verdict: "dup", dupOf: "AL-2107", rank: 1 }], answers);
  assert.equal(bad.cards.find(c => c.id === "AL-2102").verdictOk, false);
});
