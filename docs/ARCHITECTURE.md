# Ek / Nazar — architecture

This explains how the game is put together, so you can find things and change them safely. For visual rules see `DESIGN.md`; for problems and tech debt see `docs/AUDIT.md`.

## 1. The big picture

- **One engine, game packs.** The repo holds one shared engine (`engine/`) and game packs (`games/<id>/`); Nazar is `games/nazar-tr` (the default pack, named in `games/DEFAULT`). A pack is a folder with a `game.json` (its manifest: branding, language, storage prefix, start, chapters, areas, which files fill which engine slot, the server's model, its tests) plus its content and code. How to make one: `docs/EXTENDING.md`.
- **One HTML file per pack.** `build.py --game <id>` (library: `engine/build/ekbuild.py`) inlines everything into `engine/ui/template.html`, which also holds all CSS: the pack's language engine (`game.json` `lang.core`; Nazar: `lang/core.js`, the Turkish morphology) at `/*__CORE__*/`, and `engine/ui/app.js` at `/*__APP__*/`, whose `/*__GAME__*/` marker becomes the game files. The order is `engine/manifest.json`: engine files with `{ "slot": "pack.x" }` placeholders, which the build fills from `game.json` `slots`. Everything from `app.js` on shares one block scope, so the order matters (a `const` is in its temporal dead zone until its line runs). Each file gets a `/* @@file path */` banner (`tools/where.py <line>` maps a page line back to file:line). `const PACK = {…}` (the pack's id, storage, start, branding, lang) is the first statement of the app script. No dependencies, no bundler, no framework.
- **Where pages go.** The default pack: `index.html` (artifact) and `dist/` (standalone) at the root, so the artifact workflow, GitHub Pages and Railway don't change. Any other pack: `out/<id>/index.html` and `out/<id>/dist/` (gitignored).
- **Two runtimes.**
  - **claude.ai artifact:** `window.claude.use(name)` gives the capabilities `sample` (ask Claude), `tts`, `dictation`, `db` (per-user cloud docs) and `user`.
  - **Standalone:** `engine/runtime/shim.js` provides the same `window.claude.use` surface. AI calls go straight to the Anthropic API with the player's own key (stored in localStorage `<storage>.ai`, `ek.ai` for Nazar) or to a proxy (`dist/server/server.js`, copied from `engine/server/`). Saves stay in localStorage. TTS uses `speechSynthesis` (or the server's neural voice, `tts-shim.js`), and there is no dictation.
- **Everything degrades.** With no AI, conversations fall back to scripted multiple choice and lookups use only the local dictionary.
- **The page started as a study app** (Today / Drills / Talk / Rules / Me views in `app.js`) and became a game. The app views still exist behind the game. "World" is the default view, and the tab bar is hidden.
- **The engine is not yet pack-neutral.** S4 moved the files and the obvious content; the engine still names some of Nazar's ids and holds Turkish UI copy (the full list: `docs/EXTENDING.md` §14; S6 adds the language seam, Stage L the UI strings). `tools/new_game.py` makes a pack that builds and loads on it anyway.

## 2. Files

### Layout

```
engine/
  manifest.json      engine load order with pack slots (+ template, app, shims, dup_allow, reassign_allow)
  build/ekbuild.py   the build: manifest + slots, banners, checks, PACK, template fill, standalone folder
  ui/                template.html (markup + all CSS, {{title}} / {{search}}), app.js (state, SRS, Claude plumbing, app views)
  runtime/           shim.js, tts-shim.js, account-shim.js (standalone only)
  core/              the game engine files (below)
  activities/        the engine's sandbox loops: harvest, pouch, train, trials (+ listen), rest, chat, daily, reactions
  server/            server.js, tts.js, accounts.js, pack.js (build_standalone copies them to dist/server)
  tests/             lib/harness.py (shared), hooks_check.py, registry_check.py, world_snapshot.py, story_check.py,
                     server_accounts.js, standalone_accounts.py
games/
  DEFAULT            the default pack's id (nazar-tr)
  nazar-tr/
    game.json        the pack manifest
    branding/        copy.js (BRAND: name, tagline, the book's title; Nermin's LETTER), logo.js (the NAZAR bead)
    lang/core.js     the Turkish engine (EK)
    world/           areas/<id>.js (village, liman, kadikoy, nhouse, road), links.js, nhouse_paint.js (Nermin's room)
    chapters/        village/ (chapter, people, quests, east, story, pages, road, road_story), liman/ (chapter, quests,
                     story, pages), istanbul/ (chapter, istanbul, story, pages)
    story/book.js    the book's cross-chapter data (moments, quest reasons, vouches, letter, epilogue, canon)
    activities/      careers.js, cat.js (Tarçın, a pack activity), desk.js (Nermin's desk)
    public/          og.png, icons, manifest.webmanifest (copied to dist/public)
    docs/            STORY_BIBLE.md, NARRATIVE_AUDIT.md, STORY_DESIGN_RESEARCH.md
    tests/           lang_test.js, shoot*.py, golden/world.json, regression.json
build.py, build_standalone.py   CLIs (--game)
tests/run_all.py                the test runner (--game <id>|all)
tests/scaffold_check.py         runs the scaffolds in a temp copy (part of run_all)
tools/                          where.py, map_dump.py, edge_shots.py; the scaffolds new_area.py, new_chapter.py,
                                new_activity.py, new_game.py (+ scaffold_lib.py): docs/EXTENDING.md §17
index.html, dist/               the default pack's built pages
```

### Load order

`engine/manifest.json` with Nazar's slots filled (`game.json` `slots`). Slot files are paths inside the pack.

| # | File | Slot |
|---|---|---|
| 1 | `engine/core/hooks.js`, `activities.js`, `saves.js`, `goals.js` | |
| 2 | `branding/copy.js`, `branding/logo.js` | `pack.branding` |
| 3 | `chapters/village/people.js` | `pack.people` |
| 4 | `engine/core/game.js`, `engine/core/world.js` | |
| 5 | `world/areas/{village,liman,kadikoy,nhouse,road}.js`, `world/links.js` | `pack.areas` |
| 6 | `engine/core/chapters.js` | |
| 7 | `activities/careers.js`, `chapters/village/quests.js` | `pack.quests` |
| 8 | `engine/core/words.js` | |
| 9 | `activities/cat.js`, `chapters/liman/quests.js` | `pack.words` |
| 10 | `engine/core/talk.js`, `friendship.js`, `beats.js` | |
| 11 | `chapters/istanbul/istanbul.js`, `chapters/village/east.js` | `pack.content` |
| 12 | `engine/core/onboarding.js`, `keys.js`, `bye.js`, `teach.js`, `audio.js`, `train.js` | |
| 13 | `activities/desk.js`, `world/nhouse_paint.js` | `pack.activities` |
| 14 | `engine/core/icons.js`, `storybook.js`, `battle.js`, `opening.js`, `loop.js`, `engine/activities/{harvest,pouch,train,trials,rest,chat,daily,reactions}.js`, `engine/core/feedback.js`, `story_shapes.js` | |
| 15 | `chapters/{village,liman,istanbul}/story.js`, `chapters/*/pages.js`, `story/book.js`, `chapters/village/road_story.js`, `chapters/village/friends.js`, `chapters/*/chapter.js` | `pack.story` |
| 16 | `engine/core/story_engine.js`, `book.js` | |
| 17 | `chapters/village/road.js` | `pack.late` |
| 18 | `engine/core/bag.js`, `settings.js`, `install.js`, `gloss.js` | |

### Engine files (`engine/`)

| File | What it holds |
|---|---|
| `ui/template.html` | Markup shell and **all CSS**: base app styles, then the game skin, then many appended `<style>` blocks (later blocks override earlier ones). `{{title}}` and `{{search}}` come from the pack's branding. |
| `ui/app.js` | State `S` and persistence (localStorage `<storage>.v1` + cloud `db`), SRS (`record`, `grade`, `dueCards`, `addCustom`), XP and streak, routing (`go`, `VIEW`), the legacy app views (Today, Drill session, Hands-free, Talk, Rules, Me/settings), Claude plumbing (`askJSON`, `stream`, `persona`), dictation, and the global click/keydown handlers. `/*__GAME__*/` marks where the game code is inlined. |
| `core/hooks.js` | **First file of the game block.** The extension points: `hooks` (`on`/`emit`/`first`/`filter`/`list`), `dialog(kind, render, {sbk})`, `action(name, fn)` / `actionPrefix(prefix, fn)`, `DECOR_PAINT`. See §10. |
| `core/activities.js` | **The activity registry** (S5a): `defineActivity`, `ACTIVITIES`, `actState(id)` (= `g.act[id]`), `actPeek`, the dispatch through the hook points (`act:tile`, `act:poke`, `act:draw`, `act:menu`, `act:marker`, `act:bag`, `act:day`; `actPractice`, `actMorning`), `activityCheck()` (activities, goals, every area's resource table). See §6b. |
| `core/saves.js` | Save versions: `g.v`, `migrations.add(n, fn)`, `migrationsRun(g)` (from `migrateSave`); v1 = `arrived2` → `arrived.liman`, seed `g.visited`, `g.seed` (random 32-bit). A new game starts at the latest version. |
| `core/goals.js` | **Goals** (S5c): `defineGoal`, `defineGoals(fn)`, `goalsAll`, `goalsTick` (after every HUD, on a new heart), `goalClaim` / `goalCollect`, `goalNext` (the objective's fallback), the friendship families, the `goals` activity (morning row), `stampIcon`, actions `g-goal` / `g-goal-all`. |
| `core/friendship.js` | `rel`, `hearts`, `bumpRel` (a new heart emits `heart(id, n)`), `relNote`, `relPrompt`, `peopleHtml` (out of `talk.js`). |
| `activities/*.js` | The engine's loops as activities: `harvest` (resource tables → `SPOTS`/`GRASS`/`GPOOL`/`ORBS`, the roll, `spotNow`, respawn, review re-encounters, the tall grass), `pouch` (the restless morning row), `train`, `trials` + `listen` (the trainer's menu), `rest`, `chat`, `daily` (`dailyPicks`, `dailyFor`, `markDaily`, `requestsToday` over an area's `resources.daily`), `reactions`; each with its milestone goals. |
| `core/game.js` | World engine: game state (`game()`, start tile from `PACK.start`), `objective()`, markers, pixel art (`sprite`, `drawPerson`, `paintStatic`, houses), the loop (`loop`, `step`, `draw`), walking (`pathTo`, `tapWorld`, `npcAt`), dialogs (`openNpc`, `dlgRender`, `closeDlg`), conversation turns (`npcTurn`, `questWin`), the bag sheet, import, and `gameAct` (the switch for every `data-act="g-…"`). The village's people and quests load just before it (`pack.people`). |
| `core/world.js` | **The world registry**: `MAPS`, `CURMAP` (starts at `PACK.start.area`), `defineArea`, `useMap`, `areaTop`, the link graph (`link`, `LINKS`, `useLink`, `openThing`, `atDoorstep`, the `tile:exit` / `keyBlocked` / `npcMenu` handlers), `routeTo` / `routeHint` / `goObjective`, arriving (`goArea`, `travel`, `enterMap`), fast travel (`visitedAreas`, `fastTargets`, the `fast` dialog), edges and signposts, `worldCheck()`. See §4. |
| `core/chapters.js` | **The chapter registry**: `defineChapter`, `CHAPTERS`, `chapterOf` / `chapterOfQuest` / `areaOf` / `isFinale`, the `arrive` and `chapterEnd` cards, `journey()`, `trainerId` / `trainerPlace`, `morningWho` / `morningLine`, `restLine`, `stoneGateLine`, the book's sections (`bookParts`), the bag's map rows (`mapRows`), `storyProgress`, `chapterCheck()`. See §5. |
| `core/words.js` (ex `game2.js`) | The word list (`WORDS`/`WDX`) and word "evolution" chains, Ek stones (grammar runes), orbs, the original boss data (`BOSS`), the dialog kinds `career`, `catch`, `bossintro`, `rune`, `start`, `place`, Kese sheet, `nextSetup` (what dialog should show next). |
| `core/talk.js` (ex `game3.js`) | `QMAP`, `IDIOMS` (hearts and relationships moved to `friendship.js` in S5), adaptive difficulty (`skill`, `tier`, `adapt`), look-tags (`objAt`, `showLook`), conversation header `dhead`, `exchange`, word diffs (`wdiff`). |
| `core/beats.js` (ex `game4.js`) | Story beats (`STORY`, cutscenes), energy, pouch and word moods (wild/calm/tame/loyal/restless), spots and tall grass, **wild-word catching** (type the Turkish), the pause menu, daily chat topics. |
| `core/onboarding.js` (ex `game6.js`) | The letter dialog (the text is the pack's `LETTER`), import, first-time tips (`TIPS`, `tip()`). |
| `core/keys.js` (ex `game8.js`) | Keyboard: held-key walking, Space/Enter interact (`interact()`, with the `poke` hook), spatial focus navigation in dialogs (`navKey`, `navGo`, `autoFocus`). |
| `core/bye.js` (ex `game9.js`) | Conversation grades (thumbs), the goodbye card, `byeChat`. |
| `core/teach.js` (ex `game10.js`) | Learn-from-the-town (`TEACH`, `teachNext`, lesson cards), nudges, notes, idle detection (`pillTick`), typed quick reactions, `T` key. |
| `core/audio.js` (ex `game12.js`) | Chiptune audio: `chip(kind)` sound effects (`sfx` routes here) and the music sequencer (`SONGS`, sections and form). |
| `core/train.js` (ex `game13.js`) | **In-world training** (card types: type, pick, hear, say, fix), doors (`openDoor`), gender pick, the nazar hint button, NPC wandering, extra sounds and footsteps. |
| `core/icons.js` (ex `game14.js`) | Pixel icons (`pxIcon`, `pxIcon2`), your line in a chat (`myBadge`), the mute button. |
| `core/storybook.js` (ex `game16.js`) | Storybook QA tool. |
| `core/battle.js` (ex `game17.js`) | Battle mode for boss interviews (`renderBattle`, `bossStart2`, `BOSS2`, modes, battle music), old-save migration, identity lines. |
| `core/opening.js` (ex `game18.js`) | The opening: title screen (name and tagline from `BRAND`); **Ayşe's first talk is the onboarding** (`helloInit`/`helloTurn`/`helloPick`, `parseWho`); villagers met before her point the way (`needsMeet`/`openMeet`); the first visit as one scene; starter words, the word-level bakery; voices; the learn moment; Sözlerim. Still Nazar-specific (S6/L). |
| `core/loop.js` | The return loop: pouch pacing, training pacing, AI resting, friend gates (`FGATE`), the objective pill, the morning card, `trGen`, `cleanEn`. |
| `core/feedback.js` | The feedback card. |
| `core/story_shapes.js` (ex `story.js`) | The story layer's data shapes (`PIECES`, `TRADE`, `VLINES`, `ENCPOOL`, `NPCX`, and the book's `PAGES`, `MOMENTS`, `QUEST_WHY`, `GATE_VOUCH`, `CANON`, `LETTER2`, `EPILOGUE`) and `storyCheck()`. |
| `core/story_engine.js` | Reads the story data: tokens (`storyTok`, `storyFill`), word steps, `teachNext`, `dlgTeach`. |
| `core/book.js` | The book engine: pages, page rewards, moments, the ending, vouching gates, shared canon (title from `BRAND.book`). |
| `core/bag.js`, `core/settings.js` | The bag (pockets, `bagTiles`) and Ayarlar. |
| `core/install.js` | "Ana ekrana ekle": the add-to-home-screen card on phones in a browser tab (iOS Safari / iOS other / Android, with `beforeinstallprompt`'s one-tap Install), once after a quest at a quiet moment; Later re-asks 3 sessions on; Ayarlar › Kayıt reopens it. Per device in localStorage `<storage>.a2hs`. |
| `activities/verbs.js` | Verbs and adjectives (`defineVerbs`, `VERB`, `ADJ`, `vSent`, `vUnit`, `catchVerb`, `verbCheck`) and requests (`defineRica`, the `rica` dialog, the `verbs:rica` openNpc handler). Loaded after `freq.js`, before `pack.freq`. |
| `core/gloss.js` | Tap any Turkish word: local dictionary, background prefetch (`preScan`/`preRun`), the popup; cache in localStorage `<storage>.gloss`. |
| `runtime/shim.js` | Standalone stand-in for `window.claude` (key in `<storage>.ai`; `window.EK_STORAGE` is set by `build_standalone`). |
| `runtime/tts-shim.js` | Standalone neural voice (`/api/tts`), browser voice on any error or 429. |
| `runtime/account-shim.js` | Standalone accounts: `user`/`db` capabilities backed by `/api/save`, and `window.ekAccount`. Only when the server sets `window.EK_ACCOUNTS`. |
| `server/server.js` | Railway proxy for AI calls with a per-IP hourly limit and the daily budget; serves `index.html` and `public/`. Default model from `game.json` `server.model` (`EK_MODEL` overrides). |
| `server/tts.js` | Google Cloud TTS proxy with a line cache. Voices from `game.json` `lang.tts.voices` (`EK_TTS_VOICE_<LANG>` overrides). |
| `server/accounts.js` | Postgres (only with `DATABASE_URL`): players, save codes, saves, credits. See §9. |
| `server/pack.js` | Reads `../game.json` (next to the page) once; `{}` if it's missing. |

### Nazar's pack files (`games/nazar-tr/`)

| File | What it holds |
|---|---|
| `branding/copy.js`, `branding/logo.js` | `BRAND` (`name` from `PACK.branding`, `tagline`, `book`), `LETTER` (Nermin's letter), `NAZAR` (the bead SVG). |
| `chapters/village/people.js` | Çamlıköy's people (`NPCS`, `NPC`), `QUESTS` (chapter 1), `ENC`, `AMB`. |
| `chapters/village/quests.js` | Each quest's words (`QW`), the boss and the stone, `ENCW`. |
| `chapters/village/east.js` (ex `game7.js`) | The village's east side: Fadime and Yusuf, side quests and words, Nermin's old-house story, `decor4`. |
| `chapters/village/road.js`, `road_story.js` (ex `road.js`, `story_road.js`) | The coast road: its engine bits (`dolmusOk()`, `g.walked`, goats, the hill secret, look tags, `SONGS.road`) and its content (`RNPCS`, `rq1`–`rq3`, pages, beats). |
| `chapters/liman/quests.js` (ex `game3.js` 1-181) | Limanlı: people registration, `RIDE`, `LQ`, encounters, words, orbs, daily requests (`DAILY`), the ride dialog, `decor2`. |
| `chapters/istanbul/istanbul.js` (ex `game5.js`) | Istanbul: district picker (`DISTRICTS`, `pickerBack`, `dlgIMap`), Kadıköy's quests (`KQ`) and levels, `decor3`. |
| `chapters/*/story.js` (ex `story_village.js`, `story_limanli.js`, `story_istanbul.js`) | The writers' chapter data (pieces, trades, lines, cards). |
| `chapters/*/pages.js`, `story/book.js` (ex `story_pages.js`) | Nermin's pages per chapter; the moments, quest reasons, vouches, second letter, epilogue and canon. |
| `chapters/*/chapter.js` (ex `chapters/*.js`) | One `defineChapter` each. |
| `world/areas/*.js`, `world/links.js` | `defineArea` per area (with `LNPCS`, `KNPCS`, `RNPCS`), the link graph. |
| `world/nhouse_paint.js` (ex `game15.js`) | Nermin's room: `paintNermin`, look tags, `mapExit`. |
| `activities/careers.js` | `CAREERS`, the look (`careerLook`, `myLook`, `myId`), the career quests, `CAREER_Q4` (set through the `questPrep` hook). |
| `activities/cat.js` | Tarçın, a pack activity: `defineActivity({ id: 'cat', onInteract, dialogs: cat / catjoin, actions: g-catsay / g-catjoin })`, plus her sprite, follow, trail and daily spot through the `npcAt`, `frame`, `walked`, `drawSpots`, `dlg:shown` hooks. |
| `chapters/village/friends.js` | Friendship events: a `STORY` beat per village person at 3 hearts (`friend:<id>`). |
| `activities/desk.js` | `NPC.desk` and the `desk` dialog. |
| `lang/core.js` | `EK`: Turkish morphology (`findRoot`, `build`, vowel harmony, consonant softening), curriculum units (`UNITS`, `UPOOL`, `RULE`), drill bank, `loose()`. Tested by `tests/lang_test.js`. |

## 3. State and saves

- `S = { cards, settings, log }` lives in memory, is mirrored to localStorage `ek.v1` (`<storage>.v1`), and syncs to the cloud `db` under `data/users/<uid>/`:
  - `settings` (newest `t` wins, except that a save without the intro, or with fewer quests *and* less XP, never replaces one that has more; a deliberate new game sets `settings.reset`)
- The world waits for the cloud read (`initCloud`: 3 tries, 8/12/16 s, then local). After a merge, `afterMerge()` re-runs `migrateSettings`/`migrateSave`/`applyIdentity`. Standalone (`shim.js`) starts at once, local only, unless the server has accounts (`account-shim.js` sets `window.ekAccount` and provides `db`): then it waits for the cloud read like the artifact.
  - `log` (per-day stats, merged by max)
  - one doc per card `c<hash(id)>` (newest `t` wins, `del:1` tombstones)
- **Game save** = `S.settings.game` via `game()` / `persistGame()`. Main fields:

| Field | Meaning |
|---|---|
| `intro`, `gender`, `start`, `career` | Onboarding choices (`start`: new / some / lots; `gender`: f / m / n = "just my name", neutral tokens). Gender and level come from Ayşe's first talk; career after the bread (q2b) |
| `hiName`, `hiDone`, `greet` | The first talk heard your name from you / finished; villagers who already pointed you to Ayşe |
| `name`, `from` | The player's first name and (optional) home, set by `setPlayerName` / `askName` (`train.js`). `applyIdentity()` (`battle.js`) writes them into q1 and the boss; `fromAbl()` builds the ablative (Berlin’den, Paris’ten) |
| `xp`, `sk` | XP (levels via `lvXP(n) = 100·n·(n−1)`), adaptive skill score (`tier()` = 0–4) |
| `en`, `enDay`, `rest`, `nap` | Energy (tea glasses, max `EMAX` = 5), daily refill, one-per-day rests |
| `q` | Quest states `{ id: 'done' }`; `given` marks quest hand-offs |
| `words`, `seenW`, `fled`, `pouch` | Caught words, words seen but not caught, today's escapes, pouch size |
| `phr`, `taught`, `stuck` | Phrases learned, lesson pieces taught per quest, quests the player struggled with |
| `rel`, `enc`, `daily` | Hearts and memory notes per NPC, today's quick reactions, daily chats done |
| `runes`, `dtier` | Ek stones (grammar), Istanbul district levels |
| `map`, `pos` | Current map and tile |
| `cat`, `catT`, `catDay` | Tarçın adopted, trust (0–3), last visit day |
| `tips`, `seen`, `nhouse` | First-time tips shown (also `friend`: the friendship note was explained once; `sabir` is a legacy key from the removed patience note), story beats seen, Nermin's house found |
| `arrived` | `{ chapter: 1 }`: that chapter's arrival card was shown (old saves' `arrived2` is migrated to `arrived.liman` by `migrateArrived`, from `migrateSave` and on every read) |
| `walked`, `walkOld`, `rsec` | Walked into Limanlı on the coast road (the dolmuş is fast travel after that); had already been there by dolmuş; found the hidden page on the hill |
| `v`, `seed`, `visited` | Save version (`saves.js` migrations), a random 32-bit seed for generated content, the areas you've been to (fast travel) |
| `act` | Per-activity state: `act.train.rounds`, `act.daily.n`, `act.chat.n`, `act.reactions.n` (goal counters) |
| `area` | Respawn only: `area[id].spot['x,y'] = { d, w, rv?, used? }` (today's roll), `area[id].rv = { d, w: [] }` (today's review encounters) |
| `act.train.desk` | Hasan’s invitation (`offered`) or finished first round (`done`). Players with the old Hasan scene already completed retain bag practice. The starting chapter’s optional `bag` predicates control pocket access. |
| `verbs`, `adjs`, `rica` | Verbs and adjectives you own (`{ t, src, n }`: when, from which request, the noun first used); the errand in progress (`{ id, v, o, step: 'do' \| 'report' }`); per-activity counts in `act.verbs` |
| `goals`, `title` | `goals[id] = { t: done, c?: collected }`; the goal whose title you carry |

- **Settings** in `S.settings` besides the old ones: `big` (text size), `respawn` (words come back every day; default off).

- **Cards** (`S.cards`, spaced repetition via `record(id, unit, 'good'|'again')`). The id prefix says where a card came from:
  - `z:<word>` — a caught wild word. Its strength drives the word's mood and "evolution".
  - `n:<word>` — seen in the wild but not caught yet.
  - `p:<hash>` — a phrase heard or said. Practice accepts cards marked `d.met` and previously reviewed phrases. Unverified rewards from old saves are kept until encountered.
  - `f:<hash>` — your corrected line. `d.tr` is the better version, `d.en` is **what you originally said**, and `d.why` is the note. Training shows these as "fix-it" cards.
  - `w:<hash>` — a word saved from the dictionary popup.
  - `s:<hash>` — your personal script lines (legacy).
  - Plain ids — engine curriculum units.

## 4. The world

- **Areas** (`world.js`, `games/nazar-tr/world/areas/<id>.js`): `MAPS` holds `village`, `liman`, `kadikoy`, `nhouse`, `road`. Each is written by `defineArea({ id, name, desc, grid, legend?, buildings, decor, npcs, spawn, stops, doors, obj?, parent?, bg?, paint?, song, sub?, others?, picker?, seen?, resources, solid: { extra, walk } })`:
  - `grid` is the final terrain, one string per row (`tools/map_dump.py` prints it; tall grass `h` included). `legend` maps a grid letter to a tile code.
  - `SOLID` = `areaRuleSolid` (tiles `TowtFKXW`, buildings, bus stops minus their top row, decor except walk-through kinds, room objects) + `solid.extra` − `solid.walk`. Wild-word spots make their own cell solid when they're placed.
  - `stops`: `{ kind: 'bus', x, y, w, h }` (drawn, looked at, solid and lane-marked from this) or `{ kind: 'ferry', decor: 'ferry' }`. `doors: { 'x,y': [title, text, 'nap'?] }` is what a building's door says (keyed by its top-left). `seen(g)` seeds `g.visited` for old saves.
  - The map object keeps the old shape: `TER`, `SOLID`, `BLD`, `NPCS`, `DECOR`, `OBJ`, `spawn`, `w`, `h`, `bus`, `parent` (interiors count as their parent: `areaTop()`), `bg`, `paint`. `useMap(id)` swaps the globals `TER/BLD/SOLID/NPCS/DECOR/MW/MH/CURMAP`.
- **Links** (`games/nazar-tr/world/links.js`): one graph. `link({ id, kind: 'ride' | 'ferry' | 'door' | 'walk', from, to, npc, stop, picker, lines, menu, at, spawn, hint, blocked(from), note(key), first(from, how), by, fast, cost, pri })`.
  - **ride / ferry**: the `npc` on each side takes you; tapping the `stop` uses the link (`openThing`), or the `picker` (the İstanbul districts) for the ferry; a closed side shows `{ kind: 'blocked', what: reason }` (`BLOCK[reason]`). The people offer it in their menu (`npcMenu`, `menu[side]`). The ride card's lines are `RIDE[lines[to]]`.
  - **walk**: `at[side]` is a list of edge tiles. Stepping on one (`mapExit` → the `tile:exit` hook), or holding a key against the edge there (`keyBlocked`), walks you over with a fade to `spawn[other side]`. A closed side (`blocked` → `note(reason)`) shows a note and steps you back.
  - **door**: `at[side]` is a doorstep `[x, y]` under a building (opening that door uses the link; stepping on the doorstep runs `first` only) or a tile code inside (`'D'`: stepping on it leaves).
  - Today: the dolmuş (village ↔ Limanlı, closed until q8, then `'walk'` until you've walked the road: `dolmusOk()`), the ferry (Limanlı ↔ Kadıköy after l6), Nermin's door, `road-w` (village 35,7 ↔ road west end, after q1), `road-e` (road east end ↔ Limanlı 0,7, after q8).
- **Edges you can see** (`world.js`): every map edge you can walk to is an exit; everywhere else there's a visible barrier (trees, a fence, water, or cliff rocks, tile `K`, painted on any map by `paintCliffs`). `worldCheck` fails on an edge tile that is reachable but isn't an exit. Each link end can have a waypost, `post: { area: { at, dir?, tr, en, dx?, dy?, below? } }`: a painted signpost when it has a `dir` (tap it to read it: the `look` hook), and a small plate (`#wps .wp`, placed each frame by `placePosts` from `draw()`, hidden while a dialog is open) saying where it goes, Turkish first. While a walk link is closed from that side, its plate shows `lock[area]` ("Henüz değil · Not yet — Ayşe Teyze seni bekliyor") and a wooden gate stands across the path at the edge (the `drawSpots` filter). `tools/edge_shots.py` screenshots every corner, edge middle and exit at phone and desktop width.
- **Routes:** `routeTo(from, to)` searches the open links (fewest hops, then `cost`, then `pri`); `routeHint(from, to)` is the first step for `objective()` when the next quest is in another area: `{ npc, travel, to }` for a ride or ferry, `{ exit: [x, y], walk, travel, to }` for a walk or a door. The pill, `g-next` and "Beni götür" go there (`goObjective`); an arrow marks the exit tile (`chapters/village/road.js`).
- **Arriving:** `goArea(to, { how, pos, face })` (`travel(id)` = a ride to the spawn, `enterMap(id, pos, face)` = a door). It marks `g.visited`, then emits `travel:arrive (area, how, from)`; if no handler opened a card, a ride or a walk toasts the name and runs `nextSetup`.
- **Fast travel:** `fastTargets()` = places you've visited that a route of open `fast` links reaches, with both ends of every link visited. The bag's Harita pocket shows "Yolculuk · Travel" → the `fast` dialog → `travel(id)`.
- **`activityCheck()`** (`engine/tests/registry_check.py`, S5): activities, goals and every area's resource table (§6b).
- **`worldCheck()`** (`engine/tests/registry_check.py`): grids are rectangles; spawns, link spawns and edge tiles are walkable; every person, spot and door can be reached from the spawn; edges are on the map edge; doors sit under a building; stops have what they need; every area is reachable from the start when every link is open; every quest's map is an area.
- **Tile codes:** `T` tree, `o` olive, `w` water, `g` grass, `f` flowers, `h` tall grass, `p` path, `r` road, `q` stone, `s` sand, `d` dock, `G` football field, `v` vegetable garden, `t` tea table, `F` fountain. In interiors: `k` floor, `W` wall, `X` frame, `D` door.
- **Loop:** `loop → step(dt)` (walking, keys, camera) `→ npcWander → pillTick` (idle hint) `→` the `frame` hook (the cat: `activities/cat.js`) `→ draw()`. `paintStatic()` pre-renders the map, and dynamic things (people, spots, grass sway, water) draw each frame.
- **Interaction:**
  - Tap: walk to it, then act (`tapWorld`, `walkToNpc`, `walkToSpot`, `W.doorGo`). Mouse clicks on the map are ignored on desktop.
  - Keyboard: face it and press Space (`interact()` in `keys.js`). Walking into a door opens it.
- **Markers:** `!` = whoever is next in the story (`objective().npc`), `?` = level gate, `★` = daily request, `…` = has something to say.

## 5. Chapters, quests and conversations

- **Chapters** (`chapters.js`, `games/nazar-tr/chapters/<id>/chapter.js`): `defineChapter({ id, n, name, sub, lockedLabel, unlock(), areas, hub, quests: { prefix, finale, finaleBy }, greeter, morning, trainer: { npc, place }, restLine?, stonegate?, friendGate?, doneText, legacyArrived?, cards: { arrive?, end? }, map, book, local })`.
  - `village` (Çamlıköy: `village`, `nhouse`, `road`), `liman` (Limanlı), `istanbul` (`kadikoy`). The coast road is a transit area of the village chapter with its own `local.road`: Şükriye greets you there in the morning, the AI-rest line is the default one, it has its own book section ("Sahil yolu") and its own Harita row.
  - `chapterOf(area)` (interiors count as their parent; unknown areas → the start's chapter), `areaOf(q)` (`q.map` or the start area), `chapterOfQuest(q)`.
  - **Cards.** `arrive: { plate?, p: [html…], btn? }` shows once per chapter when you arrive by ride or walk (`chapter:arrive`, `g.arrived[id]`): Limanlı's is the writers' `LIM_CARDS.arrive`. `end: { lead, h2, p, note?, btn?, btnEn?, act?, v?, wide?, journey? }` is the `chapterEnd` dialog: a finale quest's reward / idiom / boss victory button is `g-chapter` (`isFinale(q)`: the village's `q7`/`q8`); a chapter with `finaleBy: 'story'` opens it from a story beat (`chapterEndLater(id)`, Limanlı from Necati's beat, rendered from `K3CARD`). İstanbul's end card (`K3CARD.end`) is only a storybook state so far. Every card is a storybook state.
  - Read from the registry: the objective's done text (`doneText`), `journey()` (the chapter strip), `trainerId()`/`trainerPlace()`, the morning card (`morningWho`, `morningLine`), `restLine()` (`claudeErr`), `stoneGateLine(q)` (`q.sgate`, else the chapter's `stonegate`), `FGATE` (from `friendGate`; its `map` is the hub), the book's sections (`bookParts`, `bookPartOf`, `bookPartName`), the bag's Harita (`mapRows`), the title screen's progress (`storyProgress`). Music is the area's `song`.
  - **`chapterCheck()`** (`engine/tests/registry_check.py`): areas exist and belong to one chapter each, every top-level area is in a chapter, greeters and trainers are people with lines, finales are the chapter's quests and have an end card, quest ids match the chapter's prefix (or `qf`, `qc_`, `dly`, `g:`), cards have their text.

- **Chapter 1 (village): five main quests.** `q1` Ayşe intro → `q2` bread (given by Ayşe) → `q3` tea + ask about Nermin (Hasan sets up the muhtar) → `q4` tell Ali your work → `q7` the muhtar's interview (boss).
  - `q2b` and `q8` complete automatically.
  - `q5` and `q6` are side quests.
  - Winning `q7` shows the chapter card. Erol (bus stop) then drives you to Limanlı.
- **A quest:** `{ id, npc, giver?, after[], lv, xp, title, goal, success, open, opts, win, nudge, learn, words?, side?, react?, boss? }`. `questState(q)` → `locked | give | gated | open | done`.
- **Collect → train → use.** `TEACH[qid]` lists 3 phrase pieces per quest. Other villagers each teach one, on a lesson card (`teachNext`, `kind: 'teach'`). The quest shows *Notların* (pieces collected) and how many are missing. It's a soft gate: you can try anytime.
- **A conversation turn** (`npcTurn`) sends Claude the role, relationship memory, quest goal and transcript, and asks for JSON:
  - `goal_met`, `english`, `score` (1–3), `reply {tr,en}`
  - `fix {better,note}` / `praise`
  - `options`, `mood`, `remember`, `outcome`, `grade`
- **Turn rules:**
  - **Nothing ever fails out.** English or a 1-score reply costs nothing: the person helps in character (`helpLine`: their `VLINES.help` lead-in, or the shared one, then the line to say, «…»). The line comes from the beginner step's chips, else the AI's `fix.better`, else the quest's right option (`helpTarget`). The reply ideas open (`D.ideas`) for the rest of the talk, with that line first (word chips for a beginner on a `q.steps` quest).
  - **Turn cap** (`TALK_CAP` = 12 of your lines): the AI is told it's the last turn, and the person wraps up kindly with their `VLINES.bye` line (`D.wrapped`). The quest stays open; the goodbye card says so.
  - **The card shows only what matters yet:** friendship hearts in the header once that person likes you (the first heart ever is explained on the reward card), *Notların* once a villager has taught you a piece (never on `q1`), the goal line only when stuck, after a hint or after 2 replies, and the English under reply ideas only with the English setting, `T` or the English chip.
  - XP per reply: 8/5/2, or 3/2/1 after a hint.
  - Suggestions are hidden behind **Hint** at `tier() ≥ 1`. Tapping one sends it.
- **Quick reactions** (`enc`, `react`) are multiple choice by default. The setting "Type quick reactions too" makes them typed and judged by Claude.
- **The boss** (`battle.js`, `BOSS2`) only asks what the village taught.
  - Modes come from `tier()`: `easy` (English shown, no timer), `pick` (timer 14s), `type` (judged by Claude, 30s).
  - A miss costs a heart, teaches the right answer and waits for Devam.
  - Victory pays quest XP + 50 per heart left + an Ek stone + the letter.

## 6. Words, energy, training

- **Wild words:** sparkles and spots (rocks, pots, baskets…) or tall grass, from each area's `resources` (§6b). You see the English and type the Turkish. A miss reveals the word, which escapes until tomorrow, and adds an `n:` card.
- **Word levels and XP:** a word's level comes from its card (`wordLv`/`wordXp`, `bag.js`). Every right answer about a word (training, the wild, a review) shows a small float, "+XP · word", and a new level "word Lv n · Lv up!" with a jingle (`wordGain`, from `record()`); the `wordLevel` hook (tr, lv) is where evolved forms will plug in (G1). A miss on a word you knew (a lapse) makes it **restless**, not new: it wants training but never takes a new-word slot.
- **Pouch:** wild + restless words count toward its size. You calm them only by **training**.
- **Training** (`trainStart(opt)`) runs at Nermin's desk (walk into her house), at other towns' teachers, or from the bag → Nazar.
  - 8 cards, picked by `trainIds()`: wild words first, then seen, due, phrases and fixes. `opt.focus` narrows to specific phrases.
  - Card modes: `type`, `pick` (listen, keys 1–4), `hear` (type what you hear), `say` (mic), `fix` (correct your old line).
- **Energy:** 5 tea glasses. Searching a spot or a wrong wild guess costs 1. Tea, food or a nap at Ayşe's restores it, and it refills daily.
- **Levels:** `lvXP(n) = 100·n·(n−1)`. The village gates are Lv 2 for `q4` and `q7`.

## 6b. Activities, resources and goals (the sandbox layer, S5)

- **Activities** (`core/activities.js`, `docs/EXTENDING.md` §8): every loop is a `defineActivity` record; the engine reaches them through the hook points (a step, a tap, the world's items, a person's menu and the trainer's practice menu, markers, the bag, the morning card, a new day). Engine: `harvest`, `pouch`, `train`, `trials`, `listen`, `rest`, `chat`, `daily`, `reactions`, `goals`; Nazar: `cat`. Friendship is an engine system (`friendship.js`), not an activity.
- **Resources** (`world/areas/<id>.js` `resources`, `engine/activities/harvest.js`, EXTENDING §9): spots, glows, orbs, grass, tables, daily requests. The roll: filters → uncaught → review re-encounters (restless and due words first). Respawn is the player's setting (Ayarlar › Oyun, default off).
- **Culture words** (`games/nazar-tr/words/culture.js`, `w.culture`): ~60 hand-picked words of village and Istanbul life, given by quests, named in people's roles, or waiting in an area's grass; ordinary hand-made words otherwise (they count toward area goals; Kadıköy's carry no `d`, so the district level-up is unchanged).
- **Verbs and adjectives** (`engine/activities/verbs.js`, Nazar's `words/verbs.js` and `activities/rica.js`; EXTENDING §9b): their own collection (`g.verbs`, `g.adjs`; cards `v:` / `a:`), always in sentences built by `E.frame`, with your own nouns, forms gated by stones; requests (rica): a person asks, you answer with the verb, do it at someone else's, report back. Their own goals (5 / 10 / 20 verbs, a verb in every tense you own, 6 adjectives); they never count toward an area's words. Culture words are a bonus set (`w.bonus`): out of `areaCount`, shown as "+n bonus".
- **Everyday words** (`engine/activities/freq.js`, the `pack.freq` slot, EXTENDING §9): the pack's frequency list (Nazar: ~1,000 nouns of a reviewed 2,000-word list ranked by OpenSubtitles frequency) keeps the tall grass bringing new words, unlocked by rank as you grow and weighted to the area's `topics` and the open quest's words. Not respawn.
- **Goals** (`core/goals.js`, EXTENDING §10): area word collections (half / all, with a stamp on the area's tab in Kelimelerim), friendships (3 hearts; friendship events are pack `STORY` beats), activity milestones. Done quietly, collected in Günlük › Hedefler (XP, a title, a stamp); the objective falls back to the next goal when the main thread is done; a morning row.

## 7. UI building blocks

- **Dialogs** render into `#dlg` via `dlgRender()`, which draws `DIALOGS[DLG.kind]` (registered with `dialog()` next to each kind's code; the core kinds are in `game.js`). See §10.
- **Boss** renders into `#battle` instead (`renderBattle`). **Panels** (Kese, journal, log) use `sheet(html)` → `#sheet`.
- **Actions:** every button is `data-act="g-…"`, handled in `gameAct(a, t)`: registered prefixes and actions first (`g-tr*` → `trainAct`, `g-bag-*` → `bagAct`, `g-set-*`/`g-sv-*` → `svAct`, book, loop, road, bag and settings actions), then the core switch. See §10.
- **Keys:**
  - World keys: `worldKeys` in `keys.js`.
  - Dialog keys: `navKey`. Arrows move focus spatially, Enter/Space picks, 1–9 picks options, Esc backs out.
  - `T` shows the English, `H` gives a hint, `N` toggles music, `` ` `` opens the storybook.
- **Sound:** `sfx(kind)` → `chip(kind)` (`JINGLES` in `audio.js` and `train.js`). Music: `SONGS[MUSX || CURMAP]`; `MUSX = 'battle'` during boss fights. It pauses while the mic listens.
- **Lookups** (`gloss.js`): every Turkish word in a dialog is wrapped in `.tw` and is clickable. Meanings are prefetched per line with the quick model and cached in localStorage `ek.gloss` (`<storage>.gloss`).

## 8. Claude usage

- `askJSON(prompt, modelTier='default'|'quick')`. In the artifact the model is picked by claude.ai; standalone defaults to `claude-haiku-5-5` (`EK_MODEL` on the server).
- **Prompts:** `persona()` (level and gender aware), `npcLevel()` (tier), `relPrompt(n)` (what this NPC remembers about you).
- **Quick-tier calls:** word lookups, prefetch, judging typed reactions and boss answers.

## 9. Standalone accounts and credits

Only when the Node server has `DATABASE_URL`; without it the server keeps its in-memory budget and none of this exists (the page has no `window.EK_ACCOUNTS`, so `account-shim.js` does nothing and the game is local-only, as on a `file://` page).

- **Player:** an httpOnly cookie `ek_p` (random 32 bytes, `SameSite=Lax`, `Secure` except on localhost). Only `sha256(token)` is stored. The row is created on first need (a save write, an AI call, a voice line, a save code); `GET /api/save` and `GET /api/me` never create one.
- **Save code:** 6 lowercase words (consonant-vowel-consonant-vowel, ~77 bits), only `sha256` stored. `POST /api/save-code` shows it once (`?rotate=1` makes a new one, the old one stops working and other browsers are signed out). `POST /api/restore {code}` adds a session for this browser (input is forgiving: case, spaces, Turkish letters); 10 tries per IP per hour, generic `400 {"error":"invalid"}`.
- **Saves:** `players.save` is one JSONB object of the game's docs (`settings`, `log`, `c<hash>`), `save_rev` goes up on every write. Standalone batches synchronous writes with `PATCH /api/save?player=<id>&rev=<n>` (2 MB, JSON), using the player and revision read from `GET /api/save`. Single-doc PUT also requires these parameters. A stale write returns 409, pauses sync and asks the player to reload. Local `ek.v1.cloud` tracks the last accepted player, revision and settings timestamp. Older saves use the original merge once. A divergent local copy is retained in `ek.v1.bak` when the cloud has advanced.
- **iOS handoff** — After synchronizing the browser save, the player requests a six-word code with `POST /api/transfer {player, rev}`. Migration 2 adds nullable `players.transfer_hash` and `transfer_until`. Only the hash is kept. The code expires after 15 minutes and is replaced by a new request or cleared on recovery code rotation. The existing rate-limited restore endpoint consumes it once in the same transaction that adds the installed app session. No credential is in a URL or manifest. The installed app offers restore before starting when it has no prior game.
- **Delete account:** Ayarlar › Kayıt › Gizlilik uses `DELETE /api/account` with explicit confirmation, player and revision. Removes the player, sessions, usage and this browser’s copy. Shared limits, backups, cache and feedback logs are separate.
- **Beta learning** — [tools/beta_learning.sql](../tools/beta_learning.sql) shows review activity and words returning at longer intervals, without reading names or conversations. Compare the same ids each week.
- **Credits:** every `/api/sample` call and every uncached voice line reserves its worst case, then settles to the real cost, in one Postgres transaction that row-locks the day's `budget`, the player, `usage` and `ip_usage` (always in that order). Free allowance first (`EK_FREE_USD_PER_DAY`, defaults to game.json server.freeUsdPerDay or 0.10, also capped per IP at `EK_FREE_IP_MULT` ×), then `players.paid_usd`; the global `EK_DAILY_BUDGET_USD` is checked in the same transaction. Out of credits → `429 {"error":"credits"}` → shim.js throws `{code:'rate_limited', credits:true}` → `claudeErr` says “Bugünlük kredin bitti…”. Global budget → `429 {"error":"daily limit"}` as before.
- **Tables:** `players` (token_hash, code_hash, save, save_rev, paid_usd), `sessions` (extra browsers), `usage` (player × UTC day: usd, free_usd), `ip_usage` (ip × day), `budget` (day), `payments` (scaffold for Stripe; nothing writes it yet), `migrations`.
- **Client API for a later UI:** `window.ekAccount.me()` → `{saved, creditsLeft}`; `saveCode()` → `{saved, code?}`; `rotate()` → `{saved, code}`; `restore(code)` → `{ok}` or `{ok:false, error:'invalid'|'slow down'|'offline'}` (clears the local copy; reload afterwards).
- **Tests:** `engine/tests/server_accounts.js` (mocked upstreams, throwaway DB) and `engine/tests/standalone_accounts.py` (Playwright against the server).

## 10. Extension points (`hooks.js`)

**Never reassign a top-level function to change what it does** (`fn = function…`, `const f0 = fn; fn = …`). The build fails on it (`check_reassign` in `engine/build/ekbuild.py`; `engine/manifest.json` `"reassign_allow"` is empty). Extend through one of these instead; `engine/tests/hooks_check.py` pins what is registered and checks every hook point is reached.

- **Hooks.** `hooks.on(name, fn, { order, id })` adds a handler; lower `order` runs first, ties keep registration (file) order. `emit` runs them all (a throw is logged, not raised), `first` returns the first result that isn't `undefined`/`null`/`false`, `filter` threads a value through them. `hooks.list()` shows `{ name: [ids] }`.
- **Dialog kinds.** `dialog(kind, render, { sbk })`: `dlgRender()` draws `render(D)` for `DLG.kind`. A kind registers once; `{ replace: true }` takes one over on purpose (the bag takes `pmenu`). `sbk: [[name, () => DLG, run?]]` adds storybook states; the storybook (`storybook.js`, `sbkCollect`) appends them when it opens.
- **Actions.** `action(name, fn)` (the pack's too: `g-catsay` / `g-catjoin` in `activities/cat.js`) / `actionPrefix(prefix, fn)`; `fn(a, t, v)` with `v = t.dataset.v`. `gameAct` tries prefixes, then names (a later registration of the same name runs first), then its own switch. Return `false` to pass the action on (the bag's `g-book` / `g-music` and the settings' `g-close` only act inside their own card).
- **`DECOR_PAINT[k] = fn(x, R, d, X, Y)`** paints a decor item of kind `k` in `paintStatic` (`decor2` in `chapters/liman/quests.js`, `decor3` in `chapters/istanbul/istanbul.js`, `decor4` in `chapters/village/east.js`).

| Hook | Kind | Called from | Handlers today (id, order) |
|---|---|---|---|
| `nextSetup` | first () | `nextSetup` (`words.js`), after its guards | `book:ending` (−20), `loop:morning` (−10) |
| `openNpc` | first (n) | `openNpc` (`game.js`), after the cat/desk/meet/ride checks | `book:moment` (−20), `story:beg` (−10, the q2b word steps), `verbs:rica` (0, a request's next step) |
| `npcOpened` | emit (n, DLG) | end of `openNpc` | `story:beg` (−10, starts word steps), `book:vouch` (says the vouch line) |
| `npcTurn` | first (D, text) | `npcTurn` (`game.js`): a scene with its own rules takes the line; else `npcAsk` (the AI) | `story:beg` (−20), `opening:hello` (−10, Ayşe's first talk and the bakery) |
| `npcTurn:after` | emit (D, result) | end of `npcTurn` | `story:beg` (keeps a beginner's word chips) |
| `npcPrompt` | filter ({role, memory}, n, q) | the prompt in `npcAsk`: `role` after "Stay in character.", `memory` after the level line (starts with `relPrompt`) | `story:npcx` (role), `book:canon` (memory) |
| `questWin:before` / `questWon` | emit (D, ctx) / (D, win, ctx) | start / end of `questWin` | `book:page` (both: the quest's page), `opening:q1slim`, `verbs:quest` (questWon: the quest's verbs) |
| `objective` | filter (o) | end of `objective()` (the old body is `objectiveBase`, which routes with `routeHint`) | `istanbul:market` (−10, market hunt), `opening:firstwords` (−10), `goals:objective` (−5: a done thread falls back to a goal), `book:objective`, `desk:first` (50, Hasan’s invitation) |
| `npcMarker` | first (id, ob) | `npcMarker` (`game.js`), after the objective's `!`/`?` | `act:marker` (10: the activities; daily: ★) |
| `npcMenu` | filter (buttons[], n) | end of the person menu (`dlgMenu`) | `act:menu` (−200: train, rest, chat), `world:links` (−100: the ride / ferry buttons) |
| `gateCard` | first (D) | the `gate` dialog | `book:vouch` (−10), `loop:fgate` |
| `hud:before` / `hud:after` | emit | around `hudDraw` in `hud()` | `book:pages` (−20), `story:fill` (−10) / `book:endpill`, `goals:tick` (10) |
| `day` | emit (dkey) | `hud()`, the first time it sees a new local day in a session | `act:day` (10: activities' `onDay`) |
| `identity` | emit | `setPlayerName` | `story:fill` |
| `dlg:before` / `dlg:after` | emit | around `dlgDraw` in `dlgRender()` | `settings:bigtext` (−20), `bag:focus` (−10), `install:one-prompt` / `bag:fit` |
| `bagTiles` | filter (pockets[]) | `bagPockets()` (`bag.js`) | `act:bag` (10: activities' `bagTile`) |
| `settingsSaveRows` | filter (rows[], D) | end of `saveRows` (`settings.js`), Ayarlar › Kayıt | `whimia:save` (the Whimsia note and Back row) |
| `outLinks` | filter (items[], { where: 'title' \| 'bag', back, opt, D }) | `showTitle` (`opening.js`, under the links) and `bagOuts` (`bag.js`, the bag's top level, never in a card): `{ act, tr, en, key, icon }` buttons; a tap or the key runs `act` | `whimia:out` (Whimsia'ya dön · Back to Whimsia, key B) |
| `titleWanted` | first () | `titleWanted` (`opening.js`): true shows the title even in automated (webdriver) runs | `whimia:title` (a portal entry never skips the title) |
| `titleArrive` | first ({ back }) | start of `showTitle` (`opening.js`): HTML of a card the title opens with (its button is `data-tt="go"`) | `whimia:arrive` (the portal arrival card, once per session) |
| `morningRows` | filter (rows[]) | `morningRows` (`loop.js`), before the cut to 3 | — |
| `tile:exit` | first (x, y) | `mapExit` (`world/nhouse_paint.js`), after each step | `world:links` (edge and door tiles) |
| `tile` | first (x, y) | `onTile` (`beats.js`), after each step | `road:page`, `act:tile` (10: harvest's tall grass) |
| `keyBlocked` | emit (p) | `keyStep` (`keys.js`) when the step is blocked | `world:edges` (walk off the edge at an exit) |
| `thing` | first (k) | top of `openThing` (`world.js`), before the stop's link | — |
| `teach` | first (n) | top of `teachNext` (`story_engine.js`) | `road:pieces` |
| `look` | first (x, y) | top of `objAt` (`talk.js`) | `world:posts` (−10, signposts), `road:look` |
| `paint` | emit (ctx, map) | `paintStatic` (not for the `'trees'` layer) | `world:paint` (−10: cliffs, signposts), `road:paint` |
| `drawSpots` | filter (items[], x, cx, cy) | end of `drawSpots` (`beats.js`) | `world:gates` (−10, closed exits), `road:goats`, `act:draw` (10), `cat:draw` (100: her item goes first) |
| `travel:arrive` | emit (area, how, from) | `goArea` (`world.js`): `'ride'`, `'door'`, `'walk'` | `road:walked` (−10), `chapter:arrive` (the chapter's arrival card, once) |
| `questPrep` | emit (q, g) | `openNpc` (`game.js`), when a quest dialog opens, after `copt` | `careers:q4` (Ali's q4 takes your career's line) |
| `npcAt` | first (x, y) | `npcAt` (`game.js`), when no map person stands there | `cat:home` (Tarçın at her spot, before she joins you) |
| `frame` | emit (dt) | `loop` (`game.js`), after `pillTick`, before `draw` | `cat:step` (her daily spot, following you) |
| `walked` | emit (x, y) | `step` (`game.js`): the tile you just left | `cat:trail` |
| `poke` | first (x, y, how) | `tapWorld` (`'tap'`), `interact()` in `keys.js` (`'face'`, then `'near'` with your own tile) | `act:poke` (10: activities' `onInteract`; the cat's card) |
| `dlg:shown` | emit (el, D) | `dlgDraw`, right after the dialog's HTML is in | `cat:portrait` (paints her canvas) |
| `heart` | emit (id, n) | `bumpRel` (`friendship.js`), when someone's hearts go up | `goals:heart` |
| `wordLevel` | emit (tr, lv) | `wordGain` (`bag.js`), when a right answer lifts a word a level | — (G1: evolved forms) |

Folded instead of hooked (one override each): `teachNext` (the `story_engine.js` version is the only one; the old one is `teachLegacy` in `teach.js`), `dlgTeach` (only the `story_engine.js` one; an area's `others` text, e.g. `MAPS.road.others`), `dlgHint` (knows walk objectives with an `exit`), `bookHtml` (only the `book.js` one); `gossip` is gone (`bookPrompt` says who heard what).

