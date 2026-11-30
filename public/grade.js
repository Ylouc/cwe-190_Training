"use strict";
/* =====================================================================
   Grading engine — pure functions, used by the server (require) AND the
   browser (practice feedback). The answer key itself lives outside the
   repo in answers.json (see answers.sample.json).
   ===================================================================== */
(function (root, factory) {
  const api = factory(typeof require === "function" ? require("./math.js") : root.SPRINT_MATH);
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.SPRINT_GRADE = api;
})(typeof self !== "undefined" ? self : this, function (M) {

  const { isInt, toBig, wrapI32, wrapU32, parseLooseNumber } = M;

  /* ------------------------------------------------------------------
     Exercise rules (declarative — lives in answers.json)

     { type:"wrapNegative" }            a*b stored negative in int32
     { type:"wrapZero" }                a*b wraps back to exactly 0 (uint32)
     { type:"number", value, mode }     mode "floor" | "exact" | "tol", tol
     { type:"choice", value:"optId" }   MCQ option id
     ------------------------------------------------------------------ */
  function evaluateExercise(rule, p) {
    if (!rule || !rule.type) return { ok: false, code: "format" };

    if (rule.type === "wrapNegative") {
      if (!isInt(p.a) || !isInt(p.b)) return { ok: false, code: "format" };
      const a = toBig(p.a), b = toBig(p.b);
      if (a < 1n || b < 1n) return { ok: false, code: "format" };
      const exact = a * b;
      if (exact <= M.I32MAX) return { ok: false, code: "too-small" };
      return wrapI32(exact) < 0n
        ? { ok: true, code: "ok" }
        : { ok: false, code: "sign" };
    }

    if (rule.type === "wrapZero") {
      if (!isInt(p.a) || !isInt(p.b)) return { ok: false, code: "format" };
      const a = toBig(p.a), b = toBig(p.b);
      if (a < 1n || b < 1n || a >= M.M32 || b >= M.M32) return { ok: false, code: "format" };
      const exact = a * b;
      if (exact < M.M32) return { ok: false, code: "too-small" };
      return wrapU32(exact) === 0n
        ? { ok: true, code: "ok" }
        : { ok: false, code: "residual" };
    }

    if (rule.type === "number") {
      const n = parseLooseNumber(p.x);
      if (n === null) return { ok: false, code: "format" };
      const v = Number(rule.value);
      const mode = rule.mode || "exact";
      let ok;
      if (mode === "floor") ok = Math.floor(n) === v;
      else if (mode === "tol") ok = Math.abs(n - v) <= Number(rule.tol || 0);
      else ok = n === v;
      if (ok) return { ok: true, code: "ok" };
      return { ok: false, code: Math.floor(n) > v ? "too-big" : "too-small" };
    }

    if (rule.type === "choice") {
      const c = String(p.choice || "").trim();
      if (!c) return { ok: false, code: "format" };
      return c === String(rule.value)
        ? { ok: true, code: "ok" }
        : { ok: false, code: "wrong-choice" };
    }

    return { ok: false, code: "format" };
  }

  /* ------------------------------------------------------------------
     Act 1 — triage grading.
     submissions: [{ id, verdict, dupOf, justif, rank }]  (12 cards)
     answers.alerts: { "AL-xxxx": { risk, verdict, dupOf?, why } }
     verdicts: fix-p1 | fix-p2 | fix-p3 | fp | accept | dup | close
     ------------------------------------------------------------------ */
  const JUSTIF_MIN = 20;
  const JUSTIF_VERDICTS = ["fp", "accept"];

  function gradeTriage(submissions, answersAlerts) {
    const byId = {};
    (submissions || []).forEach(s => { if (s && s.id) byId[s.id] = s; });
    const ids = Object.keys(answersAlerts || {});

    const cards = ids.map(id => {
      const exp = answersAlerts[id] || {};
      const you = byId[id] || {};
      const verdict = String(you.verdict || "");
      let verdictOk = verdict === exp.verdict;
      if (verdictOk && exp.verdict === "dup") verdictOk = String(you.dupOf || "") === String(exp.dupOf || "");

      let justifOk = true, justifRequired = false;
      if (JUSTIF_VERDICTS.indexOf(exp.verdict) >= 0) {
        justifRequired = true;
        justifOk = JUSTIF_VERDICTS.indexOf(verdict) >= 0 &&
          String(you.justif || "").trim().length >= JUSTIF_MIN;
      }
      return {
        id,
        yourVerdict: verdict || null,
        yourDupOf: you.dupOf || null,
        yourJustif: String(you.justif || "").trim(),
        yourRank: Number(you.rank) || 99,
        verdictOk: !!verdictOk,
        justifOk: !!justifOk,
        justifRequired,
        expected: { verdict: exp.verdict, dupOf: exp.dupOf || null, risk: exp.risk, why: exp.why }
      };
    });

    /* platform priority = descending risk /1000 */
    const platformOrder = cards.slice().sort((a, b) => (b.expected.risk || 0) - (a.expected.risk || 0)).map(c => c.id);
    const yourOrder = cards.slice().sort((a, b) => a.yourRank - b.yourRank).map(c => c.id);
    const top3 = platformOrder.slice(0, 3);
    const yourTop3 = yourOrder.slice(0, 3);
    const top3Match = yourTop3.filter(id => top3.indexOf(id) >= 0).length;

    const verdictsOk = cards.filter(c => c.verdictOk).length;
    const justifsOk = cards.filter(c => c.justifRequired && c.justifOk).length;
    const justifsTotal = cards.filter(c => c.justifRequired).length;

    const max = ids.length + 3 + justifsTotal;
    const total = verdictsOk + top3Match + justifsOk;

    return {
      cards,
      ranking: { yourOrder, platformOrder, top3, yourTop3, top3Match },
      totals: {
        verdictsOk, verdictsTotal: ids.length,
        top3Match, top3Total: 3,
        justifsOk, justifsTotal,
        total, max,
        percent: max ? Math.round(100 * total / max) : 0
      }
    };
  }

  return { evaluateExercise, gradeTriage, JUSTIF_MIN, JUSTIF_VERDICTS };
});
