"use strict";
/* =====================================================================
   test/lab.test.js — the pedagogical numbers of LAB 01 must never drift.
   These assertions are the contract between content.js and the story:
   one row too many, a 32-bit wrap of 32,704, and an overflow of 67,296
   bytes into the neighbour.
   ===================================================================== */

const test = require("node:test");
const assert = require("node:assert");
const M = require("../public/math.js");
const C = require("../public/content.js");

test("LAB 01 — 42,950 × 100,000 wraps to 32,704 in uint32", () => {
  const exact = 42950n * 100000n;
  assert.strictEqual(exact, 4295000000n);
  assert.strictEqual(M.wrapU32(exact), 32704n);
  assert.strictEqual(M.wrapI32(exact), 32704n);
  // one fewer row fits: this is the "one row too many" of the title
  const fits = 42949n * 100000n;
  assert.strictEqual(fits, 4294900000n);
  assert.ok(fits <= M.U32MAX);
  assert.ok(exact > M.U32MAX);
});

test("LAB 01 — the wrapped buffer cannot hold a single row", () => {
  const S = C.LAB.scenario;
  assert.strictEqual(S.count, 42950);
  assert.strictEqual(S.rowSize, 100000);
  assert.strictEqual(S.wrapped, 32704);
  assert.strictEqual(S.overflowPerRow, 67296);
  assert.ok(S.rowSize > S.wrapped, "one row is wider than the whole buffer");
  assert.strictEqual(S.rowSize - S.wrapped, S.overflowPerRow);
  assert.strictEqual(BigInt(S.rowSize) - BigInt(S.wrapped), 67296n);
});

test("LAB 01 — the gap between wanted and allocated is exactly 2^32", () => {
  const S = C.LAB.scenario;
  assert.strictEqual(S.exact, 4295000000);
  assert.strictEqual(S.capacity, 4294967296);
  assert.strictEqual(S.maxRows, 42949);
  assert.strictEqual(BigInt(S.exact) - BigInt(S.wrapped), 1n << 32n);
  assert.strictEqual(BigInt(S.gap), 1n << 32n);
});
