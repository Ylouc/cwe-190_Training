"use strict";
/* =====================================================================
   Étape 0 — the scene: ONE schema, « La ligne de données » (lot 2).
   Demo, decisions, checks and the relevé land in lots 3-6. The legacy
   modules stay aside (#a0-legacy, hidden) until demolition (lot 7).
   ===================================================================== */
(function () {
  const A = window.APP, $ = A.$, t = A.t, pick = A.pick;
  const C = window.SPRINT_CONTENT;
  const DP = window.SPRINT_DATAPATH;
  let path = null;

  function init() {
    path = DP.create({
      root: "#a0-path",
      isActive: () => !$("act-a0").hidden && !$("a0-scene").hidden,
      stations: (C.STATIONS || []).map(s => ({
        id: s.id,
        num: s.num,
        build: s.build,
        name: () => pick(s.name),
        tag: () => pick(s.tag)
      }))
    });
    A.onLang(() => { if (path) path.rebuild(); });
  }

  window.ACT0SCENE = { init, path: () => path };
})();
