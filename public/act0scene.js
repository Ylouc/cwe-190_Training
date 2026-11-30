"use strict";
/* =====================================================================
   Étape 0 v4 — the immersive scene: ONE machine, one action card.

   The machine (data path) is always visible on top, big; below it, a
   single chapter card with exactly one interaction:
     chapter 0 · WATCH   — auto-played demo (60 s), skip + replay
     chapter 1 · BET     — drag the cursor on the sawtooth, verify
     chapter 2 · PLACE   — drop the guard where it protects the neighbour
     chapter 3 · ENDS    — your incident, annotated (relevé at the debrief)

   One CTA per chapter; a blocked CTA explains itself in one line.
   Numbers verified with public/math.js (see content.js · SCENE header).
   Test hooks (smoke only): window.ACT0SCENE._test
   ===================================================================== */
(function () {
  const A = window.APP, $ = A.$, t = A.t, pick = A.pick;
  const I = window.SPRINT_I18N;
  const C = window.SPRINT_CONTENT, M = window.SPRINT_MATH;
  const SC = C.SCENE;
  const SPARK = window.SPRINT_DATAPATH ? window.SPRINT_DATAPATH.sparkline : null;

  /* ---------------- verified constants (content.js · SCENE) ---------------- */
  const UNIT = 9999999;
  const ASKED = M.M32;

  /* ---------------- scene state + per-browser persistence ---------------- */
  let store = { demoSeen: false, betPts: 0, guardPts: 0, qcm: {} , explains: {}};
  try { store = Object.assign(store, JSON.parse(localStorage.getItem("spr_act0_v4") || "{}")); } catch (e) {}
  function saveStore() {
    try {
      localStorage.setItem("spr_act0_v4", JSON.stringify({
        demoSeen: store.demoSeen, betPts: store.betPts, guardPts: store.guardPts, qcm: store.qcm
      }));
    } catch (e) {}
  }

  const st = {
    ch: 0,                                        // 0 watch · 1 bet · 2 place · 3 end
    demo: { playing: false, phase: -1, timers: [] },
    bet: { q: 220, verified: false, pts: 0 },
    guard: { placed: null, run: false, pts: 0 },
    qcm: { A0Q1: null, A0Q2: null, A0Q3: null }   // solved | wrong | practice
  };
  const reasonEl = () => (card ? card.querySelector(".creason") : null);

  /* ---------------- utils ---------------- */
  function esc(s) { return String(s).replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c])); }
  function shuffled(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t2 = a[i]; a[i] = a[j]; a[j] = t2; }
    return a;
  }
  function nfmt(n) { return Number(n).toLocaleString(I.langIs("fr") ? "fr-FR" : "en-US").replace(/,/g, " "); }
  function money(cents) {
    const fr = I.langIs("fr");
    const v = Number(cents) / 100;
    const s = Math.abs(v).toLocaleString(fr ? "fr-FR" : "en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return (Number(cents) < 0 ? (fr ? "−" : "-") : (fr ? "+" : "+")) + (fr ? s + " €" : "€" + s);
  }
  const STATION = (id) => SC.machine.find(s => s.id === id);
  function active() { const a = $("act-a0"); return !!a && !a.hidden; }
  function reduced() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  function qcmDone(id) {
    return ["solved", "wrong", "practice"].indexOf(st.qcm[id] || store.qcm[id]) >= 0;
  }

  /* ---------------- build + paint ---------------- */
  let bar = null, zoom = null, card = null, quest = null;

  function init() {
    const host = $("a0-scene"); if (!host) return;
    host.innerHTML =
      "<div class='dpath'><div class='dpath-bar' id='a0-machine'></div></div>"
      + "<div class='dzoom' id='a0-zoom'></div>"
      + "<div class='dcard' id='a0-card'></div>"
      + "<div class='dquest' id='a0-quest' hidden></div>";
    bar = $("a0-machine"); zoom = $("a0-zoom"); card = $("a0-card"); quest = $("a0-quest");
    A.onLang(rebuild);
    rebuild();
  }

  function paintBar() {
    bar.innerHTML = "";
    SC.machine.forEach((m, k) => {
      const b = document.createElement("button");
      b.className = "dstation" + (k === st.ch ? " on" : (chapterDone(k) ? " done" : ""));
      b.type = "button";
      b.setAttribute("data-ch", String(k));
      b.innerHTML = "<i>" + (chapterDone(k) && k !== st.ch ? "✓" : String(m.num)) + "</i>"
        + "<span class='dst-txt'><em>" + esc(pick(m.name)) + "</em><small>" + esc(pick(tagOf(m.id))) + "</small></span>";
      b.addEventListener("click", () => gotoChapter(k, true));
      bar.appendChild(b);
    });
  }
  function tagOf(id) {
    const s = C.STATIONS.find(x => x.id === id);
    return s ? s.tag : { en: "", fr: "" };
  }
  function chapterDone(k) {
    if (k === 0) return !!store.demoSeen;
    if (k === 1) return st.bet.verified && qcmDone("A0Q1");
    if (k === 2) return st.guard.run && qcmDone("A0Q3");
    return false;
  }

  function rebuild() {
    /* during the demo, the phase timer repaints the stage —
       a rebuild (language switch) only repaints bar/card/quest */
    const demoBusy = st.ch === 0 && st.demo.playing;
    paintBar();
    if (demoBusy) { paintCard(); paintQuest(); return; }
    paintStage(); paintCard(); paintQuest();
  }

  function paintStage() {
    if (st.ch === 0) return paintStageDemo();
    if (st.ch === 1) return paintStageBet();
    if (st.ch === 2) return paintStageGuard();
    return paintStageEnd();
  }

  /* ---------------- chapter 0 — watch (the auto demo) ---------------- */
  const PHASES = [
    { stId: "csv",   dur: 7000,  cap: 0 },
    { stId: "calc",  dur: 9000,  cap: 1 },
    { stId: "reg",   dur: 12000, cap: 2 },
    { stId: "block", dur: 5000,  cap: -1 },
    { stId: "neigh", dur: 12000, cap: 3, invoice: true }
  ];

  function paintStageDemo() {
    if (store.demoSeen) return paintStageFinal();
    if (!st.demo.playing) startDemo();
  }
  function startDemo() {
    if (st.ch !== 0 || st.demo.playing) return;
    st.demo.playing = true; st.demo.phase = 0;
    runPhase(0);
  }
  function clearTimers() {
    st.demo.timers.forEach(x => { try { clearTimeout(x); clearInterval(x); } catch (e) {} });
    st.demo.timers = [];
  }
  function after(ms, fn) {
    const x = setTimeout(() => { if (active()) fn(); }, ms);
    st.demo.timers.push(x);
  }
  function every(ms, fn) {
    const x = setInterval(() => { if (active() && st.ch === 0 && st.demo.playing) fn(); }, ms);
    st.demo.timers.push(x);
  }
  function runPhase(p) {
    if (p >= PHASES.length) return demoDone();
    st.demo.phase = p;
    const P = PHASES[p];
    const cap = P.cap >= 0 ? "<div class='dcap'>" + esc(pick(SC.demo.captions[P.cap])) + "</div>" : "";
    zoom.innerHTML = cap + "<div class='fig'>" + figFor(P.stId) + "</div>";
    paintBar();
    if (P.stId === "neigh") runNeighFill();
    if (reduced()) return phaseEnded();           // reduced motion: straight through
    st.demo.timers.push(setTimeout(() => runPhase(p + 1), P.dur));
  }
  function phaseEnded() {
    st.demo.playing = false;
    demoDone();
  }
  function demoDone() {
    clearTimers();
    st.demo.playing = false;
    store.demoSeen = true; saveStore();
    paintStageFinal(); paintCard(); paintQuest();
  }
  function skipDemo() { if (!store.demoSeen) demoDone(); else { clearTimers(); paintStageFinal(); } }

  function paintStageFinal() {
    zoom.innerHTML =
      "<div class='fig fig-final'><div class='figtag'>friday · 4:12:09 pm</div>"
      + "<div class='final-line'>" + pick(SC.demo.finalCard) + "</div>"
      + "<div class='figrow'><span class='figlbl'>" + pick({ en: "expected", fr: "attendu" }) + "</span>"
      + "<b class='figbig'>" + pick(SC.demo.invoice.expected) + "</b>"
      + "<span class='figlbl'>" + pick({ en: "written", fr: "écrit" }) + "</span>"
      + "<b class='figbad'>" + pick(SC.demo.invoice.written) + "</b></div>"
      + "</div>";
  }

  function demoReplay() {
    store.demoSeen = false; saveStore();
    if (st.ch !== 0) { st.ch = 0; }
    st.demo.playing = true; st.demo.phase = 0;
    runPhase(0);
  }

  /* ---------------- big station figures ---------------- */
  function figFor(id) {
    if (id === "csv") return csvFig();
    if (id === "calc") return calcFig();
    if (id === "reg") return regFig();
    if (id === "block") return blockFig();
    if (id === "neigh") return neighFig(0, { en: "intact", fr: "intacte" });
    return "";
  }
  function csvFig() {
    return "<div class='figtag'>credit-notes.csv · " + pick({ en: "Friday 4:12 pm", fr: "vendredi 16 h 12" }) + "</div>"
      + "<table class='csvt'><tr><th>" + pick({ en: "Client", fr: "Client" }) + "</th><th>"
      + pick({ en: "quantity", fr: "quantité" }) + "</th><th>" + pick({ en: "price (cents)", fr: "prix (centimes)" }) + "</th></tr>"
      + "<tr><td>DELTA-7</td><td>12</td><td>1 500 000</td></tr>"
      + "<tr><td class='hotrow'>NORTE-3</td><td class='hotrow'>215</td><td class='hotrow'>" + nfmt(UNIT) + "</td></tr></table>";
  }
  function calcFig() {
    return "<div class='figtag'>CreditNoteBatcher.java · line 142</div>"
      + "<div class='snip'>int totalCents = quantity * unitPriceCents;</div>"
      + "<div class='figrow'><span class='figlbl'>215 × " + nfmt(UNIT) + "</span>"
      + "<b class='figbig'>" + nfmt(2149999785) + "</b>"
      + "<span class='figok'>" + pick({ en: "exact", fr: "exact" }) + "</span></div>";
  }
  function bitsRow(u, ghost) {
    let h = ghost ? "<div class='bit ghost'>?</div><span class='gap'>←</span>" : "";
    for (let i = 31; i >= 0; i--) {
      const on = ((u >> BigInt(i)) & 1n) === 1n;
      h += "<div class='bit" + (on ? (i === 31 ? " sign" : "") + " on" : "") + "'>" + (on ? "1" : "0") + "</div>";
      if (i === 16) h += "<span class='gap'>·</span>";
    }
    return h;
  }
  function regFig() {
    /* 215 × 9 999 999 → int32 : −2 144 967 511 (verified, content.js SCENE) */
    return "<div class='figtag'>int32 — "
      + pick({ en: "the register", fr: "le registre" }) + "</div>"
      + "<div class='bits' id='dp-bits'>" + bitsRow(2149999785n, (2149999785n > M.I32MAX)) + "</div>"
      + "<div class='figrow figkey'><span class='k31'>" + pick({ en: "bit 31 = the sign", fr: "bit 31 = le signe" }) + "</span>"
      + "<span class='figlbl'>" + pick({ en: "kept ↑ · thrown away ↓ (mod 2³²)", fr: "tenu ↑ · jeté ↓ (mod 2³²)" }) + "</span></div>"
      + "<div class='figrow' id='dp-stored-row'><span class='figlbl'>" + pick({ en: "stored", fr: "stocké" }) + "</span>"
      + "<b class='figbad' id='dp-stored-val' class='hidden'>−" + nfmt(2144967511) + "</b></div>";
  }
  function blockFig() {
    return "<div class='figrow'><span class='figlbl'>" + pick({ en: "asked", fr: "demandé" }) + "</span>"
      + "<b class='figbig'>" + nfmt(ASKED) + "</b>"
      + "<span class='figlbl'>" + pick({ en: "granted", fr: "accordé" }) + "</span>"
      + "<b class='figbad'>0</b></div>"
      + "<div class='dblock zero'><span>" + pick({ en: "0 granted", fr: "0 octet" }) + "</span></div>"
      + "<p class='fignote'>→ " + pick({ en: "the loop still writes <b>65 536</b> rows (nmemb)", fr: "la boucle écrit quand même <b>65 536</b> lignes (nmemb)" }) + "</p>";
  }
  function neighFig(fill, state) {
    return "<div class='dneigh'><span>" + pick({ en: "neighbour block · session keys", fr: "bloc voisin · clés de session" }) + "</span><b id='dp-vic'>" + esc(pick(state)) + "</b></div>"
      + "<div class='hgrid' id='dp-vicgrid'>" + cellsHTML(fill) + "</div>"
      + "<div class='figrow invc" + (fill >= 32 ? "" : " hidden") + "'><span class='figlbl'>"
      + pick({ en: "invoice #4471", fr: "avoir #4471" }) + "</span>"
      + "<b class='figbad'>" + pick({ en: "−21 449 675.11 €", fr: "−21 449 675,11 €" }) + "</b></div>";
  }
  function cellsHTML(n) {
    let h = "";
    for (let k = 0; k < 32; k++) h += "<span class='vcell" + (k < n ? " bad" : " clean") + "'></span>";
    return h;
  }
  function runNeighFill() {
    let k = 0;
    every(330, () => {
      k += 2;
      const grid = $("dp-vicgrid"); if (!grid) return;
      grid.innerHTML = cellsHTML(Math.min(k, 32));
      const tag = $("dp-vic");
      if (tag && k >= 16) tag.textContent = pick({ en: "being overwritten", fr: "en train d'être écrasé" });
      if (k >= 32) {
        const chip = (zoom || {}).querySelector ? zoom.querySelector(".invc") : null;
        if (chip) chip.classList.remove("hidden");
      }
    });
  }

  /* ---------------- chapter 1 — bet the bound ---------------- */
  function paintStageBet() {
    /* build the chapter-1 stage (sawtooth + slider + consequence zone) */
    if (!$("bet-spark")) {
      zoom.innerHTML =
        "<div class='fig'><div class='figtag'>" + pick({ en: "the wrap sawtooth — stored amount vs quantity", fr: "la dent de scie — montant stocké selon la quantité" }) + "</div>"
        + "<div class='sparkwrap'><svg class='spark' id='bet-spark'></svg></div>"
        + "<div class='blvl'><span>" + SC.bet.first + " units</span><span class='sp-drop'>the drop</span><span>" + SC.bet.last + " units</span></div>"
        + "<div class='figrow' style='margin-top:14px;align-items:center'>"
        + "<span class='figlbl'>" + pick(SC.bet.label) + "</span>"
        + "<input type='range' id='bet-slider' min='" + SC.bet.first + "' max='" + SC.bet.last + "' step='1' value='" + st.bet.q + "' style='flex:1'>"
        + "<span class='figlbl' id='bet-lab'></span></div>"
        + "<div id='bet-cons'></div></div>";
      const sl = $("bet-slider");
      sl.addEventListener("input", () => { st.bet.q = Number(sl.value); paintStageBet(); });
      sl.addEventListener("keydown", e => e.stopPropagation());
    }
    const ys = [];
    for (let q = SC.bet.first; q <= SC.bet.last; q++) ys.push(Number(M.wrapI32(BigInt(q) * BigInt(UNIT)) / 100n));
    const betIdx = st.bet.q - SC.bet.first;
    let sparks = "";
    if (SPARK && $("bet-spark")) {
      const o = st.bet.verified
        ? { mark: SC.bet.threshold - SC.bet.first, mark2: betIdx }
        : { mark2: betIdx };
      SPARK($("bet-spark"), ys, o);
    }
    const stored = M.wrapI32(BigInt(st.bet.q) * BigInt(UNIT));
    const consArea = $("bet-cons");
    if (consArea && st.bet.verified) {
      const okLine = st.bet.q === SC.bet.threshold
        ? "<div class='figrow'><span class='figok'>NORTE-3 · " + pick({ en: "confirmed trigger", fr: "déclencheur confirmé" }) + "</span></div>" : "";
      consArea.innerHTML = "<div class='fig'><div class='figtag'>"
        + pick({ en: "the register replays quantity", fr: "le registre rejoue la quantité" }) + " " + st.bet.q + "</div>"
        + "<div class='bits' id='dp-bits'>" + bitsRow(stored < 0n ? stored + M.M32 : stored, BigInt(st.bet.q) * BigInt(UNIT) > M.I32MAX) + "</div>"
        + "<div class='figrow'><span class='figlbl'>" + pick({ en: "stored", fr: "stocké" }) + "</span>"
        + "<b class='" + (stored < 0n ? "figbad" : "figbig") + "'>" + nfmt(stored) + "</b></div>"
        + okLine
        + "<div class='bverdict " + betClass(st.bet.pts) + "'>" + pick(st.bet.verdict) + "</div>"
        + "<span class='pill pts'>" + t("a0.scene.decPts") + " · " + st.bet.pts + "/3 " + t("a0.scene.pts") + "</span></div>";
    } else if (consArea) {
      consArea.innerHTML = stored < 0n
        ? "<div class='figrow'><b class='figbad'>" + nfmt(stored) + "</b><span class='figlbl'>" + pick({ en: "already negative — verify to score", fr: "déjà négatif — vérifiez pour marquer" }) + "</span></div>"
        : "<div class='figrow'><b class='figbig'>" + nfmt(stored) + "</b><span class='figlbl'>" + pick({ en: "still positive at this quantity", fr: "encore positif à cette quantité" }) + "</span></div>";
    }
  }
  function betClass(pts) { return pts === 3 ? "v-ok" : pts === 0 ? "v-bad" : "v-neutre"; }
  function betVerdict(q) {
    const d = Math.abs(q - SC.bet.threshold);
    if (d === 0) return SC.bet.outcome.exact;
    if (d <= 1) return SC.bet.outcome.near;
    return SC.bet.outcome.miss;
  }
  function doVerifyBet() {
    st.bet.verified = true;
    st.bet.pts = (() => { const d = Math.abs(st.bet.q - SC.bet.threshold); return d === 0 ? 3 : d === 1 ? 2 : d === 2 ? 1 : 0; })();
    st.bet.verdict = betVerdict(st.bet.q);
    store.betPts = Math.max(store.betPts, st.bet.pts); saveStore();
    rebuild(); paintCard();
  }

  /* ---------------- chapter 2 — place the guard ---------------- */
  function chipGuard(label, cls) { return "<span class='gchip " + (cls || "") + "'>" + esc(label) + "</span>"; }
  function slotHTML(zid) {
    const z = SC.guard.zones.find(z => z.id === zid);
    const placedHere = st.guard.placed === zid;
    return "<span class='gslot" + (placedHere ? " filled" : "") + "' data-zone='" + zid + "'>"
      + (placedHere
        ? "<span class='gcard placed'><code>" + esc(SC.guard.line) + "</code></span>"
        : "<em>" + esc(pick(z.label)) + "</em>")
      + "</span>";
  }
  function paintStageGuard() {
    const pipeline =
      chipGuard(pick({ en: "the calculation", fr: "le calcul" }), "c")
      + slotHTML("before")
      + chipGuard("malloc", "m")
      + slotHTML("after")
      + chipGuard(pick({ en: "65 536 rows written", fr: "65 536 lignes écrites" }), "w")
      + slotHTML("end")
      + chipGuard(pick({ en: "the neighbour", fr: "le voisin" }), "n");
    const placed = st.guard.placed;
    let out = "";
    if (st.guard.run) {
      const intact = placed === SC.guard.good;
      out = "<div class='figrow'><div class='fig'><div class='figtag'>" + pick({ en: "consequence", fr: "conséquence" }) + "</div>"
        + "<div class='bverdict " + (intact ? "v-ok" : "v-bad") + "'>"
        + pick(intact ? SC.guard.outcome.before : SC.guard.outcome.late) + "</div>"
        + "<div class='dneigh'><span>" + pick({ en: "the neighbour", fr: "le voisin" }) + "</span><b id='gp-vic'>"
        + (intact ? pick({ en: "intact", fr: "intacte" }) : pick({ en: "corrupted", fr: "corrompue" })) + "</b></div>"
        + "<div class='hgrid'>" + cellsHTML(intact ? 0 : 32) + "</div>"
        + "<span class='pill " + (intact ? "ok" : "ko") + "'>" + t("a0.scene.decPts") + " · " + st.guard.pts + "/3 " + t("a0.scene.pts") + "</span></div></div>";
    } else if (placed) {
      out = "<p class='fignote'>" + t("a0.scene.placed") + "</p>";
    }
    zoom.innerHTML =
      "<div class='figtag'>" + pick({ en: "the pipeline — where does the guard run?", fr: "la chaîne — où la garde court-elle ?" }) + "</div>"
      + "<div class='guardrow'>" + pipeline + "</div>"
      + (out || "");
  }
  function bindGuard() {
    if (!$("g-card")) return;
    const cardEl = $("g-card");
    cardEl.addEventListener("dragstart", e => { if (e.dataTransfer) e.dataTransfer.setData("text/plain", "guard"); });
    Array.prototype.forEach.call(zoom.querySelectorAll(".gslot"), slot => {
      slot.addEventListener("dragover", e => e.preventDefault());
      slot.addEventListener("drop", e => { e.preventDefault(); placeGuard(slot.dataset.zone); });
      slot.addEventListener("click", () => placeGuard(slot.dataset.zone));
    });
  }
  function placeGuard(zone) {
    if (st.guard.placed || st.guard.run) return;
    st.guard.placed = zone;
    after(350, run);
    rebuild();
    function run() {
      st.guard.run = true;
      st.guard.pts = zone === SC.guard.good ? 3 : 0;
      store.guardPts = Math.max(store.guardPts, st.guard.pts); saveStore();
      rebuild();
    }
  }

  /* ---------------- chapter 3 — the relevé-lite ---------------- */
  function paintStageEnd() {
    const betStored = M.wrapI32(BigInt(215) * BigInt(UNIT));
    const zoneLabel = (() => {
      const z = SC.guard.zones.find(z => z.id === st.guard.placed) || { label: { en: "—", fr: "—" } };
      return pick(z.label);
    })();
    zoom.innerHTML =
      "<div class='fig'><div class='figtag'>" + pick({ en: "your incident, annotated", fr: "votre incident, annoté" }) + "</div>"
      + "<div class='figrow'><span class='figlbl'>" + pick({ en: "loss at the register", fr: "perte au registre" }) + "</span>"
      + "<b class='figbad'>" + money(storedBet()) + "</b></div>"
      + "<div class='figrow'><span class='figlbl'>" + pick({ en: "you bet the wrap at", fr: "vous avez misé sur le wrap à" }) + "</span><b>215</b>"
      + (st.bet.pts === 3 ? spanOk() : "") + "</div>"
      + "<div class='figrow'><span class='figlbl'>" + pick({ en: "your guard", fr: "votre garde" }) + "</span><b class='mono'>" + esc(zoneLabel) + "</b>"
      + (st.guard.pts === 3 ? spanOk() : "") + "</div>"
      + "<div class='figrow'><span class='figlbl'>" + pick({ en: "the gap", fr: "l'écart" }) + "</span>"
      + "<b class='mono'>" + pick({ en: "exactly 2^32 cents", fr: "exactement 2^32 centimes" }) + "</b></div></div>";
  }
  function spanOk() { return "<span class='figok'>✓</span>"; }
  function storedBet() { return 2144967511n; }

  /* ---------------- chapter cards (ONE action each) ---------------- */
  function paintCard() {
    if (st.ch === 0) return paintCardDemo();
    if (st.ch === 1) return paintCardBet();
    if (st.ch === 2) return paintCardGuard();
    return paintCardEnd();
  }
  function bindReason() { /* reason already inlined */ }
  function showReason(key) {
    st.reason = t(key);
    const el = reasonEl();
    if (el) { el.textContent = st.reason; el.classList.add("show"); setTimeout(() => el.classList.remove("show"), 3200); }
    else toast(st.reason, 3000);
  }
  function goTo(k) { st.ch = k; st.reason = ""; rebuild(); paintCardExtra(); }
  function paintCardExtra() { if (st.ch === 1) paintStageBet(); if (st.ch === 2) paintStageGuard(); if (st.ch === 3) paintStageEnd(); if (st.ch === 0) paintStageDemo(); }

  function paintCardDemo() {
    if (!store.demoSeen) {
      card.innerHTML =
        "<h3>" + pick({ en: "Watch", fr: "Regardez" }) + "</h3>"
        + "<p class='cshort'>" + pick({ en: "The machine replays Friday's incident by itself. Nothing to type.", fr: "La machine rejoue l'incident de vendredi, toute seule. Rien à saisir." }) + "</p>"
        + "<div class='creason'></div>"
        + "<div class='tctl'><button class='btn2' id='a0-skip'>" + t("a0.scene.skip") + "</button></div>";
      $("a0-skip").addEventListener("click", skipDemo);
      return;
    }
    card.innerHTML =
      "<h3>" + pick({ en: "Next: the three decisions", fr: "Ensuite : les trois décisions" }) + "</h3>"
      + "<div class='qwrap'>" + qcmHTML("A0Q2") + "</div>"
      + "<div class='creason'></div>"
      + "<div class='tctl'>"
      + "<button class='btn2' id='a0-replay'>" + t("a0.scene.replay") + "</button>"
      + "<button class='btn' id='a0-begin' " + (qcmDone("A0Q2") ? "" : "disabled") + ">" + t("a0.scene.begin") + "</button></div>";
    $("a0-replay").addEventListener("click", demoReplay);
    bindQcm("A0Q2");
    $("a0-begin").addEventListener("click", () => gotoChapter(1));
    if (qcmDone("A0Q2")) showReason("a0.scene.reasonQcm");
  }
  function paintCardBet() {
    card.innerHTML =
      "<h3>" + t("a0.scene.bet") + "</h3>"
      + "<p class='cshort'>" + pick(SC.bet.ask) + "</p>"
      + (st.bet.verified ? "<div class='qwrap'>" + qcmHTML("A0Q1") + "</div>" : "")
      + "<div class='creason'></div>"
      + "<div class='tctl'>"
      + (st.bet.verified
        ? "<button class='btn2' id='a0-again'>" + t("a0.scene.verifyAgain") + "</button>"
        : "<button class='btn' id='a0-verify'>" + t("a0.scene.verify") + "</button>")
      + "<button class='btn' id='a0-next' data-go='2'>" + t("a0.scene.continue") + "</button></div>";
    const v = $("a0-verify"); if (v) v.addEventListener("click", doVerifyBet);
    const v2 = $("a0-again"); if (v2) v2.addEventListener("click", () => { st.bet.verified = false; rebuild(); paintCard(); });
    if (st.bet.verified) bindQcm("A0Q1");
    $("a0-next").addEventListener("click", () => gateAndGo(1));
  }
  function paintCardGuard() {
    card.innerHTML =
      "<h3>" + t("a0.scene.guard") + "</h3>"
      + "<p class='cshort'>" + pick(SC.guard.ask) + "</p>"
      + (st.guard.run ? qcmHTML("A0Q3") : "")
      + "<div class='creason'></div>"
      + "<div class='tctl'><button class='btn' id='a0-next' data-go='3'>" + t("a0.scene.continue") + "</button></div>";
    if (st.guard.run) bindQcm("A0Q3");
    $("a0-next").addEventListener("click", () => gateAndGo(2));
  }
  function paintQuest() {           /* the driving question — pinned until decision 1 */
    if (!quest) return;
    const show = store.demoSeen && st.ch <= 1 && !st.bet.verified;
    quest.hidden = !show;
    quest.innerHTML = show ? esc(pick(SC.driveQ)) : "";
  }
  function paintCardEnd() {
    const qP = (id) => ((store.qcm[id] === "solved") ? 2 : 0);
    const total = store.betPts + store.guardPts + qP("A0Q1") + qP("A0Q2") + qP("A0Q3");
    card.innerHTML =
      "<h3>" + pick(SC.end.title) + "</h3>"
      + "<table class='rlist'>"
      + "<tr><td>" + t("a0.scene.bet") + "</td><td class='mono'>" + store.betPts + " / 3</td></tr>"
      + "<tr><td>" + t("a0.scene.guard") + "</td><td class='mono'>" + store.guardPts + " / 3</td></tr>"
      + "<tr><td>" + pick({ en: "checks", fr: "contrôles" }) + "</td><td class='mono'>"
      + (qP("A0Q1") + qP("A0Q2") + qP("A0Q3")) + " / 6</td></tr>"
      + "<tr class='rtotal'><td>" + t("a0.scene.total") + "</td><td class='mono'><b>" + total + " / 15</b></td></tr></table>"
      + (A.state().graded ? "" : "<p class='hint'>" + t("a0.scene.practice") + "</p>")
      + "<p class='cshort'>" + pick(SC.end.note) + "</p>";
  }

  /* ---------------- the three checks ---------------- */
  function qcmHTML(id) {
    const q = SC.qcm.find(q => q.id === id);
    const solvedOnce = (store.qcm[id] === "solved") || (st.qcm[id] === "solved");
    const answered = qcmDone(id);
    const optionsHtml = shuffled(q.options).map(o =>
      "<label class='qopt" + (answered ? " locked" : "") + "' data-choice=\"" + o.v + "\">"
      + "<input type='radio' name='r-" + id + "'" + (answered ? " disabled" : "") + "> <span " + "class='ospan'>" + esc(pick(o)) + "</span></label>").join("");
    let feedback = "";
    if (st.qcm[id] === "solved") feedback = "<div class='qfb ok'>" + t("a0.scene.correct") + (store.explains && store.explains[id] ? " " + esc(pick(store.explains[id])) : "") + "</div>";
    else if (st.qcm[id] === "wrong") feedback = "<div class='qfb ko'>" + t("a0.scene.wrong") + "</div>";
    else if (st.qcm[id] === "practice") feedback = "<div class='qfb'><i>" + t("a0.scene.practice") + "</i></div>";
    return "<p class='qq'>" + pick(q.q) + "</p><div class='qopts'>" + optionsHtml + "</div>" + feedback;
  }
  function bindQcm(id) {
    Array.prototype.forEach.call(card.querySelectorAll("label.qopt input"), inp => {
      inp.addEventListener("change", () => {
        if (qcmDone(id)) return;
        card.querySelectorAll("label.qopt").forEach(l => l.classList.remove("picked"));
        inp.closest("label.qopt").classList.add("picked");
        submitQcm(id);   // one click = the answer: first answer counts
      });
    });
  }
  async function submitQcm(id) {
    if (qcmDone(id)) return;
    const picked = card.querySelector("input[type='radio']:checked");
    if (!picked) { showReason("a0.scene.reasonQcm"); return; }
    const choice = picked.closest("label.qopt").dataset.choice;
    const r = await A.api("/api/check", { method: "POST", body: JSON.stringify({ exId: id, choice: choice }) });
    const d = r.data || {};
    st.qcm[id] = (!d.graded) ? "practice" : (d.solved ? "solved" : "wrong");
    store.qcm[id] = st.qcm[id];   // the relevé reads the persisted store
    if (d.solved && d.explain) {
      store.explains = store.explains || {}; store.explains[id] = d.explain;
    }
    saveStore();
    const fb = card.querySelector(".qfb");
    if (fb) {
      if (st.qcm[id] === "solved") fb.outerHTML = "<div class='qfb ok'>" + t("a0.scene.correct") + (d.explain ? " " + esc(pick(d.explain)) : "") + "</div>";
      else if (st.qcm[id] === "wrong") fb.outerHTML = "<div class='qfb ko'>" + t("a0.scene.wrong") + "</div>";
      else fb.outerHTML = "<div class='qfb'><i>" + t("a0.scene.practice") + "</i></div>";
    }
    if (d.first) A.refresh();
    rebuild(); paintCard();
  }

  /* ---------------- gates: explain, never just shake ---------------- */
  function gateAndGo(fromChapter) {
    const why = gateWhy(fromChapter);
    if (why) { showReason(why); return; }
    goTo(fromChapter + 1);
  }
  function gotoChapter(k, fromChip) {
    if (k === st.ch) return;
    if (k > st.ch) {
      for (let i = st.ch; i < k; i++) {
        const why = gateWhy(i);
        if (why) { showReason(why); return; }
      }
    }
    if (st.demo.playing) { clearTimers(); st.demo.playing = false; store.demoSeen = true; saveStore(); }
    st.ch = k; st.reason = "";
    rebuild();
    if (k !== 0) paintCardExtra(); else { paintCard(); paintQuest(); }
  }
  function gateWhy(k) {
    if (k === 0) {
      if (!store.demoSeen) return "a0.scene.reasonDone";
      if (!qcmDone("A0Q2")) return "a0.scene.reasonQcm";
    }
    if (k === 1) {
      if (!st.bet.verified) return "a0.scene.reasonBet";
      if (!qcmDone("A0Q1")) return "a0.scene.reasonQcm";
    }
    if (k === 2) {
      if (!st.guard.run) return "a0.scene.reasonPlace";
      if (!qcmDone("A0Q3")) return "a0.scene.reasonQcm";
    }
    return null;
  }

  /* ---------------- keyboard: → next (gated), ← back ---------------- */
  document.addEventListener("keydown", (e) => {
    if (!active()) return;
    const tag = ((e.target && e.target.tagName) || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select") return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const why = gateWhy(st.ch);
      if (why) showReason(why); else { st.ch = Math.min(3, st.ch + 1); st.reason = ""; rebuild(); paintCardExtra(); }
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      if (st.ch > 0) { st.ch--; st.reason = ""; rebuild(); paintCardExtra(); }
    }
  });

  /* ---------------- init + exports ---------------- */
  function init() {
    const host = $("a0-scene"); if (!host) return;
    host.innerHTML =
      "<div class='dpath'><div class='dpath-bar' id='a0-machine'></div></div>"
      + "<div class='dzoom' id='a0-zoom'></div>"
      + "<div class='dcard' id='a0-card'></div>"
      + "<div class='dquest' id='a0-quest' hidden></div>";
    bar = $("a0-machine"); zoom = $("a0-zoom"); card = $("a0-card"); quest = $("a0-quest");
    A.onLang(rebuild);
    rebuild();
  }

  window.ACT0SCENE = {
    init,
    path: () => null,
    _test: {
      state: () => st, store: () => store,
      goto: gotoChapter,
      qcmDone: (id) => qcmDone(id),
      skip: () => skipDemo(), place: placeGuard, verify: doVerifyBet,
      pickQcmOpt: (id, value) => {
        const opts = Array.prototype.slice.call(card.querySelectorAll("label.qopt"));
        const hit = opts.find(o => o.dataset.choice === value);
        if (!hit) return false;
        const inp = hit.querySelector("input[type='radio']");
        if (inp) {
          card.querySelectorAll("label.qopt").forEach(l => l.classList.remove("picked"));
          hit.classList.add("picked");
          inp.checked = true;
        }
        return true;
      },
      submitQcm: (id) => {
        const ids = ["A0Q1", "A0Q2", "A0Q3"].filter(x => !qcmDone(x));
        return submitQcm(id || ids[0]);
      },
      betSlider: (v) => { st.bet.q = Number(v); }
    }
  };
  function qcmPending(id) { return !qcmDone(id) && card.querySelector("[data-submitq='" + id + "']"); }
})();
