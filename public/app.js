"use strict";
/* =====================================================================
   Ambassador Sprint — front (Act 0)
   No solutions, no risk scores here: validation and platform data live
   on the server (server.js).
   ===================================================================== */

const $ = (id) => document.getElementById(id);
const M32 = 4294967296n, I32MAX = 2147483647n, I64MAX = 9223372036854775807n, U32MAX = 4294967295n;
const M64 = 18446744073709551616n;
const CIRC = 251.3; // circumference of the r=40 progress ring

function toast(msg, ms){
  const t = $("toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove("show"), ms || 2800);
}
async function api(path, opts){
  const r = await fetch(path, Object.assign({ headers:{ "Content-Type":"application/json" }, credentials:"same-origin" }, opts || {}));
  const data = await r.json().catch(() => ({}));
  return { status:r.status, data };
}

/* =====================================================================
   Theme light / dark
   ===================================================================== */
function initTheme(){
  const saved = localStorage.getItem("spr_theme");
  const pref = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  applyTheme(saved || pref);
  $("btn-theme").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    localStorage.setItem("spr_theme", next); applyTheme(next);
  });
}
function applyTheme(t){
  document.documentElement.dataset.theme = t;
  $("btn-theme").textContent = t === "dark" ? "🌙" : "☀";
}

/* =====================================================================
   Participant state (score, challenges, name) — served by the backend
   ===================================================================== */
let MY = { name:"", conf:null, lab:[], platform:false };

function paintState(){
  if(MY.conf === null) return;
  $("conf-val").textContent = MY.conf;
  $("hero-conf").textContent = MY.conf;
  $("conf-fill").style.width = MY.conf + "%";
  $("conf-fill2").style.width = MY.conf + "%";
  const n = MY.lab.length;
  $("ring-n").textContent = String(n);
  $("ring-arc").style.strokeDashoffset = String(CIRC * (1 - n / 5));
  $("name-val").textContent = MY.name || "—";
  if(MY.name) $("inp-name").value = MY.name;
  const g = $("hero-greet");
  if(g) g.textContent = MY.name ? ("Welcome, " + MY.name + " — the incident is below.") : "";
  const p0 = $("path0-state");
  if(p0) p0.textContent = n >= 5 ? "completed ✓ — Act 1 ready for you" : "in progress (" + n + "/5 challenges)";
  document.querySelectorAll(".ex").forEach(card => {
    const id = card.dataset.ex;
    const solved = MY.lab.includes(id);
    card.classList.toggle("solved", solved);
    const btn = card.querySelector(".exbtn");
    if(solved && btn){ btn.disabled = true; btn.textContent = "Solved ✓"; }
    const pill = card.querySelector(".pill.state");
    if(pill){ pill.textContent = solved ? "✓ +2" : "to do"; pill.className = "pill state " + (solved ? "ok" : "ko"); }
  });
}

async function refreshState(){
  try{
    const r = await api("/api/state");
    if(r.status !== 200) throw new Error("state");
    MY = Object.assign(MY, r.data);
    $("api-dot").classList.remove("off");
    paintState();
    if(MY.platform) platformOn(false);
  }catch(e){
    $("api-dot").classList.add("off");
    toast("⚠ Server unreachable — check the container (docker compose up).", 5000);
  }
}
async function saveName(){
  const name = $("inp-name").value.trim();
  if(name.length < 2){ toast("Name too short (2 characters minimum)."); return; }
  const r = await api("/api/name", { method:"POST", body:JSON.stringify({ name }) });
  if(r.data && r.data.ok){ MY.name = r.data.name; paintState(); toast("Saved: " + MY.name + " ✓"); }
  else toast((r.data && r.data.message) || "Could not save");
}
async function resetScore(){
  if(!confirm("Reset your score and challenges on this browser?")) return;
  const r = await api("/api/reset", { method:"POST" });
  if(r.data && r.data.ok){ toast("Score reset."); refreshState(); refreshExerciseState(); }
}

/* =====================================================================
   MODULE 0 — Friday's incident (guided story, not scored)
   ===================================================================== */
const STORY = [
  { k:"Friday, 4:12 pm", title:"The credit-note CSV lands",
    html:"<p>The payments service processes <b>hundreds of credit notes a day</b>: a CSV, two columns, one write to the database. Everything is calm.</p>"
    + "<table class='csvt'><tr><th>Client</th><th>quantity</th><th>unitPriceCents</th></tr>"
    + "<tr><td>ACME-11</td><td>84</td><td>2 450 000</td></tr>"
    + "<tr><td>DELTA-7</td><td>12</td><td>1 500 000</td></tr>"
    + "<tr><td>NORTE-3</td><td class='hotrow'>215</td><td class='hotrow'>9 999 999</td></tr></table>"
    + "<p>Look at the last row: <b>215 units at €99 999.99</b>. Expected: 215 × 9 999 999 = <b>2 149 999 850 cents</b>. The service processes the file like any other…</p>" },
  { k:"4:12:04 pm", title:"The code in production",
    html:"<p>The amount computation, in <b>SalaryBatcher.java</b> (payroll-core module):</p>"
    + "<div class='snip'>138  int unitPriceCents = priceService.centsFor(line.getSku());\n"
    + "139  int quantity = line.getQuantity();      <span class='hot'>// CSV input, no max check</span>\n"
    + "142  int totalCents = <span class='hot'>quantity * unitPriceCents;</span>   <span class='hot'>// int × int → 32-bit register</span>\n"
    + "144  creditRepo.save(creditFor(line, <span class='hot'>totalCents</span>));  <span class='hot'>// written to the DB</span></div>"
    + "<p>Two <b>int</b>s, one multiplication, one write. Nothing exotic — ordinary code, read thousands of times a year.</p>"
    + "<div class='backlog'>🎫 <div><b>AL-1042 — “Integer overflow on the credit-note amount”</b> has been sleeping in your backlog for <b>8 months</b>. The scanner was right. Nobody translated the alert into risk yet — that's exactly the ambassador's job{{BACKLOG}}.</div></div>" },
  { k:"4:12:06 pm", title:"The register, live", mini:true,
    html:"<p>Two ints, one product, a <b>32-bit register</b>. Follow <b>bit 31</b> — the one that decides the sign:</p>"
    + "<div class='bits mini' id='story-bits'></div>"
    + "<p id='story-bits-cap' style='margin-top:10px'></p>"
    + "<p class='hint' style='margin-top:16px'>💡 Curious about binary? The <a href='#m0-refresher' class='js-ref-open'>optional refresher</a> is right below.</p>" },
  { k:"4:12:09 pm", title:"The write to the database",
    html:"<div class='invoice'><div class='t'>Credit note #4471 — written to the DB</div>"
    + "<div class='amt'>−€21 449 674.46</div>"
    + "<div class='sub'>expected: +€21 499 998.50 · the gap is exactly 2^32 cents</div></div>"
    + "<p><b>A refund computed wrongly</b>, a full month of bookkeeping in doubt, <b>PCI-DSS</b> scope. Nobody “hacked” anything: the amount was <b>computed wrong</b> — the register truncated, the sign bit flipped.</p>"
    + "<p><b>You just lived a CWE-190{{LIVED}}.</b> Next: the machine, under your fingers.</p>"
    + "<a class='cta' href='#m3'>→ Go to the exercises</a> "
    + "<a class='cta ghost2' style='border:1px solid var(--acc-line);background:transparent;color:var(--acc-ink)' href='#m1'>Inspect the register up close</a>" }
];
let storyIdx = 0;
function renderStoryStep(){
  const s = STORY[storyIdx];
  try{
    let html = s.html;
    if(MY.name){
      html = html.replace("{{BACKLOG}}", " — <b>yours, " + es(MY.name) + "</b>").replace("{{LIVED}}", ", <b>" + es(MY.name) + "</b>");
    } else {
      html = html.split("{{BACKLOG}}").join("").split("{{LIVED}}").join("");
    }
    $("story-frame").innerHTML = "<div class='story-step'><h3><span class='stamp'>" + s.k + "</span>" + s.title + "</h3>" + html + "</div>";
    const dots = $("story-dots"); dots.innerHTML = "";
    STORY.forEach((_, i) => { const d = document.createElement("span"); d.className = "sdot" + (i === storyIdx ? " on" : ""); dots.appendChild(d); });
    $("story-prev").disabled = storyIdx === 0;
    const next = $("story-next");
    next.disabled = storyIdx === STORY.length - 1;
    next.textContent = storyIdx === STORY.length - 1 ? "End of the incident" : "Next →";
    if(s.mini) storyBits();
    renderBinRefresher(); // keep the m0 refresher panel filled (collapsed by default)
  }catch(err){
    console.error("[story]", err);
    $("story-frame").innerHTML = "<div class='story-step'><h3>Display hiccup</h3><p>" + (err && err.message ? es(err.message) : "") + "</p><p class='hint'>Use Back/Next — the incident continues.</p></div>";
    toast("Story display error — try Back or reload.");
  }
}
function storyBits(){
  const exact = 215n * 9999999n;
  const stored = wrapI32(exact);
  const u = stored < 0n ? stored + M32 : stored;
  const host = $("story-bits"); if(!host) return;
  host.innerHTML = "";
  const g = document.createElement("div"); g.className = "bit ghost"; g.textContent = "?"; host.appendChild(g);
  host.insertAdjacentHTML("beforeend", "<span class='gap'>←</span>");
  for(let i = 31; i >= 0; i--){
    const on = ((u >> BigInt(i)) & 1n) === 1n;
    const d = document.createElement("div");
    d.className = "bit" + (on ? (i === 31 ? " sign" : "") + " on" : "");
    d.textContent = on ? "1" : "0";
    host.appendChild(d);
  }
  const cap = $("story-bits-cap");
  if(cap) cap.innerHTML = "exact product: <b class='mono'>2 149 999 850</b> → what int32 stores: <b class='mono' style='color:var(--bad)'>−2 144 967 446</b> — bit 31 (red) flipped the sign. The lost “?” bit on the left: truncated modulo 2³².";
}

/* =====================================================================
   MODULE 1 — the integer register
   ===================================================================== */
let calcType = "i32", exactGlob = 0n;

function syncPair(sId, nId){
  const s = $(sId), n = $(nId);
  s.addEventListener("input", () => { n.value = s.value; calcUpdate(); });
  n.addEventListener("input", () => { if(/^\d+$/.test(n.value)) { const v = Number(n.value); if(v >= 1) s.value = String(v); calcUpdate(); } });
}
function setType(t){
  calcType = t;
  document.querySelectorAll("#type-seg button").forEach(b => b.classList.toggle("on", b.dataset.t === t));
  calcUpdate();
}
function calcUpdate(){
  const a = $("n-q").value, b = $("n-p").value;
  if(!/^\d+$/.test(a) || !/^\d+$/.test(b)){ return; }
  const A = toB(a), B = toB(b);
  if(A === null || B === null || A <= 0n || B <= 0n) return;
  const exact = A * B; exactGlob = exact;
  let stored, label, width;
  if(calcType === "i32"){ stored = wrapI32(exact); label = "signed 32-bit int"; width = "−2 147 483 648 … +2 147 483 647"; }
  else if(calcType === "u32"){ stored = wrapU32(exact); label = "uint32 / size_t"; width = "0 … 4 294 967 295"; }
  else { stored = wrapI64(exact); label = "signed long / int64"; width = "±9.22 × 10^18"; }
  const overflowed = calcType === "i32" ? (exact > I32MAX) : (calcType === "u32" ? exact > U32MAX : exact > I64MAX);
  const u = stored < 0n ? stored + M32 : (calcType === "i64" ? stored % M64 : stored % M32);
  renderBits(u, calcType, overflowed, exact);
  $("r-exact").textContent = nfmt(exact);
  const rb = $("rb-stored");
  rb.classList.remove("bad", "ok"); rb.classList.add(overflowed ? "bad" : "ok");
  $("r-stored").textContent = nfmt(stored);
  $("r-hex").textContent = (stored < 0n ? "-0x" : "0x") + (stored < 0n ? -stored : stored).toString(16).toUpperCase();
  const corrupted = overflowed || stored < 0n;
  $("rb-inv").classList.toggle("bad", corrupted);
  $("r-invoice").textContent = corrupted ? "(corrupted amount)" : "+" + nfmt(stored / 100n) + "." + pad2(stored % 100n) + " €";
  const v = $("calc-verdict");
  v.classList.remove("v-bad", "v-ok", "v-neutre");
  if(!overflowed){
    v.classList.add("v-ok", "show");
    v.innerHTML = "✔ No overflow — the " + label + " register (" + width + ") holds the product.";
  } else {
    v.classList.add("v-bad", "show");
    v.innerHTML = "⚠ OVERFLOW — the exact product (" + nfmt(exact) + ") does not fit in " + label + ". " +
      (calcType === "u32" ? "The register truncates modulo 2^32: the product “wraps back” toward zero." :
       calcType === "i32" ? "The bits beyond the register are lost, and <b>bit 31 (the sign bit)</b> flips the product negative — watch it turn red." :
       "The 64-bit register absorbs this product effortlessly: choosing the right type is the first remedy.") +
      " What the program stores is no longer the product — everything downstream computes on a false value.";
  }
}
function pad2(x){ return String(Number(x)).padStart(2, "0"); }
function toB(s){ try{ return BigInt(s); }catch(e){ return null; } }
function nfmt(x){ return Number(x).toLocaleString("en-US").replace(/,/g, " "); }
function wrapI32(b){ let w = ((b % M32) + M32) % M32; if(w >= 2147483648n) w -= M32; return w; }
function wrapU32(b){ return ((b % M32) + M32) % M32; }
function wrapI64(b){ let w = ((b % M64) + M64) % M64; if(w >= 9223372036854775808n) w -= M64; return w; }

function renderBits(u, type, overflowed, exact){
  const host = $("bits"); host.innerHTML = "";
  if(type === "i64"){
    $("bits-cap").innerHTML = "<b>64-bit</b> register — bounds ±9.22 × 10^18: this product fits effortlessly. The wrap would need an astronomically large product.";
    host.innerHTML = "<div class='bitnote'>Bits are displayed for 32-bit registers only — that's where the overflows of this training live.</div>";
    return;
  }
  $("bits-cap").innerHTML = "<b>32-bit</b> register — exact product " + nfmt(exact) + ". Left of bit 31: the <b>lost bits</b> (truncated modulo 2³²).";
  let ghosts = 0;
  if(overflowed){
    const bl = exact.toString(2).length;
    ghosts = bl > 33 ? 2 : 1;
  }
  for(let g = 0; g < ghosts; g++){
    const d = document.createElement("div"); d.className = "bit ghost"; d.textContent = "?"; host.appendChild(d);
  }
  if(ghosts) host.insertAdjacentHTML("beforeend", "<span class='gap'>←</span>");
  for(let i = 31; i >= 0; i--){
    const on = ((u >> BigInt(i)) & 1n) === 1n;
    const d = document.createElement("div");
    d.className = "bit" + (on ? (i === 31 && type === "i32" ? " sign" : "") + " on" : "");
    d.textContent = on ? "1" : "0";
    if(31 - i === 16) host.insertAdjacentHTML("beforeend", "<span class='gap'>·</span>");
    host.appendChild(d);
  }
  const lab = document.createElement("div");
  lab.className = "blabel"; lab.textContent = "31 ← most significant · least significant → 0";
  host.appendChild(lab);
}

/* --- binary refresher: powers, sum, sign mechanic, number line --- */
let BIN8 = [1,0,1,0,0,0,1,0]; // preset showing the sign bit in action (162 / −94)
function renderBinRefresher(){
  const POW = [1,2,4,8,16,32,64,128];
  let unsigned = 0n; const parts = [];
  for(let i = 0; i < 8; i++){
    if(BIN8[i]){ unsigned += BigInt(POW[i]); parts.push(String(POW[i])); }
  }
  const signed = unsigned >= 128n ? unsigned - 256n : unsigned;
  const sumTxt = parts.length ? unsigned.toString(10) + " = " + parts.join(" + ") : "no bit lit — value 0";
  const signTxt = unsigned >= 128n
    ? "signed (int8) = " + unsigned + " − 256 = <b style='color:var(--bad)'>" + signed + "</b> — bit 7 lit means the value reads in the negative half (−128 … −1)"
    : "bit 7 off: the value reads positive (0 … 127) — unsigned and signed agree here";
  let bitsRow = "<div class='binbrow'>";
  for(let i = 7; i >= 0; i--){
    bitsRow += "<div class='binbit'><div class='bit" + (BIN8[i] ? (i === 7 ? " sign" : "") + " on" : "") + "' data-i='" + i + "' title='2^" + i + " = " + POW[i] + "'>" + (BIN8[i] ? "1" : "0") + "</div><div class='pow'>" + POW[i] + "</div></div>";
  }
  bitsRow += "</div>";
  const pct = Math.max(0.5, Math.min(99.5, Number(unsigned) / 255 * 100));
  const marker = "<div class='bline'><div class='z1'></div><div class='z2'></div><div class='kmark' style='left:" + pct + "%'></div></div>"
    + "<div class='blvl'><span>0 → positive</span><span>127 | −128</span><span>255 = −1</span></div>";
  document.querySelectorAll(".bin-fresh").forEach(host => {
    host.innerHTML =
      "<p class='bline-head'>① Each position is a <b>power of two</b> — click the bits:</p>"
      + bitsRow
      + "<div class='bsum'>② the stored value = sum of lit powers : <b>" + sumTxt + "</b></div>"
      + "<div class='binread'>③ " + signTxt + "</div>"
      + "<p class='bline-head' style='margin-top:12px'>④ Where the register sits on the whole 0-255 line:</p>"
      + marker
      + "<p class='hint' style='margin:8px 0 0'>Flip bit 7 and watch the left sum stay <b>exactly the same</b> while the signed reading collapses: that's the sign mechanic. In the story, \"−256\" happened because a 32-bit register keeps only the low 32 bits of anything bigger.</p>";
    host.querySelectorAll(".bit[data-i]").forEach(bit => bit.addEventListener("click", () => {
      const i = Number(bit.dataset.i);
      BIN8[i] = 1 - BIN8[i];
      renderBinRefresher();
    }));
  });
}
/* --- open-and-scroll for the m0 refresher link on story page 3 --- */
function refOpen(e){
  if(e) e.preventDefault();
  const d = $("m0-refresher"); if(!d) return;
  d.open = true;
  d.scrollIntoView({ behavior:"smooth", block:"center" });
}

/* =====================================================================
   MODULE 2 — malloc(nmemb × itemsize)
   ===================================================================== */
let mz = null, playTimer = null;

function syncPair2(sId, nId, fn){
  const s = $(sId), n = $(nId);
  s.addEventListener("input", () => { n.value = s.value; fn(); });
  n.addEventListener("input", () => { if(/^\d+$/.test(n.value)) fn(); });
}
function mStart(){
  const n = toB($("n-n").value), s = toB($("n-s").value);
  if(n === null || s === null || n <= 0n || s <= 0n || n > 500000n || s > 200000000n){
    toast("Bounds: 1 ≤ nmemb ≤ 500 000 and itemsize ≤ 200 000 000."); return false;
  }
  const prod = n * s, wrap = wrapU32(prod);
  mz = {
    n:n, s:s, prod:prod, wrap:wrap, guard: $("guard-switch").checked,
    phase:"cpu", written:0n, timer:null, flagged:false,
    chunk: BigInt(Math.max(1, Math.ceil(Number(mz ? Number(mz.n) : Number(n)) / 40)))
  };
  mz.chunk = BigInt(Math.max(1, Math.ceil(Number(n) / 40)));
  stopPlay();
  $("btn-play").textContent = "▶ Simulate";
  narrate("⚙", "<b>The CPU computes nmemb × itemsize</b> in a 32-bit register — one clock cycle; the exact product exists. The machine moves on by itself: watch.");
  mPaint(0); stats();
  setTimeout(() => { if(mz && mz.phase === "cpu") mStep(); }, 500);
  return true;
}
function usableLines(){ return mz.wrap >= mz.s ? mz.wrap / mz.s : 0n; }
function mStep(){
  if(!mz) return false;
  if(mz.phase === "done") return true;
  if(mz.phase === "cpu"){
    mz.phase = "alloc";
    if(mz.guard){
      const limit = U32MAX / mz.s; // integer division (floor)
      const refused = mz.n > limit;
      mz.phase = "done";
      mPaint(0, true);
      narrate("🛡", "The <b>canonical guard</b> runs BEFORE the allocation: SIZE_MAX / itemsize = " + nfmt(limit) + " < nmemb (" + nfmt(mz.n) + ") → malloc returns <b>NULL</b>. No undersized block, no out-of-bounds write, no corruption. This is the pattern the scanner doesn't recognize — the one you cite in FP tickets.");
      $("alloc-verdict").classList.remove("v-bad", "v-ok", "v-neutre");
      $("alloc-verdict").classList.add("show", "v-ok");
      $("alloc-verdict").innerHTML = "✔ <b>ALLOCATION REFUSED</b> by the guard — the bug is neutralized before it bites. Hatched zone: what would have been written out of block without the guard.";
      stats(); return true;
    }
    mz.phase = "write";
    mPaint(0);
    let wrapMsg = "";
    if(mz.wrap !== mz.prod) wrapMsg = " This product needs <b>bit 32</b> — the register stops at bit 31: everything beyond is dropped.";
    narrate("🏦", "malloc receives this <b>truncated register</b> — " + nfmt(mz.wrap) + " bytes, not the " + nfmt(mz.prod) + " the table needs. The heap grants the green block, the loop runs: <b>" + nfmt(mz.n) + " iterations</b>, like in production — but slowed down." + wrapMsg);
    $("alloc-verdict").classList.remove("v-bad", "v-ok", "v-neutre");
    $("alloc-verdict").classList.add("show", "v-neutre");
    $("alloc-verdict").innerHTML = "Block granted: <b>" + nfmt(mz.wrap) + " bytes</b> · real need: " + nfmt(mz.prod) + " bytes — the simulation starts.";
    stats();
    setTimeout(() => { if(mz && mz.phase === "write" && !playTimer) togglePlay(); }, 1000);
    return false;
  }
  if(mz.phase === "write"){
    mz.written = BigInt(Math.min(Number(mz.n), Number(mz.written) + Number(mz.chunk)));
    mPaint(Number(mz.written));
    stats();
    if(!mz.flagged && mz.written > usableLines()){
      mz.flagged = true;
      narrate("💥", "First write <b>OUTSIDE the block</b>! Iteration " + nfmt(usableLines() + 1n) + " just overwrote memory right behind the block — and the loop keeps going, iteration after iteration.");
    }
    if(mz.written >= mz.n){
      mz.phase = "done"; stopPlay(); $("btn-play").textContent = "▶ Simulate";
      narrate("☠", "LOOP OVER. " + nfmt(mz.written) + " iterations, of which " + nfmt(mz.written > usableLines() ? mz.written - usableLines() : 0n) + " were written outside the block. In production this took milliseconds — and the heap is corrupted (CWE-190 → CWE-122).");
      const u = usableLines();
      const oob = mz.written > u;
      $("alloc-verdict").classList.remove("v-bad", "v-ok", "v-neutre");
      $("alloc-verdict").classList.add("show", oob ? "v-bad" : "v-ok");
      $("alloc-verdict").innerHTML = oob
        ? "⚠ " + nfmt(mz.n - u) + " rows written <b>OUTSIDE the block</b> → heap corruption (CWE-190 → CWE-122). This is backlog alert AL-1082 — and the pattern of CVE-2023-4863."
        : "✔ Every row fits inside the block: no overflow, this time.";
      return true;
    }
    return false;
  }
  return false;
}
function mPaint(written, guardOnly){
  const host = $("heap2"); if(!host || !mz) return;
  const usable = Number(usableLines());
  const N = Number(mz.n), CHUNK = Number(mz.chunk);
  const cells = Math.max(1, Math.ceil(N / CHUNK));
  const writtenRows = Number(mz.written);
  let html = "";
  for(let i = 0; i < cells; i++){
    const start = i * CHUNK, end = Math.min(N, start + CHUNK);
    const fracInside = Math.max(0, Math.min(1, (usable - start) / CHUNK));
    const hit = start < writtenRows;
    if(usable <= 0){
      html += "<div class='hcell " + (hit ? "oob" : "beyond") + "'></div>";
    } else if(end <= usable){
      html += "<div class='hcell " + (hit ? "in full" : "in free") + "'></div>";
    } else if(start >= usable){
      html += "<div class='hcell " + (hit ? "oob" : "beyond") + "'></div>";
    } else {
      const p = Math.round(fracInside * 100);
      if(hit) html += "<div class='hcell' style='background:linear-gradient(90deg,var(--teal-solid) " + p + "%,var(--red-solid) " + p + "%)'></div>";
      else html += "<div class='hcell' style='background:linear-gradient(90deg,var(--green) 0 " + p + "%,var(--paper-2) " + p + "% 100%)'></div>";
    }
  }
  if(mz.guard && mz.phase === "done"){ html += "<div class='hb-void'>✔ NULL — no block granted</div>"; }
  host.innerHTML = html;
  status();
  if(!guardOnly) return;
  const mid = $("h-mid-lab");
  if(mid){
    if(refusedInfo()){ mid.innerHTML = "no block granted"; }
    else if(usable >= N) mid.innerHTML = "block = need — everything fits";
    else mid.innerHTML = "— edge at row " + nfmt(usable) + " · block " + nfmt(mz.wrap) + " B —";
  }
  const nl = $("h-need-lab");
  if(nl) nl.textContent = "need : " + nfmt(N) + " rows · " + nfmt(mz.prod) + " B";
}
function refusedInfo(){ return !!mz && !!mz.guard && mz.phase === "done" && usableLines() < mz.n; }
function status(){
  const el = $("alloc-status"); if(!el || !mz) return;
  const u = usableLines();
  const il = $("iter-lab");
  if(il) il.textContent = mz.guard ? "guard on · 0 iterations" : "iteration " + nfmt(mz.written) + " / " + nfmt(mz.n);
  el.textContent =
    "CPU: " + nfmt(mz.n) + " × " + nfmt(mz.s) + " = " + nfmt(mz.prod) + " bytes (exact)\n" +
    "stored (uint32): " + nfmt(mz.wrap) + (mz.wrap !== mz.prod ? "   ← TRUNCATED modulo 2^32 (" + nfmt(mz.prod - mz.wrap) + " bytes lost)" : "") + "\n" +
    "block granted: " + nfmt(mz.wrap) + " B = " + nfmt(u) + " rows · needed: " + nfmt(mz.n) + " rows" +
    (mz.guard ? "" : " · written so far: " + nfmt(mz.written) + " / " + nfmt(mz.n));
}
function stats(){
  if(!mz) return;
  const u = usableLines();
  $("c-exact").textContent = nfmt(mz.prod);
  $("c-block").textContent = nfmt(mz.wrap) + " B";
  $("c-written").textContent = mz.guard ? "—" : nfmt(mz.written) + " / " + nfmt(mz.n);
  const oob = mz.guard ? 0n : (mz.written > u ? mz.written - u : 0n);
  $("c-oob").textContent = nfmt(oob);
}
function stopPlay(){ if(playTimer){ clearInterval(playTimer); playTimer = null; } }
function togglePlay(){
  if(!mz) { mStart(); }
  if(!mz) return;
  if(playTimer){ stopPlay(); $("btn-play").textContent = "▶ Resume"; return; }
  if(mz.phase === "done"){ mStart(); }
  if(mz.phase === "cpu"){ mStep(); }
  const base = 340 / Number($("sel-speed").value);
  playTimer = setInterval(() => { const done = mStep(); if(done){ stopPlay(); $("btn-play").textContent = "▶ Simulate"; } }, base);
  $("btn-play").textContent = "⏸ Pause";
}
/* --- module 2 narration --- */
function narrate(icon, html){
  const n = $("narration");
  if(n) n.innerHTML = "<span class='nico'>" + icon + "</span><span>" + html + "</span>";
}

/* =====================================================================
   MODULE 3 — exercises (SERVER-side validation)
   ===================================================================== */
const EX_META = [
  { id:"D1", title:"Exercise 1 — The negative invoice", pts:2,
    text:"Find a <b>(quantity, price in cents)</b> pair whose mathematical product is <b>positive</b>, but which stores <b>negative</b> in the int32 register.",
    hint:"Aim for a product between 2^31 = 2 147 483 647 and 2^32 = 4 294 967 295. Module 1 (type “int 32”) is your assistant.",
    ctrl:"pair", a:{ label:"quantity", min:1, max:2000, def:120 }, b:{ label:"price (cents)", min:100, max:9999999, def:8000000 } },
  { id:"D2", title:"Exercise 2 — The ghost allocation", pts:2,
    text:"Find <b>(nmemb, itemsize)</b>, both non-zero, whose product <b>wraps back to 0</b> in uint32: malloc(0) receives a near-empty block that the loop will fill at the real volume.",
    hint:"65 536 = 2^16. Multiplied by itself: 2^16 × 2^16 = <b>2^32</b> — but the register only has bits 0…31: <b>bit 32 does not exist</b>, everything collapses to 0. Type exact values in the numeric fields.",
    ctrl:"pair", a:{ label:"nmemb", min:100, max:200000, def:1200 }, b:{ label:"itemsize", min:100, max:200000, def:42000 } },
  { id:"D3", title:"Exercise 3 — The missing guard", pts:2,
    text:"quantity is capped at <b>100 000</b> by CSV validation. What is the <b>maximum</b> unitPriceCents value (signed int32) without overflow?",
    hint:"(2^31 − 1) / 100 000 — round down.",
    ctrl:"num" },
  { id:"D4", title:"Exercise 4 — The legitimate wrap", pts:2,
    text:"In which case is wraparound the <b>intended</b> behaviour, to close as FP with an intent comment?",
    hint:"A ring buffer is a fixed-size array: head moves by modulo, and a <b>counter just counts</b> — it never addresses memory.",
    ctrl:"mcq", options:["An invoice amount in int32 that flips negative","A uint16 ring-buffer counter that wraps at 65 535 and indexes nothing","A file offset in uint32 that jumps to 0 past 4 GB"] },
  { id:"D5", title:"Exercise 5 — The overflow that kills crypto", pts:2,
    text:"<b>📘 Context.</b> In OpenSSL's SM2 decryption (CVE-2021-3711), the buffer-size computation overflows: the heap grants a <b>too-short buffer</b> during the decryption. Why is this far worse than a simple crash?",
    hint:"The overflow doesn't break the service: it breaks a property of the decrypted output.",
    ctrl:"mcq", options:["It leaks keys in plaintext into the logs","The too-short buffer during decryption yields a shorter session key → the search space collapses (easy brute force)","It allows writing into /etc/shadow"] }
];

function shuffled(arr){
  const a = arr.slice();
  for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}
function renderExercises(){
  const host = $("ex-list"); host.innerHTML = "";
  EX_META.forEach(exMeta => {
    const card = document.createElement("div");
    card.className = "ex"; card.dataset.ex = exMeta.id;
    let ctrl = "";
    if(exMeta.ctrl === "pair"){
      ctrl = "<div class='exctrl'>"
        + "<label>" + exMeta.a.label + "</label><input type='range' class='exr' data-k='a' min='" + exMeta.a.min + "' max='" + exMeta.a.max + "' step='100' value='" + exMeta.a.def + "'>"
        + "<input type='text' class='mono exn' data-k='a' value='" + exMeta.a.def + "'>"
        + "<span style='font-weight:800'>×</span>"
        + "<label>" + exMeta.b.label + "</label><input type='range' class='exr' data-k='b' min='" + exMeta.b.min + "' max='" + exMeta.b.max + "' step='1' value='" + exMeta.b.def + "'>"
        + "<input type='text' class='mono exn' data-k='b' value='" + exMeta.b.def + "'>"
        + "<span class='prod' style='font:700 12.5px ui-monospace'>= " + nfmt(Number(exMeta.a.def) * Number(exMeta.b.def)) + "</span>"
        + "</div>";
    } else if(exMeta.ctrl === "num"){
      ctrl = "<div class='exctrl'><label>Answer</label><input type='text' class='mono exx' style='width:150px' inputmode='numeric' placeholder=\""+"e.g. 12345"+"\"><span class='hint' style='margin-left:6px'>integer, in cents</span></div>";
    } else {
      ctrl = "<div class='opts'>" + shuffled(exMeta.options).map(o =>
        "<label data-choice=\"" + o.replace(/"/g, "&quot;") + "\"><input type='radio' name='r-" + exMeta.id + "'> " + o + "</label>").join("") + "</div>";
    }
    card.innerHTML =
      "<div class='exhead'><h3>" + exMeta.title + "</h3>"
      + "<span class='pill pts'>+" + exMeta.pts + " confidence</span><span class='pill state ko'>to do</span></div>"
      + "<p>" + exMeta.text + "</p>"
      + "<p class='hint'>💡 " + exMeta.hint + "</p>"
      + ctrl
      + "<div class='exend' style='margin-top:10px;text-align:right'><button class='exbtn'>Submit my answer</button></div>"
      + "<div class='feedback'></div><div class='solut'></div>";
    host.appendChild(card);
  });
  bindExercises();
}
function bindExercises(){
  document.querySelectorAll(".ex").forEach(card => {
    card.querySelectorAll(".exr, .exn").forEach(el => el.addEventListener("input", () => {
      const k = el.dataset.k; if(!k) return;
      const r = card.querySelector(".exr[data-k='" + k + "']"), n = card.querySelector(".exn[data-k='" + k + "']");
      if(el === r) n.value = r.value; else { if(/^\d+$/.test(n.value)) r.value = n.value; }
      if(r && n && /^\d+$/.test(n.value)) card.querySelector(".prod").textContent = "= " + nfmt(Number(n.value) * (k === "a" ? Number(card.querySelector(".exn[data-k='b']").value || 0) : Number(card.querySelector(".exn[data-k='a']").value || 0)));
    }));
    card.querySelector(".exbtn").addEventListener("click", async () => {
      const id = card.dataset.ex;
      const body = { exId:id };
      const meta = EX_META.find(m => m.id === id);
      if(meta.ctrl === "pair"){
        body.a = card.querySelector(".exn[data-k='a']").value.trim();
        body.b = card.querySelector(".exn[data-k='b']").value.trim();
        if(!/^\d+$/.test(body.a) || !/^\d+$/.test(body.b)){ fb(card, false, "Enter valid integers (≥ 1)."); return; }
      } else if(meta.ctrl === "num"){
        body.x = card.querySelector(".exx").value.trim();
        if(!/^\d+$/.test(body.x)){ fb(card, false, "Enter an integer."); return; }
      } else {
        const sel = card.querySelector("input[type='radio']:checked");
        if(!sel){ fb(card, false, "Pick an answer."); return; }
        body.choice = sel.closest("label").dataset.choice;
      }
      const btn = card.querySelector(".exbtn"); if(btn){ btn.disabled = true; btn.textContent = "…"; }
      const r = await api("/api/check", { method:"POST", body:JSON.stringify(body) });
      if(btn){ btn.disabled = false; btn.textContent = "Submit my answer"; }
      const d = r.data || {};
      if(d.solved){
        if(d.first){ MY.conf = d.conf; MY.lab = MY.lab.concat([id]); paintState(); toast("✓ Challenge solved: +" + d.points + " confidence!"); }
        card.classList.add("solved");
        const sol = card.querySelector(".solut"); sol.textContent = d.explain || "";
        fb(card, true, "Correct ✓");
      } else {
        fb(card, false, (d.message || "Not yet."));
      }
    });
  });
}
function fb(card, ok, msg){
  const f = card.querySelector(".feedback");
  f.className = "feedback " + (ok ? "ok" : "ko");
  f.textContent = msg;
}
function refreshExerciseState(){
  document.querySelectorAll(".ex").forEach(card => {
    const id = card.dataset.ex;
    const solved = MY.lab.includes(id);
    const btn = card.querySelector(".exbtn");
    if(solved){ card.classList.add("solved"); if(btn){ btn.disabled = true; btn.textContent = "Solved ✓"; } }
  });
}

/* =====================================================================
   Platform — facilitator unlock (password lives on the server)
   ===================================================================== */
function platformOn(open){
  const btn = $("btn-plat");
  btn.textContent = "🔓 Platform"; btn.classList.add("ok");
  if(open) { loadPlatform(); openDrawer(); }
}
function openDrawer(){ const d = $("plat-drawer"); d.hidden = false; d.classList.add("open"); }
function closeDrawer(){ const d = $("plat-drawer"); d.hidden = true; d.classList.remove("open"); }

async function loadPlatform(){
  const r = await api("/api/platform");
  if(r.status !== 200){ toast((r.data && r.data.message) || "Platform locked"); return; }
  const d = r.data;
  const rows = (d.alerts || []).map(a =>
    "<tr><td><b>" + a.id + "</b></td><td>" + a.kind + "</td><td>" + a.sev + "</td><td class='mono risk'>" + a.risk + "</td><td>" + (a.epss || "—") + "</td><td><b>" + a.verdict + "</b></td><td>" + a.why + "</td></tr>"
  ).join("");
  const sols = EX_META.map(m =>
    "<div class='psol'><b>" + m.title + "</b> — " + (d.solutions && d.solutions[m.id] ? d.solutions[m.id] : "—") + "</div>"
  ).join("");
  $("plat-body").innerHTML =
    "<p class='hint'>What the platform sees — during triage this stays <b>hidden</b> from participants: the score guides, the decision belongs to the ambassador.</p>"
    + "<h3 style='font-size:13px;text-transform:uppercase;letter-spacing:.4px;color:var(--muted)'>Backlog alerts: severity · risk /1000 · EPSS</h3>"
    + "<table><tr><th>Alert</th><th>Type</th><th>Severity</th><th>Risk</th><th>EPSS</th><th>Expected</th><th>Why</th></tr>" + rows + "</table>"
    + "<h3 style='font-size:13px;text-transform:uppercase;letter-spacing:.4px;color:var(--muted)'>Act 0 solutions</h3>"
    + sols
    + "<div style='margin-top:14px'><button id='plat-lock' class='ghost2' data-lock>🔒 Lock the platform</button></div>";
  $("plat-body").querySelector("[data-lock]").addEventListener("click", async () => {
    await api("/api/lock", { method:"POST" });
    platformOff(); closeDrawer(); refreshState();
  });
}
function platformOff(){
  const btn = $("btn-plat");
  btn.textContent = "🔐 Platform"; btn.classList.remove("ok");
}

/* =====================================================================
   Init
   ===================================================================== */
function init(){
  initTheme();

  /* module 0 : story */
  $("m0").addEventListener("click", e => {
    if(e.target.closest("#story-next")){ if(storyIdx < STORY.length - 1){ storyIdx++; } renderStoryStep(); }
    else if(e.target.closest("#story-prev")){ if(storyIdx > 0){ storyIdx--; } renderStoryStep(); }
    else if(e.target.closest(".js-ref-open")) refOpen(e);
  });
  renderStoryStep();

  /* participant state */
  $("btn-name").addEventListener("click", saveName);
  $("inp-name").addEventListener("change", saveName);
  $("inp-name").addEventListener("keydown", e => { if(e.key === "Enter") saveName(); });
  $("name-chip").addEventListener("click", () => { $("inp-name").scrollIntoView({ behavior:"smooth", block:"center" }); $("inp-name").focus(); });
  $("btn-reset") && $("btn-reset").addEventListener("click", resetScore);
  refreshState();
  setInterval(refreshState, 20000);

  /* module 1 */
  syncPair("s-q", "n-q");
  syncPair("s-p", "n-p");
  document.querySelectorAll("#type-seg button").forEach(b => b.addEventListener("click", () => setType(b.dataset.t)));
  document.querySelectorAll(".chip-scen[data-scen]").forEach(b => b.addEventListener("click", () => {
    if(b.dataset.scen === "facture"){
      $("s-q").value = 215; $("n-q").value = "215"; $("s-p").value = 9999999; $("n-p").value = "9999999";
      setType("i32"); toast("Scenario 1 — watch bit 31 turn red (the sign bit) and the corrupted invoice.", 4000);
    } else {
      setType("i64"); toast("Scenario 2 — the same product in a long: no overflow. The right type is the first remedy.", 4000);
    }
  }));
  calcUpdate();
  renderBinRefresher();

  /* module 2 */
  syncPair2("s-n", "n-n", () => mStart());
  syncPair2("s-s", "n-s", () => mStart());
  $("guard-switch").addEventListener("change", () => mStart());
  $("btn-play").addEventListener("click", togglePlay);
  $("btn-step").addEventListener("click", () => { if(!mz && !mStart()) return; mStep(); });
  $("btn-mreset").addEventListener("click", () => mStart());
  document.querySelectorAll(".chip-scen[data-mscen]").forEach(b => b.addEventListener("click", () => {
    if(b.dataset.mscen === "fantome"){ $("s-n").value = 65536; $("n-n").value = "65536"; $("s-s").value = 65536; $("n-s").value = "65536"; $("guard-switch").checked = false; mStart(); }
    else { $("s-n").value = 42950; $("n-n").value = "42950"; $("s-s").value = 100000; $("n-s").value = "100000"; $("guard-switch").checked = true; mStart(); }
  }));
  $("guard-switch").checked = false;
  mStart();

  /* module 3 */
  renderExercises();

  /* platform */
  $("btn-plat").addEventListener("click", () => {
    if(MY.platform){ openDrawer(); loadPlatform(); }
    else { $("unlock-modal").hidden = false; $("unlock-pass").focus(); }
  });
  $("unlock-close").addEventListener("click", () => { $("unlock-modal").hidden = true; $("unlock-err").textContent = ""; });
  $("unlock-pass").addEventListener("keydown", e => { if(e.key === "Enter") $("btn-unlock").click(); });
  $("btn-unlock").addEventListener("click", async () => {
    const r = await api("/api/unlock", { method:"POST", body:JSON.stringify({ pass:$("unlock-pass").value }) });
    if(r.data && r.data.ok){
      $("unlock-modal").hidden = true; $("unlock-err").textContent = ""; $("unlock-pass").value = "";
      MY.platform = true; platformOn(true); toast("Platform unlocked — severities, risks and solutions are now visible.");
    } else {
      $("unlock-err").textContent = (r.data && r.data.message) || "Wrong password";
      $("btn-unlock").classList.add("shake"); setTimeout(()=>$("btn-unlock").classList.remove("shake"), 400);
    }
  });
  $("plat-close").addEventListener("click", closeDrawer);
}

init();
