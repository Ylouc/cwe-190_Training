"use strict";
/* =====================================================================
   Code-language switcher (C | Java | C#) — the multilingual contract:
   every snippet carries 3 variants with IDENTICAL line numbers (tickets
   quote "line 31"), every file name cited in the prose has a counterpart
   per language, and gloss() leaves no token and no wrong-language file
   name behind. The wrap arithmetic is the same in the three languages
   (fixed-width ints), so the numbers never change.
   Run with: node --test test/*.js
   ===================================================================== */
const test = require("node:test");
const assert = require("node:assert/strict");

const CL = require("../public/codelang.js");
const C = require("../public/content.js");

const LANGS = ["c", "java", "cs"];

function sameLines(v, label) {
  assert.ok(v && v.c && v.java && v.cs, label + ": 3 variants (c, java, cs)");
  assert.strictEqual(v.c.code.length, v.java.code.length, label + ": same line count in Java");
  assert.strictEqual(v.java.code.length, v.cs.code.length, label + ": same line count in C#");
  LANGS.forEach(k => {
    assert.ok(v[k].file, label + "/" + k + ": a file name");
    v[k].code.forEach(line => assert.strictEqual(typeof line, "string", label + "/" + k + ": code lines"));
  });
  const bases = LANGS.map(k => v[k].file.split("/").pop().replace(/\.\w+$/, "").toLowerCase().replace(/_/g, ""));
  assert.strictEqual(new Set(bases).size, 1, label + ": the 3 files are the same module (" + bases.join(", ") + ")");
}

test("every code snippet in the app carries C, Java AND C# variants", () => {
  /* Lab 01 */
  assert.ok(C.LAB.codeVariants, "the Lab code switches too");
  sameLines({ c: { file: "lab/lab.c", code: C.LAB.codeVariants.c },
              java: { file: "lab/Lab.java", code: C.LAB.codeVariants.java },
              cs: { file: "lab/Lab.cs", code: C.LAB.codeVariants.cs } }, "LAB");

  /* Act 1 alerts — or the fixed third-party artifact (Dockerfile) */
  let fixed = 0;
  C.ALERTS.forEach(a => {
    if (a.variants) sameLines(a.variants, a.id);
    else {
      fixed++;
      assert.ok(/Dockerfile$/.test(a.codeFile), a.id + ": only third-party artifacts stay fixed");
      assert.ok(Array.isArray(a.code) && a.code.length >= 3, a.id + ": fixed code still renders");
    }
  });
  assert.strictEqual(fixed, 1, "exactly one fixed artifact (the base-image Dockerfile)");

  /* Act 2 issues + Act 3 review files + Act 4 bugs and candidate fixes */
  C.IGNORES.forEach(x => sameLines(x.variants, x.id));
  C.REVIEWS.forEach(r => r.files.forEach(f => sameLines(f.variants, r.id + "/" + (f.variants.c.file))));
  C.FIXES.forEach(x => {
    sameLines(x.variants, x.id + " (vulnerable)");
    x.options.forEach(o => sameLines(o.variants, x.id + "/" + o.id));
  });
});

test("the line numbers are IDENTICAL across languages (tickets quote them)", () => {
  const spots = [];
  C.ALERTS.forEach(a => { if (a.variants) spots.push([a.id, a.codeFirst, a.codeHot, a.variants.c.code.length]); });
  C.IGNORES.forEach(x => spots.push([x.id, x.codeFirst, x.codeHot, x.variants.c.code.length]));
  C.REVIEWS.forEach(r => r.files.forEach(f => spots.push([r.id, f.first, f.hot, f.variants.c.code.length])));
  spots.forEach(([id, first, hot, len]) => {
    assert.ok(hot >= first && hot < first + len, id + ": the hot line stays inside the excerpt in EVERY language");
  });
});

test("gloss() — files, expressions and consequence tokens follow the language", () => {
  CL.setLang("c");
  assert.strictEqual(CL.gloss("alloc.c:31"), "alloc.c:31");
  assert.strictEqual(CL.gloss("safe_alloc"), "safe_alloc");
  CL.setLang("java");
  assert.strictEqual(CL.gloss("frames.c:64"), "Frames.java:64");
  assert.strictEqual(CL.gloss("alloc.c:31 refuses"), "Alloc.java:31 refuses");
  assert.strictEqual(CL.gloss("nmemb > SIZE_MAX / itemsize"), "nmemb > Integer.MAX_VALUE / itemsize");
  assert.strictEqual(CL.gloss("safe_alloc(nmemb, itemsize)"), "SafeAlloc.alloc(nmemb, itemsize)");
  CL.setLang("cs");
  assert.strictEqual(CL.gloss("alloc.c:31"), "Alloc.cs:31");
  assert.strictEqual(CL.gloss("SIZE_MAX / itemsize"), "int.MaxValue / itemsize");
  assert.strictEqual(CL.gloss("safe_alloc"), "SafeAlloc.Alloc");
  /* longest names first: no collision between Checkout.java and CheckoutController.java */
  assert.strictEqual(CL.gloss("CheckoutController.java then Checkout.java"),
    "CheckoutController.cs then Checkout.cs");
  /* idempotent */
  const once = CL.gloss("alloc.c:31");
  assert.strictEqual(CL.gloss(once), once);
  CL.setLang("c");
});

test("gloss() — the consequence tokens: C = memory corruption, Java/C# = DoS or native", () => {
  const I = require("../public/i18n.js");
  I.setLang("fr");
  CL.setLang("c");
  assert.ok(CL.gloss("{{mem}}").indexOf("tampon") >= 0, "C FR: heap wording");
  assert.ok(CL.gloss("{{memcons}}").indexOf("débordement du tas") >= 0, "C FR: heap overflow consequence");
  CL.setLang("java");
  assert.ok(CL.gloss("{{mem}}").indexOf("Dépassement") >= 0, "Java FR: integer overflow wording");
  assert.ok(CL.gloss("{{memcons}}").indexOf("natif") >= 0, "Java FR: the native-code caveat");
  I.setLang("en");
  CL.setLang("cs");
  assert.ok(CL.gloss("{{memcons}}").indexOf("DoS") >= 0, "C# EN: crash/DoS consequence");
  CL.setLang("c");
});

test("no displayed text keeps a raw token in any of the 3 languages", () => {
  const texts = [];
  C.ALERTS.forEach(a => { texts.push(a.title, a.summary); (a.meta || []).forEach(r => texts.push(r.k, r.v)); });
  C.IGNORES.forEach(x => { texts.push(x.title, x.summary); (x.meta || []).forEach(r => texts.push(r.k, r.v)); });
  C.REVIEWS.forEach(r => {
    texts.push(r.request, r.issue.title, r.issue.summary);
    (r.issue.meta || []).forEach(m => texts.push(m.k, m.v));
    if (r.reach) texts.push(r.reach);
  });
  C.FIXES.forEach(x => { texts.push(x.title, x.summary); (x.meta || []).forEach(r => texts.push(r.k, r.v)); });
  const ans = require("../answers.json");
  Object.keys(ans.ignore || {}).forEach(k => texts.push(ans.ignore[k].why));
  Object.keys(ans.reviews || {}).forEach(k => texts.push(ans.reviews[k].why));
  LANGS.forEach(l => {
    CL.setLang(l);
    texts.forEach(o => {
      [o && o.en, o && o.fr].forEach(s => {
        if (typeof s === "string") {
          assert.ok(CL.gloss(s).indexOf("{{") < 0, l + ": unresolved token in «" + s.slice(0, 50) + "»");
        }
      });
    });
  });
  CL.setLang("c");
});

test("every file cited in the app has a counterpart per language (or is third-party)", () => {
  const FIXED = ["Dockerfile", "sm2_crypt.c"];          // upstream/config: never switches
  const known = new Set(FIXED);
  Object.keys(CL.FILES).forEach(k => {
    known.add(k);
    LANGS.forEach(l => known.add(CL.FILES[k][l]));
  });
  const dump = JSON.stringify(C) + JSON.stringify(require("../answers.json"));
  const cited = dump.match(/\b[\w./-]*[\w-]+\.(?:c|java|cs|js)\b/g) || [];
  const missing = Array.from(new Set(cited.map(s => s.split("/").pop()))).filter(n => !known.has(n));
  assert.deepEqual(missing, [], "files without a per-language counterpart: " + missing.join(", "));
});
