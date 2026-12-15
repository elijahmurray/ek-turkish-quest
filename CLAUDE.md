# CLAUDE.md — Ek (Turkish quest)

Ek is a cozy pixel-art RPG for learning Turkish by talking (Zelda/Pokémon/Stardew feel). It is built from a shared engine plus a game pack (`games/nazar-tr`; the player-facing name is Nazar) and ships as **one self-contained HTML file** that runs either as a claude.ai artifact (uses the `window.claude` runtime) or standalone (GitHub Pages, with a small shim and an optional Node proxy).

Read these first:
- `docs/ARCHITECTURE.md` — how the code is organized, every system, the save format.
- `DESIGN.md` — the visual and UX rules. **Follow it for every UI change** (one font, a fixed type scale, pixel icons only, no emoji).
- `docs/GAME_DESIGN.md` — the core loop every feature builds toward (collect words, train them, grammar gyms upgrade every word, new areas; fun daily without gyms). `docs/REFACTOR_PLAN.md` — the approved engine/game-pack plan.
- `docs/AUDIT.md` — known problems, tech debt and the suggested audit plan.
- `docs/VERBS_ADJECTIVES_DESIGN.md` — verb and adjective practice (approved, being built in stages: status at the top): requests from people (rica), sentence frames over your own nouns. How to add verbs and requests: `docs/EXTENDING.md` §9b.
- `docs/EXTENDING.md` — **the guide for adding anything**: engine-vs-pack rules, `game.json`, slots, adding an area / chapter / activity / goal / resource table, hooks, save namespaces, the checks, what's still coupled to Nazar, starting a new pack, and the scaffolding tools.
- Nazar's story canon: `games/nazar-tr/docs/STORY_BIBLE.md` (with `NARRATIVE_AUDIT.md`, `STORY_DESIGN_RESEARCH.md`).

## Build

The repo is one engine (`engine/`) plus game packs (`games/<id>/`); Nazar is `games/nazar-tr`, the default (`games/DEFAULT`). See `docs/ARCHITECTURE.md` §1–2 and `docs/EXTENDING.md`.

```bash
python3 build.py                              # → index.html (artifact build of the default pack; --game <id> for another → out/<id>/)
python3 build_standalone.py                   # → dist/ (index.html with the shims + share meta, game.json, server/, public/)
```

The build (`engine/build/ekbuild.py`) reads **`engine/manifest.json`** (engine files in load order, with `{"slot": "pack.x"}` placeholders) and fills each slot from the pack's **`game.json`** `"slots"` (paths inside the pack). It concatenates `engine/ui/template.html` ← the pack's language engine (`lang.core`, Nazar's `lang/core.js`, at `/*__CORE__*/`) and `engine/ui/app.js` (at `/*__APP__*/`), whose `/*__GAME__*/` becomes the game files, in order. `const PACK = {…}` (id, storage prefix, start, branding, lang from `game.json`) comes first; the template's `{{title}}` / `{{search}}` come from the branding.
**Order matters**: later files add to or wrap earlier ones, and `const` tables must be declared before they're read. If you add a file, list it in the right place: an engine file in `engine/manifest.json`, a pack file in a slot in `game.json` (the build fails on an unlisted `.js` under `engine/core|ui|runtime` or the pack, outside `tests/`). Everyday words: `games/nazar-tr/words/freq_gloss.txt` → `python3 tools/freq_build.py tr_50k.txt` → `words/freq.js` (EXTENDING §9). Maps are data: an area is `defineArea({ grid, … })` in `games/nazar-tr/world/areas/<id>.js` and a way between areas is a `link({ … })` in `games/nazar-tr/world/links.js` (see `docs/ARCHITECTURE.md` §4); `python3 tools/map_dump.py` prints grids; `python3 tools/edge_shots.py [map]` screenshots every edge and exit (phone + desktop) to `shots/edges/`. No invisible walls: an edge you can reach must be an exit (worldCheck).

**Scaffolds** (`docs/EXTENDING.md` §17; each refuses to overwrite, has `--dry-run`, registers itself in `game.json`, then builds and runs `registry_check`): `python3 tools/new_area.py <id> --link <area>:<n|s|e|w> [--w --h]`, `tools/new_chapter.py <id> --n N --hub <area> --prefix c`, `tools/new_activity.py <id> [--npc]`, `tools/new_game.py <id> --lang xx` (a new pack, built to `out/<id>/`). Start from them rather than copying an existing file.

Everything from `app.js` + the game files lives inside **one block scope** (`{ … }`), so top-level `function` declarations are block-scoped and visible to each other; `const`/`let` are in temporal dead zone until their line runs. Don't redeclare a function name in a later file.

**Never reassign a function to extend it** (no `const f0 = fn; fn = function…` wrappers; the build fails on it). Use `engine/core/hooks.js`: `hooks.on(name, fn, {order, id})` at an existing hook point, `dialog(kind, render, {sbk})` for a dialog kind (its `sbk` states join the storybook), `action(name, fn)` / `actionPrefix(prefix, fn)` for a `data-act`. If no hook fits, edit the original function or add a hook point there (`hooks.emit/first/filter`) and list it in `docs/ARCHITECTURE.md` §10 and `engine/tests/hooks_check.py`. Pack code (Nazar's cat, careers, desk) reaches the engine only this way, and new engine code never names a pack's ids (today's exceptions: `docs/EXTENDING.md` §14).

## Test

```bash
node games/nazar-tr/tests/lang_test.js         # 105 Turkish engine cases + 14 sentence frames (lang/core.js) — must print "bad 0"
python3 tests/run_all.py                       # the default pack: build, lang tests, world_snapshot / registry_check / hooks_check / harmony_check, scaffold_check, the Playwright regressions (--game <id>|all)
python3 games/nazar-tr/tests/shoot38.py        # one scenario
python3 engine/tests/world_snapshot.py         # every map vs the pack's golden copy (games/nazar-tr/tests/golden/world.json); --update after an intended world change
python3 engine/tests/registry_check.py         # data checks (storyCheck, worldCheck, chapterCheck, activityCheck)
python3 engine/tests/hooks_check.py            # hooks.js registrations (hooks.list(), dialog kinds, actions) and every hook point reached
python3 engine/tests/harmony_check.py          # Turkish packs: mı/mi/mu/mü agrees with the word before it; no particle hard-coded after a ${value} (use E.mI(word))
python3 tests/scaffold_check.py                # the tools/new_*.py scaffolds in a temp copy of the repo: they build and pass registry_check
```

Every Playwright script imports the shared harness **`engine/tests/lib/harness.py`**: `MOCK` (the `window.claude` stand-in), `MOCK12` (plus the role-playing answers most shoots use), `make_page()` (writes `index_t.html`, a copy of the built page with a `window.__ek = s => eval(s)` hook so tests can drive internals), `PAGE`, `E(js)`, `open_page()`. `EK_GAME` picks the pack (`EK_PAGE` / `EK_SRC` override the paths). Each script prints `ERRORS []` on success; run `build.py` first. The regression list is `games/nazar-tr/tests/regression.json`.

Useful scenarios (in `games/nazar-tr/tests/`): `shoot61` (verbs on the story quests and the catch-up, one-step daily requests, a specific object with the accusative, Cümle kur at the trainers), `shoot60` (adjective requests at Mehmet's and Gül's, the Fiiller shelf, a verb's forms row), `shoot59` (requests / rica: Ayşe's bakkal errand ask → shop → report, stones changing the lines, Fatma's daily requests, storybook states), `shoot58` (verbs and adjectives: data, frames built by the suffix engine, harmony, stone gating, v:/a: cards, verb goals; culture words as a bonus set), `shoot55` (culture words: each one placed in the story, forms, quests and people give them, the list skips them, credits), `shoot54` (everyday words from the frequency list: loading, rank reach, area topics, quest words, catching, credits), `shoot53` (playtest fixes: typed vs tapped lines, the objective pill and stale tips, Bak! for uncaught words, q8 Erol's bag and the Chapter 1 card, the bag on Hepsi, the import offer, restless words in the grass, harmony), `shoot52` (goals, Günlük › Hedefler, friendship events, word XP), `shoot51` (activities, area resources, respawn on/off, review re-encounters, save versions), `shoot50` (chapter registry: arrive/end cards, greeters, book sections, save migration), `shoot49` (world registry), `shoot44` (the coast road: walk village → road → Limanlı and back by keys, dolmuş fast travel, road people, secrets, old save), `shoot38` (village quest chain, patience, focused practice), `shoot37` (boss battle, all difficulty modes), `shoot31` (training, doors, gender, wandering), `shoot35` (walk into Nermin's house), `shoot36` (flip through the whole storybook, screenshots to `shots/sbk-*`), `shoot25` (keyboard controls).

## Ship

- **Artifact:** publish `index.html` to the claude.ai artifact (slug `262cff09-d86c-4a15-9660-9d73c5621c31`, public).
- **Standalone:** `python3 build_standalone.py` makes `dist/` a ready GitHub Pages folder (`index.html`, `game.json`, `public/`, `server/` copied from `engine/server/`; `README.md`, `DESIGN.md`, `package.json` live there). Commit what it produces: Railway deploys `dist/`. Railway: `npm start` (`node dist/server/server.js`) with `ANTHROPIC_API_KEY`; optional `EK_MODEL` (default: `game.json` `server.model`), `EK_CALLS_PER_HOUR`, `EK_DAILY_BUDGET_USD` (total spend cap per UTC day, default 10), `EK_PRICE_IN_PER_MTOK` / `EK_PRICE_OUT_PER_MTOK` (defaults are Haiku 5.5 prices; change them with the model). Spend is at `GET /api/budget`. The counter is in memory and resets on redeploy/restart; the Anthropic console spend limit is the hard backstop. Neural voice (`engine/server/tts.js`, client `engine/runtime/tts-shim.js`): `GOOGLE_TTS_API_KEY` or `GOOGLE_TTS_CREDENTIALS`, plus optional `EK_TTS_VOICE_TR`/`EN` (defaults: `game.json` `lang.tts.voices`), `EK_TTS_PRICE_PER_MCHARS`, `EK_TTS_PER_HOUR`, `EK_TTS_CACHE_DIR`, `EK_TTS_CACHE_MB`; charged to the same daily budget. Accounts (`engine/server/accounts.js`, client `engine/runtime/account-shim.js`, only with `DATABASE_URL`): anonymous cookie players, save codes, server saves, per-player daily credits (`EK_FREE_USD_PER_DAY`, default 0.10; `EK_FREE_IP_MULT`, default 3; `EK_PG_POOL`), and the daily budget persisted in Postgres. Endpoints `GET /api/me`, `POST /api/save-code[?rotate=1]`, `POST /api/restore`, `GET|PUT /api/save`, `PUT /api/save/doc/<id>`; out of credits = `429 {"error":"credits"}`. `pg` is the only dependency (root `package.json`). Test: `EK_TEST_DATABASE_URL=<throwaway db> node engine/tests/server_accounts.js` and `engine/tests/standalone_accounts.py`. Another pack would be its own Railway service with `EK_GAME=<id>` (the build then treats it as the default and writes `dist/`) and its own `DATABASE_URL`; locally, `--game <id>` builds a non-default pack into `out/<id>/dist/`.
- Player feedback (bag → Geri bildirim) goes to `POST /api/feedback`: logged as `[feedback] {json}` lines (search Railway logs), and posted to `EK_FEEDBACK_WEBHOOK` (Slack or Discord incoming-webhook URL) if set. 5 per IP per hour.
- Never embed an API key in the page.

## QA

In the game, press **`** (backtick) or tap the build line in Ayarlar › Kayıt five times. It flips through 40+ dialog/card states with ← →. Check every visual change there on a phone width (390px) and a desktop width before shipping.

## Conventions

- Player-facing copy: Turkish first, English second (smaller, muted, often hidden). Plain words, no jargon.
- Every action needs a keyboard path and a tap path (see the key table in `DESIGN.md`).
- Every state change gets a short `sfx(kind)` (chiptune engine in `engine/core/audio.js`).
- Results replace content; never stack a second activity under the first (e.g. a lesson is its own card).
- Keep dialogs inside one phone screen with no scrolling.
