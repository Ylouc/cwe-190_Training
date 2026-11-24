# Ambassador Sprint — Act 0 app (containerized)

Act 0 **"Understanding CWE-190"**: interactive integer register, animated `malloc()` allocation, 5 exercises **validated server-side**, persistent confidence score, and a **platform mode** unlocked by password (facilitator) — severity, risk **/1000** and solutions never leave the backend.

Zero npm dependencies: the build takes 2 seconds, no downloads.

## Run it

```bash
cd sprint-app
docker compose up --build          # default platform password: sprint190
```

Without Docker (Node ≥ 18 required):

```bash
node server.js                     # APP_PASS="mypass" node server.js
```

→ http://localhost:8080

## Configuration

| Variable | Default | Role |
|---|---|---|
| `PORT` | `8080` | server listen port |
| `APP_PASS` | `sprint190` | "Platform" password (facilitator) |
| `DATA_DIR` | `./data` | state persistence folder |

Persistence: `./data/state.json` (sessions: name, confidence, solved challenges). Mounted as a volume — survives restarts. A "Reset my score" button is on the Confidence card (per participant).

## What you will see

0. **Friday's incident** — the story first: CSV, the production code, the register, the corrupted DB write. Nothing to type.
1. **The register** — quantity/price sliders + int32 / uint32 / long types: the 32-bit register lights up live (bit 31 = sign in red, lost bits hatched), corrupted invoice included. Plus a clickable 8-bit binary refresher.
2. **The allocation** — full-width heap: the request (nmemb × itemsize) vs the actually granted block (product truncated modulo 2³²), **auto-played simulation** of out-of-bounds writes in red, and the **SIZE_MAX guard** switch that refuses the allocation.
3. **Exercises (5)** — each success = +2 confidence; answers are validated by the API (`POST /api/check`), the solutions are **not in any public file**.
4. **Proof from the wild** — CVE-2021-3711 (OpenSSL), CVE-2023-4863 (libwebp), the scanner's blind spots.

## Platform mode (facilitator)

**🔐 Platform** button → password → token cookie (12 h). The drawer shows:
- the 12 backlog alerts: severity, risk /1000, EPSS, expected verdict, rationale,
- the 5 Act-0 exercise solutions.

`POST /api/lock` (or the button) re-locks.

## API (summary)

| Route | Access | Role |
|---|---|---|
| `GET /api/state` | auto session (cookie) | name, confidence, solved challenges, platform status |
| `POST /api/name` | session | save the team name |
| `POST /api/check` | session | validate an exercise → points + explanation on success |
| `POST /api/unlock` | — | platform password → 12 h cookie |
| `POST /api/lock` | — | re-lock |
| `GET /api/platform` | platform cookie | severities/risks/EPSS + solutions |
| `POST /api/reset` | session | reset ONE'S own progress |

## Roadmap

- **Acts 1-4** (alert triage, challenged FP, acceptances, fix sprint): locked tabs in the app — the logic exists in the standalone kit and will migrate to this backend next (server-scored triage, "your priority vs platform score" comparison).
- Manual tests: `curl -s localhost:8080/api/state`, `curl -s -X POST localhost:8080/api/unlock -d '{"pass":"sprint190"}' -H 'Content-Type: application/json' -i`.

## Do not forget

- **Front-end changes (`public/`) are live immediately** (mounted volume). A **server** change (`server.js`) requires a container restart (`docker compose up -d --build` also works, and is needed after a `Dockerfile` edit).
- The **solutions and risk scores live in `server.js`** — do not publish this file next to the static site.
- Sessions are bound to the browser (HttpOnly cookie): for a cohort sharing one machine, use incognito profiles or the reset button.
- The training context is fictional, the CVEs are real. Risk /1000 scores are plausible but **illustrative**.
