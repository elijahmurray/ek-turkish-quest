# Ek — design guideline

Ek is a cozy pixel-art game first and a Turkish course second. Every screen should feel like part of the world.

## Principles

1. **One screen, no scrolling.** A dialog fits the phone screen. Results *replace* what was there; they never stack underneath.
2. **Turkish first, English on demand.** Turkish is big and bold. English is smaller, muted, and usually hidden behind a tap, `T`, or a 3-second delay for brand-new players.
3. **Show, don't instruct.** No goal text until the player is stuck. Hints come from the nazar or from villagers, not from popups.
4. **Plain words.** Name things the way a player would, e.g. "You'll see it again in 3 days", not "spaced repetition interval". Pair a Turkish label with its English when the Turkish is unclear: `Hoşça kal · Leave`.
5. **Everything is keyboard- and tap-friendly.** Every action has a key, and every key has a visible equivalent.

## Never

- **No emoji, anywhere** (no 👍 🔥 📖 ⚡). Draw icons as pixel art with `pxIcon` / `pxIcon2` (see `engine/core/icons.js`). Typographic marks are fine: `▶ × ☰ · — …`.
- No new fonts. No text over a busy background without a panel behind it.
- No yellow or gold text on the paper background (low contrast). Gold is for borders and bars only.
- No grades as letters (S/A/B). Use thumbs.

## Type

One family: **Figtree**. `--px` is Figtree 800 and is used for plates, buttons and the HUD.

| Role | Size | Weight | Color |
|---|---|---|---|
| Turkish line (NPC, card word) | 20px (word card 32px) | 800 | ink |
| Body / your line | 16px | 600 | ink |
| English, notes, helper text | 13–14px (English under a line and the name subtitle: 14px, 15px on desktop ≥900px; under reply ideas: 14px, one step below the reply) | 500 | muted (`#735a44` for those English lines) |
| Micro labels (`HOW IT'S GOING`, `NOUN`) | 10.5–11px, uppercase, +0.06em | 800 | muted |
| Plates / buttons | 14–16px | 800 | wood or white |

No more than 3 sizes in one dialog.

**Büyük · Large text** (Ayarlar › Oyun, `S.settings.big`): dialogs step up one notch (20→22, 16→18, 14→16); the bag's rows go 16→18 and 14→16.

## Color

| Token | Hex | Use |
|---|---|---|
| paper | `#fdf3dc` | dialog background |
| paper2 | `#f3e2bd` | secondary buttons, your-line strip, word cards |
| wood | `#5b3a24` | borders, plates, icons |
| gold | `#e0c896` | thin borders, bar outlines |
| ink | `#3b2a20` | main text |
| muted | `#8a6e55` | notes, labels (4.3:1 on paper, below AA for body text) |
| muted-text | `#735a44` | English you read in a dialog: under the NPC line, under reply ideas, the name subtitle (5.8:1, AA) |
| good | `#2a7a4f` | thumbs up, corrected words, "Doğru!" |
| bad | `#c8352a` | your wrong words (wavy underline), thumbs down |
| primary | `#c8442c` | the one primary button (`Devam ▶`) |
| xp | `#3a7fd5` | XP bar only |
| tea | `#c8551c` | energy glasses only |

A dialog uses ink, muted, and at most one of good/bad.

## Components

- **Dialog box** (`#dlg .dbox`): wood border, paper fill, bottom of screen, max 74% height. Header = portrait + name plate + `×`. Conversations have no `×`; they use `Hoşça kal · Leave`.
- **Plate** (`.plate.solo`): dark wood label with white text, top-left of a card. One per dialog.
- **Options** (`.opts`): numbered rows (the number is the hotkey), dashed dividers, one line each where possible.
- **Primary button**: bottom-right, red, `Devam ▶` or a verb. At most one per dialog.
- **Secondary buttons**: paper2 fill, wood border, same height (40px).
- **Input row**: mic · input · send, aligned to the dialog edges.
- **Word card** (`.wcard`): word left (32px), meaning under it left-aligned with a `NOUN`/`PHRASE` tag, speaker on the right.
- **Your line** (`.me1`): strip with a wood left border, small `SEN` label, mistakes in red, and on the right a pixel thumb plus `+N XP`.
- **Correction** (`.fix1`): green left border, better version with changed words highlighted green, one-line note.
- **Meters**: thin (6–8px) bars with a gold outline. XP is blue, progress and "how it's going" is green, energy is tea glasses.
- **Toasts**: top of the screen, one short line.

## HUD

Top-left: `Lv N` + XP bar + tea-glass energy. Top-right: sound · bag (a pixel satchel). Under the level plate: up to two chips (restless words, new-word slots, today's requests) when they apply. The nazar hint button glows at left when the player is idle.

## The bag

One framed panel (`bag.js`, see `docs/BAG_DESIGN.md`): a leather flap, a strip of pocket icons (the active one is the wood plate with its name), optional chips, a body of fixed height that pages instead of scrolling, and a footer with the pager left and one primary right. Pockets register with `definePocket`. Inside a card the strip becomes `‹ Geri · title · ×`.

**Settings rows** (Ayarlar, `settings.js`): Turkish label over its English, the value on the right as `◀ Açık ▶`. ← → or a tap on the arrows change it, Enter cycles it; the change applies at once with a `select` sfx. Destructive buttons (`Sil ve baştan başla`) use `.btn.bad` (bad-coloured outline); the safe choice is the primary.

## Keys

| Key | Action |
|---|---|
| Arrows / WASD | Walk (hold to glide); in dialogs, move the highlight |
| Space / Enter | Talk, search, look; confirm |
| 1–9 | Pick an option |
| Esc / M / I | Leave / back / open the bag |
| 1–6 (bag) | Jump to a pocket |
| Tab / Shift+Tab (bag) | Next / previous chip |
| ← → (bag) | Past the edge of a list: turn the page; on a word card: next word |
| R | Open your words (Kelimelerim) |
| H or Q | Nazar hint |
| T | Show the English for every line in the dialog |
| N | Music on/off |

## Sound

`sfx(kind)` → chiptune jingles in `engine/core/audio.js` / `engine/core/train.js`. Every state change gets one: open, close, select, nav, catch, flee, quest, level, heart, heal, door, send, reply, pop. Keep them short and quiet. Music pauses while the mic is listening.

## Checking

Use the **storybook** (backtick, or tap the build line in Ayarlar › Kayıt five times) to flip through every dialog and card type before shipping a visual change.
