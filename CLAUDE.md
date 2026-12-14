# CLAUDE.md — Ek (Turkish quest)

Ek is a cozy pixel-art RPG for learning Turkish by talking (Zelda/Pokémon/Stardew feel). It ships as **one self-contained HTML file** that runs either as a claude.ai artifact (uses the `window.claude` runtime) or standalone (GitHub Pages, with a small shim and an optional Node proxy).

Read these first:
- `docs/ARCHITECTURE.md` — how the code is organized, every system, the save format.
- `DESIGN.md` — the visual and UX rules. **Follow it for every UI change** (one font, a fixed type scale, pixel icons only, no emoji).
- `docs/GAME_DESIGN.md` — the core loop every feature builds toward (collect words, train them, grammar gyms upgrade every word, new areas; fun daily without gyms). `docs/REFACTOR_PLAN.md` — the approved engine/game-pack plan.
- `docs/AUDIT.md` — known problems, tech debt and the suggested audit plan.

## Build

```bash
python3 build.py              # → index.html (artifact build)
python3 build_standalone.py   # → dist/index.html (adds shim.js + tts-shim.js + PWA meta)
```

`build.py` concatenates: `template.html` ← `core.js` (at `/*__CORE__*/`) and `app.js` (at `/*__APP__*/`), and inside `app.js` the marker `/*__GAME__*/` is replaced by the `"game"` files in **`manifest.json`**, in order (`hooks.js game.js … game18.js loop.js feedback.js story*.js book.js road.js bag.js settings.js gloss.js`). `build_standalone.py` imports `build()` and adds the `"shims"` from the same manifest.
**Order lives in `manifest.json`** and matters: later files add to earlier ones. If you add a file, add it to `manifest.json` in the right place.

The build fails on: a listed file that's missing; a top-level `.js` that isn't listed (non-game files are allowlisted in `NOT_GAME` in `build.py`); the same top-level `function`/`const`/`let`/`var` name declared in two files (`"dup_allow"` in the manifest, currently empty); a top-level function reassigned anywhere (`fn = function…`, `fn = (…) =>`; `"reassign_allow"`, empty); a `node --check` syntax error in the game block. Each file starts with a `/* @@file x.js */` banner in the output; `python3 tools/where.py <line> [index.html|dist/index.html]` maps a built line (e.g. from a stack trace) back to `file:line`.

Everything from `app.js` + the game files lives inside **one block scope** (`{ … }`), so top-level `function` declarations are block-scoped and visible to each other; `const`/`let` are in temporal dead zone until their line runs. Don't redeclare a function name in a later file.

**Never reassign a function to extend it** (no `const f0 = fn; fn = function…` wrappers; the build fails on it). Use `hooks.js`: `hooks.on(name, fn, {order, id})` at an existing hook point, `dialog(kind, render, {sbk})` for a dialog kind (its `sbk` states join the storybook), `action(name, fn)` / `actionPrefix(prefix, fn)` for a `data-act`. If no hook fits, edit the original function or add a hook point there (`hooks.emit/first/filter`) and list it in `docs/ARCHITECTURE.md` §10 and `tests/hooks_check.py`.

## Test

```bash
node test.js                                   # 105 engine cases (Turkish morphology in core.js) — must print "bad 0"
python3 tests/run_all.py                       # all Playwright regressions (needs Chrome at /usr/bin/google-chrome)
python3 tests/shoot38.py                       # one scenario
python3 tests/world_snapshot.py                # every map (TER/SOLID/BLD/DECOR/NPCs/spots/orbs/grass) vs tests/golden/world.json; --update after an intended world change
python3 tests/registry_check.py                # data checks (storyCheck() today)
python3 tests/hooks_check.py                   # hooks.js registrations (hooks.list(), dialog kinds, actions) and every hook point reached
```

The Playwright scripts load `index_t.html` (a copy of `index.html` with a `window.__ek = s => eval(s)` hook injected so tests can drive internals) and mock `window.claude` (see the `MOCK` string in `tests/shoot3.py`, extended in `tests/shoot12.py`). Each script prints `ERRORS []` on success. `shoot12.py` regenerates `index_t.html`, so run `build.py` first.

Useful scenarios: `shoot44` (the coast road: walk village → road → Limanlı and back by keys, dolmuş fast travel, road people, secrets, old save), `shoot38` (village quest chain, patience, focused practice), `shoot37` (boss battle, all difficulty modes), `shoot31` (training, doors, gender, wandering), `shoot35` (walk into Nermin's house), `shoot36` (flip through the whole storybook, screenshots to `shots/sbk-*`), `shoot25` (keyboard controls).

## Ship

- **Artifact:** publish `index.html` to the claude.ai artifact (slug `262cff09-d86c-4a15-9660-9d73c5621c31`, public).
- **Standalone:** `dist/` is a ready GitHub Pages folder (`index.html`, `README.md`, `DESIGN.md`, `package.json`, `dist/server/server.js`). Railway: `npm start` with `ANTHROPIC_API_KEY`; optional `EK_MODEL`, `EK_CALLS_PER_HOUR`, `EK_DAILY_BUDGET_USD` (total spend cap per UTC day, default 10), `EK_PRICE_IN_PER_MTOK` / `EK_PRICE_OUT_PER_MTOK` (defaults are Haiku 5.5 prices; change them with the model). Spend is at `GET /api/budget`. The counter is in memory and resets on redeploy/restart; the Anthropic console spend limit is the hard backstop. Neural voice (`dist/server/tts.js`, client `tts-shim.js`): `GOOGLE_TTS_API_KEY` or `GOOGLE_TTS_CREDENTIALS`, plus optional `EK_TTS_VOICE_TR`/`EN`, `EK_TTS_PRICE_PER_MCHARS`, `EK_TTS_PER_HOUR`, `EK_TTS_CACHE_DIR`, `EK_TTS_CACHE_MB`; charged to the same daily budget. Accounts (`dist/server/accounts.js`, client `account-shim.js`, only with `DATABASE_URL`): anonymous cookie players, save codes, server saves, per-player daily credits (`EK_FREE_USD_PER_DAY`, default 0.10; `EK_FREE_IP_MULT`, default 3; `EK_PG_POOL`), and the daily budget persisted in Postgres. Endpoints `GET /api/me`, `POST /api/save-code[?rotate=1]`, `POST /api/restore`, `GET|PUT /api/save`, `PUT /api/save/doc/<id>`; out of credits = `429 {"error":"credits"}`. `pg` is the only dependency (root `package.json`). Test: `EK_TEST_DATABASE_URL=<throwaway db> node tests/server_accounts.js` and `tests/standalone_accounts.py`.
- Player feedback (bag → Geri bildirim) goes to `POST /api/feedback`: logged as `[feedback] {json}` lines (search Railway logs), and posted to `EK_FEEDBACK_WEBHOOK` (Slack or Discord incoming-webhook URL) if set. 5 per IP per hour.
- Never embed an API key in the page.

## QA

In the game, press **`** (backtick) or tap the build line in Ayarlar › Kayıt five times. It flips through 40+ dialog/card states with ← →. Check every visual change there on a phone width (390px) and a desktop width before shipping.

## Conventions

- Player-facing copy: Turkish first, English second (smaller, muted, often hidden). Plain words, no jargon.
- Every action needs a keyboard path and a tap path (see the key table in `DESIGN.md`).
- Every state change gets a short `sfx(kind)` (chiptune engine in `game12.js`).
- Results replace content; never stack a second activity under the first (e.g. a lesson is its own card).
- Keep dialogs inside one phone screen with no scrolling.
