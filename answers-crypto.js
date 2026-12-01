"use strict";
/* =====================================================================
   answers-crypto — seal/open the facilitator answer key.

   answers.json is NEVER committed in the clear: `node lock-answers.js`
   seals it into answers.enc.json (AES-256-GCM, PBKDF2-SHA256 — node:crypto
   only, zero dependency), and THAT file is committed. The repository can
   be public: without the facilitator's passphrase the ciphertext opens
   into nothing and the app runs in practice mode.

   Honest limit (documented in the README): anyone holding BOTH the repo
   and the passphrase can decrypt. The passphrase never leaves the
   facilitator (env ANSWERS_PASS, or data/answers.pass — both untracked).
   ===================================================================== */
const crypto = require("node:crypto");

const ITER = 200000;                 // PBKDF2 rounds (~200 ms, offline-hard)

function seal(obj, pass) {
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = crypto.pbkdf2Sync(String(pass), salt, ITER, 32, "sha256");
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const plain = Buffer.from(JSON.stringify(obj), "utf8");
  const data = Buffer.concat([cipher.update(plain), cipher.final()]);
  return {
    v: 1,
    alg: "aes-256-gcm",
    kdf: "pbkdf2-sha256",
    iter: ITER,
    salt: salt.toString("base64"),
    iv: iv.toString("base64"),
    tag: cipher.getAuthTag().toString("base64"),
    data: data.toString("base64")
  };
}

function open(envelope, pass) {
  try {
    if (!envelope || envelope.alg !== "aes-256-gcm" || !envelope.data) return null;
    const key = crypto.pbkdf2Sync(String(pass == null ? "" : pass),
      Buffer.from(envelope.salt, "base64"), Number(envelope.iter) || ITER, 32, "sha256");
    const d = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(envelope.iv, "base64"));
    d.setAuthTag(Buffer.from(envelope.tag, "base64"));
    const out = Buffer.concat([d.update(Buffer.from(envelope.data, "base64")), d.final()]);
    return JSON.parse(out.toString("utf8"));
  } catch (e) {
    return null;                       // wrong passphrase or tampered file
  }
}

module.exports = { seal, open, ITER };
