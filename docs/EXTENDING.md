# Extending: engine, game packs and how to add things

The repo is **one engine** (`engine/`) and **game packs** (`games/<id>/`). A pack is a game: its world, people, story, language and branding. Nazar (`games/nazar-tr`, Turkish) is the only pack today and the default (`games/DEFAULT`). This is the one guide for adding to it: a new area, chapter, activity, goal or resource table, a new pack, and what each step must not break. `docs/ARCHITECTURE.md` explains every system in depth; `DESIGN.md` has the visual and UX rules every screen follows.

**Contents:** 1 Rules · 2 A pack's files · 3 `game.json` · 4 Slots and load order · 5 Build and test · 6 Add an area · 7 Add a chapter · 8 Add an activity · 9 Add a resource table · 10 Add a goal · 11 Hooks, dialogs and actions · 12 Save namespaces · 13 The checks · 14 The language seam (what's coupled today) · 15 Start a new game · 16 Worked example: the coast road · 17 Scaffolding tools

## 1. Rules: engine vs pack

- **The engine knows no pack.** Engine code (`engine/`) reads a pack only through `PACK` (from `game.json`) and the registries. New engine code must not name a pack's ids (people, quests, areas, chapters) or its story. Today's exceptions are listed in §14; don't add to them. (Stage S6b adds a lint that ratchets them down.)
- **A pack reaches the engine only through the registries:** `defineArea`, `link`, `defineChapter`, `defineActivity`, `defineGoal(s)`, `dialog`, `action` / `actionPrefix`, `hooks.on`, `DECOR_PAINT`, `migrations.add`, and the story tables (`QUESTS`, `PIECES`, `VLINES`, … §7). A pack may hold code (Nazar's cat, careers, desk, the road's goats), not just data.
- **Never reassign a function** (`fn = function…`, `const f0 = fn; fn = …`): the build fails on it. Extend through a hook (§11). If no hook fits, add a hook point to the engine (`hooks.emit/first/filter`), name it for what happens there (not for your pack), and list it in `docs/ARCHITECTURE.md` §10 and `engine/tests/hooks_check.py`.
- **Never redeclare a top-level name** in a later file: everything from `engine/ui/app.js` on shares one block scope (the build fails on duplicates). Patch data in place (`Object.assign(QMAP.q2, { … })`, `PIECES.x = …`) or add a hook.
- **Saves are forever.** Never rename a shipped quest, person or area id, never change `storage`, never move an old save field; new state goes in a namespace (§12) and old shapes change through a migration.
- **Every change keeps the checks green** (§13): `python3 build.py`, the language tests (`bad 0`), `tests/run_all.py`. A world change updates the golden snapshot on purpose (`world_snapshot.py --update`, after reading the diff).
- **UI copy:** Turkish (the target language) first, English second, smaller. One phone screen, no scrolling, a key path and a tap path, an `sfx(kind)` on every state change, results replace content (`DESIGN.md`). Check every new screen in the storybook (`` ` ``) at 390px and desktop width.

## 2. A pack's files

```
games/<id>/
  game.json          the manifest (§3)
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

Only `game.json` and the files its slots list are required; the folder names are Nazar's convention (and the scaffolds', §17). Every `.js` file in the pack outside `tests/` must be listed in a slot (the build fails otherwise).

## 3. `game.json`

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

| Key | Required | What reads it |
|---|---|---|
| `id` | yes | Must match the folder. Output folder for a non-default pack (`out/<id>/`); the server's start log. |
| `version`, `engine` | no | Informational (`PACK.version`); `engine` is the engine version the pack expects (not enforced yet). |
| `branding` | yes | The page's `<title>` (`title`) and `claude:search` meta (`search`), via `{{title}}` / `{{search}}` in `engine/ui/template.html`; the standalone page's share card, icons and PWA tags (`description`, `shortDescription`, `shareTitle`, `ogAlt`, `themeColor`, `name`; all required by `build_standalone.py`); `PACK.branding` in the page (Nazar's `BRAND.name`). `public` is the folder copied to `dist/public`. `copy` / `logo` are documentation (the files load through `pack.branding`). |
| `lang` | yes | `core`: the language engine inlined at the template's `__CORE__` marker (it must define `EK`, §14). `tts.voices`: the server's neural voices per language code (`EK_TTS_VOICE_<LANG>` overrides one; the first is the default for `/api/tts`). `target`, `bcp47`, `nameEn`, `nameSelf`, `support`: `PACK.lang` (read by little today, §14). |
| `storage` | yes | The localStorage prefix: `<storage>.v1` (the save), `<storage>.gloss`, `<storage>.ai`. **Never change it for a shipped pack.** |
| `start` | yes | `area` and `pos` for a new game (`PACK.start`), and the default area wherever the engine needs one (`WORLD_START`). |
| `chapters`, `areas` | no | Informational (the registries are the source of truth); in `PACK`. The scaffolds keep them up to date. |
| `slots` | yes | Which pack files load where (§4). Every slot in `engine/manifest.json` must be present (an empty list is fine). |
| `server.model` | no | The standalone server's default model (`EK_MODEL` overrides). |
| `tests` | no | `tests/run_all.py`: the language tests (`lang`, must print `bad 0`), the Playwright list (`regression`, `{ "playwright": ["shoot12.py", …] }`), the world snapshot's golden copy (`golden`, default `tests/golden/world.json`). |

In the page, `PACK` holds `id`, `version`, `storage`, `start`, `branding`, `lang`, `chapters`, `areas`.

## 4. Slots and load order

`engine/manifest.json` lists the engine's files in load order. Where pack files go, it has a placeholder:

```json
"game": ["engine/core/hooks.js", "engine/core/activities.js", "engine/core/saves.js", "engine/core/goals.js", { "slot": "pack.branding" }, { "slot": "pack.people" }, "engine/core/game.js", …]
```

The build replaces each `{ "slot": name }` with the files `game.json` lists for it, in that order (paths relative to the pack). A pack can't fill a slot the engine doesn't have. The full order with Nazar's files is in `docs/ARCHITECTURE.md` §2.

| Slot | Loads after | Loads before | Put here |
|---|---|---|---|
| `pack.branding` | `hooks.js`, `activities.js`, `saves.js`, `goals.js` | everything else | `BRAND`, `LETTER`, the logo (`NAZAR`) |
| `pack.people` | | `game.js` | the start area's `NPCS`, `NPC`, `QUESTS`, `ENC`, `AMB` (§14) |
| `pack.areas` | `game.js`, `world.js` | `chapters.js` | area files (`defineArea`), then `world/links.js` last |
| `pack.quests` | `chapters.js` | `words.js`, `talk.js` | quests pushed to `QUESTS` (so `talk.js` puts them in `QMAP`), people added to an area (`MAPS.x.NPCS.push`) |
| `pack.words` | `words.js` | `talk.js` | code that needs `WORDS` / `WDX` and still wants `QMAP` to pick up its quests |
| `pack.content` | `talk.js`, `friendship.js`, `beats.js` | onboarding … `train.js` | content that needs `QMAP`, `STORY`, energy (push to `QMAP` yourself) |
| `pack.activities` | `audio.js`, `train.js` | `icons.js`, `storybook.js` … the engine activities | pack activities, room painters |
| `pack.story` | `story_shapes.js` (and every engine activity) | `story_engine.js`, `book.js` | `PIECES`, `VLINES`, `ENCPOOL`, `NPCX`, `TRADE`, `QUEST_WHY`, `PAGES`, `AMB`, `STORY` beats; `chapter.js` files last |
| `pack.late` | `story_engine.js`, `book.js` | `bag.js`, `settings.js`, `gloss.js` | systems that hook the book or the story engine (Nazar's road) |
| `pack.freq` | everything (`engine/activities/freq.js` is the last engine file) | | the pack's frequency list: one `defineFreq({ source, nouns, other })` call (Nazar: `words/freq.js`, generated) |

Everything shares one block scope, so order is about **when a line runs**: a `const` can't be read before its line (temporal dead zone), while `function` declarations are visible everywhere. Put a file in the earliest slot after everything it reads at load time. Rules of thumb:

- **Quests that `push` / `splice` into `QUESTS`** go in the order they should appear (the quest list order is the story order). Anything `QMAP` must hold goes before `engine/core/talk.js` (its first line builds `QMAP` from `QUESTS`); later quests add themselves (`KQ.forEach(q => { QMAP[q.id] = q; })`).
- **Story data** goes after `story_shapes.js` and before `story_engine.js`, which scans the data for `{tokens}` and wires `ENCPOOL` and `AMB` pools once when it loads (a table declared after it is silently skipped).
- **New words** pushed to `WORDS` after `words.js` must also be put in `WDX` (`WDX[w.tr] = w`): `WDX` is built once.

The build checks: every listed file exists; every `.js` under `engine/core`, `engine/activities`, `engine/ui`, `engine/runtime` and the pack (outside `tests/`) is listed; no top-level name is declared in two files (`dup_allow`); no top-level function is reassigned (`reassign_allow`, empty); the whole block passes `node --check`. (The language core is not syntax-checked by the build: its tests are.)

## 5. Build and test

```bash
python3 build.py                       # the default pack ($EK_GAME, else games/DEFAULT) → index.html
python3 build.py --game <id>           # another pack → out/<id>/index.html
python3 build_standalone.py [--game <id>]   # → dist/ (default pack) or out/<id>/dist/
python3 tests/run_all.py [--game <id>|all]  # build, lang tests, the engine checks, the scaffold check, the pack's Playwright list
```

The standalone folder holds `index.html` (the page plus `engine/runtime/shim.js`, `tts-shim.js`, `account-shim.js`, `window.EK_STORAGE`, and the share meta), `game.json`, `server/` (a copy of `engine/server/`) and `public/` (the pack's). `node <folder>/server/server.js` serves it; the server reads `game.json` next to the page for its voices and model. On Railway, one service per pack: set `EK_GAME=<id>` there (the build then writes `dist/` for it) and give it its own `DATABASE_URL`.

Per pack, `run_all.py` runs: build, the language tests, the engine checks (§13), `tests/scaffold_check.py` (default pack only), then the pack's Playwright list. Scripts import `engine/tests/lib/harness.py` (`MOCK`, `MOCK12`, `make_page`, `PAGE`, `E`, `open_page`); `EK_GAME` tells it which pack's page to use. Write a new scenario as `games/<id>/tests/shootNN.py` (copy the header of an existing one) and list it in `tests/regression.json`.

## 6. Add an area

**Fast path:** `python3 tools/new_area.py cove --link road:n --w 24 --h 16 --name Koy --en 'the cove'` (§17) writes everything below as a valid skeleton and runs the checks. By hand:

1. **The file** `world/areas/<id>.js`, listed in `pack.areas` before `world/links.js` (and in `game.json` `areas`):

```js
defineArea({
  id: 'cove', name: 'Koy', sub: 'the cove', others: 'around the cove', spawn: [12, 8], song: 'road',
  desc: 'one line for the AI: what is here, what it looks and sounds like',
  grid: [ 'TTTTTTTTTTTT', 'TggggggggggT', …, 'TTTTTpTTTTTT' ],     // one string per row, all the same width
  legend: { '#': 'T' },                  // optional: grid letter → tile code
  npcs: [], buildings: [], decor: [], stops: [], doors: {},
  resources: { … },                      // §9
  solid: { extra: [[6, 13]], walk: [] }, // on top of the standard rule
  parent: undefined, bg: undefined, paint: undefined, seen: g => false,   // interiors, background, a painter, old saves
});
```

2. **Tile codes** (`docs/ARCHITECTURE.md` §4): `T` tree, `o` olive, `K` cliff rock, `w` water, `g` grass, `f` flowers, `h` tall grass, `p` path, `r` road, `q` stone, `s` sand, `d` dock, `G` football field, `v` vegetable garden, `t` tea table, `F` fountain; indoors `k` floor, `W` wall, `X` frame, `D` door. **Solid:** `T o w t F K X W`, plus buildings, bus stops (not their top row), decor (except `boat ferry bunting hen fence2` and anything with a `tier`), room objects (`obj`, unless `walk: 1`), `solid.extra`; `solid.walk` makes a cell walkable after all. Wild-word spots make their own cell solid.
3. **Buildings** `{ x, y, w, h, roof, wall, door, sign?, chimney?, flag?, old? }`: `door` is the door's column; the doorstep is `(door, y + h)` and must be reachable. What a door says when you open it: `doors: { 'x,y': [title, text, 'nap'?] }`, keyed by the building's top-left. A door that leads somewhere is a `door` link instead (below).
4. **Decor** `{ k, x, y, tier? }`: `bench boat bunting cart crates fence fence2 hen hive lamp parasol fishbox barrel …`; a pack paints its own kinds with `DECOR_PAINT[k] = (x, R, d, X, Y) => …`.
5. **People** `{ id, x, y, name, sub, where, look, role, stay? }` in `npcs` (or pushed into `MAPS.<id>.NPCS` from a chapter's `people.js`), and registered in `NPC` (`NPC[n.id] = n`). Each needs an `AMB` line (§7).
6. **Stops:** `{ kind: 'bus', x, y, w, h }` (drawn, looked at and solid from this) or `{ kind: 'ferry', decor: 'ferry' }` (needs a `ferry` decor), for ride / ferry links.
7. **Links** (`world/links.js`): `link({ id, kind: 'walk' | 'door' | 'ride' | 'ferry', from, to, at, spawn, hint, post, lock, blocked, note, by, fast, cost })`. A walk link's `at[area]` lists edge tiles on the map's edge; stepping on one (or pushing against it) walks you to `spawn[other]`. A door link's `at` is the doorstep `[x, y]` outside and a tile code (`'D'`) inside. A ride / ferry link has `npc: { area: id }`, `stop`, `lines` (`RIDE` keys), `menu`. `blocked(from)` returns a reason key while closed (walks: `note(key)` → `[tr, en]`; rides: `BLOCK[key]`).
8. **The edges and wayposts rule:** **no invisible walls.** Every edge tile you can walk to must be an exit (a walk link's `at`); everywhere else the edge is a visible barrier: a tree line, olives, cliff rocks (`K`), water or a fence. `worldCheck` fails on an open edge that leads nowhere. Every exit gets a waypost: `post: { area: { at: [x, y], dir?: ±1, tr, en, dx?, dy?, below? } }` (with `dir`, a painted signpost: put its tile in `solid.extra`; without, just the plate), and while closed from that side `lock: { area: [tr, en] }` (the plate says why, a gate stands across the path).
9. **A chapter:** every top-level area belongs to one chapter (`defineChapter` `areas`), or `chapterCheck` fails. `new_area.py` adds it to the linked area's chapter; `new_chapter.py --hub` moves it into a new one.
10. **Check it:** `python3 tools/map_dump.py <id>` prints the built grid and any `solid` overrides; `python3 tools/edge_shots.py <id>` screenshots every corner, edge and exit at phone and desktop width; `python3 engine/tests/world_snapshot.py --update` after reading the diff.

## 7. Add a chapter

**Fast path:** `python3 tools/new_chapter.py cove --n 4 --hub cove --prefix c` (§17): people, one quest using every field, the story tables, a page and the chapter with TODO cards. By hand, a chapter is:

- **`chapter.js`** (last in `pack.story`): `defineChapter({ id, n, name, sub, lockedLabel, unlock, areas, hub, quests: { prefix, finale, finaleBy? }, greeter, morning, trainer: { npc, place }, restLine?, stonegate?, friendGate?, doneText, cards: { arrive?, end? }, map, book, local? })`. Every field is in the header of `engine/core/chapters.js` and `docs/ARCHITECTURE.md` §5. A finale's reward leads to the `end` card (`finaleBy: 'story'` when a story beat opens it: `chapterEndLater(id)`); `arrive` shows once when you first arrive by ride or walk. Both are storybook states.
- **People** (`pack.quests` if they join an existing area: `X_NPCS.forEach(n => { NPC[n.id] = n; MAPS.hub.NPCS.push(n); })`).
- **Quests** pushed to `QUESTS` in story order, ids starting with the chapter's `prefix`:

```js
{ id: 'c1', map: 'cove', npc: 'cove_host', giver: 'cove_guest', after: ['l6'], lv: 1, xp: 100, title: 'Merhaba',
  give: [tr, en], accept: [tr, en],                 // the giver hands it to you (questState 'give')
  goal: 'what the player sees', success: 'what the AI checks',
  open: [tr, en], opts: [[tr, en, 1], [tr, en, 0], [tr, en, 0]], win: [tr, en], nudge: [tr, en],
  learn: [[tr, en], …], words: ['…'],              // phrases on the reward card; WORDS caught on the win
  side: 1,                                          // optional: not on the main thread
  stage: 3, steps: [{ ok: ['merhaba'], chips: [[tr, en], …], no: { word: [tr, en] }, miss: [tr, en], then: [tr, en] }, …],
  react, boss, rune, stones, sgate, career, tier }  // optional: quick-reaction quest, boss battle, stone gates …
```

- **Story data** (`pack.story`, shapes and rules in `engine/core/story_shapes.js`, checked by `storyCheck`): `QUEST_WHY[qid] = { need, why, change }`; `PIECES[qid] = [{ tr, en, by: [npc], hook: { npc: [tr, en] } }]` (the lines you'll say, taught by others, never by the quest's npc); `VLINES[npc] = { meet, bye, gate, point, help }`; `ENCPOOL[npc]` (≥4 quick reactions: `{ sit, line, opts: [right, wrong, wrong], gloss, tip }`); `NPCX[npc] = { reg: 'sen' | 'siz' | 'siz→sen', knows }`; `TRADE[npc] = [{ tr, en, hook }]`; `AMB[npc] = [tr, en]` (what they say when you walk up; **required** for anyone with a menu); optional `REST`, `MYCHATS`, `ENCW`, `NPC_VOICE`, `IDIOMS`, `STORY` beats (`when: () => …`).
- **The book** (`pages.js`): `PAGES[qid] = { by, title, lines, found? }`; plus `MOMENTS`, `GATE_VOUCH`, `EPILOGUE.lines` (`story/book.js` in Nazar).
- **`game.json`**: the files in their slots, the id in `chapters`.

Tokens in lines: `{ad}` `{ad-bh}` `{nereden}` `{memleket}` `{abi}` `{oğlum}` `{mesleğim}` `{bro}`, and `{kim}` `{nerede}` in `VLINES.point` (the Turkish resolvers are engine code today, §14).

## 8. Add an activity

**Fast path:** `python3 tools/new_activity.py fishing --npc ismail --areas road` (§17). An activity is a loop the player can do any day without the story: harvesting words, training, a daily request, Nazar's cat. Register it once with `defineActivity` (`engine/core/activities.js`, loaded right after `hooks.js`, so a pack file anywhere can call it). An engine loop goes in `engine/activities/<id>.js` (listed in `engine/manifest.json`); a pack's own loop in `games/<id>/activities/<id>.js` (slot `pack.activities`).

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

## 9. Add a resource table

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

- Words must exist (`WORDS`, with `WDX` updated: `Wd(tr, en, plural, rarity, class, opts)` in `engine/core/words.js`); `activityCheck` fails otherwise.
- The engine builds the old lists from these at load (`SPOTS`, `GRASS`, `GPOOL`, `ORBS`; `engine/activities/harvest.js`). Pack files may still push to them (Nazar's quest spots and starter words do); the roll reads the live lists.
- **The roll** (`rollWord`): the table's entries that pass `band` (talk level, `tier()` 0–4), `season` and `when()` → a word you haven't caught (weighted by `wt`) → otherwise a word you already have from this area, as a review encounter (`startWild(w, 'review')`), weighted toward restless (6) and due (3) words, each word once a day.
- **Respawn** is the player's choice (`S.settings.respawn`, Ayarlar › Oyun, default off). Off: a caught spot stays empty and the grass stops bringing the area's own words once they are caught (it still brings new everyday words, below). On: a spot caught on an earlier day rolls a new word each day (`g.area[id].spot['x,y']`); a review there uses the spot up for the day; the grass brings back a review when nothing new is left.
- **Culture words** (Nazar: `games/nazar-tr/words/culture.js`, first in `pack.words`): hand-picked words too rare for the frequency list (food, drinks, places, customs). Define them before anything reads `WDX` (the list skips a word that is already there), then place each one in the story: a quest's `words`, a person's `role`, or an area's grass table. A word with no place files under the start area. They carry `bonus: 1`: a bonus word spawns and can be caught like any other, but `areaCount` (and so the area goals) leaves it out; the bag shows it as "+n bonus" next to the area's count (`bonusCount`) and tags its card BONUS.
- **Everyday words** (`engine/activities/freq.js`): a pack's frequency list adds endless new nouns to the tall grass. Once the player's first words are in, about one grass meeting in three is an everyday word while the area's own words last, and every meeting after that. The roll unlocks words by rank as the player grows (`FREQ_OPEN` + `FREQ_STEP` per word they have + `FREQ_TIER` per talk level), and weights toward common words, toward the area's `topics` (`defineArea({ topics: ['food', 'home', …] })`, from the list's topic names), and strongly toward nouns the open quest uses (its `words` and any noun in its Turkish lines). Generated words carry `gen: 1`; they stay out of `areaCount` and the area goals, and the bag lists only the ones you caught (filed under the area where you caught them, `g.words[tr].m`). Hand-made words always win: the list loads last and skips any word the pack already has.
  Nazar's list: `games/nazar-tr/words/freq_gloss.txt` (reviewed base words with glosses, plurals, softening / vowel-drop flags and topics) → `python3 tools/freq_build.py tr_50k.txt` ranks them by the Hermit Dave FrequencyWords Turkish list (all inflected forms counted under their base word) and writes `words/freq.js` (top 2,000). `tools/freq_candidates.py` prints grouped base-word candidates from the raw list for review. The list is CC-BY-SA 4.0 (`words/CREDITS.md`); credit a list's source in `game.json` `branding.credits` (shown under Ayarlar › Kayıt › Emeği geçenler). Only nouns spawn for now; verbs and adjectives are kept in `FREQ.other` for when they have their own training.
- An area with 4 or more words gets the collection goals (`area:<id>:half` / `area:<id>:all`) automatically.
- `world_snapshot.py` dumps `SPOTS` / `ORBS` / `GRASS` per map: moving a resource changes the golden copy only if its place or word changes.

## 9b. Verbs, adjectives and requests (rica)

Verbs and adjectives are their own collection (`engine/activities/verbs.js`; the design: `docs/VERBS_ADJECTIVES_DESIGN.md`, Option B). They are never met alone: every line is a sentence built by the language engine (`E.frame`, `E.vform`, `E.ncase` in the pack's `lang/core.js`), its object is a noun the player owns, and the forms open with the Ek stones (`E.VFORMS[form].rule`).

```js
defineVerbs({                                   // pack.freq, after the everyday words (Nazar: words/verbs.js)
  verbs: [['al', 'buy|buying|bought', 'acc', 'ekmek süt ayran …', 'food,clothes', { soft?, yi?, stat?, prep? }]],
  adjs:  [['sıcak', 'hot', 'soğuk', 'cold', 'topics', 'çay kahve su …']],      // one row per opposite pair
  topics: { ayran: 'food', … },                 // topics for hand-made nouns the everyday list doesn't have
});
defineRica({ id, npc, v, at?, place?, objs, once? | daily?, open?, lead?, thanks?, doAsk?, doForm?, doDone?, done? });   // Nazar: activities/rica.js
defineRica({ id, npc, adjs: ['taze', 'bayat'], objs, daily: 1, lead?, replies?: { taze: [tr, en], … } });               // "Taze ekmek mi, bayat ekmek mi?"
```

- The case is what the object takes: `acc` (Ekmek alırım / Ekmeği aldım: the accusative only with its stone), `dat` / `abl` / `loc` (a place; these verbs need the cases stone). `objs` are nouns that obviously fit; nouns with one of `topics` fit too (the everyday list's topics; hand-made words borrow them).
- Forms (`E.VFORMS`): `imp`, `aor1` (the promise "alırım", always open), `aor2q` (the ask), `iyor1`, `iyor2q`, `di1`, `di2q`, `acak1`, `abilq`. Add one there, with its stone in `rule` and `say: 1` if the player produces it.
- Cards: `v:<root>` and `a:<adjective>` (`vUnit`): a sentence with one of your nouns, the same all day. Save: `g.verbs`, `g.adjs` (`{ t, src, n }`), `g.rica` (the errand in progress), `g.act.verbs` (`used` forms, `once`, `day`, `n`).
- A request: the person asks (heard; the first time the verb is caught), you build the answer from tiles (or type it), the `at` person asks `doAsk` and you build the "do" line (`doForm`: `abilq` in a shop, `iyor1` for a task), then the report back at the person: the first time for each verb, then about one time in three. Without `at` it ends at your answer. A daily request counts toward the daily-request goal; one per person per day. The story always comes first: a person with a quest to give or open doesn't offer one.
- An adjective request (`adjs`, an opposite pair) asks "*A noun mı, b noun mı?*"; you choose one and build "*A noun, lütfen.*" (the adjective first, either is right). The first time, that adjective is caught (`a:` card) and shows on the noun's word card. Kelimelerim › Fiiller (the bag's third chip, once you own one) lists verbs and adjectives; a verb's card shows the forms row, lit by your stones.
- `def: 1` on a request: it asks about a specific thing ("*Pencereyi açar mısın?*"); the answer is "*Tabii, açarım.*" until the accusative stone, then "*Tabii, pencereyi açarım.*".
- `defineQuestVerbs({ q2: ['al'], q5: ['ara', 'bul'], … })`: the verbs a story quest gives when you win it (a toast; saves from before catch up on the next day). The object is the quest's own word when it fits.
- Cümle kur (dialog `kur`, the trainers' practice button once you own a verb): one sentence per verb you own (or the ids you pass), heard, then built from tiles; it records the `v:` card.
- `verbCheck()` (shoot58) checks every object exists, enough nouns fit, and every form builds; `activityCheck` checks the nouns too (the `verbs` activity's `resources`).

## 10. Add a goal

Goals are things to aim for that don't need the story (`engine/core/goals.js`):

```js
defineGoal({ id: 'fishing:10', title: ['10 balık tut', 'Catch 10 fish'], progress: () => [actPeek('fishing').n || 0, 10],
  reward: { xp: 60, title: ['Balıkçı', 'Fisher'] }, open: () => qDone('c1') });
defineGoals(() => Object.keys(MAPS).map(m => ({ id: `x:${m}`, area: m, … })));   // made once the world is built
```

- Or put them in an activity's `goals` (they get `activity: id`).
- `reward`: `xp`, `title: [tr, en]` (the Günlük shows your latest title), `stamp: area` (Kelimelerim stamps that area's tab). Optional `npc` (the row walks you there), `area`, `open()` (hidden until true).
- A goal is done when `n ≥ N` (checked after every HUD draw and on a new heart): `g.goals[id] = { t }`, quietly. The player collects it in Günlük › Hedefler (a badge says one is ready): `g.goals[id].c`, the XP, the title. When the main thread is done, `objective()` falls back to the next goal (`o.goal`, "· Hedef: …" in its text) and the morning card shows it.
- Engine families: every area's word collection (half, then all), friendships (`friend:<npc>` at 3 hearts, `friends:<area>`), and the activities' milestones. A **friendship event** is a pack `STORY` beat with `when: () => hearts(id) >= 3` (Nazar: `chapters/village/friends.js`).
- Goal ids are save keys: never rename a shipped one.

## 11. Hooks, dialogs and actions

The full reference (every hook point, its kind, where it's called and who handles it today) is **`docs/ARCHITECTURE.md` §10**; `engine/tests/hooks_check.py` pins it. In short:

- **Hooks** (`engine/core/hooks.js`): `hooks.on(name, fn, { order, id })`; the engine calls `hooks.emit` (all run), `hooks.first` (the first non-empty answer wins) or `hooks.filter` (a value threads through). Lower `order` runs first. Give every handler an `id` (`'<pack-or-system>:<what>'`); `hooks.list()` shows them.
- **Dialog kinds:** `dialog(kind, D => html, { sbk: [[name, () => DLG, run?]] })`. Open one with `DLG = { kind, … }; dlgRender();`, close with `closeDlg()`. A kind registers once (`{ replace: true }` takes one over on purpose). Every kind should have at least one storybook state.
- **Actions:** every button is `data-act="g-…"` (plus `data-v`). `action(name, (a, t, v) => …)` or `actionPrefix(prefix, fn)`; return `false` to pass it on. A later registration of the same name runs first. Keys: dialog buttons are reachable with arrows / Enter (`navKey`), 1–9 picks options; world keys are in `keys.js`.
- **Painting:** `DECOR_PAINT[k]` for a decor kind; the `paint` hook for anything else on the static layer; `drawSpots` for animated world items; an area's `paint` for an interior.
- **Registries a pack fills:** `MAPS` (`defineArea`), `LINKS` (`link`), `CHAPTERS` (`defineChapter`), `ACTIVITIES` (`defineActivity`), `GOALS` (`defineGoal(s)`), `DIALOGS`, `ACTIONS`, `migrations`, and the story tables (§7).

## 12. Save namespaces

The save is `game()` (`S.settings.game`), written with `persistGame()`; the format is `docs/ARCHITECTURE.md` §3.

- **Additive namespaces only:** `g.act[activity]` (an activity's own state: `actState(id)`), `g.area[area]` (per-area resource state: today's spot rolls, reviews), `g.goals[id]` (`{ t, c? }`), `g.visited[area]`, `g.arrived[chapter]`; reserved for later stages: `g.gen` (generated content), `g.routes`. A pack's own systems keep a namespace of their own (Nazar's cat predates this and keeps `g.cat`, `g.catT`, `g.catDay`; listed as `legacy`).
- **Never move or rename** `q`, `xp`, `words`, or any shipped field: the cloud merge rule reads `q` and `xp`, and old saves must keep loading.
- **Versions:** `g.v` is the save version. Change a shape with a numbered migration (`engine/core/saves.js`):

```js
migrations.add(2, g => { g.act = g.act || {}; if (g.fish) { g.act.fishing = { n: g.fish }; delete g.fish; } });
```

  Migrations run in order from `migrateSave` (on load and after a cloud merge); a new game starts at the latest version. Make them idempotent and tolerant of missing fields. Test with an old save (see `games/nazar-tr/tests/shoot51.py`).

## 13. The checks

| Check | Command | What it proves |
|---|---|---|
| Build | `python3 build.py [--game id]` | files listed and present, no duplicate names, no reassigned functions, `node --check` |
| Language tests | `node games/<id>/tests/lang_test.js` | the language engine (`bad 0`) |
| `storyCheck` | `engine/tests/registry_check.py` | story tables: tokens, pieces (by + hook, not the quest's npc), voice lines, ≥4 reactions, NPCX, quest lines |
| `worldCheck` | 〃 | grids are rectangles; spawns, link spawns and edge tiles walkable; people, spots and doors reachable; **no open edge that leads nowhere**; doors under buildings; stops; every area reachable from the start; quests' maps exist |
| `chapterCheck` | 〃 | areas exist and belong to one chapter; greeters and trainers are people with lines; finales are the chapter's quests with an end card; quest ids match the prefix; cards have text |
| `activityCheck` | 〃 | activities' areas, fields, dialogs, actions, storybook states, resource words; goals; every area's resource table |
| World snapshot | `engine/tests/world_snapshot.py [--update]` | every map's terrain, solidity, buildings, decor, people, spots vs the golden copy |
| Hooks | `engine/tests/hooks_check.py` | the registered hooks, dialog kinds and actions match the pinned list; every hook point is reached (pins Nazar's ids today) |
| Scaffolds | `tests/scaffold_check.py` | every `tools/new_*.py` produces a pack that builds and passes `registry_check` (in a temp copy) |
| Regressions | `tests/run_all.py` | all of the above plus the pack's Playwright scenarios (`ERRORS []`) |

Run a check on another pack with `EK_GAME=<id>`. In the browser, the same checks are functions: `storyCheck()`, `worldCheck()`, `chapterCheck()`, `activityCheck()`.

## 14. The language seam (what's coupled today)

The engine still has Nazar and Turkish in it. Stage S6a puts a `LANG` contract in front of the language engine, S6b adds a `_fixture` pack and a lint, Stage L extracts the UI strings (`docs/REFACTOR_PLAN.md`). Until then:

**The language engine contract** (`lang.core`, which must define `EK`; the engine reads it as `E`): text helpers `lc`, `norm`, `loose` (answer matching everywhere), `check(answer, accepted)`; words `ROOTS`, `NOUNS`, `VERBS`, `typedRoot`, `findRoot`; building `build(root, keys)`, `options`, `apply`, `newState`, `SUF`, `PERS`, `POSS`, `CASES`, `GROUPS`, `CAUS`, `formAlts`, `causAlts`; rules `RULES`, `RULE`, `GLUE`; drills `ITEMS`, `POOL`, `UNITS`, `UPOOL`, `SOUNDS`, `FEATURED`, `answersFor`. `tools/new_game.py` writes a documented stub with trivial versions of each.

**Names the engine reads from a pack** (Nazar defines them in its content files; a new pack must define them, `new_game.py` writes neutral stand-ins in `engine_names.js`): `NPCS`, `NPC`, `QUESTS`, `ENC`, `AMB` (`game.js` and most systems), `BRAND`, `LETTER`, `NAZAR` (the logo), `RIDE` (`world.js`), `ENCW` (`reactions.js`, `bag.js`), `CAREERS`, `careerLook`, `myLook`, `myId` (the player's look: `game.js`, `battle.js`), `Q7` (the boss quest), `dtier`, `DISTRICTS`, `dlgIMap` (the district picker), `trialList` (`words.js`), `mapExit` (`game.js`, `world.js`: the `tile:exit` hook point, in `world/nhouse_paint.js`), `roomObjAt` (`game.js`, `keys.js`). `story_engine.js` also scans `BOSS2`, `DAILY`, `K3CARD`, `K3AMB`, `LIM_CARDS`, `LIM_AMB`, `LIM_NUDGE_OPEN`, `CATSAY`, `CAT_LINES`, `LNPCS`, `KNPCS`, `VNPCS`, `CAREER_Q4` when they exist.

**Ids the engine names:** the start area must be called `village` and the first quest `q1` (`opening.js` reads `MAPS.village`, `GPOOL.village`; `battle.js`'s `applyIdentity` rewrites `QMAP.q1`'s lines with the player's name); `'desk'` (room object → `NPC.desk`), `n.cat` / `n.desk` in `openNpc`, `NPC.ayse` / `NPC.mehmet` / `NPC.muhtar` in the opening, the boss and the storybook; the trials' `qDone('q3')` gate.

**Turkish and Nazar copy in engine files:** UI strings almost everywhere (menus, tips, the bag, Ayarlar, the title screen's buttons, the storybook's states); content tables `WORDS` (base list), `STORY` beats, `CHATS` / `MYCHATS`, `REST`, `IDIOMS`, `TEACH`, `BLOCK`, `BOSS` / `BOSS2`, `NPC_VOICE`, `TRIALS` / `RUNES` (Turkish grammar stones), Ayşe's first talk and the bakery (`opening.js`), the football field's chalk in `paintStatic`; the token resolvers (`{abi}`, `{oğlum}`, `fromAbl`, `dat`, `trGen`); `app.js`'s prompts and starter phrases ("I'm learning Turkish"), and `say()`'s `tr-TR` / `en-US`. The server takes its voices from `game.json`.

## 15. Start a new game

```bash
python3 tools/new_game.py pueblo-es --lang es --name Pueblo
```

writes `games/pueblo-es/` (a `game.json` with branding placeholders, a stub language engine, `engine_names.js`, one 20×14 area inside a tree line, one chapter with two people and quest `q1`, `public/manifest.webmanifest`, `tests/lang_test.js`, `tests/regression.json`), builds it to `out/pueblo-es/index.html`, runs `registry_check`, writes its world snapshot and lists the engine-side Turkish / Nazar copy that still shows (§14). Then:

1. Branding (every TODO in `game.json`, `branding/`, icons and `og.png` in `public/`), and a `storage` prefix of its own.
2. The language: replace `lang/core.js` with a real engine for the contract (§14) and grow `tests/lang_test.js`.
3. The world and story: `tools/new_area.py <id> --game pueblo-es --link village:e`, `tools/new_chapter.py <id> --game pueblo-es --hub <id> …`, then write.
4. Replace each stand-in in `engine_names.js` when the pack has the real thing.
5. `python3 tests/run_all.py --game pueblo-es` (`hooks_check` pins Nazar's handler ids today and fails on another pack: expected until S6b). Ship it as its own Railway service (`EK_GAME=pueblo-es`, its own `DATABASE_URL`).

What a new pack can't do yet: change the opening scene, the boss, the grammar stones or the UI language (§14). A playable second language needs S6 and Stage L.

## 16. Worked example: how the coast road was added

The coast road (Sahil yolu) between Çamlıköy and Limanlı was the first area added after the world registry existed (it began before it, in one commit, then moved into the registries in S2–S5). Today it is:

1. **The area** — `world/areas/road.js`: `defineArea({ id: 'road', … })`, a 48×28 grid (pines and olives on the hills, a winding path `p`, sand, cliff rocks `K`, the sea), its people `RNPCS` (Şükriye, Davut, Lena, İsmail, Elif) in `npcs`, `solid.extra` for the landmarks painted later (the plane tree, the tea stand, the çeşme, the goats, the two signposts), and `resources` (three spots, a glow and two orbs, four tall-grass rects with a `grass` table of five road words, `spots: { respawn: 'daily' }`). Listed in `pack.areas`. *(Today: `tools/new_area.py road --link village:e --w 48 --h 28` would give the skeleton.)*
2. **Two walk links** — `world/links.js`: `road-w` (the village lane's east end 35,7 ↔ the road's west edge 0,7/0,8; closed until q1 with `blocked` → `'tooEarly'`, `note: k => ROAD_TXT[k]`, `lock: { village: … }`) and `road-e` (the road's east edge ↔ Limanlı's lane 0,7; closed until q8). Each end has a waypost (`post`), the village one under its signpost (`below: 1`), and `fast: true` so the walk is fast travel once both ends are visited. The village lane's end (35,7) is the only open tile on that edge; everything else on the road's edges is trees, cliffs or sea, so `worldCheck` passes (the "edges & wayposts" pass after S2 added the barriers and signposts).
3. **The chapter** — the road is a transit area of the village chapter: `areas: ['village', 'nhouse', 'road']`, plus `local.road` in `chapters/village/chapter.js` (Şükriye greets you there in the morning, the default AI-rest line, its own book section "Sahil yolu" and its own Harita row).
4. **The content** — `chapters/village/road_story.js` (`pack.story`): `RNPCS.forEach(n => { NPC[n.id] = n; })`; three side quests `rq1`–`rq3` (`map: 'road'`, pushed to `QUESTS` and `QMAP`; the chapter's prefix list became `['q', 'rq']`); `QUEST_WHY`, `PIECES` (taught by the other road people), `PAGES.rq1` ("Okul yolu"), `EPILOGUE.lines`, `NPCX`, `VLINES`, `ENCPOOL`, `ENCW`, `AMB`, `REST`, `IDIOMS`, `MYCHATS`, `NPC_VOICE`, and `ROAD_TXT` (the notes and lines the links read).
5. **The road's own code** — `chapters/village/road.js` (`pack.late`): its words (`WORDS.push(…)` + `WDX`), `dolmusOk()` (the dolmuş link's `'walk'` reason until you've walked it once), and hooks: `travel:arrive` (`road:walked` sets `g.walked`), `teach` (`road:pieces`), `tile` (`road:page`, the hidden page on the hill), `look` (look tags), `paint` (the landmarks), `drawSpots` (the goats, the exit arrow). Its music is `SONGS.road`.
6. **Saves** — `g.walked`, `g.walkOld`, `g.rsec` (before namespaces existed; new work would use `g.act` / `g.area`), and `seen: g => !!(g.walked || g.rsec)` seeds fast travel for old saves.
7. **Tests** — `games/nazar-tr/tests/shoot44.py` (walk village → road → Limanlı and back by keys, the dolmuş as fast travel, the road's people, the secrets, an old save), the golden snapshot updated once, `edge_shots.py road` for the edges.

## 17. Scaffolding tools

Each tool refuses to overwrite anything (it stops before writing if a file it would create exists, or an edit doesn't match), takes `--dry-run` (prints every file it would write and every file it would edit, writes nothing in the pack; `new_area` / `new_chapter` still build the page to read the world), lists what it makes in `game.json`, then builds the pack and runs `engine/tests/registry_check.py` (skip with `--no-check`) and prints the next steps. `--game <id>` picks the pack (default: `$EK_GAME`, else `games/DEFAULT`). Reading the built world needs Playwright (as the tests do). Shared code: `tools/scaffold_lib.py`; tested by `tests/scaffold_check.py`.

| Tool | Writes | Edits |
|---|---|---|
| `tools/new_area.py <id> --link <area>:<edge> [--w 24 --h 16 --name --en --chapter --border T\|o\|K]` | `world/areas/<id>.js`: a grass field inside a tree line (or olives, cliff rocks), one exit facing `<area>` with a path to the middle and a painted signpost, empty `npcs` / `buildings` / `decor` / `stops`, a `resources` skeleton | opens one border tile on `<area>`'s `<edge>` (the reachable one nearest the middle), appends a walk link with wayposts to `world/links.js`, `game.json` (`pack.areas`, `areas`), the linked area's chapter's `areas` (`--chapter none` to skip) |
| `tools/new_chapter.py <id> --n N --hub <area> --prefix c [--name --sub --after]` | `chapters/<id>/`: `people.js` (a host and a guest on open ground near the spawn), `quests.js` (one quest using every field, `stage` + `steps`), `story.js` (`QUEST_WHY`, `PIECES` with `by` + `hook`, `VLINES`, `ENCPOOL` ×4, `NPCX`, `TRADE`, `AMB`), `pages.js` (a `PAGES` entry), `chapter.js` (TODO arrive and end cards) | `game.json` (`pack.quests`, `pack.story`, `chapters`); moves the hub out of the chapter that held it |
| `tools/new_activity.py <id> [--npc --areas --name --en]` | `activities/<id>.js`: `defineActivity` with a menu button, one dialog kind + a storybook state, two actions (a counter in `g.act[id]`, a toast, a sound), one goal | `game.json` (`pack.activities`) |
| `tools/new_game.py <id> --lang xx [--name]` | `games/<id>/` (§15) and `out/<id>/index.html` | — |
| `tools/map_dump.py [area …]` | prints built grids and `solid` overrides | — |
| `tools/edge_shots.py [area …]` | screenshots of every edge and exit to `shots/edges/` | — |
| `tools/where.py <line> [page]` | maps a built page's line to `file:line` | — |

After a scaffold: write every `TODO` (the cards show in the game and the storybook), update the golden snapshot if the world changed (`world_snapshot.py --update`), and add a Playwright scenario for anything a player can do.
