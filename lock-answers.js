#!/usr/bin/env node
"use strict";
/* =====================================================================
   lock-answers — seal answers.json into answers.enc.json (the file you
   CAN commit). The plaintext answers.json stays untracked.

     node lock-answers.js                  # generates + prints a passphrase
     node lock-answers.js --pass "xxx"     # uses your own passphrase
     node lock-answers.js --pass "xxx" --rm   # and deletes the plaintext
     node lock-answers.js --in key.json --out key.enc.json --pass "xxx"

   At run time the server needs the passphrase: env ANSWERS_PASS, or a
   one-line data/answers.pass (untracked). Without it: practice mode.
   ===================================================================== */
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { seal } = require("./answers-crypto.js");

function arg(name, dflt) {
  const i = process.argv.indexOf("--" + name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : dflt;
}

const inFile = arg("in", path.join(__dirname, "answers.json"));
const outFile = arg("out", path.join(__dirname, "answers.enc.json"));
const rm = process.argv.indexOf("--rm") >= 0;

let pass = arg("pass", process.env.ANSWERS_PASS || "");
let generated = false;
if (!pass) {
  pass = crypto.randomBytes(18).toString("base64url");
  generated = true;
}

let key;
try {
  key = JSON.parse(fs.readFileSync(inFile, "utf8"));
} catch (e) {
  console.error("[lock] cannot read " + inFile + " — " + e.message);
  process.exit(1);
}
if (!key.exercises || !key.alerts) {
  console.error("[lock] " + inFile + " is not an answer key (see answers.sample.json)");
  process.exit(1);
}

fs.writeFileSync(outFile, JSON.stringify(seal(key, pass), null, 2) + "\n");
console.log("[lock] sealed → " + path.basename(outFile) + "  (this file is safe to commit)");
if (generated) {
  console.log("");
  console.log("  ╔══════════════════════════════════════════════════════════════╗");
  console.log("  ║  PASSPHRASE (store it now — it is shown only once):          ║");
  console.log("  ╚══════════════════════════════════════════════════════════════╝");
  console.log("      " + pass);
  console.log("");
  console.log("  Give it to the server with:  ANSWERS_PASS=...  docker compose up");
  console.log("  or drop it in a one-line file:  data/answers.pass  (untracked)");
} else {
  console.log("[lock] passphrase: taken from --pass / ANSWERS_PASS");
}
if (rm) {
  fs.rmSync(inFile, { force: true });
  console.log("[lock] plaintext removed: " + path.basename(inFile));
} else {
  console.log("[lock] plaintext kept (untracked): " + path.basename(inFile));
}
