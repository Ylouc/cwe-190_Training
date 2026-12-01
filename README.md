# Ambassador Sprint — CWE-190 🇫🇷 / 🇬🇧

Interactive training app for **SafeCode Ambassadors** (dev leads who handle SAST/SCA alerts).
Two acts are playable, **FR/EN switchable**, guided step-by-step. Zero npm dependency, one Docker container.

> **FR** — Application de formation interactive pour les SafeCode Ambassadors (leads dev qui gèrent
> les alertes SAST/SCA). Deux actes jouables, **FR/EN commutables**, micro-étapes guidées **bloquantes**
> (on ne passe pas tant que la question de compréhension n'est pas juste). Zéro dépendance npm.

| Act | Status | What it trains — *FR : ce qu'il entraîne* |
|---|---|---|
| **Act 0 · Understand CWE-190** | ✅ | the flaw, hands-on: incident story → integer register → `malloc(nmemb × itemsize)` → real CVEs → 5 graded challenges — *la faille par la manipulation : incident → registre → allocation → CVE réelles → 5 défis notés* |
| **Act 1 · Prioritise** | ✅ | 5 Snyk-style tickets (severity · EPSS · risk shown), accordion reading, arrow ordering, submit → server debrief with the platform order and its reasons — *la priorisation : 5 tickets, accordéon, flèches, débrief serveur* |
| Act 2 · Challenged false positive | 🔒 next | line-level proof, an FP ticket that holds — *preuve ligne à ligne, un ticket FP qui tient* |
| Act 3 · Acceptance review | 🔒 next | expiry, compensating control, named owner, review — *contrat de risque complet* |
| Act 4 · Fix sprint | 🔒 next | placing the fixes under a dev-day budget — *placer les correctifs sous budget* |

## Run it — *le lancer*

```bash
cd sprint-app
docker compose up --build          # → http://localhost:8081
```

Without Docker (Node ≥ 18): `node server.js` — `APP_PASS="mypass" node server.js`

**Mode practice / graded** — the answer key is **not in the repository** (see below).
With `answers.json` next to `server.js` (or in `data/`, or `ANSWERS_FILE=…`): everything is graded.
Without it: *practice mode* — everything is playable, nothing is graded, nothing is revealed.

> If `data/` is owned by root (created by the Docker container), local runs can't persist scores:
> `sudo chown -R $USER data/` — or just run the app in Docker.

## The answer key — *la clé de réponses* ⚠️

`answers.json` (git-ignored) holds **exercise rules + solutions, alert verdicts + risk /1000 + rationale**.
`answers.sample.json` (committed) documents the format.

- Participants clone the repo **without** the key → nothing to spoil by accident.
- The facilitator distributes `answers.json` at session start (honor system: *don't open it before the debrief*),
  or ships it in `data/` on the shared run.
- **Honest limit**: with a local clone, a motivated participant can run their own server and grade
  themselves. Validation stays server-side for hygiene, but this is a *training*, not an exam —
  the debrief is where the value is.

*FR — la clé contient les règles/solutions des exercices et verdicts/risques/justifications des alertes.
Elle n'est jamais commitée : les participants clonent sans elle (rien à spoiler), l'animateur la distribue
au lancement. Limite honnête : en clone local, un participant motivé peut se noter lui-même.*

## Configuration

| Variable | Default | Role — *rôle* |
|---|---|---|
| `PORT` | `8080` | listen port |
| `APP_PASS` | `sprint190` | facilitator password (platform drawer) — *mdp animateur* |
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

## Result card — *la fiche résultat*

Local-first model (each participant runs their own instance): no central scoreboard. Instead, an
**exportable result card** (copy Markdown / download) to drop in the team chat for the collective debrief.

## API (summary)

| Route | Access | Role |
|---|---|---|
| `GET /api/state` | auto session (cookie) | name, confidence, solved, act results, graded?, version |
| `POST /api/name` | session | save the name |
| `POST /api/check` | session | grade one Act 0 challenge → points + bilingual explanation |
| `POST /api/triage/submit` | session | grade the Act 1 priority order (5 tickets) → debrief payload (per-position + why) |
| `GET /api/triage/result` | session | stored Act 1 result |
| `POST /api/unlock` | — | facilitator password → 12 h cookie (rate-limited: 10/min) |
| `POST /api/lock` | — | re-lock |
| `GET /api/platform` | platform cookie | verdicts, risk /1000, rationale, solutions |
| `POST /api/reset` | session | reset one's own progress |

## Dev notes — *notes de dev*

- **Front-end (`public/`) is live immediately** (mounted volume). A `server.js` change needs a restart
  (`docker compose up -d --build`), also after a `Dockerfile` edit.
- Shared arithmetic lives in `public/math.js` (browser **and** server): one definition of the wrap rules.
  Grading engine: `public/grade.js`. Tests: `node --test test/` (7 specs, no framework).
- `answers.json` is **never** published next to the static site — it is read at startup only.
- Sessions are browser-bound (HttpOnly cookie): for a shared machine, use private profiles or the reset button.
- The training context is fictional, the CVEs (CVE-2021-3711, CVE-2023-4863) are real and correctly
  described. Risk /1000 scores are plausible but **illustrative**.

---

### FR — En bref

Deux actes jouables (**Comprendre CWE-190** + **Triage des alertes**), bilingue FR/EN, parcours guidé
bloquant puis mode libre, notation serveur via une clé hors dépôt, fiche résultat exportable pour le
débrief collectif. Suite : Actes 2 (ticket FP), 3 (acceptation), 4 (sprint fix) — voir `answers.sample.json`
pour le format des données déjà en place.
