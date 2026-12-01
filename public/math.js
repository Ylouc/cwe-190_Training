"use strict";
/* =====================================================================
   Shared integer arithmetic — used by the server (require) AND the
   browser (script tag). ONE definition of the wrap rules: the screen
   and the grading can never drift apart.
   ===================================================================== */
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.SPRINT_MATH = api;
})(typeof self !== "undefined" ? self : this, function () {

  const M32 = 4294967296n;                 // 2^32
  const M64 = 18446744073709551616n;       // 2^64
  const I32MAX = 2147483647n;              // 2^31 - 1
  const U32MAX = 4294967295n;              // 2^32 - 1
  const I64MAX = 9223372036854775807n;     // 2^63 - 1

  function isInt(s) { return /^\d+$/.test(String(s == null ? "" : s).trim()); }

  function toBig(s) {
    try { return BigInt(String(s).trim()); } catch (e) { return null; }
  }

  /* Splits a BigInt on the 32-bit boundary: low 32 bits (kept) + the
     bits the register throws away (the "?" on screen). */
  function split32(b) {
    let u = ((b % M32) + M32) % M32;
    return { low: u, lost: (b - u) / M32 };
  }

  function wrapI32(b) {
    let w = ((b % M32) + M32) % M32;
    if (w >= 2147483648n) w -= M32;
    return w;
  }

  function wrapU32(b) { return ((b % M32) + M32) % M32; }

  function wrapI64(b) {
    let w = ((b % M64) + M64) % M64;
    if (w >= 9223372036854775808n) w -= M64;
    return w;
  }

  /* Accepts "21 474", "21,474.83", "21 474,83", "21474.83"…
     Returns a Number (may be fractional) or null. */
  function parseLooseNumber(raw) {
    let s = String(raw == null ? "" : raw).trim();
    if (!s) return null;
    s = s.replace(/[\s  ']/g, "");
    if (s.includes(",") && s.includes(".")) {
      // the right-most separator is the decimal one
      s = s.lastIndexOf(",") > s.lastIndexOf(".")
        ? s.replace(/\./g, "").replace(",", ".")
        : s.replace(/,/g, "");
    } else if (s.includes(",")) {
      s = /^[0-9]+(,[0-9]{3})+$/.test(s) ? s.replace(/,/g, "") : s.replace(",", ".");
    }
    if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }

  return {
    M32, M64, I32MAX, U32MAX, I64MAX,
    isInt, toBig, split32, wrapI32, wrapU32, wrapI64, parseLooseNumber
  };
});
