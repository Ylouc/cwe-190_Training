"use strict";
/* =====================================================================
   Ambassador Sprint — CODE LANGUAGE switcher (C | Java | C#)

   One global choice (top-right, persisted): every code snippet, every
   file name and every consequence sentence follows it. The three
   languages share the SAME CWE-190 mechanism — fixed-width integers that
   wrap silently (JLS §15.18, ECMA unchecked context) — so the line
   numbers stay IDENTICAL across variants (tickets quote "line 31").
   The consequences differ and follow the language:
     C        → undersized malloc → heap overflow → code execution
     Java/C#  → undersized array → crash/DoS or silent truncation —
                memory corruption only when the size reaches native code.
   gloss() substitutes file names, quoted expressions and the two
   consequence tokens ({{mem}}, {{memcons}}) in EVERY displayed text —
   including the facilitator analyses from answers.json at reveal time.
   ===================================================================== */
(function (root) {
  const LANGS = ["c", "java", "cs"];
  const STORE = "spr_code_lang";
  let lang = "c";
  const HOOKS = [];

  /* canonical name (as written in the texts) → per-language counterpart */
  const FILES = {
    "upng.js":              { c: "upng.c", java: "Upng.java", cs: "Upng.cs" },
    "CreditNoteBatcher.java": { c: "credit_note_batcher.c", java: "CreditNoteBatcher.java", cs: "CreditNoteBatcher.cs" },
    "dump.c":               { c: "dump.c", java: "Dump.java", cs: "Dump.cs" },
    "exporter.c":           { c: "exporter.c", java: "Exporter.java", cs: "Exporter.cs" },
    "InvoiceLine.java":     { c: "invoice_line.c", java: "InvoiceLine.java", cs: "InvoiceLine.cs" },
    "rollup.c":             { c: "rollup.c", java: "Rollup.java", cs: "Rollup.cs" },
    "atlas.c":              { c: "atlas.c", java: "Atlas.java", cs: "Atlas.cs" },
    "RowBuffer.java":       { c: "row_buffer.c", java: "RowBuffer.java", cs: "RowBuffer.cs" },
    "ReportQuery.java":     { c: "report_query.c", java: "ReportQuery.java", cs: "ReportQuery.cs" },
    "ReconcileJob.java":    { c: "reconcile_job.c", java: "ReconcileJob.java", cs: "ReconcileJob.cs" },
    "frames.c":             { c: "frames.c", java: "Frames.java", cs: "Frames.cs" },
    "alloc.c":              { c: "alloc.c", java: "Alloc.java", cs: "Alloc.cs" },
    "preview.c":            { c: "preview.c", java: "Preview.java", cs: "Preview.cs" },
    "upload.c":             { c: "upload.c", java: "Upload.java", cs: "Upload.cs" },
    "checksum.c":           { c: "checksum.c", java: "Checksum.java", cs: "Checksum.cs" },
    "CheckoutController.java": { c: "checkout_controller.c", java: "CheckoutController.java", cs: "CheckoutController.cs" },
    "Checkout.java":        { c: "checkout.c", java: "Checkout.java", cs: "Checkout.cs" },
    "RefundCalculator.java": { c: "refund_calculator.c", java: "RefundCalculator.java", cs: "RefundCalculator.cs" },
    "RefundController.java": { c: "refund_controller.c", java: "RefundController.java", cs: "RefundController.cs" },
    "CartTotal.java":       { c: "cart_total.c", java: "CartTotal.java", cs: "CartTotal.cs" },
    "ItemDto.java":         { c: "item_dto.c", java: "ItemDto.java", cs: "ItemDto.cs" },
    "resize.c":             { c: "resize.c", java: "Resize.java", cs: "Resize.cs" },
    "RefundTotal.java":     { c: "refund_total.c", java: "RefundTotal.java", cs: "RefundTotal.cs" },
    "dump_offset.c":        { c: "dump_offset.c", java: "DumpOffset.java", cs: "DumpOffset.cs" },
    "GrowthBuffer.java":    { c: "growth_buffer.c", java: "GrowthBuffer.java", cs: "GrowthBuffer.cs" },
    "running_total.c":      { c: "running_total.c", java: "RunningTotal.java", cs: "RunningTotal.cs" },

    /* quoted expressions and helper names in the prose */
    "safe_alloc":           { c: "safe_alloc", java: "SafeAlloc.alloc", cs: "SafeAlloc.Alloc" },
    "SIZE_MAX / itemsize":  { c: "SIZE_MAX / itemsize", java: "Integer.MAX_VALUE / itemsize", cs: "int.MaxValue / itemsize" },
    "SIZE_MAX / nmemb":     { c: "SIZE_MAX / nmemb", java: "Integer.MAX_VALUE / nmemb", cs: "int.MaxValue / nmemb" },
    "SIZE_MAX / sizeof(row_t)": { c: "SIZE_MAX / sizeof(row_t)", java: "Integer.MAX_VALUE / ROW_SIZE", cs: "int.MaxValue / ROW_SIZE" },
    "SIZE_MAX / h / 4":     { c: "SIZE_MAX / h / 4", java: "Integer.MAX_VALUE / h / 4", cs: "int.MaxValue / h / 4" },
    "Integer.MAX_VALUE / price": { c: "INT_MAX / price", java: "Integer.MAX_VALUE / price", cs: "int.MaxValue / price" },
    "Math.multiplyExact":   { c: "the 64-bit widening", java: "Math.multiplyExact", cs: "checked { }" },
    "malloc(pixels * 4)":   { c: "malloc(pixels * 4)", java: "new byte[pixels * 4]", cs: "new byte[pixels * 4]" }
  };

  /* consequence tokens — the ONLY words that change meaning per language */
  const TOKS = {
    mem: {
      c:   { en: "Heap-based Buffer Overflow", fr: "Débordement de tampon (heap)" },
      java: { en: "Integer Overflow", fr: "Dépassement d'entier" },
      cs:  { en: "Integer Overflow", fr: "Dépassement d'entier" }
    },
    memcons: {
      c:   { en: "a heap overflow → remote code execution",
             fr: "un débordement du tas → exécution de code à distance" },
      java: { en: "a buffer far too short → service crash (DoS) or silent truncation — memory corruption only if the size reaches native code",
              fr: "un buffer bien trop court → crash du service (DoS) ou troncature silencieuse — corruption mémoire seulement si la taille atteint du code natif" },
      cs:  { en: "a buffer far too short → service crash (DoS) or silent truncation — memory corruption only if the size reaches native code",
             fr: "un buffer bien trop court → crash du service (DoS) ou troncature silencieuse — corruption mémoire seulement si la taille atteint du code natif" }
    },
    alloc: {
      c:   { en: "malloc", fr: "malloc" },
      java: { en: "new byte[]", fr: "new byte[]" },
      cs:  { en: "new byte[]", fr: "new byte[]" }
    }
  };

  function initLang() {
    let saved = null;
    try { saved = localStorage.getItem(STORE); } catch (e) {}
    lang = LANGS.indexOf(saved) >= 0 ? saved : "c";
  }
  function getLang() { return lang; }
  function setLang(l) {
    if (LANGS.indexOf(l) < 0) return;
    lang = l;
    try { localStorage.setItem(STORE, l); } catch (e) {}
    HOOKS.forEach(fn => { try { fn(); } catch (e) {} });
  }
  function on(fn) { HOOKS.push(fn); }

  function isFr() {
    const I = root.SPRINT_I18N
      || (typeof window !== "undefined" ? window.SPRINT_I18N : null)
      || (typeof require === "function" ? require("./i18n.js") : null);
    if (I && I.langIs) return I.langIs("fr");
    return typeof document !== "undefined" && document.documentElement.lang === "fr";
  }

  /* every displayed text goes through here (content AND answers.json) */
  function gloss(s) {
    let out = String(s == null ? "" : s);
    out = out.replace(/\{\{(\w+)\}\}/g, (m, k) => {
      const t = TOKS[k];
      if (!t) return m;
      const v = t[lang] || t.c;
      return isFr() ? (v.fr || v.en) : v.en;
    });
    Object.keys(FILES).sort((a, b) => b.length - a.length).forEach(n => {
      if (out.indexOf(n) >= 0) out = out.split(n).join(FILES[n][lang] || n);
    });
    return out;
  }

  /* the code variant for the current language (items may stay fixed) */
  function variant(item) {
    if (!item) return null;
    if (item.variants) return item.variants[lang] || item.variants.c || null;
    return item.code ? { file: item.codeFile, code: item.code } : null;
  }

  initLang();
  const API = { LANGS, initLang, getLang, setLang, on, gloss, variant, FILES, TOKS };
  root.SPRINT_CODE = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof self !== "undefined" ? self : this);
