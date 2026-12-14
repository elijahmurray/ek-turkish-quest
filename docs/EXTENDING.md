# Extending: engine and game packs

The repo is **one engine** (`engine/`) and **game packs** (`games/<id>/`). A pack is a game: its world, people, story, language and branding. Nazar (`games/nazar-tr`, Turkish) is the only pack today and the default (`games/DEFAULT`). This guide covers how a pack is put together and built. More (adding an area, a chapter, an activity, a generator, a second language) comes with refactor stage S7; see `docs/REFACTOR_PLAN.md` for the plan and `docs/ARCHITECTURE.md` for every system.

## 1. What a pack is

```
games/<id>/
  game.json          the manifest (below)
  branding/          copy.js (BRAND, the opening letter), logo.js
  lang/core.js       the language engine (EK: morphology, curriculum, drills) — game.json lang.core
  world/             areas/<area>.js (defineArea), links.js (link), painters
  chapters/<ch>/     chapter.js (defineChapter), people.js, quests.js, story.js, pages.js …
  story/             cross-chapter story data
  activities/        the pack's own systems (Nazar: careers.js, cat.js, desk.js)
  public/            og.png, icon-192.png, icon-512.png, apple-touch-icon.png, manifest.webmanifest
  docs/              the pack's writing docs (Nazar: STORY_BIBLE.md …)
  tests/             the language tests, Playwright scenarios, golden/world.json, regression.json
```

Only `game.json` and the files its slots list are required; the folder names are Nazar's convention. A pack may hold code, not just data, but it reaches the engine only through the registries: `defineArea`, `link`, `defineChapter`, `dialog`, `action` / `actionPrefix`, `hooks.on`, `DECOR_PAINT` (see `docs/ARCHITECTURE.md` §4, §5, §10). **Never reassign an engine function**; the build fails on it. If the engine has no hook where you need one, add a hook point to the engine (`hooks.emit/first/filter`), name it for what happens there (not for your pack), and list it in `docs/ARCHITECTURE.md` §10 and `engine/tests/hooks_check.py`.

## 2. `game.json`

Nazar's, shortened:

```json
{
  "id": "nazar-tr", "version": "0.6.0", "engine": ">=1",
  "branding": {
    "name": "Nazar", "title": "Nazar · Türkçe konuşarak öğren",
    "description": "…", "shortDescription": "…", "shareTitle": "Nazar · Learn Turkish by talking",
    "ogAlt": "…", "search": "…", "themeColor": "#0b1222", "public": "public/",
    "copy": "branding/copy.js", "logo": "branding/logo.js"
  },
  "lang": {
    "target": "tr", "bcp47": "tr-TR", "nameEn": "Turkish", "nameSelf": "Türkçe", "support": "en",
    "core": "lang/core.js",
    "tts": { "voices": { "tr": "tr-TR-Chirp3-HD-Aoede", "en": "en-US-Chirp3-HD-Aoede" } }
  },
  "storage": "ek",
  "start": { "area": "village", "pos": [17, 7] },
  "chapters": ["village", "liman", "istanbul"],
  "areas": ["village", "nhouse", "road", "liman", "kadikoy"],
  "slots": {
    "pack.branding": ["branding/copy.js", "branding/logo.js"],
    "pack.people": ["chapters/village/people.js"],
    "pack.areas": ["world/areas/village.js", "…", "world/links.js"],
    "pack.quests": ["activities/careers.js", "chapters/village/quests.js"],
    "pack.words": ["activities/cat.js", "chapters/liman/quests.js"],
    "pack.content": ["chapters/istanbul/istanbul.js", "chapters/village/east.js"],
    "pack.activities": ["activities/desk.js", "world/nhouse_paint.js"],
    "pack.story": ["chapters/village/story.js", "…", "chapters/istanbul/chapter.js"],
    "pack.late": ["chapters/village/road.js"]
  },
  "server": { "model": "claude-haiku-5-5" },
  "tests": { "lang": "tests/lang_test.js", "regression": "tests/regression.json", "golden": "tests/golden/world.json" }
}
```

| Key | What reads it |
|---|---|
| `id` | Must match the folder. Output folder for a non-default pack (`out/<id>/`); the server's start log. |
| `branding` | The page's `<title>` (`title`) and `claude:search` meta (`search`), via `{{title}}` / `{{search}}` in `engine/ui/template.html`; the standalone page's share card, icons and PWA tags (`description`, `shortDescription`, `shareTitle`, `ogAlt`, `themeColor`, `name`); `PACK.branding` in the page (Nazar's `BRAND.name`). `public` is the folder copied to `dist/public`. |
| `lang.core` | The language engine inlined at `/*__CORE__*/` (it must define `EK`). |
| `lang.tts.voices` | The server's neural voices per language code (`EK_TTS_VOICE_<LANG>` overrides one). The first one is the default for `/api/tts`. |
| `storage` | The localStorage prefix: `<storage>.v1` (the save), `<storage>.gloss`, `<storage>.ai`. **Never change it for a shipped pack**: players' saves live under it. |
| `start` | `area` and `pos` for a new game (`PACK.start`), and the default area wherever the engine needs one. |
| `chapters`, `areas` | Informational today (the registries are the source of truth); in `PACK` for later stages. |
| `slots` | Which pack files load where (below). |
| `server.model` | The standalone server's default model (`EK_MODEL` overrides). |
| `tests` | `tests/run_all.py`: the language tests (`lang`, must print `bad 0`), the Playwright list (`regression`, `{ "playwright": ["shoot12.py", …] }`), the world snapshot's golden copy (`golden`). |

In the page, `PACK` holds `id`, `version`, `storage`, `start`, `branding`, `lang`, `chapters`, `areas`.

## 3. Slots and load order

`engine/manifest.json` lists the engine's files in load order. Where pack files go, it has a placeholder:

```json
"game": ["engine/core/hooks.js", { "slot": "pack.branding" }, { "slot": "pack.people" }, "engine/core/game.js", …]
```

The build replaces each `{ "slot": name }` with the files `game.json` lists for it, in that order (paths relative to the pack). Every slot in the manifest must be filled (an empty list is fine), and a pack can't fill a slot the engine doesn't have. The full order is in `docs/ARCHITECTURE.md` §2.

Everything shares one block scope, so order is about **when a line runs**: a `const` can't be read before its line (temporal dead zone), while `function` declarations are visible everywhere. Put a file in the earliest slot after everything it reads at load time. Rules of thumb from Nazar:

- **People** before the engine's `game.js` (it builds nothing from them, but later files read `NPC`).
- **Areas** after `world.js` (`defineArea` needs it); links after the areas.
- **Quests that `push` / `splice` into `QUESTS`** in the order they should appear (the quest list order is the story order).
- **Anything that `QMAP` must hold** before `engine/core/talk.js` (it builds `QMAP` from `QUESTS`; later quests add themselves to `QMAP`).
- **Story data** (`pack.story`) after `story_shapes.js` and before `story_engine.js`, which scans the data for `{tokens}` once when it loads (a table declared after it is silently skipped).

The build checks: every listed file exists; every `.js` under `engine/core`, `engine/activities`, `engine/ui`, `engine/runtime` and the pack (outside `tests/`) is listed; no top-level name is declared in two files (`dup_allow`); no top-level function is reassigned (`reassign_allow`, empty); the whole block passes `node --check`.

## 4. Building a pack

```bash
python3 build.py                       # the default pack ($EK_GAME, else games/DEFAULT) → index.html
python3 build.py --game <id>           # another pack → out/<id>/index.html
python3 build_standalone.py [--game <id>]   # → dist/ (default pack) or out/<id>/dist/
```

The standalone folder holds `index.html` (the page plus `engine/runtime/shim.js`, `tts-shim.js`, `account-shim.js`, `window.EK_STORAGE`, and the share meta), `game.json`, `server/` (a copy of `engine/server/`) and `public/` (the pack's). `node <folder>/server/server.js` serves it; the server reads `game.json` next to the page for its voices and model. On Railway, one service per pack: set `EK_GAME=<id>` there (the build then writes `dist/` for it) and give it its own `DATABASE_URL`.

## 5. Testing a pack

```bash
python3 tests/run_all.py --game <id>   # or --game all
```

Per pack: build, the language tests, the engine checks (`engine/tests/world_snapshot.py` against the pack's golden copy, `registry_check.py` running `storyCheck` / `worldCheck` / `chapterCheck` / `activityCheck`, `hooks_check.py`), then the pack's Playwright list. Scripts import `engine/tests/lib/harness.py` (`MOCK`, `make_page`, `PAGE`, `E`, `open_page`); `EK_GAME` tells it which pack's page to use. `hooks_check.py` pins Nazar's handler ids today; a second pack will need its own expectations (stage S6b adds a tiny `_fixture` pack for the engine's own tests).

## 6. What is not pack-neutral yet

S4 moved files and the clearly separate content; the engine still has Nazar in it. Known spots, for S5–S7 and Stage L:

- Turkish and Nazar copy in engine UI strings (tips, the bag, the title screen's buttons, the storybook's states, `IDIOMS`, `TEACH`, `CHATS`).
- Content tables still in engine files: the base `WORDS` list (the spots, grass and orbs are now each area's `resources`, S5b), `STORY` beats, `CHATS` / `MYCHATS`, the trials' `qDone('q3')` gate, `REST`, `BOSS` / `BOSS2`, `NPC_VOICE`, Ayşe's first talk and the bakery (`opening.js`), the football field's chalk in `paintStatic`.
- Ids the engine still names: `'desk'` (room object → `NPC.desk`), `n.cat` / `n.desk` flags in `openNpc`, the `cat` dialog kind in `tapWorld`, Nazar's names in `story_engine.js`'s token scan.
- `EK` (the language engine) is used directly by the engine; S6a puts a `LANG` contract in front of it.

## 7. Add an activity

An activity is a loop the player can do any day without the story: harvesting words, training, a daily request, Nazar's cat. Register it once with `defineActivity` (`engine/core/activities.js`, loaded right after `hooks.js`, so a pack file anywhere can call it). An engine loop goes in `engine/activities/<id>.js` (listed in `engine/manifest.json`); a pack's own loop in `games/<id>/activities/<id>.js` (in a slot).

```js
defineActivity({
  id: 'fishing', name: ['Balık tut', 'Fishing'], areas: ['cove'],          // '*' = everywhere; interiors count as their parent
  legacy: [],                                                               // old save fields it reads (docs only)
  onTile: (x, y) => false,               // a step: true = I took it (the `tile` hook, after the road's page)
  onInteract: (x, y, how) => false,      // a tap ('tap'), Space facing ('face') or next to ('near') a tile (the `poke` hook)
  draw: (ctx, cx, cy) => [],             // [{ y, draw }] world items, sorted with the people (the `drawSpots` filter)
  npcMenu: n => [],                      // HTML buttons in a person's menu (before the ride buttons)
  practice: n => [],                     // HTML buttons in a trainer's "Çalışalım" menu
  marker: (id, ob) => null,              // '★' / '…' over a person (the `npcMarker` hook)
  morningRow: () => [],                  // rows for the morning card: [kind, tr, en]; morningAt: 'top' | 'end'
  onDay: dkey => {},                     // the first HUD of a new local day
  bagTile: null,                         // a bag pocket (definePocket's shape)
  goals: [ /* defineGoal records, or () => [...] made once the world is built */ ],
  dialogs: { fish: [D => '<p>…</p>', { sbk: [['Fishing · a bite', () => ({ kind: 'fish' })]] }] },
  actions: { 'g-fish': (a, t, v) => {} },
  resources: area => [],                 // words it can hand out (activityCheck checks they exist)
});
```

- **State:** `actState(id)` is `g.act[id]` (created on first write); `actPeek(id)` reads it without creating it. Keep old save fields where they are.
- **Order:** activities run in registration order (engine files first in the manifest, then the pack's). Menu buttons and practice entries appear in that order.
- **Storybook:** every dialog kind's `sbk` states join the storybook (`` ` ``); add one per new screen.
- **Checks:** `activityCheck()` (in `registry_check.py`): areas exist and aren't interiors, fields are functions, dialogs and actions are registered, `sbk` states render a registered kind, resource words exist; then every goal and every area's resource table.

## 8. Add a resource table

Wild words live in the area file, `world/areas/<id>.js`:

```js
defineArea({ id: 'cove', …,
  resources: {
    spots: [{ k: 'rock', x: 4, y: 3, w: 'yengeç' }],               // rock | pot | bush | basket | barrel; searching costs 1 energy
    glows: [{ x: 9, y: 2, w: 'yakamoz', when: () => level() >= 3, hint: 'at night by the water' }],   // rare, never respawn
    orbs:  [{ x: 9, y: 2, w: 'yakamoz', hint: '…' }],              // the bag's "where it appears" hint
    grass: { rects: [[2, 6, 4, 2]], table: 'grass' },              // tall grass: also put 'h' in the grid
    tables: {
      grass: { respawn: 'step', entries: [{ w: 'kum' }, { w: 'dalga', wt: 3 }, { w: 'kelebek', season: 'spring' }, { w: 'martı', band: [1, 4] }] },
      spots: { respawn: 'daily' },                                 // entries optional: the area's spot and grass words
    },
    daily: { pool: [/* quest-shaped requests */], open: () => true, n: 2 },   // daily ★ requests (engine/activities/daily.js)
  } });
```

- The engine builds the old lists from these at load (`SPOTS`, `GRASS`, `GPOOL`, `ORBS`; `engine/activities/harvest.js`). Pack files may still push to them (Nazar's quest spots and starter words do); the roll reads the live lists.
- **The roll** (`rollWord`): the table's entries that pass `band` (talk level, `tier()` 0–4), `season` and `when()` → a word you haven't caught (weighted by `wt`) → otherwise a word you already have from this area, as a review encounter (`startWild(w, 'review')`), weighted toward restless (6) and due (3) words, each word once a day.
- **Respawn** is the player's choice (`S.settings.respawn`, Ayarlar › Oyun, default off). Off: a caught spot stays empty and the grass goes quiet once its words are caught (as before). On: a spot caught on an earlier day rolls a new word each day (`g.area[id].spot['x,y']`); a review there uses the spot up for the day; the grass brings back a review when nothing new is left.
- `world_snapshot.py` dumps `SPOTS` / `ORBS` / `GRASS` per map: moving a resource changes the golden copy only if its place or word changes.

## 9. Add a goal

Goals are things to aim for that don't need the story (`engine/core/goals.js`):

```js
defineGoal({ id: 'fishing:10', title: ['10 balık tut', 'Catch 10 fish'], progress: () => [actPeek('fishing').n || 0, 10],
  reward: { xp: 60, title: ['Balıkçı', 'Fisher'] }, open: () => qDone('c1') });
defineGoals(() => Object.keys(MAPS).map(m => ({ id: `x:${m}`, area: m, … })));   // made once the world is built
```

- Or put them in an activity's `goals` (they get `activity: id`).
- `reward`: `xp`, `title: [tr, en]` (the Günlük shows your latest title), `stamp: area` (Kelimelerim stamps that area's tab). Optional `npc` (the row walks you there), `area`, `open()` (hidden until true).
- A goal is done when `n ≥ N` (checked after every HUD draw and on a new heart): `g.goals[id] = { t }`, quietly. The player collects it in Günlük › Hedefler (a badge says one is ready): `g.goals[id].c`, the XP, the title. When the main thread is done, `objective()` falls back to the next goal (`o.goal`, "· Hedef: …" in its text) and the morning card shows it.
- Engine families: every area's word collection (half, then all: `area:<id>:half` / `area:<id>:all`), friendships (`friend:<npc>` at 3 hearts, `friends:<area>`), and the activities' milestones. A **friendship event** is a pack `STORY` beat with `when: () => hearts(id) >= 3` (Nazar: `chapters/village/friends.js`).
