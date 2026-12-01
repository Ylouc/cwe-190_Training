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
     Act 1 — priority-order grading (5 tickets).
     order: [id, …] in the participant's priority order (position 1 first)
     answersAlerts: { "AL-xxxx": { risk, why } }  — risk /1000, platform
     order = risk DESCENDING.
     Scoring per ticket: exact position 2 pts, ±1 position 1 pt, else 0.
     ------------------------------------------------------------------ */
  function gradePriorityOrder(answersAlerts, order) {
    const ids = Object.keys(answersAlerts || {});
    const platformOrder = ids.slice().sort((a, b) =>
      (Number((answersAlerts[b] || {}).risk) || 0) - (Number((answersAlerts[a] || {}).risk) || 0));

    const yourOrder = (order || []).filter(id => ids.indexOf(String(id)) >= 0).map(String);
    ids.forEach(id => { if (yourOrder.indexOf(id) < 0) yourOrder.push(id); }); // safety net

    const per = yourOrder.map((id, i) => {
      const p = platformOrder.indexOf(id);          // 0-based platform position
      const delta = Math.abs(i - p);
      const pts = delta === 0 ? 2 : (delta === 1 ? 1 : 0);
      return {
        id,
        you: i + 1,
        platform: p + 1,
        delta,
        pts,
        risk: (answersAlerts[id] || {}).risk,
        why: (answersAlerts[id] || {}).why || { en: "", fr: "" }
      };
    });

    const total = per.reduce((s, r) => s + r.pts, 0);
    const max = ids.length * 2;
    return {
      per,
      yourOrder,
      platformOrder,
      total,
      max,
      percent: max ? Math.round(100 * total / max) : 0
    };
  }

  /* ------------------------------------------------------------------
     Act 2 — validity grading (6 dev tickets, FP or TP).
     verdicts: { "TCK-xxx": "fp" | "tp" }
     answersTickets: { "TCK-xxx": { verdict:"fp"|"tp", points, why } }
     Scoring per ticket: correct verdict = its points (default 2), else 0.
     The proof line is stored and shown, never auto-graded.
     ------------------------------------------------------------------ */
  function gradeValidity(answersTickets, verdicts) {
    const keys = answersTickets || {};
    const ids = Object.keys(keys);
    const V = (v) => String(v == null ? "" : v).trim().toLowerCase();
    const per = ids.map(id => {
      const key = keys[id] || {};
      const truth = V(key.verdict != null ? key.verdict : key.decision);   // fp/tp or accept/reject
      const you = V((verdicts || {})[id]);
      const ok = !!truth && you === truth;
      return {
        id,
        you,
        truth,
        ok,
        pts: ok ? (Number(key.points) || 2) : 0,
        why: key.why || { en: "", fr: "" },
        whyNot: key.whyNot || null           // Act 4: one line per trap
      };
    });
    const total = per.reduce((s, r) => s + r.pts, 0);
    const max = ids.reduce((s, id) => s + (Number((keys[id] || {}).points) || 2), 0);
    return { per, total, max, percent: max ? Math.round(100 * total / max) : 0 };
  }

  return { evaluateExercise, gradePriorityOrder, gradeValidity };

});
