# Nazar: the bag, the HUD and settings (rework design)

Status: proposal, 2026-12-13. (File names updated to the engine/pack layout in refactor S7: `words.js`, `beats.js`, `opening.js` … are in `engine/core/`; `docs/ARCHITECTURE.md` §2 maps the old `gameN.js` names. Line numbers into the old files were dropped; the others have drifted since.) Owner's request: "add a bag/settings and all of that rework… it feels pretty out of the game and confusing at the moment."

This follows `DESIGN.md` (one font, fixed type scale, pixel icons, no emoji, Turkish first, key and tap for everything, an sfx on every state change, one card at a time, no scrolling) and builds on the loop in `docs/GAME_DESIGN.md`: collect words, train them like a team, win grammar stones, open areas.

Screenshots of today's UI that this was checked against are in `/private/tmp/claude-501/-Users-elijahmurray-Development-ek-turkish-quest/c32e0389-4c7d-4fe0-ac4f-a5103bff7c0e/scratchpad/bagdesign/` (`m-*.png` at 390px, `d-*.png` at 1280px).

## The decision in short

- The bag becomes **one framed panel with six pockets**, like Stardew's menu: Kelimelerim, Günlük, Nermin'in Kitabı, Ek Taşları, Harita, Ayarlar. Esc opens it; every pocket is a page in the same frame.
- **Nothing in the bag ever leaves the world view.** The scrolling sheets (`#sheet`) and the old study app (`go('me')`, `go('talk')`, `go('rules')`, `go('today')`) stop being reachable.
- Kese, Sözlerim and the Sözdex merge into **Kelimelerim · My words**, a paged collection where every word shows a level and a mood.
- Practice talks, training and stone trials are **things you do with people and places**, not menu items. The bag only shows state and points the way.
- Settings shrink to three small pages in game style: Ses, Oyun, Kayıt. Save codes get their first UI here and on the title screen.
- No save-format change.

---

## 1. Problems today

| # | Problem | Where |
|---|---|---|
| 1 | The bag is a grid of ten text tiles with no icons. Collection, journal, an action (review), a toggle (music), settings and feedback sit side by side with equal weight. | `dlgPMenu`, `beats.js`; `.pm` in `template.html:517` |
| 2 | Four different surfaces open from it. Tiles 1, 4 and 5 open a scrolling bottom sheet (`#sheet`), tiles 2 and 3 open a dialog, tile 6 starts an activity, and tiles 7 and 9 leave the game for the old study app. | `gameAct`, `game.js:858-916`; `sheet()`, `words.js` |
| 3 | **Ayarlar leaves the game.** It opens the "You" page: a different palette (blue bars, white background), a "◀ World" button, a streak badge, about 5 screens of scrolling, and English-only labels. It mixes stats, a forecast chart, "Your script", import, 8 settings, rule mastery, a deletable card list, JSON backup and the QA storybook. | `vMe`, `app.js:855-888` |
| 4 | **Hayal leaves the game** for the "Talk" page ("Claude plays a character…", Simple/Natural, "Break down", "Ask"). | `vTalk`/`vConv`, `app.js:598-720` |
| 5 | Other exits to the study app: "Dilbilgisi notları" in the book (`go('rules')`, `book.js:351`), "Today's path" in the journal (`go('today')`, `game.js:898`), "Practice my words" on a word (`startDrill`, `game.js:870`), stone trials and the placement test (`startDrill`, `words.js`). | as listed |
| 6 | **One name, several things.** "Nazar" is the bead, the hint button, the game title and the review tile. "Kese" is the HUD pill (wild-word slots), and also the title of the whole word index. The same list is called Kese, "Word index" and Sözdex. "Nermin's Book of Words" (the desk, `train.js`) is not "Nermin'in Kitabı" (the pages, `book.js`). "Çanta" (the menu) is not `openBag` (the journal). | `beats.js`, `words.js`, `game.js:749`, `train.js` |
| 7 | The word index scrolls through 109 tiles, most of them "? ? ?". Word moods use four names (Yabani, Sakin, Evcil, Sadık) plus Huzursuz, shown as dots and an off-palette blue chip. There is no word level or XP anywhere, though the loop depends on them. | `openSozdex`, `words.js` |
| 8 | The journal is a long scrolling character sheet: level, career, three buttons, Skills, Journey, the book, "How people talk to you", People, Quests, Phrasebook. English headings, more than three type sizes. | `openBag`, `game.js:743-757` |
| 9 | The HUD shows "Kese 0/5" permanently, even when it means nothing, and "☰" for the bag. Nothing shows restless words or today's requests, so the daily loop is invisible after the morning card. | `hud`, `game.js:546-553` |
| 10 | Accounts are live (`window.ekAccount`: `me`, `saveCode`, `rotate`, `restore`) but have **no UI at all**. The only backup is copy-pasting raw JSON. A returning player on a new device can't restore from the title screen. | `account-shim.js:65-77`; `vMe` "Backup" |
| 11 | Sub-copy is English-first ("3 phrases you've learned", "Settings & backup", "Review what's due"). | `beats.js` |
| 12 | Back behaviour differs: the book returns to the bag, sheets close to the world, phrases return to the bag, settings needs "◀ World". | `bkBack`, `book.js:100-106`; `peek-close` |

---

## 2. Information architecture

### The object

It is **Nermin's old leather satchel** (*Nermin'in çantası*). The player just calls it **Çanta · Bag**. The panel's header is drawn as a leather flap with a brass clasp (pixel art, wood and gold tokens); the body is the usual paper. The HUD button shows a small pixel satchel instead of `☰`.

No new story beat is needed. One line is enough, said by Ayşe Teyze in the intro where the nazar is handed over: "Bu da Nermin'in çantası. Artık senin." (optional, B6).

### Six pockets

| # | Pocket | Turkish · English | Holds | Replaces |
|---|---|---|---|---|
| 1 | Words | **Kelimelerim · My words** | Every word you own with level, XP, mood, rarity, forms; phrases as a second tab; filtered by area | Kese tile and sheet, Sözlerim, Sözdex, "Word index", Phrasebook list in the journal, the deck list in `vMe` |
| 2 | Journal | **Günlük · Journal** | Today (the daily loop), To do (quests), People (hearts), Goals | `openBag` sheet, `vToday`, stats in `vMe`, the morning card's content on demand |
| 3 | Book | **Nermin'in Kitabı · Nermin's book** | Story pages by chapter, the last letter | same dialog (`dlgBook`), now inside the frame |
| 4 | Stones | **Ek Taşları · Grammar stones** | Badges; each stone opens its grammar note | `openStones`, `openTrials` sheets, `vRules`/`vRule`, rule mastery list in `vMe` |
| 5 | Map | **Harita · Map** | Areas, what each holds, where the trials are, fast travel | "Journey" strip in the journal, `imap`, the planned "Yolculuk · Travel" tile (S2) |
| 6 | Settings | **Ayarlar · Settings** (gear, set apart at the right) | Ses, Oyun, Kayıt | `vMe`, Müzik tile, Geri bildirim tile, JSON backup |

### What moves out of the bag

| Today | Goes to | Why |
|---|---|---|
| "Nazar · Review what's due" tile | The **Çalış ▶** button on Kelimelerim, the restless chip on the HUD, Nermin's desk and trainers | Training is something you do to your words, so it sits with them. |
| "Hayal · Practice talks" | **Prova · Rehearsal** with a trainer or at Nermin's desk (see 3.8) | Talking happens with people. |
| "Müzik" tile | Ayarlar › Ses (the `N` key and the HUD speaker stay) | It's a setting. |
| "Geri bildirim" tile | Ayarlar › Kayıt › *Bize yaz · Write to us* | Not part of the world. |
| "Test out" (placement) button on the stones sheet | Ayarlar › Oyun › *Daha önce çalıştın mı?*, and the first trainer's menu | It's a one-time shortcut. |
| "Today's path" button | Günlük › Bugün | Same purpose, in game. |
| "Your script" and "Topics for conversations" (`vMe`) | Nermin's desk › *Kendini anlat · Tell about yourself*; the lines land in Kelimelerim › Sözler tagged `SEN` | Writing about yourself at her desk fits the world. |

### What is cut

Daily XP goal, "new items per day", "focus rules" chips, the 7-day forecast chart, "% right this week", the Word lab, "Break down" and "Ask" tabs. Defaults stay in `S.settings`; the controls disappear. The nazar's long-press gloss (`gloss.js`) already covers "what does this word mean".

### One name per thing (glossary)

| Name | Means exactly | Stops meaning |
|---|---|---|
| **Nazar** | The bead on your wrist that gives hints (and the game's title) | Review. The review tile is gone; the verb is **Çalış · Practice** everywhere. |
| **Çanta · Bag** | The whole menu panel | The journal (`openBag` is retired). |
| **Kelimelerim · My words** | The collection of words and phrases | "Kese" as a list title, "Sözdex", "Word index". |
| **Yeni · New** | A word you caught but haven't practised (today's "wild in the pouch"). New words take one of N slots. | "Yabani/Wild" as a mood label, "Kese 3/5". The limit reads **Yeni 3/5**; the full card reads *Çantan doldu · Your bag is full of new words*. The word "Kese" leaves the UI. |
| **Huzursuz · Restless** | A word that is due and wants practice | "missed you" stays only as flavour text. |
| **Sakin · Calm** | Any word that isn't new or restless | Evcil, Sadık. The level number replaces them. |
| **Lv** (on a word) | 1–10, from memory strength | The four stage dots. |
| **Sözler · Phrases** | Whole lines you've learned | "Sözlerim", "Phrasebook". |
| **Nermin'in Kitabı** | The story pages only | The word counter. The desk copy changes to "…kitabı açık duruyor — 12 / 32 sayfa". |
| **Ek Taşı · Grammar stone** | A badge for one grammar rule | "rune", "Ek stone". |
| **Taş sınavı · Stone trial** | The match where you win a stone (the "gym") | "trial"/"gym"/"debate" used loosely. |
| **Dilbilgisi notu · Grammar note** | The explanation behind one stone | The separate "rules" app. |
| **Prova · Rehearsal** | A practice scene with a trainer | "Hayal", "Talk". |
| **Günlük · Journal** | Today, to do, people, goals | "character sheet". |
| **Kayıt kodu · Save code** | The code that carries your game to another device | "backup". |

`GAME_DESIGN.md` says word levels show "in the Kese"; update that line to "in Kelimelerim" when this ships.

---

## 3. Screens

### 3.0 The frame (all pockets)

**Purpose:** one place, one layout, one way back.

It is a `#dlg .dbox` with class `bag`: wood border, paper fill, bottom of the screen. Height is **fixed** at `min(74vh, 620px)` so the box doesn't jump between pockets. On desktop (≥900px) it is 640px wide and centered. Content never scrolls; lists page.

```
┌────────────────────────────────────────┐
│▛ leather flap ▜                        │
│ [▣ Kelimelerim] ▤  ▥  ◆  ▦        ⚙  × │  pocket strip
│ ┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄ │
│  Kelimeler · Sözler                    │  chips (sub-tabs), 0–4
│                                        │
│            page content                │  fixed height
│                                        │
│  ‹  2 / 4  ›                 [Çalış ▶] │  pager left, one primary right
└────────────────────────────────────────┘
```

- **Pocket strip:** six 40×40 pixel-icon buttons (`pxIcon2`). The active one widens into the dark wood plate with its Turkish name (the dialog's one plate). English shows as the plate's `<small>` on desktop, and under the strip for 3 s the first time a pocket opens on phone. The gear sits at the right, before `×`. A pocket with news carries a small red count (`.newb`, already used for `+N` phrases).
- **Icons to draw** (9×9 or 10×10 rows in `icons.js` style): satchel (HUD), word card, journal with bookmark, book (exists: `BOOK_PX`), gem (exists: `gem()`), map with a dot, gear. Plus mood marks: spark (exists: `SPARK_PX`) for new, a small "!" bubble for restless, a padlock, a star.
- **Opening:** Esc, M, I, or the HUD satchel. It opens on the pocket you last used; on the first open of a new day it opens on Günlük › Bugün. HUD chips deep-link (see 5).
- **Type:** three sizes only. 16px/800 for names and rows, 14px/500 muted-text for English and notes, 11px/800 uppercase for micro labels. Word cards use the 32px word as the documented exception.

**Keys (same in every pocket):**

| Key | Does | Sfx |
|---|---|---|
| Esc / M / I (world) | Open the bag | `menu` |
| 1–6 | Jump to a pocket | `flip` |
| Tab / Shift+Tab | Next / previous chip (sub-tab) | `nav` |
| Arrows / WASD | Move the highlight; moving past the left or right edge turns the page | `nav`; `flip` on a page turn |
| Space / Enter | Open the highlighted thing; press the primary button when nothing is highlighted | `select` |
| Esc | Back one level (card → list → close). Never jumps two levels. | `close` |
| T | Show all English on the page | — |
| N | Music on/off (unchanged) | — |

**Tap:** tap a pocket icon, a chip, a tile or a row. `‹ ›` turn pages; a horizontal swipe on the content does the same. `×` closes the bag from anywhere; inside a card the top-left shows `‹ Geri` instead. Tapping the world above the box closes the bag.

**Desktop:** number hints (`1`–`6`) show under the pocket icons when the keyboard is in use (`KB`). Lists get more rows per page from the same height rule; nothing else changes.

### 3.1 Kelimelerim · My words (pocket 1)

**Purpose:** your team. See what you own, which words want you, and start practice.

```
┌────────────────────────────────────────┐
│ [▣ Kelimelerim] ▤  ▥  ◆  ▦        ⚙  × │
│  Kelimeler 42 · Sözler 18              │
│  ‹  Çamlıköy · 12 / 40  ›     Yeni 2/5 │  area stepper · new-word slots
│ ┌──────────┐┌──────────┐┌──────────┐   │
│ │! ev      ││! ekmek   ││✦ çiçek   │   │  restless first, then new,
│ │ Lv 4 ▰▰▱ ││ Lv 2 ▰▱▱ ││ Yeni     │   │  then by level
│ └──────────┘└──────────┘└──────────┘   │
│ ┌──────────┐┌──────────┐┌──────────┐   │
│ │ su       ││ deniz    ││ çay      │   │
│ │ Lv 6 ▰▰▰ ││ Lv 5 ▰▰▱ ││ Lv 5 ▰▱▱ │   │
│ └──────────┘└──────────┘└──────────┘   │
│ ┌──────────┐┌──────────┐┌┄┄┄┄┄┄┄┄┄┄┐   │
│ │ kapı     ││ bayrak   ┊┊ +28 daha ┊   │  one tile for everything not found
│ │ Lv 3 ▰▱▱ ││ Lv 1 ▱▱▱ │└┄┄┄┄┄┄┄┄┄┄┘   │
│ └──────────┘└──────────┘               │
│  ‹  1 / 2  ›          [Çalış ▶ · 3]    │
└────────────────────────────────────────┘
```

**What's on it**

- **Chips:** `Kelimeler · Words N` and `Sözler · Phrases N`.
- **Area stepper** (the book's `.bk-ch` control): `Hepsi · All` first, then each visited area with `found / total`. Unvisited areas don't appear. It opens on the area you're standing in.
- **Yeni n/N** at the right of the stepper: the new-word slots (today's pouch). It turns to the `bad` colour only when full.
- **Word tile** (3 columns, 3–4 rows, set from the fixed height; 2 columns under 340px):
  - the word, 16px/800;
  - `Lv n` and a thin blue XP bar toward the next level, or the label `Yeni` for a new word;
  - a mood mark at the top-left: spark for new, "!" bubble for restless (the tile also sways 1px; off under `prefers-reduced-motion`), nothing for calm;
  - rarity as the border only: common = thin gold, rare = wood, legendary = double wood with a star at the top-right. No coloured text.
- **Order:** restless, then new, then level high to low. The player never needs a filter to find what wants attention.
- **"+N daha · N more"** closes the list for the area. Open it for one card: "Bu bölgede 28 kelime daha var. Uzun otlara, parıltılara ve insanlara bak." with up to six **seen** words (`g.seenW`) as dashed tiles ("Gördün · you've seen it; type it next time"). No more rows of "? ? ?".

**Word levels (display only, no new save data).** Level and XP come from the card that already exists (`S.cards['z:' + tr]`):

| Lv | Card state | Plain meaning |
|---|---|---|
| 1 | caught, `reps` 0 | just caught |
| 2 | practised, interval under 1 day | |
| 3 | 1 day | |
| 4 | 3 days | |
| 5 | 7 days | remembered for a week |
| 6 | 10 days | |
| 7 | 14 days | |
| 8 | 21 days | |
| 9 | 35 days | |
| 10 | 60 days | mastered |

The XP bar is how far the interval is between this level's threshold and the next. A lapse shortens the interval, so the level drops a little and the word turns restless, as `GAME_DESIGN.md` describes. Two helpers, `wordLv(tr)` and `wordXp(tr)` (0–1), are the only new logic; S5a's pouch activity can later own them unchanged.

**Primary action:** `Çalış ▶ · n` starts a training round (`trainStart()`), restless and new words first; `n` is how many want practice. With none it reads `Çalış ▶` and still works. With no words at all it's hidden.

**Word card** (Enter or tap on a tile; replaces the grid):

```
┌────────────────────────────────────────┐
│ ‹ Geri          Kelimelerim          × │
│  ev                              (spk)  │  32px word · pixel speaker
│  house  NOUN        Çamlıköy · uzun ot │  meaning + tag · where found
│  Lv 4 ▰▰▰▰▱▱▱▱   3 gün sonra seni arar │  "it'll want you in 3 days"
│  ŞEKİLLER · FORMS                      │
│  ev        house                 (spk)  │
│  evim      my house              (spk)  │
│  ◇ ? ? ?   Hâl Taşı gerek              │  needs the Case stone
│  ◇ ? ? ?   Ki Taşı gerek               │
│  ‹ ›      [İpucu · Memory trick] [Çalış ▶] │
└────────────────────────────────────────┘
```

(The `(spk)` marks stand for the existing pixel speaker `spk()`; no emoji ships.)

- Forms come from `wforms`/`CHAINS` as today. A locked form names the stone it needs and shows its grey gem; Enter on it jumps to that stone (3.4).
- `İpucu · Memory trick` is today's "Make it stick" (`wordMnemonic`); the result replaces the forms list on the same card, with `Şekiller` to flip back.
- `Çalış ▶` runs a round that starts with this word (`trainStart({ words: [tr] })`, a small extension of `focus`).
- `‹ ›` (and ← →) step to the previous or next word without going back to the grid.
- A restless word shows "Huzursuz · seni özledi" in place of the due line.

**Sözler · Phrases** (second chip): today's `dlgPhr` list in the frame. Six rows per page: the line (16px/800), English (14px, hidden until T or tap), speaker button, and a micro label for the source (`AYŞE TEYZE`, `SEN` for your own script lines). Enter plays the line. Primary: `Çalış ▶` starts a round focused on the page's phrases (`trainStart({ focus })`, exists).

**Sfx:** `flip` on area or page change, `select` opening a card, `close` going back, `pop` when a new tile is first seen after a catch.

**Empty states**

- No words: a sprout icon, "Çantan boş. Kelimeler uzun otlarda saklanıyor." / "Your bag is empty. Words hide in the tall grass." No button.
- No phrases: "Henüz söz yok. İnsanlarla konuş, sözleri buraya düşer." / "No phrases yet. Talk to people and their lines land here."
- Area with nothing found: only the "+N daha" tile.

### 3.2 Günlük · Journal (pocket 2)

**Purpose:** what's worth doing right now, and who you know. This is the daily loop on demand.

Chips: `Bugün · Today`, `İşler · To do`, `İnsanlar · People`, `Hedefler · Goals` (Goals appears with S5c; before that, three built-in rows live at the bottom of Bugün).

**Bugün · Today**

```
┌────────────────────────────────────────┐
│ ▣ [▤ Günlük]  ▥  ◆  ▦             ⚙  × │
│  Bugün · İşler 2 · İnsanlar · Hedefler │
│ ┌────┐ Eli · Lv 3            3 gün (alev)  │  portrait · streak (pixel flame)
│ │ :) │ XP ▰▰▰▰▱▱▱  Girişimci           │
│ └────┘ çay ▮▮▮▯▯                       │
│ ┌──────────────────────────────────┐   │
│ │ !  3 kelimen huzursuz            │ ▶ │  → starts practice
│ │    3 of your words want practice │   │
│ ├──────────────────────────────────┤   │
│ │ (pt) Mehmet Usta seni bekliyor     │ ▶ │  → shows the way
│ ├──────────────────────────────────┤   │
│ │ ★  Bugünün istekleri  1 / 3      │ ▶ │  → shows who is asking
│ ├──────────────────────────────────┤   │
│ │ (cat) Tarçın bugün Kemal'in yanında │   │  (pixel cat icon)
│ └──────────────────────────────────┘   │
└────────────────────────────────────────┘
```

- The top strip is the player: portrait, name, level, XP bar, career title, streak (existing `flameIcon` + "3 gün"), tea. Enter on it opens the **Sen · You** card: the four skills (Konuşma, Dinleme, Kelime, Dil bilgisi) as green meters, the career goal, and "İnsanlar seninle nasıl konuşuyor" (the tier name). The Easier/Harder buttons move to Ayarlar › Oyun.
- Up to four rows, the same `.mrow` component and the same data as the morning card (`morningRows()`), so the morning card and this page never disagree. Row sources: restless words, the story objective, today's ★ requests, today's chats left, the cat, rest (tea refill). Done rows drop off; when all are done: "Bugünlük bu kadar. Dolaş, konuş, kelime topla." / "That's all for today. Wander, chat, collect words."
- Enter or tap on a row acts: restless → `trainStart()`; a person → close the bag and `walkToNpc(n)` with a toast of where they are; requests → the İşler chip.

**İşler · To do:** the story objective is pinned first with a bookmark icon, then open quests and ★ daily requests. Five rows per page: title (16px/800), one line of what's needed (14px), the giver's small portrait. Enter: `Yolu göster · Show the way` (`walkToNpc`). Finished quests collapse to one last row "12 iş bitti · 12 done" that opens a paged read-only list. Locked or level-gated rows show a padlock and the reason in plain words ("Lv 4 gerek").

**İnsanlar · People:** a 2×3 grid of people you've met, current area first: portrait, name, five pixel hearts. Enter opens the **person card**: portrait, name and role, hearts, the latest two things they remember about you (`rel.notes`), where they are, whether today's chat is done, and `Yolu göster`. People not yet met don't appear; the page ends with "Bu köyde tanımadığın 4 kişi var." / "4 people here you haven't met."

**Hedefler · Goals** (S5c): rows from `defineGoal` with a green progress bar and a small reward icon (gem, page, star). Until then Bugün ends with three static rows: words found in this area, pages found, stones won.

**Sfx:** `nav`, `select`, `close`; `quest` jingle is *not* replayed here.

**Empty:** before the first quest, İşler shows the first objective only. People with nobody met: "Henüz kimseyle tanışmadın. Birine yürü ve Boşluk'a bas." / "Walk up to someone and press Space."

### 3.3 Nermin'in Kitabı · Nermin's book (pocket 3)

**Purpose:** the story pages. `dlgBook` already fits the rules; it moves into the frame with three changes.

- The chapter stepper stays. The page list shows **7 rows per page** with a pager (today 13 rows can overflow a small phone).
- Unfound pages collapse like words: found pages, then one row "9 sayfa daha · hâlâ rüzgârda" / "9 more pages, still out there".
- The "Dilbilgisi notları" link leaves the book (it belongs to stones). "Son mektup · The last letter" stays as the secondary button.
- The page reader keeps its paper look and `‹ ›`; Esc returns to the list, then closes.

Empty: "Sayfalar hâlâ rüzgârda." (exists).

### 3.4 Ek Taşları · Grammar stones (pocket 4)

**Purpose:** your badges, what each one unlocked, and where to win the next one.

```
┌────────────────────────────────────────┐
│ ▣  ▤  ▥ [◆ Ek Taşları]  ▦         ⚙  × │
│  3 / 23 taş          ▰▰▱▱▱▱▱▱▱▱▱▱      │
│   ◆        ◆        ◆        ◇         │
│  Çoğul    -e       -de      -den       │
│   ◇        ◇        ◇        ◇         │
│  İyelik   -i       Soru     -mak       │
│   ◇        ◇        ◇        ◇         │
│  Geçmiş   Gelecek  -ebil    Ki         │
│  ‹  1 / 2  ›                           │
└────────────────────────────────────────┘
```

- A 4×3 grid per page. Owned stones are coloured (`gem(id, 34, true)`), others grey. The next winnable stone has a slow gold border pulse.
- Order follows the areas (the stone of the area you're in comes first once S2 lands); before that, curriculum order.

**Stone card** (Enter or tap):

```
│ ‹ Geri          Ek Taşları           × │
│   ◆   -e Taşı                          │
│       Yönelme · "to" a place           │
│  eve → to the house             (spk)   │  built from the player's own words
│  denize → to the sea            (spk)   │
│  Ne kadar sağlam  ▰▰▰▰▱▱               │  mastery(id), green
│  37 kelimen bu şekli alabiliyor        │
│                [Notu oku · Read the note] │
```

- Owned: the rule in one plain line (`E.RULE[id].a`), two examples built from the player's own words with `E.build`, the mastery meter, and the kit payoff from `GAME_DESIGN.md` ("37 kelimen bu şekli alabiliyor").
- Not owned: grey gem, "Bu taşı Hasan Amca veriyor · çay bahçesi, Çamlıköy" and `Yolu göster`. If its area is locked, a padlock and how the area opens. There is **no "start trial" button in the bag**; the trial starts by talking to the person.
- `Notu oku` opens the **Dilbilgisi notu**: the content of `vRule` (explanation, table, examples) re-typeset as paper pages in the dialog, one idea per page, `‹ ›` to turn. This is the only place the old "rules" content survives.

**Sfx:** `select`, `flip`, `close`. Empty: all grey, and the first stone's card says who gives it.

### 3.5 Harita · Map (pocket 5)

**Purpose:** the world as a list of lesson places; where to go for stronger words; fast travel later.

```
│  ● Çamlıköy            Buradasın       │
│    kelime 12/40 · taş ◆◆◇              │
│  │                                     │
│  ○ Sahil yolu          kelime 3/18     │
│  │                                     │
│  ○ Limanlı   (kilit)   dolmuşla gidilir│
│    Erol'un dolmuşu, Muhtar'dan sonra   │
│  │                                     │
│  ○ İstanbul  (kilit)   Limanlı'dan sonra│
```

- One row per area on a dotted road: name, "Buradasın · You are here", words found, the area's stones as small gems, and for locked areas the reason in plain words.
- Enter on a visited area opens its card: theme words, the grammar its people use, who runs the trial, and (after S2) `Git ▶ · Go` when a `fast` link is open at both ends. Before S2 the card says how to get there ("Erol'un dolmuşu, meydanda").
- Four rows per page. Source today: `journey()` and `MAPS`; after S2: the world registry.

**Sfx:** `nav`, `select`, `door` on travel.

### 3.6 Ayarlar · Settings (pocket 6)

See section 4.

### 3.7 Training entry points (not in the bag)

- **Nermin's desk** and **trainers** (Nuri Hoca, Selim Bey) stay the home of practice. Their menus keep `Çalış` and gain `Prova` (3.8). Desk copy stops saying "Book of Words": "Masası bıraktığı gibi. Kitabı açık duruyor — 12 / 32 sayfa."
- The same `trainStart()` is reachable from Kelimelerim (`Çalış ▶`), from a word card, from Günlük › Bugün, and from the HUD restless chip. All four start the same 8-card round in the same dialog, so it's one activity with several doors.
- Stone trials and the placement test still run in the old "session" view (`startDrill`). They move into the `train` dialog (pick mode) in stage B5; the future gym activity (S5c) replaces trials properly.
- "Dinle ve tekrarla · Hands-free" stays at the desk and keeps its full-screen view for now, with the study-app header replaced by a wood plate and `Bitir · Stop` (B5).

### 3.8 Prova · Rehearsal (replaces Hayal and the Talk page)

A trainer or the desk offers `Prova yapalım · Let's rehearse`. It opens a list of scenes as normal numbered options (`Kafede`, `Komşuyla`, `Taksi`…, six per page, English small). Picking one starts a **normal conversation dialog** with the trainer playing the part ("Nuri Hoca garson oluyor"). Technically a scene becomes a quest-shaped object, the same trick `chatTopic()` uses (`beats.js`), so the existing `quest` dialog, corrections, thumbs and XP all apply. Simple/Natural follows the adaptive tier; there is no level switch.

---

## 4. Settings

In-game rows in the bag frame. Each row: Turkish label (16px/800), English under it (14px), and the value on the right as `◀ Açık ▶`. ← → change the value, Enter toggles two-state rows, tap the arrows or the value. `select` sfx on every change; the change applies at once (no Save button).

Chips: `Ses · Sound`, `Oyun · Play`, `Kayıt · Save`.

**Ses · Sound**

| Row | Values | Setting |
|---|---|---|
| Sesler · Sound effects | Açık / Kapalı | `sfx` |
| Müzik · Music | Kapalı / Kısık / Açık | `music`, `musicVol` (0, .5, 1) |
| Türkçeyi sesli oku · Read Turkish aloud | Açık / Kapalı | `auto` |
| Konuşma hızı · Voice speed | Yavaş / Normal | `slow` |

**Oyun · Play**

| Row | Values | Setting |
|---|---|---|
| İngilizce · English help | Dokununca · On tap / Hep açık · Always | `showEn` |
| Yazı boyu · Text size | Normal / Büyük | new `S.settings.big` (adds a class that steps the dialog scale up one notch: 20→22, 16→18, 14→16; add the two columns to `DESIGN.md`) |
| Cevap fikirleri · Reply ideas | Göster / Gizle | `produce` |
| Tepkileri yaz · Type quick reactions | Kapalı / Açık | `typeReact` |
| İnsanlar nasıl konuşsun · How people talk to you | ◀ Kolay … Zor ▶ (shows the tier name) | `adapt(±10)` |
| Daha önce çalıştın mı? · Studied before? | opens a card: `Kelimelerimi getir · Bring my words` (import) and `Bildiklerimi atla · Skip what I know` (placement) | actions |

**Kayıt · Save**

```
│  Kayıt · Save                          │
│  ● Kaydedildi · bu cihazda ve hesabında│  SYNC state, plain words
│  1  Kayıt kodu · Save code             │
│  2  Kodla devam et · Continue with a code │
│  3  Yeni oyun · New game               │
│  4  Bize yaz · Write to us             │
│  Bugünkü sohbet hakkın  ▮▮▮▯           │  me().creditsLeft, tea colour
│  Sürüm · Build 2026-12-13.2 · live …   │
```

- **Status line** from `SYNC`: "Kaydedildi · bu cihazda" / "Kaydedildi · hesabında" / "Hesabına ulaşılamadı; bu cihazda duruyor."
- **Kayıt kodu** (only when `window.ekAccount` exists):
  - First time (`saveCode()` returns `code`): a card with the code large (20px/800, letter-spaced), "Bu kodu bir yere yaz. Başka bir cihazda oyununa bununla dönersin. Bir daha gösterilmez." / "Write this down. It brings your game back on another device. It's shown only once." Buttons: `Kopyala · Copy`, `Tamam ▶`. Sfx `quest`.
  - Later (`saved: true`, no code): "Kodun var." with `Yeni kod al · Get a new code` → confirm card: "Eski kod çalışmaz olur, diğer cihazlar çıkar." / "The old code stops working and other devices sign out." → `rotate()` → the same show-once card.
- **Kodla devam et:** a card with one input (`autocapitalize=characters`, `enterkeyhint=go`) and the warning "Bu cihazdaki oyunun yerini alır." / "This replaces the game on this device." `Devam ▶` → `ekAccount.restore(code)`. Errors in plain words: `invalid` → "Bu kod tanınmadı."; `slow down` → "Biraz bekle, sonra yine dene."; `offline` → "Bağlantı yok." Success: sfx `quest`, "Hoş geldin!" then `location.reload()`.
- **Yeni oyun:** a confirm card, not a double-tap: "Her şey silinir: kelimeler, taşlar, arkadaşlıklar." / "Everything is erased." The primary button is `Vazgeç · Keep my game`; the secondary, in the `bad` colour, is `Sil ve baştan başla · Erase and start over`. If there's an account and no save code yet, a note offers "Önce kayıt kodu al."
- **Bize yaz:** the existing feedback dialog (`feedback.js`), opened from here, returning here. Shown when `fbOn()`.
- **Today's talk allowance:** a four-step tea-coloured meter from `me().creditsLeft`, only with accounts. When empty: "Bugünlük bitti. Yarın dolar; köylüler hazır cümlelerle konuşur."
- **Only without accounts** (artifact or plain local build): `Yedek · Backup` opens a card with `Kopyala` and a paste box (today's JSON copy/restore). **Only standalone without a proxy:** `Yapay zekâ anahtarı · AI key` (today's `ekStandaloneBox`, re-skinned as an input row).
- **Build line** at the bottom in 13px muted. Tapping it five times, or backtick, opens the QA storybook; the visible storybook button goes away for players.

**Title screen:** under `Başla ▶`, new players (no save) get a text link `Kodum var · I have a save code` that opens the same restore card. Returning players see `Devam ▶` only. This is the one path to restore that doesn't require starting a throwaway game.

---

## 5. HUD

**Always visible**

- Top-left plate: `Lv N`, XP bar, tea glasses (unchanged).
- Top-right: speaker (mute), then the **satchel** button (replaces `☰`; same action `g-pmenu`). It keeps the `+N` badge and the "bump" when something flies into it.
- The nazar hint button at the left (unchanged).

**Gone:** the permanent "Kese n/N" pill.

**On demand** (small chips in a column under the level plate; at most two at once; each is a button):

| Chip | Shows when | Tap / key | Opens |
|---|---|---|---|
| `!` + `3` (restless) | at least one restless word | tap, or `R` | Kelimelerim (restless sort first, `Çalış ▶` focused) |
| `Yeni 4/5` | new-word slots at cap − 1 or full (full pulses once, `bad` colour) | tap | Kelimelerim |
| `★ 1/3` | today's requests not finished and the story objective isn't mid-conversation | tap | Günlük › Bugün |

Priority when more than two apply: full bag, restless, requests.

**Word XP in the world**

- After any correct recall (catch, training, a chat that used the word), a small tag rises from the player: `ev +XP`, and on a level change `ev Lv 5` with the `level` sfx. On level-up the tag flies to the satchel (the fly animation exists: `book.js:56`, `opening.js`).
- When a stone is won, the reward card states the kit payoff ("37 kelimen yeni şekiller alabilir") and the satchel bumps with a gem.
- Restless words also appear as sparkles near the player in the morning (already proposed in the review); the chip is the persistent version of that.

**Unchanged:** the objective pill (first 20 s of a session), toasts, tips. `DESIGN.md`'s HUD line becomes: "Top-right: sound · bag. Under the level plate: up to two chips (restless words, new-word slots, today's requests) when they apply."

---

## 6. Migration

### What is replaced or retired

| Today | Fate | New home |
|---|---|---|
| `dlgPMenu` tiles (`beats.js`) | replaced | bag frame + pocket registry (`bag.js`) |
| `openSozdex`, `seenList` (`words.js`), `.dex` CSS | retired | Kelimelerim |
| `openWord` (`words.js`) | retired | word card |
| `dlgPhr` (`opening.js`) | moved | Sözler chip |
| `openBag`, `skillRows`, `journey`, `peopleHtml`, `levelHtml`, `bookHtml` (`game.js:733-757`, `talk.js`, `book.js:120`) | retired as sheets; data helpers reused | Günlük, Harita, Sen card |
| `openStones`, `openTrials` (`words.js`) | retired | Ek Taşları; trials start from people only |
| `sheet()` and `#sheet` (`words.js`) | retired once the above are gone (`peek` for rule popups moves to the grammar note card) | — |
| `dlgBook` (`book.js:76`) | kept, rendered inside the frame, list paged | pocket 3 |
| `vMe` (`app.js:855`) | retired | Ayarlar, Günlük, desk |
| `vToday`, `vTalk`, `vConv`, `vConvSum`, `vLab`, `vDrill` | retired | Günlük › Bugün, Prova |
| `vRules`, `vRule` | content kept, rendered as the Dilbilgisi notu card | stone card |
| `vSession`/`vSummary` (`startDrill`) | used only by trials and placement until B5, then retired | `train` dialog |
| `vHands` | kept, re-skinned header | desk |
| `nazarPractice`, `startTraining` (`beats.js`, already just `trainStart()`) | deleted | `trainStart()` |
| Actions `g-nazar`, `g-talkp`, `g-settings`, `g-bag`, `g-daily`, `g-sozdex`, `g-stones`, `g-phr`, `g-wdrill` | kept as thin aliases that open the right pocket (so old tips, tests and copy keep working), then removed | `bagOpen(pocket, chip)` |
| Tab bar and study-app chrome (`TABS`, `app.js:336`; "◀ World", streak badge) | removed with the last view | — |

After B5, the only non-world views left are `hands` and (if kept) nothing else. The study-app CSS in `template.html` for `.wrap`, `.stats`, `.fore`, `.sec`, `.card-list`, `.seg` can then be deleted.

### Save data

**No migration.** Everything reads existing fields: `g.words`, `g.seenW`, `g.pouch`, `g.phr`, `g.runes`, `g.rel`, `g.daily`, `S.cards` (`z:` cards for levels), `S.settings.*`, `S.log`.

- One optional new key: `S.settings.big` (text size). Absent means Normal.
- The last-used pocket is a module variable, not saved.
- Settings that lose their controls (`goal`, `newPerDay`, `focus`, `level`, `steer`) stay in saves and keep their current values, so the cloud merge rule (`app.js:72`) is untouched.
- Internal names don't change: `g.pouch`, `pouchWords()`, `mood()` keep working; only labels change.

### How it plugs into the refactor

- **New file `bag.js`**, listed in `manifest.json` after `road.js` and before `gloss.js` (it reads helpers from `book.js`, `loop.js` and `feedback.js`, which all come earlier). It declares no name that already exists; `dup_allow` stays empty.
- **Pocket registry** (small, local to `bag.js`):

  ```js
  definePocket({ id, name: [tr, en], icon, order, badge: () => n,
    chips: () => [{ id, tr, en, n }], render: (D) => html, key?: (e, D) => bool, primary?: (D) => ({ label, act }), sbk: [...] });
  ```

  The frame draws the strip, chips, pager and primary; a pocket only returns its content and its page count. A game pack can add or reorder pockets without touching the frame.
- **`bagTiles` hook (S1):** keep the hook name, change what flows through it. It filters the **pocket list** (`hooks.filter('bagTiles', pockets)`) so story or pack code can add a pocket (for example a future "Yolculuk"). Update the row in `REFACTOR_PLAN.md`'s hook table to say so.
- **Activities' `bagTile` (S5a):** an activity doesn't get its own tile any more. `bagTile` returns a **row for Günlük › Bugün** (`{ icon, tr, en, act, done }`), the same shape as `morningRow`. Suggest defaulting `bagTile` to `morningRow` so most activities define one function. Activities that own a collection (harvest, pouch) contribute through Kelimelerim's data helpers, and trials through Ek Taşları, not through new tiles.
- **Goals (S5c):** the planned "Hedefler bag tile" becomes the Hedefler chip in Günlük; `defineGoal` is unchanged.
- **World registry (S2):** Harita reads areas and links from it; the planned "Yolculuk · Travel" bag menu is Harita's `Git ▶`.
- **Dialog and action registries (S1):** the bag is one dialog kind, `bag`, with state `{ kind: 'bag', pocket, chip, page, card }`. If the bag ships before S1 (recommended), register it the way `loop.js` does today (wrap `dlg2` and `gameAct`), and convert to `dialog('bag', …, { sbk })` and `actionPrefix('b-', bagAct)` in S1. That's a ten-line change.
- **Storybook:** every pocket's `sbk` states are appended to `SBK`, so the bag is covered by `shoot36`.

---

## 7. Implementation plan

Do **B1 first**. It removes the scrolling "? ? ?" sheet, gives the bag icons and one frame, puts word levels on screen and fixes the HUD. That is the biggest change in feel for the least work. B2 next, because Ayarlar is the most jarring exit and save codes have no UI.

| Stage | What | Effort | Needs |
|---|---|---|---|
| B1 | Frame, pocket registry, Kelimelerim, HUD chips | 2 days | nothing (can ship before S1) |
| B2 | Ayarlar (Ses, Oyun, Kayıt), save-code cards, title link, feedback move | 1.5 days | B1 |
| B3 | Günlük (Bugün, İşler, İnsanlar, Sen) and Harita (read-only) | 1.5 days | B1 |
| B4 | Ek Taşları, grammar note card, book inside the frame | 1 day | B1 |
| B5 | Prova in the world, trials and placement in the `train` dialog, hands-free header, delete the study app | 2 days | B2–B4 |
| B6 | Hedefler, area data from the registry, fast travel, activity rows, satchel story line | 1 day | S2, S5a, S5c |

Total: about 9 days. B1–B4 (6 days) remove every study-app screen a normal player can reach from the bag.

### B1: frame, Kelimelerim, HUD (2 days)

- **`bag.js` (new):** `definePocket`, `bagOpen(pocket, chip)`, `dlgBagFrame(D)`, `bagAct(a, t)`, `bagKeys(e)`; `wordLv`, `wordXp`; the Kelimelerim pocket (grid, "+N daha" card, word card, Sözler). Styles in a `<style>` block as `loop.js` does, or in `template.html` next to `.pm`.
- **`icons.js`:** new pixel rows: `BAG_PX`, `CARD_PX`, `JOURNAL_PX`, `MAP_PX`, `GEAR_PX`, `BANG_PX`, `LOCK_PX`, `STAR_PX`.
- **`game.js` `hud()`:** satchel icon instead of `☰`; remove the Kese pill; add the chip column (`hudChips()`).
- **`beats.js`:** `dlgPMenu` returns the frame (or `g-pmenu` calls `bagOpen()`); `dlgWild` "full" card copy ("Çantan doldu…", and "☰ → Nazar" becomes "Çalış"); delete `startTraining`/`nazarPractice` bodies.
- **`keys.js`:** route keys to `bagKeys` when `DLG.kind === 'bag'` (1–6, Tab, edge page-turn); add `R`.
- **Aliases:** `g-sozdex` → `bagOpen('words')`, `g-phr` → `bagOpen('words', 'phr')`, `g-nazar` → `trainStart()`. The other pockets show a temporary list of the old tiles' remaining entries (Günlük, Ek Taşları, Ayarlar still open their old screens) so nothing is lost mid-migration.
- **Copy sweep:** every "Kese", "pouch", "Word index", "wild" label in `game.js`, `words.js`, `beats.js`, `onboarding.js` (tips), `train.js`, `loop.js`.
- **Storybook (`storybook.js`):** replace "Bag · pause menu" and "Panel · Kese" with: `Bag · words (empty)`, `Bag · words (grid, restless + new)`, `Bag · words page 2 + more tile`, `Bag · more-here card`, `Bag · word card`, `Bag · word card, locked forms`, `Bag · phrases`, `Bag · phrases (empty)`, `HUD · chips`.
- **Tests:** new `games/nazar-tr/tests/shoot45.py`: open with Esc; walk pockets with 1–6; Tab chips; arrow across a page edge; open a word; Esc back twice. At 390×844, 360×640 and 1280×800 assert for each state: `#sheet` hidden or absent, `VIEW === 'world'`, `.dbox.scrollHeight <= .dbox.clientHeight`, no emoji in `.dbox.textContent`, at most 3 distinct font sizes. Update `shoot12`, `15`, `18`, `20`, `21`, `24`, `26`, `27`, `43` and `audit.py` where they click `g-sozdex`, `g-bag`, `g-pmenu` or read `#sheet`.

### B2: settings and saving (1.5 days)

**Shipped 2026-12-14** in `settings.js` (not `bag.js`), with the title screen in `opening.js` and tests in `games/nazar-tr/tests/shoot47.py`. Extras beyond this plan: a returning player's title shows a progress line and `New game` (confirm card); New game on the standalone server first signs the browser out of its old player (`ekAccount.newPlayer()` → `POST /api/signout`) so the save code still restores the old game; a one-time "Save your progress?" card after the first quest.

- **`bag.js`:** the Ayarlar pocket; row component `setRow(k, values)`; cards `savecode`, `restore`, `newgame`, `studied`, `backup`, `aikey`.
- **`app.js`:** extract the reset body (`case 'reset'`, `app.js:965-970`) and the JSON copy/restore into functions (`newGame()`, `backupCopy()`, `backupRestore(text)`) that both old and new UI call; add `S.settings.big` handling (class on `#dlg`).
- **`opening.js` `showTitle`:** the `Kodum var` link and restore card for new players.
- **`feedback.js`:** opened from Ayarlar; its `×` returns to the bag.
- **`game.js`:** `g-settings` → `bagOpen('settings')`; `g-music` stays for the `N` key.
- **Storybook:** `Settings · sound`, `· play`, `· save (account)`, `· save (no account)`, `Save code · first time`, `Save code · already have one`, `Save code · new code confirm`, `Restore · input`, `Restore · wrong code`, `New game · confirm`, `Title · new player with code link`.
- **Tests:** new `games/nazar-tr/tests/shoot46.py` with a mocked `window.ekAccount` (first-time code, existing code, rotate, restore ok/invalid/slow down/offline, `creditsLeft` 0 and .5); every toggle changes `S.settings` and plays; new game clears and returns to the title. `engine/tests/standalone_accounts.py` gains one end-to-end restore through the UI.

### B3: journal and map (1.5 days)

- **`bag.js`:** Günlük pocket (Bugün from `morningRows()` plus requests, chats, cat; İşler from `QUESTS`/`questState`; İnsanlar from `g.rel`, `heartsHtml`; Sen card from `skillRows` data and `tier()`), Harita pocket from `MAPS` and the data behind `journey()`.
- **`loop.js`:** export the row builder so the morning card and Bugün share it; first open of the day lands on Bugün.
- **`game.js`:** `g-bag`, `g-daily`, `g-quest` (when the objective is done) → `bagOpen('journal', …)`; delete `openBag`.
- **Storybook:** replace "Panel · journal" with `Journal · today`, `· today (all done)`, `· to do`, `· people`, `· person card`, `· you`, `Map · areas`, `Map · area card (locked)`.
- **Tests:** extend `shoot45`; `shoot38` checks that a finished quest appears under "bitti" and the next objective is pinned.

### B4: stones, grammar notes, book (1 day)

- **`bag.js`:** Ek Taşları pocket and stone card; `noteCard(id)` that pages `vRule`'s content (split the rule's sections into pages; reuse `E.RULE[id]` fields).
- **`book.js`:** `dlgBook` renders its body only (the frame draws the header); 7-row paging; remove the grammar link; `g-grammar` → `bagOpen('stones')`.
- **`words.js`:** delete `openStones`, `openTrials`, `openWord`, `openSozdex`, `sheet` once nothing calls them; trials start only from trainer and desk menus.
- **Storybook:** `Stones · grid`, `· stone card (owned)`, `· stone card (not yet)`, `Grammar note · page 1`, `Book · list paged`, `Book · reader` (exists).
- **Tests:** `shoot36` covers the states; `shoot43` (the book scenario) re-pointed at the framed book.

### B5: the world takes over practice (2 days)

- **`train.js`:** `Prova` on the desk and trainers; scene list dialog; scenes as quest-shaped objects (move the `SCENES` data, `app.js:369`, into the game files); stone trials and placement as `train` rounds in pick mode (`trainStart({ trial: id })`, `trainStart({ placement: 1 })`) with the same pass rules as today.
- **`app.js`:** delete `vToday`, `vTalk`, `vConv`, `vConvSum`, `vLab`, `vMe`, `vDrill`, `vSession`, `vSummary`, `vRules`, `vRule`, the tab bar, and their actions; keep `vHands` with a wood-plate header. Delete the matching CSS in `template.html`.
- **Lint (add to `tests/audit.py`):** fail if any `go('` target other than `world` and `hands` remains, and if `#sheet` is created anywhere.
- **Storybook:** `Rehearsal · scene list`, `Rehearsal · in a scene`, `Stone trial · question`, `Stone trial · won`, `Placement · question`.
- **Tests:** `shoot31` (training) and `shoot37` (boss) still pass; new cases for a trial won and lost in the dialog.

### B6: after the sandbox layer (1 day)

- Hedefler chip from `defineGoal`; Bugün rows from activities' `bagTile`/`morningRow`; Harita from the world registry with `Git ▶`; Kelimelerim's area stepper from area resource tables; evolved forms shown as their own tiles when G1 makes them collectible; Ayşe's satchel line in the intro.

### Docs to update when stages land

- `DESIGN.md`: the HUD paragraph, the key table (1–6, Tab, R), the "bag frame" and "settings row" components, the Büyük type column.
- `docs/GAME_DESIGN.md`: "in the Kese" → "in Kelimelerim"; mood names (Yeni, Huzursuz, Sakin).
- `docs/REFACTOR_PLAN.md`: the `bagTiles` row, activities' `bagTile` meaning, "Hedefler bag tile" → chip, "Yolculuk" → Harita.
- `CLAUDE.md`: QA line ("Ayarlar → UI storybook" becomes backtick or five taps on the build line).

### Open questions for the owner

1. Retiring the word "Kese" from the UI (the limit reads "Yeni 3/5"). The alternative is keeping "Kese" as the name of the new-word slots only. This design assumes it's retired.
2. Cutting the daily XP goal, "new per day" and focus-rule controls. They keep their saved values but lose their UI.
3. "Prova" as the name for rehearsal scenes, and whether the desk or only trainers offer it.
4. Text size "Büyük" is a new setting and a small extension of the type scale.

---

## Decisions (made 2026-12-13 by the coordinator; the owner was AFK and asked not to be prompted)

1. **Retire "Kese" from the UI.** The collection is "Kelimelerim · My words". Internal names stay.
2. **Cut the daily-goal, new-per-day and focus-rule controls** from settings, and keep the current defaults. They can come back under a "Gelişmiş · Advanced" fold if the owner asks.
3. **"Prova · Rehearsal"** is the name for practice talks. Trainers and Nermin's desk offer it.
4. **Add the "Büyük · Large" text size** as an accessibility setting, a documented extension of the type scale.
