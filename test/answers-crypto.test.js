"use strict";
/* =====================================================================
   answers-crypto — the "hide the key from the devs" contract:
   - the sealed blob opens with the right passphrase,
   - opens into NOTHING with any other,
   - and the committed ciphertext never contains the key in clear.
   Run with: node --test test/*.js
   ===================================================================== */
const test = require("node:test");
const assert = require("node:assert/strict");

const { seal, open } = require("../answers-crypto.js");

const KEY = {
  exercises: { D1: { points: 2, rule: { type: "choice", value: "x" }, explain: { en: "TOPSECRET-explain", fr: "TOPSECRET-explain" } } },
  alerts: { "AL-SECRET-1": { risk: 918, why: { en: "TOPSECRET-why", fr: "TOPSECRET-why" } } },
  tickets: { "TCK-SECRET": { verdict: "tp", points: 2, why: { en: "TOPSECRET-verdict", fr: "TOPSECRET-verdict" } } }
};

test("seal/open — the right passphrase gets the key back", () => {
  const env = seal(KEY, "sprint-2026");
  const back = open(env, "sprint-2026");
  assert.deepEqual(back, KEY);
});

test("any other passphrase opens into NOTHING", () => {
  const env = seal(KEY, "sprint-2026");
  assert.strictEqual(open(env, "sprint-2027"), null, "wrong pass");
  assert.strictEqual(open(env, ""), null, "no pass");
  assert.strictEqual(open(env, undefined), null, "undefined pass");
  /* a tampered ciphertext must fail too */
  const tampered = Object.assign({}, env, { data: env.data.slice(0, -6) + "AAAAAA" });
  assert.strictEqual(open(tampered, "sprint-2026"), null, "tampered");
});

test("the committed ciphertext leaks NOTHING of the key", () => {
  const blob = JSON.stringify(seal(KEY, "sprint-2026"));
  ["TOPSECRET", "verdict", "AL-SECRET", "risk", "918"].forEach(mark => {
    assert.ok(blob.indexOf(mark) < 0, "the sealed file must not contain « " + mark + " »");
  });
  assert.ok(blob.indexOf("aes-256-gcm") >= 0, "the envelope says how it is sealed");
});
