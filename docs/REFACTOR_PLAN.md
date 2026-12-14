<!-- 2026-12-13 · Status: approved by owner; execution starts after the coast road merges -->
<!-- Goal: extensible chapters and areas -->
<!-- Goal: Pokémon/Stardew-style endless loops + a bigger world -->
<!-- Goal: procedural or pre-built content behind the same interfaces -->
<!-- Goal: one engine + per-language game packs -->
<!-- Core loop to build toward: docs/GAME_DESIGN.md (collect → train → gyms grant grammar → upgrade every word → new areas; fun daily without gyms) -->

# Nazar extensibility plan (final): one engine plus game packs, sandbox loops, procedural content

This replaces the earlier plan and the procedural addendum. It folds in all four requirements: extensibility, the sandbox layer, procedural content, and the "one engine, many games" packs.

---

## 0. What the code looks like today

1. **Maps are built by code, not stored as text grids.**
   - Village: `game.js:1-31` (`buildMap` with `tfill`), widened by `game7.js:2-31` (`growVillage`).
   - Limanlı: `game3.js:16-43`. Kadıköy: `game5.js:22-47`.
   - Flowers come from `hrand`, so the output is deterministic.
   - Only `nhouse` (`game15.js:2-13`) is a real string grid.
   - Tall grass (`GRASS`, `game4.js:64-72`, `game5.js:79-84`) and spots are written into `TER`/`SOLID` afterwards.
   - The bus stop is hard-coded at x=17–18, y=0–4 on every outdoor map: `objAt` (`game3.js:334`), the `SOLID` columns, and `paintStatic` drawing the bus at row 4.
2. **Patch chains are fewer than `docs/AUDIT.md` says.** Function bindings are still reassigned only in:
   - `loop.js`, its "hooks" block: `nextSetup`, `dlg2`, `gameAct`.
   - `book.js:293-360`: `gossip`, `questWin`, `openNpc`, `nextSetup`, `objective`, `hud`, `fgateHtml`, `dlg2`, `gameAct`; plus `bookHtml` at `:120`.
   - `story_engine.js`: `hud` (`:58`), `setPlayerName` (`:59`), `teachNext` (`:111-140`), `dlgTeach` (`:141`), `meetDone` (`:153-165`, which temporarily sets `openNpc = () => {}`).
   - Dialogs dispatch through a fixed `||` chain (`game.js:644`), then `dlg2` (`game2.js:201+`), then `dlgSetup` → `dlgLiman`/`dlgThing` (`game2.js:309-310`).
3. **Chapter data exists, but the engine doesn't read it.** `LIM_CARDS` and `K3CARD` (`story_limanli.js:608`, `story_istanbul.js:452`) are only scanned for tokens. The hard-coded copies at `game3.js:220-221` and `game.js:640-642` are what renders.
4. **Tests reach internals by name.**
   - `tests/shoot12.py` builds `index_t.html` by injecting `window.__ek = s => eval(s)` before `initCloud();`.
   - About 60 internal names are used through it (`game`, `NPC`, `QMAP`, `MAPS`, `CURMAP`, `travel`, `openNpc`, `DLG`, `W.pl`, `objective`, `catchWord`, `openDoor`, `pathTo`, …).
   - `story_engine.js:47` also does `eval(name)`.
   - **These names must keep working.**
5. **Harvesting runs out.**
   - A spot or orb is dead once its word is caught (`spotLive`, `game4.js:74`).
   - The grass pool skips caught words (`game4.js:113`).
   - A `src: 'review'` wild path already exists (`game4.js:143`).
6. **Turkish-only and Nazar-only things sit inside code that would otherwise be engine.**
   - `core.js` is the Turkish engine; `test.js` tests it.
   - `say()` defaults to `tr`/`tr-TR` (`app.js:189-201`); `persona()` says "Turkish tutor" (`app.js:740`).
   - Prompts in `npcTurn` (`game.js:674-687`) and `gloss.js:67,111` name Turkish.
   - Starter phrases: `app.js:26-31`.
   - Branding: `template.html:6` `<title>`, and the share card in `build_standalone.py`.
   - Storage keys: `ek.v1`, `ek.gloss`, `ek.ai`.
   - The server's TTS voices are a `tr`/`en` map (`dist/server/tts.js:18`).
   - Story ids are hard-coded in engine code, for example:
     - `game.js:121` start position.
     - `game.js:578` (`q4` career override).
     - `game.js:633,639` (`q7`/`q8`).
     - `trainerId` (`game3.js:45`).
     - `FGATE` (`loop.js`).
     - `MORNWHO`.
     - `BK_CH` (`book.js:17`).
     - The cat (`game.js:429`), the desk (`game15.js:14`).
7. **The server's only source is `dist/server/`.** `dist/` is both the build output and the source of truth for the server.
8. **I couldn't see the road work** (no branch or worktree yet). I assume it lands as `road.js` (`MAPS.road`, a builder, edge exits added to `mapExit`/`step`, maybe an objective branch) plus `story_road.js`, both listed in `build.py`.

---

## 1. Target architecture

### Rules
- Everything lives in one repo: one shared engine plus game packs.
- **The engine must not mention any pack's ids or strings.**
- **Packs may contain code**, such as custom painters or game-specific activities.
- Packs fill engine slots through registries (`defineArea`, `defineChapter`, `defineActivity`, `defineGenerator`, `dialog`, `action`, `hooks`) and a language module.

### Folder layout

```
engine/
  manifest.json            engine load order with pack slots
  build/                   build library used by build.py / build_standalone.py
  ui/template.html  ui/app.js            shell, CSS, state, SRS, Claude plumbing (pack-neutral after S6)
  runtime/shim.js  tts-shim.js  account-shim.js
  server/server.js  tts.js  accounts.js  (moved from dist/server; build copies them to dist)
  core/  hooks.js world.js chapters.js activities.js content.js state.js render.js dialog.js talk.js words.js
         story.js(beats+energy) train.js keys.js bye.js teach.js audio.js icons.js storybook.js battle.js
         onboarding.js loop.js feedback.js story_shapes.js story_engine.js book.js gloss.js friendship.js calendar.js
  activities/  harvest.js pouch.js train.js trials.js daily.js reactions.js chat.js       (generic loops)
  gen/         freq_spawn.js requests.js requests_ai.js route.js                        (generic generators)
  tests/       lib/harness.py (MOCK, page build, __ek)  hooks_check.py registry_check.py gen_check.py world_snapshot.py engine_lint.py
games/
  nazar-tr/
    game.json              pack manifest (schema in §2)
    branding/  logo.js (pixel nazar), copy.js (title screen, share text)
    public/    og.png icon-192.png icon-512.png apple-touch-icon.png manifest.webmanifest
    lang/      lang.js (LANG contract) core.js (Turkish engine, ex-root core.js) freq.js fw.js ui.js prompts.js
    world/areas/{village,nhouse,road,liman,kadikoy}.js   world/chunks/*.js (G4)
    chapters/{village,liman,istanbul}/{chapter,people,quests,story,pages,templates}.js
    activities/cat.js desk.js careers.js           (Nazar-specific loops and systems)
    docs/STORY_BIBLE.md NARRATIVE_AUDIT.md STORY_DESIGN_RESEARCH.md
    tests/lang_test.js (ex-test.js)  shoot*.py  golden/world.json  regression.json
  _fixture/                tiny pack used only by engine tests (S6b)
build.py  build_standalone.py  run from the root, with --game (default from EK_GAME or games/DEFAULT = nazar-tr)
index.html / index_t.html  default-pack artifact output (kept at root so the artifact workflow doesn't change)
dist/                      default-pack standalone output (kept, so GitHub Pages and Railway `npm start` don't change)
out/<game>/                any other pack's output (gitignored)
```

---

## 2. Pack manifest: `games/<id>/game.json`

```json
{
  "id": "nazar-tr", "version": "0.6.0", "engine": ">=1",
  "branding": {
    "name": "Nazar", "title": "Nazar · Türkçe konuşarak öğren",
    "description": "A cozy pixel-art village where you learn Turkish by talking to the people who live there. Free to play.",
    "shareTitle": "Nazar · Learn Turkish by talking", "ogAlt": "Nazar: a pixel-art Turkish village with the evil-eye bead logo",
    "themeColor": "#0b1222", "public": "public/", "logo": "branding/logo.js", "copy": "branding/copy.js",
    "cssVars": { "--accent": "#3b78d8" }
  },
  "lang": {
    "target": "tr", "bcp47": "tr-TR", "nameEn": "Turkish", "nameSelf": "Türkçe", "support": "en",
    "module": "lang/lang.js", "core": "lang/core.js", "freq": "lang/freq.js", "ui": "lang/ui.js", "prompts": "lang/prompts.js",
    "tts": { "voices": { "tr": "tr-TR-Chirp3-HD-Aoede", "en": "en-US-Chirp3-HD-Aoede" } }
  },
  "storage": "ek",
  "start": { "area": "village", "pos": [17, 7], "spawnFace": "down" },
  "chapters": ["village", "liman", "istanbul"],
  "areas": ["village", "nhouse", "road", "liman", "kadikoy"],
  "slots": {
    "pack.early":    ["branding/logo.js", "activities/careers.js"],
    "pack.people":   { "each": "chapters", "file": "people.js" },
    "pack.areas":    { "each": "areas", "dir": "world/areas" },
    "pack.quests":   { "each": "chapters", "file": "quests.js" },
    "pack.activities": ["activities/cat.js", "activities/desk.js"],
    "pack.story":    { "each": "chapters", "file": "story.js" },
    "pack.pages":    { "each": "chapters", "file": "pages.js" },
    "pack.templates":{ "each": "chapters", "file": "templates.js", "optional": true }
  },
  "server": { "model": "claude-haiku-5-5" },
  "tests": { "lang": "tests/lang_test.js", "regression": "tests/regression.json", "golden": "tests/golden/" }
}
```

- `engine/manifest.json` lists engine files in order, with `{ "slot": "pack.people" }` placeholders. The build expands each slot from the pack.
- **Storage key:** `storage` becomes the prefix of every localStorage key (`<storage>.v1`, `<storage>.gloss`, `<storage>.ai`). Nazar keeps `ek`, so existing saves load unchanged.
- **Build output:** the build writes `game.json` into the output folder (`dist/game.json`). The server reads it:
  - TTS voices come from `lang.tts.voices`.
  - The `EK_TTS_VOICE_<LANG>` env vars still override.
  - The default model comes from `server.model` (`EK_MODEL` overrides).
  - Share-card meta comes from `branding`.

---

## 3. Stages

Every stage ships on its own. Every stage must keep these green:
- `node` engine/lang tests ("bad 0").
- `python3 tests/run_all.py`.
- A storybook pass (`shoot36`, plus a manual check at 390px and desktop width).

### S0: build manifest and safety nets (0.5 day, no behavior change)

- **Root `manifest.json`** replaces the concatenation string at `build.py:7`. It is a flat list in today's order, including wherever the road merge put `road.js`/`story_road.js`.
- **`build.py`** becomes a `build(game=None)` function; `build_standalone.py` imports it instead of `exec(open('build.py').read())`. The build also:
  - puts a banner before each file (`/* @@file x.js */`);
  - fails on a listed file that is missing, or on a `.js` file that isn't listed;
  - runs `node --check` on the game block wrapped in a function;
  - **fails on duplicate top-level names across files** (regex over `^function X`, `^(const|let) X`);
  - includes `manifest.json` in the dirty check for the build stamp.
- **`tools/where.py <line>`** turns a line in `index.html` into `file:line`.
- **`tests/world_snapshot.py`** dumps per map: `TER` rows, `SOLID` as `#`/`.`, `BLD`, `DECOR`, NPC positions, spawn, `SPOTS`/`ORBS`, `GRASS`. Commit the result once as the golden copy (after the road merge).
- **`tests/registry_check.py`** runs `storyCheck()` for now.
- **`tests/run_all.py`** gets a second list for non-shoot checks.

### S1: hook registry plus dialog and action registries (2 days)

> **Done.** The hooks as built are in `docs/ARCHITECTURE.md` §10. Changes from the table below, to match the code at the time: the road's wrappers became `tile:exit`, `tile`, `keyBlocked`, `thing`, `teach`, `look`, `paint`, `drawSpots`; game18's became `npcTurn` / `objective` / `questWon`; book's page award is `questWin:before` + `questWon`; bag/settings render wrappers are `dlg:before` / `dlg:after`; `npcTurn` / `npcTurn:after` replace the npcTurn wrappers; `bagTiles` is the bag's pocket list; `content:ready` has no call site yet (nothing generates content); `meetDone` no longer exists. The reassignment lint's allowlist is empty.

**New `hooks.js`, first file in the game block:**
```js
const HOOKS = {};
const hooks = {
  on(name, fn, { order = 0, id } = {}) { (HOOKS[name] ||= []).push({ fn, order, id }); HOOKS[name].sort((a, b) => a.order - b.order); },
  emit(name, ...a) { for (const h of HOOKS[name] || []) try { h.fn(...a); } catch (e) { console.error(name, h.id, e); } },
  first(name, ...a) { for (const h of HOOKS[name] || []) { const r = h.fn(...a); if (r !== undefined && r !== false) return r; } },
  filter(name, v, ...a) { for (const h of HOOKS[name] || []) v = h.fn(v, ...a); return v; },
  list: () => Object.fromEntries(Object.entries(HOOKS).map(([k, v]) => [k, v.map(h => h.id)])) };
const DIALOGS = {}; const dialog = (kind, render, o = {}) => { DIALOGS[kind] = { render, sbk: o.sbk || [] }; };
const ACTIONS = {}, ACTPFX = []; const action = (n, fn) => { ACTIONS[n] = fn; }; const actionPrefix = (p, fn) => ACTPFX.push([p, fn]);
```

**The hook list (exactly these):**

| Hook | Kind | Called from | Replaces |
|---|---|---|---|
| `nextSetup` | first | top of `nextSetup` (`game2.js:273`), after its guards | book ending (order −20), morning card (−10). This keeps today's nesting order. |
| `openNpc` | first | inside `openNpc` (`game.js:563`), after the cat/desk/meet/travel checks | book moments |
| `npcOpened` | emit | end of `openNpc` | book vouch line |
| `questWon` | emit (D, q) | end of `questWin` (`game.js:716-731`) | book page award |
| `objective` | filter | end of `objective()` | `END_OBJ`, vouch hint |
| `hud:before`, `hud:after` | emit | `hud()` (`game.js:546`) | `storyFill`, `syncPages`, the end pill |
| `identity` | emit | `setPlayerName`, `meetDone` | `storyFill(true)` wrapper |
| `gateCard` | first | gate branch (`game.js:602`) | `fgateHtml` and `vouchHtml` wrappers |
| `npcPrompt` | filter (parts, n, q) | prompt build in `npcTurn` (`game.js:674-676`) | `npcxPrompt`, `relPrompt`, `bookPrompt` |
| `npcMenu` | filter (buttons, n) | `menu` branch (`game.js:613-622`) | inline rest/chat/train/travel buttons |
| `bagTiles` | filter | pause-menu tiles (`game4.js:~208`) | inline tiles |
| `npcMarker` | first | `npcMarker` (`game.js:165`) | ★ daily check |
| `morningRows` | filter | `morningRows` (`loop.js`) | (new; for activities) |
| `day` | emit (dkey) | first call on a new local day | scattered daily resets |
| `tile` | first (x, y) | `step` (`game.js:485-486`) | `mapExit`, `atDoorstep`, road exits, grass |
| `travel:arrive` | emit (area, first) | `travel`/`enterMap` | `arrived2` card (`game3.js:59`) |
| `content:ready` | emit (kind, key) | when async generation finishes | (new) |
| `DECOR_PAINT[k]` | map | `paintStatic` (`game.js:371-373`) | `decor2`/`decor3`/`decor4` dispatch |

**Dialog kinds:**
- `dlgRender` looks up `DIALOGS[D.kind]` first and keeps the old chain as a fallback while kinds migrate.
- Register every kind: `meet`, `phr`, `teach`, `bye`, `train`, `desk`, `door`, `who`, `nhint`, all `dlg2` kinds (`cut`, `wild`, `note`, `pmenu`, `imap`, `import`, `career`, `catjoin`, `cat`, `catch`, `bossintro`, `rune`…), `start`, `place`, `ride`, `arrive`, `chapter2`, `blocked`, and book/loop's kinds (`book`, `moment`, `letter2`, `epi`, `morning`).
- Then delete the chain and `dlg2`.

**Actions:**
- `gameAct` checks `ACTPFX`, then `ACTIONS`, then its own switch.
- `actionPrefix('g-tr', trainAct)`.
- Book's and loop's cases become `action(...)` calls.

**Storybook:** `game16.js` appends every registered `sbk` state to `SBK`. Activities, chapters and generators all get storybook coverage this way.

**Fold (no hook) where there is only one override:**
- `teachNext`: the `story_engine.js` version becomes the base; the old one becomes the inner `teachLegacy`.
- `dlgTeach` and `bookHtml`: keep the overriding version only.
- `gossip`: delete it.
- `meetDone({ open: false })` replaces the trick of setting `openNpc` to a no-op.

**Lint:** fail on `^\s*<topLevelFn> = (function|\()`. The allowlist must be empty once S1 is done.

**Tests:** `tests/hooks_check.py` asserts `hooks.list()` and runs one scenario per hook (reusing `shoot38`, `shoot41`, `shoot42`, `shoot43`).

### S2: world registry (areas, links, travel graph) (3 days)

> **Done.** As built (`world.js`, `world/areas/*.js`, `world/links.js`; `docs/ARCHITECTURE.md` §4 and §10). The golden snapshot was byte-for-byte the same after the move. Deviations from the plan below:
> - `route()` is **`routeTo()`**: `app.js` already has `route()` (the hash router). `routeHint(from, to)` gives the objective's travel step.
> - Area files load right after `world.js`, which comes right after `game.js`. The people tables `LNPCS`, `KNPCS`, `RNPCS` moved into their area files; each `NPC[id] = …` registration stays where it was (`game3.js`, `game5.js`, `story_road.js`), so `NPC`'s key order is unchanged. The village keeps `game.js`'s `NPCS` table.
> - `SOLID` = `areaRuleSolid` (tiles `TowtFKXW`, buildings, bus stops minus their top row, decor except `boat ferry bunting hen fence2` or with a `tier`, room objects) + `solid.extra`/`solid.walk`. Wild-word spots still mark their own cell where they are placed (`game4.js`, `game5.js`, `game7.js`, `game18.js`, `story_village.js`, `road.js`): that is S5b's resource table.
> - `DOORS` became the area's `doors: { 'x,y': … }`, not `buildings[i].door` (that field is the door's column, and `BLD` is in the golden snapshot). `story_village.js` now writes `MAPS.village.doors`.
> - Links have `blocked(from)` (a reason key, or null) instead of `open()`; a link is open from a side when it isn't blocked. Walk links' notes are `note(key)`; the dolmuş's "walk the road first" is its `'walk'` reason (`dolmusOk()` stays in `road.js`). Doors have `first(from, how)` for Nermin's house the first time.
> - The district picker keeps `DISTRICTS`; no `stub` areas were added (they would be new maps in the snapshot). `stub` is supported by `defineArea`, `routeTo` and `worldCheck`. The picker's "Back to …" comes from the ferry link (`pickerBack`).
> - Arrivals: `goArea(to, { how: 'ride' | 'door' | 'walk' })`; `travel` and `enterMap` call it. The Limanlı chapter card is a `travel:arrive` handler (`liman:arrive`, `game3.js`), `g.walked` is `road:walked` (`road.js`); the toast and `nextSetup` follow only if no handler opened a card.
> - Fast travel: `g.visited` (seeded for old saves from each area's `seen(g)`), `fastTargets()`, a "Yolculuk · Travel" row in the bag's Harita pocket → the `fast` dialog. Every link but Nermin's door is `fast`.
> - Small fixes on the way: the ferry's objective line back from Kadıköy is now `story_istanbul.js`'s ("Take the ferry back. Kenan is at the pier.", request 4 there); the ride says the line it shows (it said `RIDE.liman` from Kadıköy); Erol in Limanlı says his line too; the objective pill and "Beni götür" walk you to an exit tile when the next step is a walk.
> - After S2 (owner's request, "edges & wayposts"): every outdoor map's open edges got a visible barrier (cliff rocks where a beach or quay ends, a tree and olive line on the coast road), every exit and stop a waypost plate (+ painted signpost), and closed exits a gate and a "Henüz değil" plate; `worldCheck` fails on an open edge that leads nowhere. The golden snapshot changed only in `TER`/`SOLID` of village, liman, kadikoy and road.
> - Tests: `tests/shoot49.py` (routes, stops, edges, the door, the picker, fast travel, seeding), `worldCheck` in `tests/registry_check.py`, `tests/hooks_check.py` updated. `tools/map_dump.py` prints grids and `solid` overrides.

The road is the first thing this must make easy.

**Areas**
- `defineArea({ id, name, desc, chapter?, grid: [rows], legend?, buildings, decor, npcs, spawn, song, parent, paint, bg, solid: { extra, walk }, stops: [{ kind: 'bus', x, y, w, h }, { kind: 'ferry', decor: 'ferry' }], resources: {} })` writes into `MAPS`. The name and shape stay the same, so `useMap` and the tests don't change.
- `SOLID` comes from one standard rule plus overrides; the golden snapshot must match exactly.
- `tools/map_dump.py` dumps the final `TER` of each map. Paste the result as `grid`, then delete:
  - `buildMap`/`SOLID` (`game.js:6-31`);
  - `buildLiman` (`game3.js:16-43`) and `buildKadikoy` (`game5.js:22-47`);
  - the terrain part of `growVillage` (`game7.js:3-31`);
  - the grass writes (`game4.js:69-72`, `game5.js:79-84`).
- Area files go in `world/areas/<id>.js`. Their manifest slot is right after `game.js`'s NPC table, because `LNPCS` reads `NPC.erol.look`.
- The bus becomes data: `objAt`, the bus drawn in `paintStatic`, and the lane marks read `area.stops`.

**Links (one graph):**
```js
link({ id: 'dolmus-v-l', from: 'village', to: 'liman', kind: 'ride', npc: { village: 'erol', liman: 'erol2' }, stop: 'bus',
       open: () => qDone('q8'), blocked: 'bus', lines: { liman: RIDE.liman, village: RIDE.village },
       hint: { liman: HOPTXT.liman, village: HOPTXT.village }, fast: true, cost: 1 });
link({ id: 'ferry-l-k', from: 'liman', to: 'kadikoy', kind: 'ferry', npc: { liman: 'necati', kadikoy: 'kenan' }, stop: 'ferry', open: () => qDone('l6'), picker: 'istanbul', … });
link({ id: 'nhouse-door', from: 'village', to: 'nhouse', kind: 'door', at: { village: [27, 6], nhouse: 'D' }, spawn: { nhouse: [5, 7, 'up'], village: [27, 6, 'down'] }, first: enterNerminFirst });
link({ id: 'road-w', from: 'village', to: 'road', kind: 'walk', edge: { village: ['e', 6, 8], road: ['w', …] }, spawn: {…} });
```

**What links replace:**

| Old code | Replaced by |
|---|---|
| `nextHop`, `hopNpc`, `HOPTXT`, `hopText` (`game5.js:201-206`) | `route(from, to)`: breadth-first search over open links (fewest hops, then `cost`, then `pri`) |
| `RIDE`'s `liman2` special case (`game3.js:219`) | `link.lines[to]`. The `RIDE` table stays as a data source. |
| `openThing` (`game3.js:356-367`) | the link at this stop opens, or shows `blocked` |
| `objective` travel branch (`game.js:151-152`) | `route(...)`. It returns `npc`, or `at` (a tile) for walk links. |
| `g-quest`, `g-next`, nazar hint | walk to `npc`, or `pathTo(at)` |
| Travel buttons in the menu (`game.js:621`) | `npcMenu` filter |
| `dlgIMap` back button (`game5.js:199`) and `DISTRICTS` | a picker group; "soon" districts become `stub` areas |
| `mapExit`/`atDoorstep`/`enterNermin`/the old-house branch of `openDoor` (`game15.js:43-58`, `game7.js:72-75`, `game13.js:123`) | door and walk links run from the `tile` hook |
| `DOORS` (`game13.js:114`) | `buildings[i].door` |
| `travel`/`enterMap` | both names call one `goArea()`, which emits `travel:arrive` |

- **Fast travel:** arriving sets `g.visited[area]`. Links marked `fast` appear in a bag "Yolculuk · Travel" menu once both ends are visited and the link is open.
- **`worldCheck()`:**
  - endpoints and NPCs exist;
  - spawns and edges are walkable;
  - every non-stub area is reachable from the start when all `open()` conditions are forced true;
  - doors line up with a building;
  - every quest's `map` is a known area.
- **Tests:** golden snapshot, the existing suite (`shoot12`/`16`/`22` call `travel('liman')`), and a new `shoot44`:
  - road walk village → road → Limanlı;
  - the objective routes over the road;
  - blocked before `q8`;
  - fast travel;
  - ferry picker;
  - walking into Nermin's house (`shoot35`).

### S3: chapter registry (2 days)

> **Done.** As built: `chapters.js` (engine, after `world/links.js`) and `chapters/{village,liman,istanbul}.js` (after `story_road.js`, so they can point at `LIM_CARDS` / `K3CARD`); `docs/ARCHITECTURE.md` §5. Deviations from the sketch below:
> - The road is part of the `village` chapter (`areas: ['village', 'nhouse', 'road']`) with per-area overrides in `local.road`: its morning greeter (Şükriye, formerly `MORNWHO.road` in `story_road.js`), the default rest line, its own book section "Sahil yolu" (formerly `BK_CH.splice` in `road.js`) and its own Harita row. Quest prefixes are lists (`['q', 'rq']`).
> - `quests.finale` is an id or a list (`['q7', 'q8']`); `finaleBy: 'story'` means a story beat opens the end card (`chapterEndLater`, Limanlı from Necati's beat) instead of the reward's `g-chapter`. İstanbul has no finale; its end card (`K3CARD.end`) is only a storybook state (nothing opens it in play; `K3CARD.endObj` is not used: after the ending the pill says the book's `END_OBJ`).
> - `doneText` is per chapter (village and Limanlı keep today's "Chapter complete — Limanlı is next" / "Istanbul awaits — take the ferry").
> - `FGATE` stays (`book.js` reads it) but is filled from the chapter's `friendGate`, with `map` = hub. `STONEGATE` is gone: `stoneGateLine(q)` = `q.sgate`, else the chapter's `stonegate` (Limanlı, Writer 1's line). `aiHome()` became `restLine()`. `chName` became `areaName` (world.js: bag, title) and `bookPartName` (the book). The title screen's percentage is `storyProgress()`. The bag's Harita rows are `mapRows()`.
> - `g.arrived[ch]`: the migration from `g.arrived2` is the chapter's `legacyArrived: 'arrived2'`, run by `migrateArrived` from `migrateSave` and on every read (`chArrived`), because the chapter files load after `game17.js`. `dolmusOk`, `road:walked` and Limanlı's `seen` read `chArrived('liman')`. The `liman:arrive` hook is now `chapter:arrive`; the `chapter` / `chapter2` dialog kinds are now one `chapterEnd`; `g-chapter` is a registered action.
> - Copy now from the writers' data: Limanlı's arrival card (`LIM_CARDS.arrive`) and the chapter 2 end card (`K3CARD`, button "Vapura bin ▶ · Board the ferry").
> - Tests: `tests/shoot50.py`, `chapterCheck` in `tests/registry_check.py`; `hooks_check.py` / `shoot49.py` updated for the new hook id, kinds and save field.

```js
defineChapter({ id: 'liman', n: 2, name: 'Limanlı', sub: 'harbor town', areas: ['liman'], hub: 'liman',
  quests: { prefix: 'l', finale: 'l6' }, unlock: () => qDone('q8'), lockedLabel: 'after the village',
  greeter: 'zeynep', morning: ['Günaydın{n}! İyi uyudun mu?', 'Good morning{n}! Did you sleep well?'],
  trainer: { npc: 'nuri', place: 'Nuri Hoca’s kıraathane' }, stonegate: [...], restLine: ['Herkes dinleniyor.', 'Everyone’s resting'],
  cards: { arrive: { plate: 'Chapter 2 · Limanlı', p: LIM_CARDS.arrive }, end: K3CARD }, doneText: () => '…', book: { name: 'Limanlı' } });
```

**What reads from the registry instead of hard-coded copies:**

| Hard-coded today | Reads |
|---|---|
| `objective` default `'village'` and done text (`game.js:150-151, 163`) | `areaOf(q)` (default: the start area); `chapterOf(CM).doneText()` |
| `['q7','q8']` → `g-chapter` (`game.js:633, 639`), `g-chapter` → `chapter`/`chapter2` (`game.js:901`), the `STORY.necati` beat (`game4.js:21`) | `isFinale(q)` → one generic `chapterEnd` dialog, with `sbk` states per chapter |
| The `arrive` card, `arrived2` (`game3.js:59, 220`) | `travel:arrive` → `chapter.cards.arrive`, once, via `g.arrived[ch]` |
| `journey()` (`game.js:653`) | `CHAPTERS` |
| `trainerId`/`trainerPlace` (`game3.js:45-46`) | `chapter.trainer` |
| `MORNWHO`/`MORNLINE` (`loop.js`) | `chapter.greeter`/`chapter.morning` |
| `aiHome` (`loop.js:42`) | `chapter.restLine` |
| `BK_CH`, `bkMap`, `chName` (`book.js:17-18, 71`) | `CHAPTERS` order and `chapter.book.name` |
| `STONEGATE` (`game.js:588`) | `chapter.stonegate` |
| `FGATE.map` | the chapter's hub |
| `SONGS[CURMAP]` (`game12.js:58`) | `area.song` |

**`chapterCheck()`:**
- areas, greeter, trainer and finale exist;
- quest ids match the chapter prefix (with an allowlist: `qf`, `qc_`, `dly`, `g:`);
- the cards are present.

**Tests:** `shoot38`, `shoot41`, `shoot43`, `shoot36`.

### S4: engine/pack split of the folders (2.5 days in two parts)

> **Done.** As built: `engine/` + `games/nazar-tr/` (`docs/ARCHITECTURE.md` §1–2, `docs/EXTENDING.md`). Seven commits, each green (lang tests, the full suite, world snapshot byte-identical, hooks/registry checks, storybook): pure renames; the village's, Limanlı's and Istanbul's content out of the engine files; careers / cat / desk / branding to the pack; S4b; docs. The built page is the same code (banners aside) except the PACK, storage, start, cat-hook and branding changes listed below. Deviations from the sketch below:
> - **Engine file names.** `game*.js` became `engine/core/<name>.js` by what they hold, not the plan's finer split (`render.js`, `dialog.js`, … would mean cutting `game.js` apart): `game2` → `words.js`, `game3` → `talk.js`, `game4` → `beats.js` (not `story.js`: that name was the story layer, now `story_shapes.js`), `game6` → `onboarding.js`, `game8` → `keys.js`, `game9` → `bye.js`, `game10` → `teach.js`, `game12` → `audio.js`, `game13` → `train.js`, `game14` → `icons.js`, `game16` → `storybook.js`, `game17` → `battle.js`, `game18` → `opening.js`; `game.js`, `world.js`, `chapters.js`, `loop.js`, `book.js`, `bag.js`, `settings.js`, `gloss.js`, `feedback.js`, `story_engine.js` kept their names. `template.html` / `app.js` → `engine/ui/`, the shims → `engine/runtime/`, `dist/server/*` → `engine/server/` (the build copies it back), the build → `engine/build/ekbuild.py` (`build.py` / `build_standalone.py` stay as CLIs).
> - **Pack files.** `game5.js` → `chapters/istanbul/istanbul.js` and `game7.js` → `chapters/village/east.js` whole; `game15.js` → `world/nhouse_paint.js`; `road.js` / `story_road.js` → `chapters/village/road.js` / `road_story.js` (the road belongs to the village chapter); `story_*.js` → `chapters/<id>/story.js`; `story_pages.js` split into `chapters/<id>/pages.js` + `story/book.js` (moments, reasons, vouches, letter, epilogue, canon), its declarations into `engine/core/story_shapes.js`; `game.js:6-88` → `chapters/village/people.js`; the village's quest words / boss / stone / `ENCW` → `chapters/village/quests.js`; `game3.js:1-181` → `chapters/liman/quests.js` (`QMAP` stays in the engine, first line of `talk.js`). Not a `{people,quests,story,pages,templates}.js` per chapter: files are split where the code was, so the built order (and the golden snapshot) stays the same.
> - **Slots** are plain lists (no `each` / `dir` forms) and named by what loads there: `pack.branding`, `pack.people`, `pack.areas`, `pack.quests`, `pack.words`, `pack.content`, `pack.activities`, `pack.story`, `pack.late`, plus `lang.core` for the template's core. Two slots moved a file across one engine file (`east.js` before `onboarding.js`, `nhouse_paint.js` before `icons.js`); neither reads the other at load time.
> - **Careers:** a `questPrep` emit hook (not a filter) in `openNpc`; `careers.js` sets Ali's q4 line there. **The cat** goes through new hooks: `npcAt` (first), `frame` (emit, after `pillTick`; her daily placement moved there from `pillTick`), `walked` (emit), `poke` (first; tap / face / near), `dlg:shown` (emit; paints her portrait), her item in `drawSpots` (order 100, first in the list), and the actions `g-catsay` / `g-catjoin`; Enter in a typed reply box runs its button's action. One behavior change: people wandering no longer keep her *old* spot clear after she has joined you (before that, `blocked()` sees her through `npcAt`, as before). **The desk:** `NPC.desk` and its dialog moved; the `n.desk` branch in `openNpc` and the `'desk'` room object stay in the engine. **Branding:** `BRAND` (name from `PACK.branding`, tagline, the book's title) and `LETTER`, `NAZAR` in `branding/`; tips and other copy that mention Nermin's book are untouched (Stage L).
> - **PACK** is injected before `EK_BUILD` (script level, before the app block), with `id, version, storage, start, branding, lang, chapters, areas`. The shims run in their own script, so `build_standalone` sets `window.EK_STORAGE` for them. The template has `{{title}}` and `{{search}}` (the `claude:search` meta); no `{{themeColor}}` / `{{cssVars}}` (the artifact page has no theme-color meta and Nazar sets no CSS variables). Branding gained `shortDescription` (the twitter description) and `search`.
> - **Server:** `engine/server/pack.js` reads `../game.json`; `tts.js` takes its voices (and the default language) from `lang.tts.voices`, the language code from the voice name; `server.js` logs `<id>: listening on port …, model …`. `package.json` `build` is `python3 build_standalone.py --game ${EK_GAME:-nazar-tr}`; `start` is unchanged. With `EK_GAME` set, that pack *is* the default, so a Railway service per pack still writes `dist/`.
> - **Tests:** the runner stays at `tests/run_all.py` (`--game <id>|all`); the engine checks moved to `engine/tests/` (plus `story_check.py`, `server_accounts.js`, `standalone_accounts.py`), the shoots / `audit.py` / golden copy to `games/nazar-tr/tests/` with `regression.json`. `harness.py` holds `MOCK` (ex `shoot3.py`) and `MOCK12` (ex `shoot12.py`'s extension); every script imports it instead of `exec`-ing `shoot12.py`. No engine suite on `_fixture` yet (S6b); `hooks_check.py` still pins Nazar's ids. `shoot3.py` / `shoot20.py` / `shoot41.py` still open `index.html` / `dist/index.html` at the root (the default pack).
> - Not moved (still in engine files, listed in `docs/EXTENDING.md` §14): the base `WORDS`, `SPOTS`/`GRASS`/`ORBS`, `STORY` beats, `REST`, `IDIOMS`, `TEACH`, `CHATS`, `BOSS`/`BOSS2`, `NPC_VOICE`, Ayşe's first talk and the bakery (`opening.js`), the field chalk in `paintStatic`, the storybook's Nazar states. `docs/STORY_BIBLE.md`, `NARRATIVE_AUDIT.md`, `STORY_DESIGN_RESEARCH.md` moved to `games/nazar-tr/docs/`; older docs (`AUDIT.md`, `GAME_DESIGN.md`, `BAG_DESIGN.md`, this plan) keep the old file names (ARCHITECTURE §2 maps them).


#### S4a: move files (1.5 days)
- `git mv` the files into the `engine/` / `games/nazar-tr/` layout from §1. Pure renames go in one commit; content splits go one per commit after it.
- **Content splits:**
  - village `NPCS`/`QUESTS`/`ENC`/`AMB` (`game.js:33-114`) → `chapters/village/`;
  - `game3.js:4-200` → `chapters/liman/`;
  - `game5.js` → `chapters/istanbul/`;
  - `game7.js:32-70` → `chapters/village/`;
  - `story_pages.js` is split along its chapter banners. The shared declarations go to `engine/core/story_shapes.js`.
- **Story-coupled code becomes pack data or a pack module:**
  - `CAREER_Q4` override (`game.js:578`) → a `careers.js` pack system that registers through an `openNpc`-time `questPrep` filter;
  - the cat → `games/nazar-tr/activities/cat.js`;
  - the desk and `nhouse` painter → pack files;
  - book title "Nermin’in Kitabı" → `branding/copy.js`;
  - onboarding letter and title copy → `branding/copy.js`;
  - start position (`game.js:121`, `game.js:404`) → `PACK.start`.
- **Slots:** `engine/manifest.json` gets the slot placeholders, and `game.json` fills them. The root `manifest.json` from S0 is retired.
- **Load order:** keep people → areas → quests → words, because `const` tables are in TDZ until their line runs. Run the golden snapshot and the full suite after every split commit.

#### S4b: build and server choose a pack (1 day)

**Build commands:**
- `python3 build.py --game nazar-tr`. The default comes from `EK_GAME`, else `games/DEFAULT`.
- The default pack writes to `index.html` at the root (the artifact workflow doesn't change). Other packs write to `out/<id>/index.html`.
- `PACK` is injected as the first statement in the block: `const PACK = {id, storage, start, branding, lang…}`.

**Template:**
- `engine/ui/template.html` gets `{{title}}`, `{{themeColor}}` and a `{{cssVars}}` style block.

**Standalone build:**
- `python3 build_standalone.py --game X` writes the default pack to `dist/` (Pages and Railway don't change) and other packs to `out/<id>/dist/`.
- It copies `engine/server/*` and the pack's `public/` into the output, and writes `game.json` next to it.
- The share-card meta comes from `branding` instead of the `SHARE` string in `build_standalone.py`.
- `package.json` `build` becomes `python3 build_standalone.py --game ${EK_GAME:-nazar-tr}`.
- `start` stays `node dist/server/server.js` for the default pack.

**Server:**
- `server.js` and `tts.js` read `../game.json`: voices from `lang.tts.voices` (env vars still override), default model, and the pack name in logs.
- Railway: one service per game, each with `EK_GAME`, `ANTHROPIC_API_KEY`, and its own `DATABASE_URL`. A separate database per game means no schema change. (Option, not recommended: a shared database with a `game` column.)

**Storage:**
- localStorage keys use `PACK.storage` (`ek` for Nazar, so existing saves are untouched).
- The artifact `db` paths are already per artifact.

**Tests:**
- New `engine/tests/lib/harness.py`: the shared `MOCK` (from `shoot3.py`), the page path from `EK_PAGE` (default: the pack's `index_t.html`), and the `__ek` helper.
- Every `shoot*.py` header changes to use it. This is mechanical, about 30 files.
- `tests/run_all.py --game nazar-tr|all` runs:
  - the **engine suite** on `_fixture` from S6b (hooks, registries, generators, engine lint);
  - the **pack suite**: lang tests, golden snapshot, `registry_check`/`storyCheck`/`gen_check`, and the Playwright list in `regression.json`.

### S5: sandbox layer (activities, area resources, goals that don't need the story) (3.5 days)

> **Done.** Three commits plus docs, each green (lang tests, the full suite, world snapshot, hooks/registry checks, storybook at both widths); new tests `shoot51` (activities, resources, respawn, review re-encounters, save versions) and `shoot52` (goals, Günlük › Hedefler, the objective's fallback, friendship events, word XP). As built: `docs/ARCHITECTURE.md` §6b and §10, `docs/EXTENDING.md` §8–10. Deviations from the sketch below:
> - **Where the loops went.** `engine/core/activities.js` is the registry; the loops are `engine/activities/{harvest,pouch,train,trials,rest,chat,daily,reactions}.js`. What moved into them is what the registry dispatches: the tall-grass roll (`tile` → `onTile`), the person menu's train / rest / chat buttons (`npcMenu`) and the trainer's practice entries (a new `practice` field; `trials.js` also holds a `listen` activity for the hands-free lesson, so the order stays train → trials → listen), their actions (`g-tame`, `g-rest`, `g-chat`, `g-trials`, `g-hands`), the restless morning row (`morningRow`, new `morningAt: 'top' | 'end'`), the ★ marker and the daily picks (`dailyPicks` / `dailyFor` / `markDaily` / `requestsToday`, out of the pack and the bag, reading `area.resources.daily`). The big helpers stayed where they were (catching and the `wild` dialog in `beats.js`, `trainStart` in `train.js`, `chatTopic` / `MYCHATS` in `beats.js`, encounters in `story_engine.js`); each activity file says where. Rest is an activity too (its menu button), energy stays core. `drawSpots` itself is still the harvest's drawing (the `draw` field is there for new loops). Extra fields: `legacy` (old save fields, docs only), `resources(area)` (words it hands out, for `activityCheck`).
> - **The cat** registers `defineActivity({ id: 'cat', onInteract, dialogs, actions, sbk })` (so `poke` → `act:poke`, its storybook state moved out of `storybook.js`); her place, steps, trail, sprite and portrait stay plain hooks (`npcAt`, `frame`, `walked`, `drawSpots`, `dlg:shown`): no activity field fits them.
> - **Friendship** is `engine/core/friendship.js` (rel, hearts, bumpRel, relPrompt… out of `talk.js`; `IDIOMS` stays there as data); a new heart emits `heart(id, n)`.
> - **storyCheck** loops `checkTokens` / `checkPiece` / `checkVline` / `checkEnc` / `checkQuest`; TRADE and NPCX stay inline.
> - **Saves:** `engine/core/saves.js` (`migrations.add`, `migrationsRun` from `migrateSave`; a new game starts at the latest version). v1 = `migrateArrived`, seed `g.visited`, `g.seed`. `migrateArrived` also still runs on every read.
> - **S5b resources moved into the area files** for the village's base spots / glows / orbs / grass / pool, Limanlı's, the road's and Kadıköy's; the engine builds `SPOTS` / `GRASS` / `GPOOL` / `ORBS` from them (`harvest.js`). The story-coupled additions stay pushes (`east.js`, the village's quest spots and career glow in `story.js`, the bread basket and starter words in `opening.js`). Golden snapshot: only the village's orbs gained `m: 'village'`. Table `respawn` values are descriptive ('daily' spots, 'step' grass); whether anything respawns is the player's setting `S.settings.respawn` (Ayarlar › Oyun, "Kelimeler her gün geri gelsin · Words come back every day", default **off**, per the owner: not tried yet), shipped in the S5b commit rather than a later one. Off = the old behavior, `g.area` never written. Review encounters (only with respawn on): the grass when nothing new is left, and spots caught on an earlier day; weighted restless 6 / due 3 / other 1, one per word per day. Review XP stays 8 (rarity-based XP not done). No `{ gen: 'freq' }` yet (G1).
> - **S5c goals are collected, not auto-paid:** done quietly (`g.goals[id].t`), collected in Günlük › Hedefler (`.c`: XP, a title, an area stamp), so nothing jumps a player's level mid-scene. "Hedefler" is a chip (tab) of the Günlük pocket with a badge, not its own bag tile. The "area Sözdex" is Kelimelerim's area stepper, which shows a stamp once the area's `area:<id>:all` goal is done. Families: area collections (half, all), friendships (`friend:<npc>` at 3 hearts for people you've met, `friends:<area>` 3 friends with a title), activity milestones (25 words, 10 calm, 5 rounds, 3 stones, 5 requests, 10 reactions, 5 chats; counters in `g.act`). The objective's fallback appends "· Hedef: …" to a done thread's text and sets `o.goal` (the pill shows it, tapping it opens Hedefler); a `goals` activity adds a morning row (after "X is waiting"). Friendship events: `games/nazar-tr/chapters/village/friends.js`, one two-line `STORY` beat for each of the ten village people. `link.open` checking goals is not done (no area needs it yet).
> - **Word XP:** `wordGain` (`bag.js`, from `record()`): "+XP · word" or "word Lv n · Lv up!" with a jingle (`wlvup`); a lapse on a known word makes it restless (`mood()`), not a new-word slot. The `wordLevel` hook is the place for G1's evolved forms (TODO there).
> - **Tests:** `shoot51` / `shoot52` (the plan's `shoot45` number was taken by the opening).

#### S5a: activity registry wrapping the loops that exist (1.5 days, no behavior change)

```js
defineActivity({ id, name: [tr, en], areas: '*' | [...], state: () => actState(id) /* g.act[id] */,
  onTile, onInteract, draw, npcMenu, bagTile, morningRow, marker, onDay, goals: [...], dialogs: {...}, actions: {...}, sbk: [...] });
```

The engine dispatches to activities through the S1 hook points.

| Existing loop | Today | Becomes | Save fields (kept as they are) |
|---|---|---|---|
| Wild words (spots, glows, grass, orbs) | `game4.js:52-165`, `game2.js:66,96-125` | `engine/activities/harvest.js` | `words`, `seenW`, `fled` |
| Kese/pouch, moods, restless | `game4.js:38-50`, `loop.js` pouch | `engine/activities/pouch.js` | `pouch`, cards `z:`/`n:` |
| Training, trainers | `game13.js:1-100` | `engine/activities/train.js` | `trCarry` |
| Stone trials | `game2.js:78-83` | `engine/activities/trials.js` | `runes` |
| Cat Tarçın | `game2.js:135-150`, `game10.js:84-110`, `loop.js` `catSpot` | `games/nazar-tr/activities/cat.js` | `cat`, `catT`, `catDay` |
| Daily ★ requests | `game3.js:158-213`, `LIM_DAILY` | `engine/activities/daily.js`; pools become `area.resources.daily` | `daily` |
| Quick reactions | `ENC`/`ENCPOOL`, `encToday` | `engine/activities/reactions.js` | `enc`, `encPick`/`encUsed`/`encDone` |
| Daily chats | `MYCHATS`, `chatTopic` (`game4.js:236-260`) | `engine/activities/chat.js` | chat-done fields |
| Hearts, idioms | `game3.js:257-285` | `engine/core/friendship.js` (emits `heart(npc, n)`) | `rel` |
| Rest/nap/energy | `REST`, nap door | stays core; adds to `npcMenu` | `rest`, `nap`, `en` |

- **`activityCheck()`** checks every activity's areas, `sbk` states and resource words.
- **This stage also ships** the split of `storyCheck` (`story.js`) into per-item validators: `checkQuest`, `checkEnc`, `checkPiece`, `checkVline`, `checkTokens`. `storyCheck()` loops over authored data with them, and G2/G3 reuse them.

#### S5b: per-area resource tables and respawn (1 day)

Area files get a resources block:
```js
resources: { spots: [{ k: 'rock', x: 20, y: 4, table: 'rocks' }], glows: [{ x: 9, y: 10, w: 'keyif', when: () => qDone('q3'), hint }],
  orbs: [{ x: 19, y: 22, w: 'zeytin' }], grass: { table: 'grass' },
  tables: { grass: { band: [0, 4], respawn: 'step', rate: .1, cooldown: 6, entries: [{ w: 'deniz', wt: 5 }, { w: 'kelebek', season: 'spring' }] },
            rocks: { respawn: 'daily', entries: [...] } /* or { gen: 'freq', params, merge } in G1 */ },
  daily: [...] }
```

- **Generated once** from today's `SPOTS`/`GRASS`/`GPOOL`/`ORBS`, all with `respawn: 'never'` at first, so the tests still pass.
- **Roll order:**
  1. filter by `band`, `season`, `when`;
  2. uncaught words first;
  3. then review re-encounters (`startWild(w, 'review')`), weighted toward restless or due words.

  This makes harvesting endless while feeding spaced repetition. Rarity `r` sets the XP.
- **Spot respawn:** `g.area[id].spot['x,y'] = dkey`.
- **Turning respawn on** is a separate, flagged commit (`S.settings.respawn`), done after a playtest.

#### S5c: goals that don't depend on the story (1 day)

- `defineGoal({ id, area?, activity?, title, progress: () => [n, N], reward: { xp, rune?, title?, page?, unlock? } })` → `g.goals[id]`.
- **Goal families:**
  - an area Sözdex (`openSozdex` gets tabs per area);
  - friendship thresholds that trigger friendship events (`STORY` beats with `when: () => hearts(id) >= 3`);
  - activity milestones.
- **Where goals show up:**
  - a "Hedefler" bag tile;
  - an `objective` filter fallback when the main thread is done or gated;
  - morning rows.
- **Unlocking without the story:** `link.open` may check goals or level, so the world can grow without story gates.

**Saves:**
- Add `g.v` and `migrations.add(n, fn)`, run from `migrateSave` (`game17.js:120`, called at `app.js:96`).
- Migration v1:
  - `arrived2` → `arrived.liman`;
  - seed `visited`;
  - add `g.seed`, a random 32-bit number.
- **Only additive namespaces:** `g.act`, `g.area`, `g.goals`, `g.gen`, `g.routes`. Never move `q` or `xp`, because the cloud merge rule reads them.

**Future loops are data plus a small module:**
- Word-fishing: a cove area with a `fish` table and a fishing activity with a dialog kind.
- Cooking with Ayşe: recipes = phrase sets → `trainStart({ focus })`.
- A garden: plots in `g.act.garden`; growth = card `strength()` checked `onDay`.
- Seasons and festivals: `engine/core/calendar.js` plus a pack `FESTIVALS` table. Resource entries filter on them.

**Tests:** a new `shoot45` (pack):
- harvest until a table is exhausted, then a review re-encounter;
- spot respawn on a faked `dkey`;
- a goal pays out;
- fast travel works;
- the storybook includes the activity cards.

### S6: language seam and fixture pack (2 days in two parts)

#### S6a: the language contract (1 day)

- `games/<id>/lang/lang.js` defines `LANG`:
  ```js
  const LANG = { id: 'tr', bcp47: 'tr-TR', tts: 'tr', nameEn: 'Turkish', nameSelf: 'Türkçe',
    engine: EK /* contract: lc, loose, findRoot, build, RULES, RULE, UNITS, UPOOL, ROOTS, SOUNDS, GLUE, ITEMS, POOL */,
    fw: FW, gram: { gen: trGen, dat, abl: fromAbl, timeLoc: trTimeSuf, upper: trUpper },
    tokens: { ad, 'ad-bh', nereden, memleket, abi, oğlum, mesleğim, bro } /* resolvers (g) => string */,
    careerSay: CAREER_TR, starter: [...] /* app.js:26-31 */, prompts: { tutor, judge, gloss } };
  const SUPPORT = { id: 'en', bcp47: 'en-US', tts: 'en' };
  ```
- **The pack provides the engine:** `core.js` moves to `games/nazar-tr/lang/core.js` and `test.js` to `games/nazar-tr/tests/lang_test.js` (now importing `../lang/core.js`). `app.js:2` becomes `const E = LANG.engine;`.
- **The Turkish helpers move into `lang.js`:** `trGen`/`trTimeSuf` from `loop.js`, and `fromAbl`, `dat`, `trUpper` from `story_engine.js`/`game13.js`.
- **Callers switch to `LANG`:**
  - `say()` uses `LANG.tts`/`bcp47` (support → `SUPPORT`);
  - `storyTok` uses `LANG.tokens`, and `STORY_TOKENS = Object.keys(LANG.tokens)`;
  - `persona`, `npcTurn`, `gloss` and judging prompts use `${LANG.nameEn}` and `LANG.prompts`;
  - `FW` comes from `LANG.fw`;
  - `tts-shim.js` and `server/tts.js` accept any language code listed in `game.json`.
- **`lang/ui.js`:** a `UI` string table plus `t(key)`, seeded only with strings touched in this stage. **Full UI string extraction is stage L (later).**

#### S6b: fixture pack and engine lint (1 day)

- **`games/_fixture/`:** one 12×10 area, 2 NPCs, 2 quests, 1 chapter, one walk link to a second tiny area, one activity table, and a stub `lang.js` that meets the contract with trivial functions.
- **Engine tests run on the fixture:** `hooks_check`, `registry_check`, `gen_check` and `world_snapshot`. This proves the engine runs without Nazar.
- **`engine/tests/engine_lint.py`** fails when `engine/` contains pack ids or pack strings. It greps for every NPC, quest, area and chapter id of every pack, plus "Nermin" and "Nazar", against an allowlist file that only ever shrinks (the ratchet). The allowlist starts with what S4 couldn't move yet and must be empty before a second pack ships.

### S7: tooling and docs (1 day; docs also updated in every stage)

> **Done** (before S6, which the plan assumed first). As built: `tools/new_area.py`, `new_chapter.py`, `new_activity.py`, `new_game.py` (shared `tools/scaffold_lib.py`), `tests/scaffold_check.py` (in `run_all.py`, default pack only, ~15 s), `docs/EXTENDING.md` rewritten as the one guide (§1–17), `docs/ARCHITECTURE.md` / `CLAUDE.md` pointed at it, old `gameN.js` names fixed in `AUDIT.md`, `GAME_DESIGN.md`, `BAG_DESIGN.md`. No gameplay code changed. Deviations from the sketch below:
> - **No `_fixture` yet (S6b), so `new_game.py` writes its own minimal pack** instead of copying one: `game.json` (every engine slot), `branding/`, a stub `lang/core.js` that documents the `EK` contract as the engine reads it today (not S6a's `LANG`), **`engine_names.js`** with neutral stand-ins for the names the engine still reads from a pack (`RIDE`, `ENCW`, `CAREERS`, `careerLook`/`myLook`/`myId`, `Q7`, `dtier`, `DISTRICTS`, `dlgIMap`, `trialList`, `mapExit`, `roomObjAt`), one area, one chapter with two people and one quest, `public/`, `tests/`. It builds to `out/<id>/`, passes `registry_check` and writes its golden snapshot. Two of Nazar's ids are forced by the engine today and documented as such: the start area must be `village` (`opening.js` reads `MAPS.village` / `GPOOL.village` at load) and the first quest `q1` (`battle.js` `applyIdentity`). The tool prints the engine-side Turkish / Nazar copy that still shows (`EXTENDING.md` §14). `hooks_check` still pins Nazar's ids, so `run_all.py --game <new>` fails there (S6b).
> - **Scaffolds read the built world** (Playwright, one page load) to place things: `new_area.py` opens the border tile on the linked area's edge nearest the middle whose inner neighbour is reachable (editing that area's grid row), adds a walk link with wayposts both ways (a painted signpost on the new side, a plate on the old), and adds the area to the linked area's chapter (`chapterCheck` needs every area in one); `new_chapter.py` places its two people on open ground near the hub's spawn and moves the hub out of the chapter that held it. All edits are exact-match (`Plan.edit`) and checked before anything is written; `--dry-run` prints the files.
> - **`new_chapter.py`** writes `people.js` + `quests.js` (slot `pack.quests`, so `talk.js` puts the quest in `QMAP`) and `story.js` + `pages.js` + `chapter.js` (end of `pack.story`); no `templates.js` (nothing reads templates before G2). The quest follows `--after` (default: the previous chapter's finale; with none it is `side: 1`, so it can't take over Nazar's main thread). The people get `AMB` lines: the menu needs them.
> - **`new_activity.py`** puts a button in one person's menu (`--npc`, default the morning greeter where you are), a dialog kind with a storybook state, `g-<id>` / `g-<id>-do`, a counter in `g.act[id]` and a goal `<id>:5`.
> - **`tests/scaffold_check.py`** copies the repo to a temp dir (no `.git`, `dist`, `out`, `shots`), runs every tool there (a dry run, a refused overwrite, area → chapter → activity on Nazar, a new pack, an area on the new pack), `registry_check` on both packs, and a smoke test on Nazar's page (walk into the area, talk to both people, the activity's card and action, both chapter cards, the goal) with no page errors.
> - Not done: `tools/pregen.py` (G-stages), the `engine_lint` ratchet (S6b), "a generator / template / chunk" sections in EXTENDING (nothing exists to document).

**Scaffolding tools:**
- `tools/new_game.py <id> --lang xx`: copies `_fixture` into `games/<id>/` with `game.json` and branding placeholders, and prints the language contract checklist.
- `tools/new_area.py <id> --game G --w --h --link area:edge`.
- `tools/new_chapter.py <id> --game G --n --hub --prefix`: `chapter.js` with TODO cards, `people`/`quests`/`story`/`pages`/`templates` skeletons, and manifest updates.
- `tools/new_activity.py <id> [--game G]`: skeleton with a dialog kind, an `sbk` state and a goal.
- Each scaffold then runs `build` and `registry_check`.

**Existing tools:** `tools/map_dump.py` and `tools/where.py`, plus `tools/pregen.py` (see the generator section below).

**Docs:**
- **`docs/EXTENDING.md`:**
  - the engine-vs-pack rules;
  - the `game.json` schema;
  - adding an area, a chapter, an activity, a generator, a template or a chunk;
  - the hook reference table;
  - the dialog and action registries;
  - save namespaces;
  - the checks;
  - the language contract;
  - "starting a new game" (worked example: the road, and a `_fixture`-based new pack).
- **`docs/ARCHITECTURE.md`:** rewrite §1–2 (engine and packs, manifests, build), §4 (areas, links, resources), §5 (chapters), and add "Activities", "Extension points", "Content sources" and "Saves v2".
- **`CLAUDE.md`:**
  - the build section becomes `--game` plus "order lives in `engine/manifest.json` + `game.json`";
  - the test section becomes engine vs pack suites;
  - add "never reassign functions, use `hooks`" and "no pack ids in `engine/`";
  - the Ship section notes one Railway service per game.
- **`docs/AUDIT.md`:** mark the patch-chain item done.
- **Story docs** move to the pack's `docs/`.

### Procedural content stages (G1–G4, after S5)

The rule is the same as for authored content: consumers read through `content.get(kind, key, ctx)` and receive **the authored shapes**. That means table entries for spawn tables, `DAILY`/`QUESTS` records for requests and quests, `ENCPOOL` items, and `defineArea` records. The source order is: cached, then generator, then fallback chain, then authored. Every source goes through the same validators.

```js
defineGenerator({ id, kind, version, cost: 'free' | 'ai', key: ctx => '…', gen(ctx, rng), validate, fallback: ['template', 'authored'],
                  save: 'seed' | 'data', ttl: 'day' | 'week' | 'forever', sbk: [...] });
```

- **Seeded randomness:** `rng = mulberry32(sHash([g.seed, id, version, key].join('|')))`. The build lint bans `Math.random` and `Date.now` in `engine/gen/`.
- **Where things live:** generic generators in `engine/gen/`; data in packs (`lang/freq.js`, `chapters/*/templates.js`, `world/chunks/`). Packs can register their own generators too.

**G1: content registry, `g.seed`, frequency-based spawn tables (1.5 days)**
- A table can say `{ gen: 'freq', params: { tags, pos, size, rarity } }`.
- The band window comes from the player's known words and `tier()`. Rarity comes from frequency rank. Picks are per `(area, table, day)`.
- `ensureWord(tr)` builds `Wd` records from the frequency data, so nothing extra is saved. Hook it into `zUnit`/`catchWord` lookups (`game2.js:60-75`).
- **Validation:** the word is in the frequency data, `E.findRoot` analyzes it, and the gloss is present.
- **Saved:** the seed only.

**G2: template requests and small quests (1.5 days, works offline)**
- Templates are authored with slots (`{ item: { from: 'freq', pos: 'noun', tags: '@npc.trade' }, n: { int: [2, 5] } }`).
- Filters `|acc |dat |pl |tr` go through `LANG.gram`/`E.build`, and every generated form is checked with `E.findRoot`.
- The output is a full `DAILY`-shaped record (`id: 'g:' + hash`) that passes `checkQuest`.
- The daily activity uses the authored pool plus generated requests. Generated side quests also serve as sandbox goals.
- **Saved:** the seed, plus done ids.

**G3: optional AI generation (2 days)**
- **Request:** one quick-tier `askJSON` call per area per week. The prompt includes:
  - the NPCs' role, `NPCX` (register, `knows`) and a sample of `VLINES`;
  - `CANON`;
  - the player's tier and band;
  - the authored schema;
  - bans: no new facts about Nermin, no new characters, only known tokens.
- **Each item must pass** the shared validators plus:
  - the NPC belongs to the area;
  - "Nermin" only with a matching `CANON` line;
  - the sen/siz register matches `NPCX.reg` (a regex plus a returned `reg` field);
  - length limits;
  - `learn` words analyze;
  - three distinct options.

  If fewer than 2 items survive, the whole batch is dropped and the fallback runs.
- **Cache:**
  - accepted items in `g.gen.req[area] = { v, week, items }`, capped at about 20 with oldest-first eviction, synced;
  - optional shared cache `GET|PUT /api/gen/<sha256>` on the server, `db` doc `gen/<hash>` in the artifact.
- **Cost:** generation runs only when all of these hold:
  - AI is available and `!aiOff()`;
  - the area's authored and template items for the week are used up;
  - `g.genCalls[dkey] < 1`;
  - the budget isn't exceeded (a 429 means use the fallback silently).

  It runs as an idle-time prefetch, never inline.
- **Stability:** once shown, an item never changes (`g.gen.shown`). A quest in progress is held in `g.gen.live`. Version bumps never invalidate shown items.

**G4: routes from authored chunks (3 days, later)**
- **Chunks:** `{ id, v, biome, grid, ports, grassRects, spotSlots, npcSlots, decor }`.
- **Assembly:** `engine/gen/route.js` picks chunks by seed, with matching ports and biome, fills spots with frequency tables, and produces a `defineArea` record.
- **Validation:** `worldCheck` plus a path test from the entry port to the exit port.
- **Saving:** `g.routes[id] = { seed, chunks: ['coast-cliff-2@1', …] }`. The chunk library is append-only. Routes are registered at load from the save, and towns are never generated.

**Content built ahead of time (same code)**
- `tools/pregen.py --game G` runs generators (fixed seeds or AI) through Playwright and writes **authored** files for review, e.g. `chapters/liman/generated_requests.js`. It can also draft `lang/freq.js` glosses.
- The frequency-list source and its license are a decision for the owner.

**Tests for generators**
- `engine/tests/gen_check.py`, run per pack and on the fixture:
  - 50 seeds × areas × tiers;
  - validators must report nothing;
  - the same seed must give the same output;
  - golden fixed-seed outputs.
- The AI path is checked with mocked good and bad batches in `MOCK`.
- Generator `sbk` states appear in the storybook.

### Stage L (later, before a second pack ships): full UI string extraction (3–4 days)

- Move the engine's player-facing literals ("Devam ▶", "Hoşça kal · Leave", "Kese", plate texts, toasts, and the English support lines) into `lang/ui.js` as `t('key')`, with an engine lint that counts the remaining literals.
- **Done when** a second pack can say everything in its own target and support languages.
- After that, a new game is a content job: `game.json`, branding, a `lang/` module (grammar engine, tokens, frequency list, prompts, UI table), areas, chapters, story and pages.

---

## 4. Why not esbuild or ES modules yet

1. **Tests and `story_engine.js:47` need `eval` access** to block-scoped names (see §0.4).
2. **Reassignment-patching is incompatible with `import`** until S1 removes it.
3. **The Python build has zero dependencies** and already produces the single inline file the artifact needs.

Revisit when the S1 lint shows zero reassignments and tests use an explicit `EKT` test object instead of `eval`. At that point esbuild (IIFE output, one file per pack) is a mechanical swap behind `build(game)`.

## 5. What not to change now

- The CSS override stack; legacy app views; old `BOSS` dead code.
- `npcTurn` internals; the story data shapes.
- Renaming test-visible globals (`MAPS`, `NPC`, `QMAP`, `CURMAP`, `travel`, `enterMap`, `openNpc`, `objective`, `game`, `W`, `DLG`).
- Moving existing loop save fields; the `ek` storage prefix for Nazar.
- The server database schema; full UI i18n before stage L.
- Generated towns or main quests.

## 6. Risks and how to handle them

| Risk | Handling |
|---|---|
| TDZ and load-order breaks when splitting files (S4a) | duplicate-name and missing-file checks, golden snapshot, one split per commit |
| Grid conversion changes pathing | the golden snapshot compares `SOLID` exactly |
| Hook order changes behavior | explicit `order` values that copy today's nesting, plus `hooks_check` |
| Save-merge problems | additive namespaces and `g.v` migrations only |
| Respawn inflates XP or energy | flag it; review encounters pay less |
| Routing choice once road and dolmuş both exist | owner decision; default is fewest hops, then `cost` |
| Mistakes from moving the server source out of `dist/` | `build_standalone.py` copies it back; `npm start` doesn't change; `tests/standalone_accounts.py` covers it |
| Pack strings leaking into the engine | `engine_lint` ratchet plus the `_fixture` pack |
| AI content goes off-canon | validators, drop the whole batch, and limit AI to requests and moments |
| The road merge differs from my assumption | S0 records its touch points first |

## 7. Order and effort

| Stage | Content | Effort | After |
|---|---|---|---|
| S0 | Manifest, build checks, golden snapshot | 0.5 day | road merged |
| S1 | Hooks, dialog and action registries | 2 days | S0 |
| S2 | World registry (road first) | 3 days | S1 |
| S3 | Chapter registry | 2 days | S2 |
| S4a | `engine/` vs `games/nazar-tr/` file move and splits | 1.5 days | S3 |
| S4b | `--game` build, `game.json`, branding, storage prefix, server reads `game.json`, test harness | 1 day | S4a |
| S5a | Activity registry around existing loops, validator split | 1.5 days | S4 |
| S5b | Resource tables and respawn | 1 day | S5a |
| S5c | Goals | 1 day | S5a |
| S6a | Language contract | 1 day | S4; can run in parallel with S5 |
| S6b | Fixture pack and engine lint | 1 day | S6a, S5a |
| S7 | Scaffolds and docs | 1 day | S4 onward |
| G1 | Content registry, frequency spawns | 1.5 days | S5b |
| G2 | Template requests and quests | 1.5 days | G1 |
| G3 | AI generation, cache, budget | 2 days | G2 |
| G4 | Chunk routes | 3 days | G1, S2 |
| — | `pregen` tool | 0.5 day | G1–G3 |
| L | Full UI string extraction | 3–4 days | before a second pack |

**Totals:**
- Core extensibility (S0–S7): about 17.5 working days.
- Procedural content (G1–G3 + `pregen`): about 5.5 more.
- Routes (G4): about 3 more.
- Second-language readiness (L): about 3–4 more.

### Critical files for implementation
- /Users/elijahmurray/Development/ek-turkish-quest/build.py
- /Users/elijahmurray/Development/ek-turkish-quest/build_standalone.py
- /Users/elijahmurray/Development/ek-turkish-quest/game.js
- /Users/elijahmurray/Development/ek-turkish-quest/game3.js
- /Users/elijahmurray/Development/ek-turkish-quest/game5.js
- /Users/elijahmurray/Development/ek-turkish-quest/game4.js
- /Users/elijahmurray/Development/ek-turkish-quest/book.js
- /Users/elijahmurray/Development/ek-turkish-quest/loop.js
- /Users/elijahmurray/Development/ek-turkish-quest/story_engine.js
- /Users/elijahmurray/Development/ek-turkish-quest/story.js
- /Users/elijahmurray/Development/ek-turkish-quest/app.js
- /Users/elijahmurray/Development/ek-turkish-quest/dist/server/server.js
- /Users/elijahmurray/Development/ek-turkish-quest/dist/server/tts.js
- /Users/elijahmurray/Development/ek-turkish-quest/tests/shoot12.py
- /Users/elijahmurray/Development/ek-turkish-quest/tests/run_all.py