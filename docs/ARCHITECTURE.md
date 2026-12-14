# Ek — architecture

This explains how the game is put together, so you can find things and change them safely. For visual rules see `DESIGN.md`; for problems and tech debt see `docs/AUDIT.md`.

## 1. The big picture

- **One HTML file.** `build.py` inlines the engine (`core.js`) and the app (`app.js` + `game*.js` + `gloss.js`) into `template.html`, which also holds all CSS. There are no dependencies, no bundler and no framework.
- **Two runtimes.**
  - **claude.ai artifact:** `window.claude.use(name)` gives the capabilities `sample` (ask Claude), `tts`, `dictation`, `db` (per-user cloud docs) and `user`.
  - **Standalone:** `shim.js` provides the same `window.claude.use` surface. AI calls go straight to the Anthropic API with the player's own key (stored in localStorage `ek.ai`) or to a proxy (`server/server.js`). Saves stay in localStorage. TTS uses `speechSynthesis`, and there is no dictation.
- **Everything degrades.** With no AI, conversations fall back to scripted multiple choice and lookups use only the local dictionary.
- **The page started as a study app** (Today / Drills / Talk / Rules / Me views in `app.js`) and became a game. The app views still exist behind the game. "World" is the default view, and the tab bar is hidden.

## 2. Files

| File | What it holds |
|---|---|
| `template.html` | Markup shell and **all CSS**: base app styles, then the game skin, then many appended `<style>` blocks (later blocks override earlier ones). |
| `core.js` | `EK` engine: Turkish morphology (`findRoot`, `build`, vowel harmony, consonant softening), curriculum units (`UNITS`, `UPOOL`, `RULE`), drill bank, `loose()` text normalizing. Tested by `test.js`. |
| `hooks.js` | **First file of the game block.** The extension points: `hooks` (`on`/`emit`/`first`/`filter`/`list`), `dialog(kind, render, {sbk})`, `action(name, fn)` / `actionPrefix(prefix, fn)`, `DECOR_PAINT`. See §10. |
| `app.js` | State `S` and persistence (localStorage `ek.v1` + cloud `db`), SRS (`record`, `grade`, `dueCards`, `addCustom`), XP and streak, routing (`go`, `VIEW`), the legacy app views (Today, Drill session, Hands-free, Talk, Rules, Me/settings), Claude plumbing (`askJSON`, `stream`, `persona`), dictation, and the global click/keydown handlers. `/*__GAME__*/` marks where the game code is inlined. |
| `world.js` | **The world registry** (right after `game.js`): `MAPS`, `CURMAP`, `defineArea`, `useMap`, `areaTop`, the link graph (`link`, `LINKS`, `useLink`, `openThing`, `atDoorstep`, the `tile:exit` / `keyBlocked` / `npcMenu` handlers), `routeTo` / `routeHint` / `goObjective`, arriving (`goArea`, `travel`, `enterMap`), fast travel (`visitedAreas`, `fastTargets`, the `fast` dialog), `worldCheck()`. See §4. |
| `world/areas/*.js` | One file per area (`village`, `liman`, `kadikoy`, `nhouse`, `road`): `defineArea({ grid, buildings, decor, npcs, stops, doors, … })`. `liman`/`kadikoy`/`road` also hold their people (`LNPCS`, `KNPCS`, `RNPCS`). |
| `world/links.js` | The whole link graph in one place: the dolmuş, the ferry, Nermin's door, the coast road's two edges. |
| `chapters.js` | **The chapter registry** (right after `world/links.js`): `defineChapter`, `CHAPTERS`, `chapterOf` / `chapterOfQuest` / `areaOf` / `isFinale`, the `arrive` and `chapterEnd` cards, `journey()`, `trainerId` / `trainerPlace`, `morningWho` / `morningLine`, `restLine`, `stoneGateLine`, the book's sections (`bookParts`), the bag's map rows (`mapRows`), `storyProgress`, `chapterCheck()`. See §5. |
| `chapters/*.js` | One `defineChapter` per chapter (`village`, `liman`, `istanbul`), loaded after `story_road.js` so they can point at the writers' card data (`LIM_CARDS`, `K3CARD`). |
| `game.js` | World engine: the village's people (`NPCS`, `NPC`), `QUESTS`, `objective()`, markers, pixel art (`sprite`, `drawPerson`, `paintStatic`, houses), the loop (`loop`, `step`, `draw`), walking (`pathTo`, `tapWorld`), dialogs (`openNpc`, `dlgRender`, `closeDlg`), conversation turns (`npcTurn`, `questWin`), the bag, import, and `gameAct` (the switch for every `data-act="g-…"`). |
| `game2.js` | Careers, the word list (`WORDS`/`WDX`) and word "evolution" chains, Ek stones (grammar runes), the cat Tarçın, the original boss data (`BOSS`), the dialog kinds `career`, `cat`, `catch`, `bossintro`, `rune`, `start`, `place` (registered with `dialog()`), Kese sheet, `nextSetup` (what dialog should show next). |
| `game3.js` | Limanlı (chapter 2) quests, the ride dialog, look-tags (`objAt`, `showLook`), conversation header `dhead`, `exchange`, word diffs (`wdiff`), relationships/hearts (`bumpRel`), adaptive difficulty (`skill`, `tier`, `adapt`). |
| `game4.js` | Story beats (`STORY`, cutscenes), energy, pouch and word moods (wild/calm/tame/loyal/restless), spots and tall grass, **wild-word catching** (type the Turkish), the pause menu, daily chat topics. |
| `game5.js` | Istanbul: district picker (`DISTRICTS`, `pickerBack`), Kadıköy's quests and levels. |
| `game6.js` | Onboarding: Nermin's letter, the nazar, arrival, import, first-time tips (`TIPS`, `tip()`). |
| `game7.js` | The village's east side (its terrain is in `world/areas/village.js`): Fadime and Yusuf, side quests and words, Nermin's old-house story. |
| `game8.js` | Keyboard: held-key walking, Space/Enter interact, spatial focus navigation in dialogs (`navKey`, `navGo`, `autoFocus`). |
| `game9.js` | Conversation grades (thumbs), the goodbye card, `byeChat`. |
| `game10.js` | Learn-from-the-town (`TEACH`, `teachNext`, lesson cards), nudges, notes, idle detection, the shy cat, typed quick reactions, `T` key. |
| `game12.js` | Chiptune audio: `chip(kind)` sound effects (`sfx` routes here) and the music sequencer (`SONGS`, sections and form). |
| `game13.js` | **In-world training** (card types: type, pick, hear, say, fix), Nermin's desk dialog, doors (`openDoor`: a door link, or the area's `doors` text), gender pick, the nazar hint button, NPC wandering, extra sounds and footsteps. |
| `game14.js` | Pixel icons (`pxIcon`, `pxIcon2`: thumbs, hearts, tea glass, book, flame), your line in a chat (`myBadge`), the mute button. |
| `game15.js` | Nermin's room: its painter (`paintNermin`), look tags, `mapExit` (the `tile:exit` hook). |
| `game16.js` | Storybook QA tool. |
| `story_road.js` | Content for the coast road between Çamlıköy and Limanlı: its five people (`RNPCS`), side quests `rq1`–`rq3`, pieces, pages (`rq1`, hidden `rsec`), lines, `ROAD_TXT`, and the `road1` / `rwalk` / `rsec` story beats. Loaded after `story_pages.js`, before `story_engine.js`. |
| `road.js` | The coast road's engine (loaded after `book.js`; its map is `world/areas/road.js`, tile `K` = cliff; its edges are links): `dolmusOk()` (the dolmuş opens once you've walked into Limanlı), `g.walked` on arrival, the exit arrow, road lesson pieces, goats, the hill secret, look tags, `SONGS.road`, storybook states. |
| `game18.js` | The opening: title screen; **Ayşe's first talk is the onboarding** (`helloInit`/`helloTurn`/`helloPick`: she asks "Adın ne? Nerelisin?", the name and home are read from the answer by `parseWho` and the AI judge, then kızım/oğlum/just-my-name and the level as reply chips; `helloFill` is the "Benim adım ___." fill-in for beginners); villagers met before her point the way (`needsMeet`/`openMeet`); the first visit runs as one scene (`flowAfterQ1` → pouch cut → `cutThen` → q2 give); starter words (`STARTER`), the first-words objective and the word-level bakery (`breadInit`/`breadTurn`); voices; the learn moment; Sözlerim. |
| `game17.js` | Battle mode for boss interviews (`renderBattle`, `bossStart2`, `BOSS2`, modes, battle music) and old-save migration. |
| `gloss.js` | Tap any Turkish word: local dictionary (`FW` + engine roots + game words), background prefetch of meanings with the quick model (`preScan`/`preRun`), the popup. |
| `shim.js` | Standalone stand-in for `window.claude`. |
| `tts-shim.js` | Standalone neural voice (`/api/tts`), browser voice on any error or 429. |
| `account-shim.js` | Standalone accounts: `user`/`db` capabilities backed by `/api/save`, and `window.ekAccount`. Only when the server sets `window.EK_ACCOUNTS`. |
| `server/server.js` | Railway proxy for AI calls with a per-IP hourly limit and the daily budget. |
| `server/tts.js` | Google Cloud TTS proxy with a line cache. |
| `server/accounts.js` | Postgres (only with `DATABASE_URL`): players, save codes, saves, credits. See §9. |

## 3. State and saves

- `S = { cards, settings, log }` lives in memory, is mirrored to localStorage `ek.v1`, and syncs to the cloud `db` under `data/users/<uid>/`:
  - `settings` (newest `t` wins, except that a save without the intro, or with fewer quests *and* less XP, never replaces one that has more; a deliberate new game sets `settings.reset`)
- The world waits for the cloud read (`initCloud`: 3 tries, 8/12/16 s, then local). After a merge, `afterMerge()` re-runs `migrateSettings`/`migrateSave`/`applyIdentity`. Standalone (`shim.js`) starts at once, local only, unless the server has accounts (`account-shim.js` sets `window.ekAccount` and provides `db`): then it waits for the cloud read like the artifact.
  - `log` (per-day stats, merged by max)
  - one doc per card `c<hash(id)>` (newest `t` wins, `del:1` tombstones)
- **Game save** = `S.settings.game` via `game()` / `persistGame()`. Main fields:

| Field | Meaning |
|---|---|
| `intro`, `gender`, `start`, `career` | Onboarding choices (`start`: new / some / lots; `gender`: f / m / n = "just my name", neutral tokens). Gender and level come from Ayşe's first talk; career after the bread (q2b) |
| `hiName`, `hiDone`, `greet` | The first talk heard your name from you / finished; villagers who already pointed you to Ayşe |
| `name`, `from` | The player's first name and (optional) home, set by `setPlayerName` / `askName` (`game13.js`). `applyIdentity()` (`game17.js`) writes them into q1 and the boss; `fromAbl()` builds the ablative (Berlin’den, Paris’ten) |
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

- **Cards** (`S.cards`, spaced repetition via `record(id, unit, 'good'|'again')`). The id prefix says where a card came from:
  - `z:<word>` — a caught wild word. Its strength drives the word's mood and "evolution".
  - `n:<word>` — seen in the wild but not caught yet.
  - `p:<hash>` — a phrase learned from a quest or a villager.
  - `f:<hash>` — your corrected line. `d.tr` is the better version, `d.en` is **what you originally said**, and `d.why` is the note. Training shows these as "fix-it" cards.
  - `w:<hash>` — a word saved from the dictionary popup.
  - `s:<hash>` — your personal script lines (legacy).
  - Plain ids — engine curriculum units.

## 4. The world

- **Areas** (`world.js`, `world/areas/<id>.js`): `MAPS` holds `village`, `liman`, `kadikoy`, `nhouse`, `road`. Each is written by `defineArea({ id, name, desc, grid, legend?, buildings, decor, npcs, spawn, stops, doors, obj?, parent?, bg?, paint?, song, sub?, others?, picker?, seen?, resources, solid: { extra, walk } })`:
  - `grid` is the final terrain, one string per row (`tools/map_dump.py` prints it; tall grass `h` included). `legend` maps a grid letter to a tile code.
  - `SOLID` = `areaRuleSolid` (tiles `TowtFKXW`, buildings, bus stops minus their top row, decor except walk-through kinds, room objects) + `solid.extra` − `solid.walk`. Wild-word spots make their own cell solid when they're placed.
  - `stops`: `{ kind: 'bus', x, y, w, h }` (drawn, looked at, solid and lane-marked from this) or `{ kind: 'ferry', decor: 'ferry' }`. `doors: { 'x,y': [title, text, 'nap'?] }` is what a building's door says (keyed by its top-left). `seen(g)` seeds `g.visited` for old saves.
  - The map object keeps the old shape: `TER`, `SOLID`, `BLD`, `NPCS`, `DECOR`, `OBJ`, `spawn`, `w`, `h`, `bus`, `parent` (interiors count as their parent: `areaTop()`), `bg`, `paint`. `useMap(id)` swaps the globals `TER/BLD/SOLID/NPCS/DECOR/MW/MH/CURMAP`.
- **Links** (`world/links.js`): one graph. `link({ id, kind: 'ride' | 'ferry' | 'door' | 'walk', from, to, npc, stop, picker, lines, menu, at, spawn, hint, blocked(from), note(key), first(from, how), by, fast, cost, pri })`.
  - **ride / ferry**: the `npc` on each side takes you; tapping the `stop` uses the link (`openThing`), or the `picker` (the İstanbul districts) for the ferry; a closed side shows `{ kind: 'blocked', what: reason }` (`BLOCK[reason]`). The people offer it in their menu (`npcMenu`, `menu[side]`). The ride card's lines are `RIDE[lines[to]]`.
  - **walk**: `at[side]` is a list of edge tiles. Stepping on one (`mapExit` → the `tile:exit` hook), or holding a key against the edge there (`keyBlocked`), walks you over with a fade to `spawn[other side]`. A closed side (`blocked` → `note(reason)`) shows a note and steps you back.
  - **door**: `at[side]` is a doorstep `[x, y]` under a building (opening that door uses the link; stepping on the doorstep runs `first` only) or a tile code inside (`'D'`: stepping on it leaves).
  - Today: the dolmuş (village ↔ Limanlı, closed until q8, then `'walk'` until you've walked the road: `dolmusOk()`), the ferry (Limanlı ↔ Kadıköy after l6), Nermin's door, `road-w` (village 35,7 ↔ road west end, after q1), `road-e` (road east end ↔ Limanlı 0,7, after q8).
- **Edges you can see** (`world.js`): every map edge you can walk to is an exit; everywhere else there's a visible barrier (trees, a fence, water, or cliff rocks, tile `K`, painted on any map by `paintCliffs`). `worldCheck` fails on an edge tile that is reachable but isn't an exit. Each link end can have a waypost, `post: { area: { at, dir?, tr, en, dx?, dy?, below? } }`: a painted signpost when it has a `dir` (tap it to read it: the `look` hook), and a small plate (`#wps .wp`, placed each frame by `placePosts` from `draw()`, hidden while a dialog is open) saying where it goes, Turkish first. While a walk link is closed from that side, its plate shows `lock[area]` ("Henüz değil · Not yet — Ayşe Teyze seni bekliyor") and a wooden gate stands across the path at the edge (the `drawSpots` filter). `tools/edge_shots.py` screenshots every corner, edge middle and exit at phone and desktop width.
- **Routes:** `routeTo(from, to)` searches the open links (fewest hops, then `cost`, then `pri`); `routeHint(from, to)` is the first step for `objective()` when the next quest is in another area: `{ npc, travel, to }` for a ride or ferry, `{ exit: [x, y], walk, travel, to }` for a walk or a door. The pill, `g-next` and "Beni götür" go there (`goObjective`); an arrow marks the exit tile (`road.js`).
- **Arriving:** `goArea(to, { how, pos, face })` (`travel(id)` = a ride to the spawn, `enterMap(id, pos, face)` = a door). It marks `g.visited`, then emits `travel:arrive (area, how, from)`; if no handler opened a card, a ride or a walk toasts the name and runs `nextSetup`.
- **Fast travel:** `fastTargets()` = places you've visited that a route of open `fast` links reaches, with both ends of every link visited. The bag's Harita pocket shows "Yolculuk · Travel" → the `fast` dialog → `travel(id)`.
- **`worldCheck()`** (`tests/registry_check.py`): grids are rectangles; spawns, link spawns and edge tiles are walkable; every person, spot and door can be reached from the spawn; edges are on the map edge; doors sit under a building; stops have what they need; every area is reachable from the start when every link is open; every quest's map is an area.
- **Tile codes:** `T` tree, `o` olive, `w` water, `g` grass, `f` flowers, `h` tall grass, `p` path, `r` road, `q` stone, `s` sand, `d` dock, `G` football field, `v` vegetable garden, `t` tea table, `F` fountain. In interiors: `k` floor, `W` wall, `X` frame, `D` door.
- **Loop:** `loop → step(dt)` (walking, keys, camera) `→ npcWander → pillTick` (idle hint, cat placement) `→ draw()`. `paintStatic()` pre-renders the map, and dynamic things (people, spots, grass sway, water) draw each frame.
- **Interaction:**
  - Tap: walk to it, then act (`tapWorld`, `walkToNpc`, `walkToSpot`, `W.doorGo`). Mouse clicks on the map are ignored on desktop.
  - Keyboard: face it and press Space (`interact()` in `game8.js`). Walking into a door opens it.
- **Markers:** `!` = whoever is next in the story (`objective().npc`), `?` = level gate, `★` = daily request, `…` = has something to say.

## 5. Chapters, quests and conversations

- **Chapters** (`chapters.js`, `chapters/<id>.js`): `defineChapter({ id, n, name, sub, lockedLabel, unlock(), areas, hub, quests: { prefix, finale, finaleBy }, greeter, morning, trainer: { npc, place }, restLine?, stonegate?, friendGate?, doneText, legacyArrived?, cards: { arrive?, end? }, map, book, local })`.
  - `village` (Çamlıköy: `village`, `nhouse`, `road`), `liman` (Limanlı), `istanbul` (`kadikoy`). The coast road is a transit area of the village chapter with its own `local.road`: Şükriye greets you there in the morning, the AI-rest line is the default one, it has its own book section ("Sahil yolu") and its own Harita row.
  - `chapterOf(area)` (interiors count as their parent; unknown areas → the start's chapter), `areaOf(q)` (`q.map` or the start area), `chapterOfQuest(q)`.
  - **Cards.** `arrive: { plate?, p: [html…], btn? }` shows once per chapter when you arrive by ride or walk (`chapter:arrive`, `g.arrived[id]`): Limanlı's is the writers' `LIM_CARDS.arrive`. `end: { lead, h2, p, note?, btn?, btnEn?, act?, v?, wide?, journey? }` is the `chapterEnd` dialog: a finale quest's reward / idiom / boss victory button is `g-chapter` (`isFinale(q)`: the village's `q7`/`q8`); a chapter with `finaleBy: 'story'` opens it from a story beat (`chapterEndLater(id)`, Limanlı from Necati's beat, rendered from `K3CARD`). İstanbul's end card (`K3CARD.end`) is only a storybook state so far. Every card is a storybook state.
  - Read from the registry: the objective's done text (`doneText`), `journey()` (the chapter strip), `trainerId()`/`trainerPlace()`, the morning card (`morningWho`, `morningLine`), `restLine()` (`claudeErr`), `stoneGateLine(q)` (`q.sgate`, else the chapter's `stonegate`), `FGATE` (from `friendGate`; its `map` is the hub), the book's sections (`bookParts`, `bookPartOf`, `bookPartName`), the bag's Harita (`mapRows`), the title screen's progress (`storyProgress`). Music is the area's `song`.
  - **`chapterCheck()`** (`tests/registry_check.py`): areas exist and belong to one chapter each, every top-level area is in a chapter, greeters and trainers are people with lines, finales are the chapter's quests and have an end card, quest ids match the chapter's prefix (or `qf`, `qc_`, `dly`, `g:`), cards have their text.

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
- **The boss** (`game17.js`, `BOSS2`) only asks what the village taught.
  - Modes come from `tier()`: `easy` (English shown, no timer), `pick` (timer 14s), `type` (judged by Claude, 30s).
  - A miss costs a heart, teaches the right answer and waits for Devam.
  - Victory pays quest XP + 50 per heart left + an Ek stone + the letter.

## 6. Words, energy, training

- **Wild words:** sparkles and spots (rocks, pots, baskets…) or tall grass. You see the English and type the Turkish. A miss reveals the word, which escapes until tomorrow, and adds an `n:` card.
- **Pouch:** wild + restless words count toward its size. You calm them only by **training**.
- **Training** (`trainStart(opt)`) runs at Nermin's desk (walk into her house), at other towns' teachers, or from the bag → Nazar.
  - 8 cards, picked by `trainIds()`: wild words first, then seen, due, phrases and fixes. `opt.focus` narrows to specific phrases.
  - Card modes: `type`, `pick` (listen, keys 1–4), `hear` (type what you hear), `say` (mic), `fix` (correct your old line).
- **Energy:** 5 tea glasses. Searching a spot or a wrong wild guess costs 1. Tea, food or a nap at Ayşe's restores it, and it refills daily.
- **Levels:** `lvXP(n) = 100·n·(n−1)`. The village gates are Lv 2 for `q4` and `q7`.

## 7. UI building blocks

- **Dialogs** render into `#dlg` via `dlgRender()`, which draws `DIALOGS[DLG.kind]` (registered with `dialog()` next to each kind's code; the core kinds are in `game.js`). See §10.
- **Boss** renders into `#battle` instead (`renderBattle`). **Panels** (Kese, journal, log) use `sheet(html)` → `#sheet`.
- **Actions:** every button is `data-act="g-…"`, handled in `gameAct(a, t)`: registered prefixes and actions first (`g-tr*` → `trainAct`, `g-bag-*` → `bagAct`, `g-set-*`/`g-sv-*` → `svAct`, book, loop, road, bag and settings actions), then the core switch. See §10.
- **Keys:**
  - World keys: `worldKeys` in `game8.js`.
  - Dialog keys: `navKey`. Arrows move focus spatially, Enter/Space picks, 1–9 picks options, Esc backs out.
  - `T` shows the English, `H` gives a hint, `N` toggles music, `` ` `` opens the storybook.
- **Sound:** `sfx(kind)` → `chip(kind)` (`JINGLES` in `game12.js` and `game13.js`). Music: `SONGS[MUSX || CURMAP]`; `MUSX = 'battle'` during boss fights. It pauses while the mic listens.
- **Lookups** (`gloss.js`): every Turkish word in a dialog is wrapped in `.tw` and is clickable. Meanings are prefetched per line with the quick model and cached in localStorage `ek.gloss`.

## 8. Claude usage

- `askJSON(prompt, modelTier='default'|'quick')`. In the artifact the model is picked by claude.ai; standalone defaults to `claude-haiku-5-5` (`EK_MODEL` on the server).
- **Prompts:** `persona()` (level and gender aware), `npcLevel()` (tier), `relPrompt(n)` (what this NPC remembers about you).
- **Quick-tier calls:** word lookups, prefetch, judging typed reactions and boss answers.

## 9. Standalone accounts and credits

Only when the Node server has `DATABASE_URL`; without it the server keeps its in-memory budget and none of this exists (the page has no `window.EK_ACCOUNTS`, so `account-shim.js` does nothing and the game is local-only, as on a `file://` page).

- **Player:** an httpOnly cookie `ek_p` (random 32 bytes, `SameSite=Lax`, `Secure` except on localhost). Only `sha256(token)` is stored. The row is created on first need (a save write, an AI call, a voice line, a save code); `GET /api/save` and `GET /api/me` never create one.
- **Save code:** 6 lowercase words (consonant-vowel-consonant-vowel, ~77 bits), only `sha256` stored. `POST /api/save-code` shows it once (`?rotate=1` makes a new one, the old one stops working and other browsers are signed out). `POST /api/restore {code}` adds a session for this browser (input is forgiving: case, spaces, Turkish letters); 10 tries per IP per hour, generic `400 {"error":"invalid"}`.
- **Saves:** `players.save` is one JSONB object of the game's docs (`settings`, `log`, `c<hash>`), `save_rev` goes up on every write. `PUT /api/save/doc/<id>` is what `db.doc(path).set()` does (2 MB total per player, JSON only). `account-shim.js` maps `collection().get()` to `GET /api/save`, so `initCloud`'s read/merge/`afterMerge` runs unchanged.
- **Credits:** every `/api/sample` call and every uncached voice line reserves its worst case, then settles to the real cost, in one Postgres transaction that row-locks the day's `budget`, the player, `usage` and `ip_usage` (always in that order). Free allowance first (`EK_FREE_USD_PER_DAY`, also capped per IP at `EK_FREE_IP_MULT` ×), then `players.paid_usd`; the global `EK_DAILY_BUDGET_USD` is checked in the same transaction. Out of credits → `429 {"error":"credits"}` → shim.js throws `{code:'rate_limited', credits:true}` → `claudeErr` says “Bugünlük kredin bitti…”. Global budget → `429 {"error":"daily limit"}` as before.
- **Tables:** `players` (token_hash, code_hash, save, save_rev, paid_usd), `sessions` (extra browsers), `usage` (player × UTC day: usd, free_usd), `ip_usage` (ip × day), `budget` (day), `payments` (scaffold for Stripe; nothing writes it yet), `migrations`.
- **Client API for a later UI:** `window.ekAccount.me()` → `{saved, creditsLeft}`; `saveCode()` → `{saved, code?}`; `rotate()` → `{saved, code}`; `restore(code)` → `{ok}` or `{ok:false, error:'invalid'|'slow down'|'offline'}` (clears the local copy; reload afterwards).
- **Tests:** `tests/server_accounts.js` (mocked upstreams, throwaway DB) and `tests/standalone_accounts.py` (Playwright against the server).

## 10. Extension points (`hooks.js`)

**Never reassign a top-level function to change what it does** (`fn = function…`, `const f0 = fn; fn = …`). The build fails on it (`check_reassign` in `build.py`; `manifest.json` `"reassign_allow"` is empty). Extend through one of these instead; `tests/hooks_check.py` pins what is registered and checks every hook point is reached.

- **Hooks.** `hooks.on(name, fn, { order, id })` adds a handler; lower `order` runs first, ties keep registration (file) order. `emit` runs them all (a throw is logged, not raised), `first` returns the first result that isn't `undefined`/`null`/`false`, `filter` threads a value through them. `hooks.list()` shows `{ name: [ids] }`.
- **Dialog kinds.** `dialog(kind, render, { sbk })`: `dlgRender()` draws `render(D)` for `DLG.kind`. A kind registers once; `{ replace: true }` takes one over on purpose (the bag takes `pmenu`). `sbk: [[name, () => DLG, run?]]` adds storybook states; the storybook (`game16.js`, `sbkCollect`) appends them when it opens.
- **Actions.** `action(name, fn)` / `actionPrefix(prefix, fn)`; `fn(a, t, v)` with `v = t.dataset.v`. `gameAct` tries prefixes, then names (a later registration of the same name runs first), then its own switch. Return `false` to pass the action on (the bag's `g-book` / `g-music` and the settings' `g-close` only act inside their own card).
- **`DECOR_PAINT[k] = fn(x, R, d, X, Y)`** paints a decor item of kind `k` in `paintStatic` (`decor2` in `game3.js`, `decor3` in `game5.js`, `decor4` in `game7.js`).

| Hook | Kind | Called from | Handlers today (id, order) |
|---|---|---|---|
| `nextSetup` | first () | `nextSetup` (`game2.js`), after its guards | `book:ending` (−20), `loop:morning` (−10) |
| `openNpc` | first (n) | `openNpc` (`game.js`), after the cat/desk/meet/ride checks | `book:moment` (−20), `story:beg` (−10, the q2b word steps) |
| `npcOpened` | emit (n, DLG) | end of `openNpc` | `story:beg` (−10, starts word steps), `book:vouch` (says the vouch line) |
| `npcTurn` | first (D, text) | `npcTurn` (`game.js`): a scene with its own rules takes the line; else `npcAsk` (the AI) | `story:beg` (−20), `opening:hello` (−10, Ayşe's first talk and the bakery) |
| `npcTurn:after` | emit (D, result) | end of `npcTurn` | `story:beg` (keeps a beginner's word chips) |
| `npcPrompt` | filter ({role, memory}, n, q) | the prompt in `npcAsk`: `role` after "Stay in character.", `memory` after the level line (starts with `relPrompt`) | `story:npcx` (role), `book:canon` (memory) |
| `questWin:before` / `questWon` | emit (D, ctx) / (D, win, ctx) | start / end of `questWin` | `book:page` (both: the quest's page), `opening:q1slim` |
| `objective` | filter (o) | end of `objective()` (the old body is `objectiveBase`, which routes with `routeHint`) | `opening:firstwords` (−10), `book:objective` |
| `npcMarker` | first (id, ob) | `npcMarker`, before the ★ daily check | — |
| `npcMenu` | filter (buttons[], n) | end of the person menu (`dlgMenu`) | `world:links` (−100: the ride / ferry buttons) |
| `gateCard` | first (D) | the `gate` dialog | `book:vouch` (−10), `loop:fgate` |
| `hud:before` / `hud:after` | emit | around `hudDraw` in `hud()` | `book:pages` (−20), `story:fill` (−10) / `book:endpill` |
| `day` | emit (dkey) | `hud()`, the first time it sees a new local day in a session | — |
| `identity` | emit | `setPlayerName` | `story:fill` |
| `dlg:before` / `dlg:after` | emit | around `dlgDraw` in `dlgRender()` | `settings:bigtext` (−20), `bag:focus` (−10) / `bag:fit` |
| `bagTiles` | filter (pockets[]) | `bagPockets()` (`bag.js`) | — |
| `morningRows` | filter (rows[]) | `morningRows` (`loop.js`), before the cut to 3 | — |
| `tile:exit` | first (x, y) | `mapExit` (`game15.js`), after each step | `world:links` (edge and door tiles) |
| `tile` | first (x, y) | top of `onTile` (`game4.js`) | `road:page` |
| `keyBlocked` | emit (p) | `keyStep` (`game8.js`) when the step is blocked | `world:edges` (walk off the edge at an exit) |
| `thing` | first (k) | top of `openThing` (`world.js`), before the stop's link | — |
| `teach` | first (n) | top of `teachNext` (`story_engine.js`) | `road:pieces` |
| `look` | first (x, y) | top of `objAt` (`game3.js`) | `world:posts` (−10, signposts), `road:look` |
| `paint` | emit (ctx, map) | `paintStatic` (not for the `'trees'` layer) | `world:paint` (−10: cliffs, signposts), `road:paint` |
| `drawSpots` | filter (items[], x, cx, cy) | end of `drawSpots` (`game4.js`) | `world:gates` (−10, closed exits), `road:goats` |
| `travel:arrive` | emit (area, how, from) | `goArea` (`world.js`): `'ride'`, `'door'`, `'walk'` | `road:walked` (−10), `chapter:arrive` (the chapter's arrival card, once) |

Folded instead of hooked (one override each): `teachNext` (the `story_engine.js` version is the only one; the old one is `teachLegacy` in `game10.js`), `dlgTeach` (only the `story_engine.js` one; an area's `others` text, e.g. `MAPS.road.others`), `dlgHint` (knows walk objectives with an `exit`), `bookHtml` (only the `book.js` one); `gossip` is gone (`bookPrompt` says who heard what).

