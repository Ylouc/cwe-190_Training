"use strict";
/* =====================================================================
   Act 2 — the six dev tickets: structure, NO answer leak, and every
   displayed number exact (arithmetic contracts).
   The FP/TP verdicts live ONLY in answers.json (outside git): these
   tests prove the MATH and the content shape, never a verdict.
   Run with: node --test test/*.js
   ===================================================================== */
const test = require("node:test");
const assert = require("node:assert/strict");

const M = require("../public/math.js");
const C = require("../public/content.js");

test("Act 2 — six dev tickets, ids unique and every field bilingual", () => {
  assert.equal(C.TICKETS.length, 6, "six tickets to judge");
  const ids = C.TICKETS.map(x => x.id);
  assert.equal(new Set(ids).size, 6, "unique ticket ids");
  C.TICKETS.forEach(x => {
    ["title", "summary", "context"].forEach(k => {
      assert.ok(x[k] && x[k].en && x[k].fr, x.id + "." + k + " must be bilingual");
    });
    assert.ok(Array.isArray(x.code) && x.code.length >= 3, x.id + " carries a code excerpt");
    assert.ok(x.flow.length >= 3, x.id + " carries a data flow");
    assert.ok(x.codeFirst > 0 && x.codeHot >= x.codeFirst, x.id + " flags one code line");
    assert.ok(x.sev && x.cvss && x.epss, x.id + " carries the Snyk tiles");
    (x.reach ? [x.reach] : []).forEach(r => assert.ok(r.en && r.fr, x.id + ".reach bilingual"));
  });
  assert.ok(C.VALIDITY && C.VALIDITY.takeaway && C.VALIDITY.takeaway.en && C.VALIDITY.takeaway.fr,
    "the debrief takeaway sentence exists");
});

test("Act 2 — the verdict never travels in the content", () => {
  C.TICKETS.forEach(x => {
    ["verdict", "truth", "answer", "risk", "why", "pts", "points"].forEach(k => {
      assert.ok(!(k in x), x.id + " must not carry '" + k + "'");
    });
  });
});

test("arithmetic contracts — the numbers behind the proofs are exact", () => {
  // signed business amount: a positive product can be stored negative
  assert.equal(300000n * 8000n, 2400000000n);
  assert.ok(2400000000n > M.I32MAX);
  assert.equal(M.wrapI32(2400000000n), -1894967296n);

  // 16-bit mask: w ≤ 65 535 → w × 4 stays far below 2^31
  assert.equal(65535n * 4n, 262140n);
  assert.ok(262140n < M.I32MAX);

  // ghost allocation: 65 536 × 65 536 = 2^32 → the uint32 register keeps 0
  assert.equal(65536n * 65536n, 4294967296n);
  assert.equal(M.wrapU32(65536n * 65536n), 0n);

  // bounded upstream: 200 × 9 999 999 stays below 2^31
  assert.equal(200n * 9999999n, 1999999800n);
  assert.ok(1999999800n < M.I32MAX);
});

test("arithmetic contracts — the canonical guard rejects exactly the wrapping pairs", () => {
  // guard:  itemsize > SIZE_MAX / nmemb   (integer division)
  //   fires  ⟺  nmemb × itemsize > SIZE_MAX
  const U32MAX = M.M32 - 1n;
  const fires = (nmemb, itemsize) => itemsize > U32MAX / nmemb;
  const wraps = (nmemb, itemsize) => nmemb * itemsize > U32MAX;
  let checked = 0;
  for (let n = 1; n <= 250; n++) {
    for (const it of [1n, 2n, 999n, 65535n, 100000n, 2147483647n, 4294967295n]) {
      assert.equal(fires(BigInt(n), it), wraps(BigInt(n), it), n + " × " + it);
      checked++;
    }
  }
  assert.ok(checked > 1000, "property checked broadly");
  // boundary pairs, exact
  assert.equal(fires(42950n, 100000n), true);    // 42 950 × 100 000 = 2^32 + 32 704
  assert.equal(fires(42949n, 100000n), false);   // 42 949 × 100 000 = 4 294 900 000 (fits)
});

test("Act 3 — six ignore requests, ids unique and every field bilingual", () => {
  assert.equal(C.IGNORES.length, 6, "six Snyk issues to request an ignore on");
  const ids = C.IGNORES.map(x => x.id);
  assert.equal(new Set(ids).size, 6, "unique issue ids");
  C.IGNORES.forEach(x => {
    ["title", "summary", "context"].forEach(k => {
      assert.ok(x[k] && x[k].en && x[k].fr, x.id + "." + k + " must be bilingual");
    });
    assert.ok(Array.isArray(x.code) && x.code.length >= 3, x.id + " carries a code excerpt");
    assert.ok(x.flow.length >= 3, x.id + " carries a data flow");
    assert.ok(x.codeFirst > 0 && x.codeHot >= x.codeFirst, x.id + " flags one code line");
  });
  assert.ok(C.IGNORE && C.IGNORE.takeaway && C.IGNORE.takeaway.en && C.IGNORE.takeaway.fr,
    "the debrief takeaway sentence exists");
});

test("Act 3 — the verdict never travels in the content either", () => {
  C.IGNORES.forEach(x => {
    ["verdict", "truth", "answer", "risk", "why", "pts", "points"].forEach(k => {
      assert.ok(!(k in x), x.id + " must not carry '" + k + "'");
    });
  });
});

test("arithmetic contracts — the numbers behind the ignore requests are exact", () => {
  // double 12-bit mask: w, h ≤ 4 095 → pixels × 4 stays far below 2^31
  assert.equal(4095n * 4095n, 16769025n);
  assert.equal(4095n * 4095n * 4n, 67076100n);
  assert.ok(67076100n < M.I32MAX);

  // SQL bound upstream: LIMIT 5000 × a 4 096-byte record
  assert.equal(5000n * 4096n, 20480000n);
  assert.ok(20480000n < M.I32MAX);

  // the internal rollup CAN wrap (that one is real): 10^6 × 8 000 past 2^32
  assert.equal(1000000n * 8000n, 8000000000n);
  assert.ok(8000000000n > M.M32);
  assert.equal(M.wrapU32(8000000000n), 3705032704n);

  // the admin reconcile CAN wrap too: 250 000 × 9 000 past 2^31, stored negative
  assert.equal(250000n * 9000n, 2250000000n);
  assert.ok(2250000000n > M.I32MAX);
  assert.equal(M.wrapI32(2250000000n), -2044967296n);
});

test("arithmetic contracts — the SIGNED guard refuses exactly the wrapping pairs", () => {
  // guard:  price != 0 && qty > Integer.MAX_VALUE / price   (positive operands)
  //   fires  ⟺  qty × price > 2^31 − 1
  const fires = (qty, price) => price !== 0n && qty > M.I32MAX / price;
  const wraps = (qty, price) => qty * price > M.I32MAX;
  let checked = 0;
  for (let q = 1; q <= 250; q++) {
    for (const p of [1n, 2n, 999n, 65535n, 9999999n, 2147483647n]) {
      assert.equal(fires(BigInt(q), p), wraps(BigInt(q), p), q + " × " + p);
      checked++;
    }
  }
  assert.ok(checked > 1000, "property checked broadly");
});
