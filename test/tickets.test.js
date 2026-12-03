"use strict";
/* =====================================================================
   Acts 2 & 3 — the ignore-request material: structure, NO answer leak,
   and every displayed number exact (arithmetic contracts).
   The answers live ONLY in answers.json (outside git):
     answers.ignore.<ID>.verdict   (Act 2: the dev's qualification)
     answers.reviews.<ID>.decision (Act 3: the lead's accept/reject)
   These tests prove the MATH and the content shape, never an answer.
   Run with: node --test test/*.js
   ===================================================================== */
const test = require("node:test");
const assert = require("node:assert/strict");

const M = require("../public/math.js");
const C = require("../public/content.js");

const NO_ANSWER = ["verdict", "truth", "answer", "decision", "risk", "why", "pts", "points"];

test("Act 2 — six Snyk issues to write a request on, all bilingual", () => {
  assert.equal(C.IGNORES.length, 6, "six issues");
  const ids = C.IGNORES.map(x => x.id);
  assert.equal(new Set(ids).size, 6, "unique issue ids");
  C.IGNORES.forEach(x => {
    ["title", "summary"].forEach(k => {
      assert.ok(x[k] && x[k].en && x[k].fr, x.id + "." + k + " must be bilingual");
    });
    assert.ok(Array.isArray(x.meta) && x.meta.length === 9, x.id + " carries the 9 project-detail rows");
    x.meta.forEach(r => assert.ok(r.k.en && r.k.fr && r.v.en && r.v.fr, x.id + " meta rows are bilingual"));
    const v = x.variants;
    assert.ok(v && v.c && v.java && v.cs, x.id + " carries C, Java AND C# code");
    assert.strictEqual(v.c.code.length, v.java.code.length, x.id + " same line count in Java");
    assert.strictEqual(v.java.code.length, v.cs.code.length, x.id + " same line count in C#");
    assert.ok(v.c.code.length >= 3, x.id + " carries a code excerpt");
    ["c", "java", "cs"].forEach(k => assert.ok(v[k].file.indexOf("/") > 0, x.id + "/" + k + " file path"));
    assert.ok(x.flow.length >= 3, x.id + " carries a data flow");
    assert.ok(x.codeFirst > 0 && x.codeHot >= x.codeFirst, x.id + " flags one code line");
  });
  assert.ok(C.IGNORE && C.IGNORE.takeaway && C.IGNORE.takeaway.en && C.IGNORE.takeaway.fr,
    "the Act 2 takeaway sentence exists");
});

test("Act 3 — six teammate requests to review, code in several files", () => {
  assert.equal(C.REVIEWS.length, 6, "six ignore requests to review");
  const ids = C.REVIEWS.map(x => x.id);
  assert.equal(new Set(ids).size, 6, "unique request ids");
  C.REVIEWS.forEach(x => {
    ["en", "fr"].forEach(l => assert.ok(x.request && x.request[l], x.id + ".request bilingual"));
    assert.ok(x.author && x.author.name && x.author.team, x.id + " names its author");
    ["title", "summary"].forEach(k => {
      assert.ok(x.issue[k] && x.issue[k].en && x.issue[k].fr, x.id + ".issue." + k + " bilingual");
    });
    assert.ok(Array.isArray(x.issue.meta) && x.issue.meta.length === 9, x.id + " carries the 9 project-detail rows");
    x.issue.meta.forEach(r => assert.ok(r.k.en && r.k.fr && r.v.en && r.v.fr, x.id + " meta rows bilingual"));
    assert.ok(x.issue.sev && x.issue.epss && x.issue.epssPct != null,
      x.id + " carries the Snyk inputs (severity, EPSS, percentile)");
    assert.ok(["fp", "accept"].indexOf(x.claim) >= 0, x.id + ".claim is what the dev claims (visible)");
    assert.ok(Array.isArray(x.files) && x.files.length >= 2, x.id + " carries SEVERAL files (tabs)");
    x.files.forEach(f => {
      const fv = f.variants;
      assert.ok(fv && fv.c && fv.java && fv.cs, x.id + " file in 3 languages");
      assert.ok(fv.c.file.indexOf("/") > 0, x.id + " file path shown");
      assert.strictEqual(fv.c.code.length, fv.java.code.length, x.id + " same line count in Java");
      assert.strictEqual(fv.java.code.length, fv.cs.code.length, x.id + " same line count in C#");
      assert.ok(fv.c.code.length >= 3, x.id + "/" + fv.c.file + " code excerpt");
      assert.ok(f.first > 0 && f.hot >= f.first, x.id + "/" + fv.c.file + " flags one line");
    });
  });
  assert.ok(C.REVIEW && C.REVIEW.takeaway && C.REVIEW.takeaway.en && C.REVIEW.takeaway.fr,
    "the Act 3 takeaway sentence exists");
});

test("the answer never travels in the content (Act 2 issues, Act 3 requests)", () => {
  C.IGNORES.forEach(x => NO_ANSWER.forEach(k => {
    assert.ok(!(k in x), "IGNORES " + x.id + " must not carry '" + k + "'");
  }));
  C.REVIEWS.forEach(x => {
    NO_ANSWER.forEach(k => assert.ok(!(k in x), "REVIEWS " + x.id + " must not carry '" + k + "'"));
    x.files.forEach(f => NO_ANSWER.forEach(k => {
      assert.ok(!(k in f), "REVIEWS " + x.id + "/" + f.name + " must not carry '" + k + "'");
    }));
  });
});

test("arithmetic contracts — the numbers behind the requests and analyses are exact", () => {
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

  // the internal rollup CAN wrap (that one is real): 10^6 × 8 000 past 2^32
  assert.equal(1000000n * 8000n, 8000000000n);
  assert.ok(8000000000n > M.M32);
  assert.equal(M.wrapU32(8000000000n), 3705032704n);

  // the checkout CAN wrap too: 250 000 × 9 000 past 2^31, stored negative
  assert.equal(250000n * 9000n, 2250000000n);
  assert.ok(2250000000n > M.I32MAX);
  assert.equal(M.wrapI32(2250000000n), -2044967296n);

  // double 12-bit mask: w, h ≤ 4 095 → pixels × 4 stays far below 2^31
  assert.equal(4095n * 4095n, 16769025n);
  assert.equal(4095n * 4095n * 4n, 67076100n);
  assert.ok(67076100n < M.I32MAX);

  // SQL bound upstream: LIMIT 5000 × a 4 096-byte record
  assert.equal(5000n * 4096n, 20480000n);
  assert.ok(20480000n < M.I32MAX);
});

test("arithmetic contracts — the canonical guard refuses exactly the wrapping pairs", () => {
  // unsigned:  itemsize > SIZE_MAX / nmemb    ⟺  nmemb × itemsize > SIZE_MAX
  const U32MAX = M.M32 - 1n;
  const firesU = (n, it) => it > U32MAX / n;
  const wrapsU = (n, it) => n * it > U32MAX;
  // signed:  qty > Integer.MAX_VALUE / price  ⟺  qty × price > 2^31 − 1
  const firesS = (q, p) => p !== 0n && q > M.I32MAX / p;
  const wrapsS = (q, p) => q * p > M.I32MAX;

  let checked = 0;
  for (let n = 1; n <= 250; n++) {
    for (const it of [1n, 2n, 999n, 65535n, 100000n, 2147483647n, 4294967295n]) {
      assert.equal(firesU(BigInt(n), it), wrapsU(BigInt(n), it), n + " × " + it);
      checked++;
    }
    for (const p of [1n, 2n, 999n, 65535n, 9999999n, 2147483647n]) {
      assert.equal(firesS(BigInt(n), p), wrapsS(BigInt(n), p), n + " × " + p);
      checked++;
    }
  }
  assert.ok(checked > 2000, "both guard shapes checked broadly");
  // boundary pairs, exact
  assert.equal(firesU(42950n, 100000n), true);    // 42 950 × 100 000 = 2^32 + 32 704
  assert.equal(firesU(42949n, 100000n), false);   // 42 949 × 100 000 = 4 294 900 000 (fits)
});

test("Act 4 — five bugs, four candidate fixes each, in 3 languages", () => {
  assert.equal(C.FIXES.length, 5, "five bugs to fix");
  const ids = C.FIXES.map(x => x.id);
  assert.equal(new Set(ids).size, 5, "unique bug ids");
  C.FIXES.forEach(x => {
    ["title", "summary"].forEach(k => {
      assert.ok(x[k] && x[k].en && x[k].fr, x.id + "." + k + " must be bilingual");
    });
    assert.ok(Array.isArray(x.meta) && x.meta.length === 9, x.id + " carries the 9 project-detail rows");
    assert.ok(x.sev && x.cvss && x.epss && x.flow && x.flow.length === 3, x.id + " carries the Snyk inputs and a data flow");
    assert.ok(x.where && x.where.indexOf("/") > 0, x.id + " points at file:line");
    assert.ok(x.first > 0 && x.hot >= x.first, x.id + " flags the vulnerable line");
    const v = x.variants;
    assert.ok(v && v.c && v.java && v.cs, x.id + " vulnerable code in 3 languages");
    assert.strictEqual(v.c.code.length, v.java.code.length, x.id + " same line count in Java");
    assert.strictEqual(v.java.code.length, v.cs.code.length, x.id + " same line count in C#");
    assert.ok(Array.isArray(x.options) && (x.options.length === 3 || x.options.length === 4),
      x.id + " carries 3-4 candidate fixes");
    x.options.forEach(o => {
      assert.ok(/^[a-d]$/.test(o.id), x.id + " options are neutrally labelled a/b/c/d");
      NO_ANSWER.concat(["right"]).forEach(k => {
        assert.ok(!(k in o), x.id + "/" + o.id + " must not carry '" + k + "'");
      });
      const ov = o.variants;
      assert.ok(ov && ov.c && ov.java && ov.cs, x.id + "/" + o.id + " in 3 languages");
      assert.strictEqual(ov.c.code.length, ov.java.code.length, x.id + "/" + o.id + " same line count in Java");
      assert.strictEqual(ov.java.code.length, ov.cs.code.length, x.id + "/" + o.id + " same line count in C#");
      assert.ok(ov.c.code.length >= 1 && ov.c.code.length <= 4, x.id + "/" + o.id + " stays a fragment");
    });
  });
  NO_ANSWER.concat(["right"]).forEach(k => {
    C.FIXES.forEach(x => assert.ok(!(k in x), x.id + " must not carry '" + k + "'"));
  });
  assert.ok(C.FIX && C.FIX.takeaway && C.FIX.takeaway.en && C.FIX.takeaway.fr, "the Act 4 takeaway exists");
});
