# Ambassador Sprint — CWE-190 🇫🇷 / 🇬🇧

Interactive training app for **SafeCode Ambassadors** (dev leads who handle SAST/SCA alerts).
Two acts are playable, **FR/EN switchable**, guided step-by-step. Zero npm dependency, one Docker container.

> **FR** — Application de formation interactive pour les SafeCode Ambassadors (leads dev qui gèrent
> les alertes SAST/SCA). Deux actes jouables, **FR/EN commutables**, micro-étapes guidées **bloquantes**
> (on ne passe pas tant que la question de compréhension n'est pas juste). Zéro dépendance npm.

| Act | Status | What it trains — *FR : ce qu'il entraîne* |
|---|---|---|
| **Act 0 · Understand CWE-190** | ✅ | the flaw, hands-on: incident story → integer register → `malloc(nmemb × itemsize)` → real CVEs → 5 graded challenges — *la faille par la manipulation : incident → registre → allocation → CVE réelles → 5 défis notés* |
| **Act 1 · Prioritise** | ✅ | 5 Snyk-style alerts (severity square · CVSS · EPSS+percentile · data flow · code — the priority score stays hidden), submit → server debrief with the platform order and its reasons — *la priorisation : 5 alertes, carte Snyk, flèches, débrief serveur* |
| **Act 2 · Qualification d'alerte** | ✅ | **the dev's justification IS the ticket**: 6 Snyk issues, each opening on a loud qualification card ([Faux positif] / [Vrai positif] + an explicit 100-600 char justification, guided by the verdict — FP: the code proof; TP: the proof AND the decision, fix or accept the risk). Silent submit → debrief shows the six qualifications AS WRITTEN → correction reveals the qualification THAT HOLDS once and locks — *qualification d'alerte : FP = la preuve de code ; TP = la preuve ET la décision (corriger, ou accepter le risque)* |
| **Act 3 · Lead dev review** | ✅ | **you are the lead dev**: 6 ignore requests from your teammates — a large code panel (several files, tabs) on the left, the dev's explicit request on the right, then **[✓ Accept] / [✕ Reject]**. Some hold (a real proof, a real contract), some fall ("we check malloc", "nobody complained", "never happens in practice"). Silent submit → debrief of YOUR six decisions → correction reveals the lead's analysis once and locks — *revue lead dev : le code en onglets, la demande du dev, accepter ou refuser* |
| **Act 4 · Sprint fix** | ✅ | **5 bugs, the vulnerable code + 4 candidate fixes in code** — the dev merges the one that holds (the fix that refuses BEFORE the computation, in the wide type). Traps: the check after the wrap, the cast after the multiply, the dead check, the dead null-check. Silent submit → debrief of YOUR picks → correction shows the winning fix + one line per trap, once, then locked — *sprint fix : refuser avant, ou réparer après* |
| **Étape 5 · Bilan** | ✅ | **verrouillée tant que les actes 0 à 4 ne sont pas joués** : le score total (règle de révélation respectée — un acte sans correction ouverte reste à « à révéler ») et le rappel de toutes tes réponses, acte par acte. — *le bilan : score + rappel, pour le débrief* |

## Run it — *le lancer*

```bash
cd sprint-app
docker compose up --build          # → http://localhost:8081
# ⚠ la clé de notation ./answers.json doit exister AVANT : sinon MODE PRACTICE
#    (jouable, non noté, la correction reste cachée) — le conteneur la monte en
#    lecture seule ; rechargez-la après une mise à jour puis redémarrez
```

Without Docker (Node ≥ 18): `node server.js`

**Code language — *le langage de code*** : the top-right selector **[C | Java | C#]** switches every
snippet, every file name and every consequence sentence in the whole app (one choice, persisted,
no state lost). Same CWE-190 mechanism in the three languages (fixed-width ints wrap silently —
JLS §15.18, ECMA unchecked context); the consequences follow the language (C → heap overflow,
Java/C# → undersized buffer/DoS, memory corruption only through native code). Python is out of the
selector on purpose: Python integers never wrap — the bug lives at the C boundary only.

**Mode practice / graded** — the answer key is **not in the repository** (see below).
With `answers.json` next to `server.js` (or in `data/`, or `ANSWERS_FILE=…`): everything is graded.
Without it: *practice mode* — everything is playable, nothing is graded, nothing is revealed.
`PRACTICE=1` forces that mode even with a key (rehearsal instance).

> If `data/` is owned by root (created by the Docker container), local runs can't persist scores:
> `sudo chown -R $USER data/` — or just run the app in Docker.

## The answer key — *la clé de réponses* 🔒

**Committed:** `answers.enc.json` — the answer key **sealed** (AES-256-GCM, PBKDF2-SHA256,
`node:crypto` only). **Never committed:** `answers.json` (plaintext) and the passphrase.

```bash
node lock-answers.js                 # seals answers.json → answers.enc.json, prints a passphrase
node lock-answers.js --pass "yours"  # uses your own passphrase (--rm deletes the plaintext)
```

**At run time** the server needs the passphrase — either way:

```bash
ANSWERS_PASS=cK14…  docker compose up --build     # or:
echo "cK14…" > data/answers.pass                  # one line, untracked
```

With it: everything is graded and the corrections reveal. **Without it (the dev's clone):
practice mode** — everything playable, nothing graded, nothing revealed: the ciphertext opens
into nothing. `PRACTICE=1` forces practice even with the key (rehearsals).

**Honest limit**: anyone holding BOTH the repository and the passphrase can decrypt. The
passphrase never leaves the facilitator (`ANSWERS_PASS` / `data/answers.pass`, both untracked),
and the plaintext key never travels: it stays on the facilitator's machine or is deleted
(`--rm`) after locking.


## Configuration

| Variable | Default | Role — *rôle* |
|---|---|---|
| `PORT` | `8080` | listen port |
| `DATA_DIR` | `./data` | state persistence + optional `answers.json` |
| `ANSWERS_FILE` | — | explicit path to the answer key |

Persistence: `./data/state.json` (name, confidence, solved challenges, act results), sessions purged after 48 h.

## Guided micro-steps — *les micro-étapes bloquantes*

Modules 1 and 2 are **hand-held**: one instruction, one action, immediate visual feedback, then a
**blocking comprehension question** — the next step unlocks only on a correct answer. A **“▶ Show me”**
button demos each step. Once the 4 (register) or 6 (allocation) steps are done: **free play**.

The allocation tour rebuilds `malloc()` from scratch: *block granted → size is a product → the register
truncates → the loop writes past the edge → the neighbour's data is corrupted → the guard refuses before
allocating* (each term of the guard explained on hover).

*FR — modules 1 et 2 sont guidés : une consigne, une action, un retour visuel, puis une **question de
compréhension bloquante**. Bouton **« Montre-moi »** à chaque étape, puis **mode libre**.*

## Bilan — *le recap*

Step 5 (tab « Bilan ») unlocks only when Acts 0 to 4 are done: the **total score** (an act whose
correction is not open yet shows « to reveal in the correction » — never its number) and the
**recap of every answer**, act by act. That screen drives the collective debrief.

## API (summary)

| Route | Access | Role |
|---|---|---|
| `GET /api/state` | auto session (cookie) | name, confidence, solved, act results, graded?, version |
| `POST /api/name` | session | save the name |
| `POST /api/check` | session | grade one Act 0 challenge → points + bilingual explanation |
| `POST /api/triage/submit` | session | grade the Act 1 priority order (5 alerts) — answers NOTHING (silent submit) |
| `POST /api/triage/correction` | session | THE Act 1 reveal (once): platform order, risks, whys + score — then locked |
| `GET /api/triage/result` | session | stored Act 1 result |
| `POST /api/ignore/submit` | session | grade the Act 2 qualifications (6 issues, fp/tp + justification) — answers NOTHING |
| `POST /api/ignore/correction` | session | THE Act 2 reveal (once): the qualification that holds + score — then locked |
| `POST /api/review/submit` | session | grade the Act 3 lead decisions (6 requests, accept/reject) — answers NOTHING |
| `POST /api/review/correction` | session | THE Act 3 reveal (once): the lead's analysis + score — then locked |
| `POST /api/fix/submit` | session | grade the Act 4 picks (5 bugs, a/b/c/d) — answers NOTHING |
| `POST /api/fix/correction` | session | THE Act 4 reveal (once): the fix that holds + the traps + score — then locked |
| `POST /api/lab` | session | Act 0 done (Lab 01, formative) — gates the recap |
| `POST /api/reset` | session | reset one's own progress |

## Dev notes — *notes de dev*

- **Front-end (`public/`) is live immediately** (mounted volume). A `server.js` change needs a restart
  (`docker compose up -d --build`), also after a `Dockerfile` edit.
- Shared arithmetic lives in `public/math.js` (browser **and** server): one definition of the wrap rules.
  Grading engine: `public/grade.js`. Tests: `node --test test/*.js` (unit + DOM smoke + server contract, no framework).
- `answers.json` is **never** published next to the static site — it is read at startup only.
- Sessions are browser-bound (HttpOnly cookie): for a shared machine, use private profiles or the reset button.
- The training context is fictional, the CVEs (CVE-2021-3711, CVE-2023-4863) are real and correctly
  described. Risk /1000 scores are plausible but **illustrative**.

---

### FR — En bref

Les cinq actes sont jouables (**Comprendre CWE-190** + **Priorisation** + **Qualification d'alerte** + **Revue lead dev** + **Sprint fix**), bilingue FR/EN,
parcours guidé bloquant puis mode libre, notation serveur via une clé hors dépôt, bilan final
exportable pour le débrief collectif. Chaque acte noté suit le même contrat : soumission muette →
débrief = tes réponses → « Voir la correction » révèle la vérité UNE fois et verrouille.
Suite : ticket FP rédigé, acceptation, sprint fix — voir `answers.sample.json`
pour le format des données déjà en place.
