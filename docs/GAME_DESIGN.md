# Nazar: core game design (the loop)

Agreed with the owner on 2026-12-13. Every system should build toward this loop. The engine plan in `docs/REFACTOR_PLAN.md` says how.

## One sentence

Collect words, train them like a team, take them to grammar "gyms" to earn new rules that upgrade every word you own, and open new areas with stronger words. Playing daily without doing gyms should be enjoyable on its own.

## The Pokémon mapping

| Pokémon | Nazar |
|---|---|
| Catch wild Pokémon in tall grass | **Collect words** per area (tall grass, spots, glows). Rarer areas and spots hold longer, more powerful words. |
| Train and level up your team | **Practise your words.** Spaced review (Anki-like strength and due dates) under the hood; each word has a visible level (its card strength) and a mood (restless, calm). |
| Stronger, evolved Pokémon | **More powerful words**: longer and more complex, built only from grammar you already know. With the dative, *eve* is catchable; with possessives, *evimize*. The suffix engine (`core.js`, `E.build`) generates and checks these. |
| Gyms and badges | **Grammar gyms.** A character tests one grammar rule (the muhtar debate is the first gym). Winning grants the rule, which upgrades your whole kit: every owned word can take the new forms, and new areas or word tiers open. |
| A bigger world as you progress | **New areas**, unlocked by gyms *or* sandbox progress (collections, friendships, level), with stronger words in their grass. |
| Play without doing gyms | **Daily loops** that are fun on their own: harvest, train, chat, help villagers, the cat, daily requests, moments, Nermin's pages. |

## Why it works

**Words × grammar rules = everything you can say.** Each gym multiplies the usefulness of every word you already own, and every word you collect makes every rule you own more useful. Collecting and gyms feed each other, so it stays fun for a long time.

The design also matches real acquisition:
- grammar is finite (about 45 rule chapters for B2 in Turkish; 23 exist now);
- vocabulary and phrases are big (1–2k words for B1, 4–5k for B2), so an endless, frequency-ordered harvest fits;
- automaticity comes from lots of listening and speaking, so practice gradually speeds up.

## Systems needed (and where they live in the plan)

1. **Word power tiers.** Each catchable item has a power set by length, number of suffixes and rarity. It can spawn only if all its suffixes belong to rules the player owns. Power tiers map to areas and to rarity (r1–r3). Plan: S5b resource tables, G1 frequency generator (with `E.build` forms gated by owned rules).
2. **Word levels.** The visible level comes from SRS strength (`strength()`, card `ease`/`ivl`/`reps`). Training (the trainer's practice rounds) levels words up. Restless or due words "miss you" and come back in the wild as review encounters. Plan: S5a pouch/train activities, S5b review re-encounters.
3. **Grammar gyms.** One gym per rule cluster, run by a character who fits the rule (bible §6: grammar names come only from trainers). Built on the existing battle (`engine/core/battle.js`, the muhtar). Winning sets `g.rules[id]`, which unlocks:
   - the new forms in drills and spawns
   - new reply ideas the AI may expect
   - possibly an area link
   - a badge (Ek taşı, rune).

   Plan: S5c goals plus a "gym" activity; curriculum expansion to about 45 rules after the refactor.
4. **Upgrading the kit.** When a rule is earned, show the payoff: "Artık *-e* biliyorsun: 37 kelimen yeni şekiller alabilir" (now you know *-e*: 37 of your words can take new forms), with a few examples built from the player's own words.
5. **Areas and progression.** Areas open from gyms or from sandbox goals (`link.open`). Each area's tables lean toward its themes (sea, market, farm), with power bands that rise across the world. Plan: S2 world registry, S5b tables, G4 generated routes.
6. **Daily play.** The morning card, daily requests, reactions, chats, the cat, and harvest respawn give a reason to play 10 minutes a day with no story pressure. Plan: S5 activities, G2/G3 generated requests.
7. **Speed.** Listening and speaking pieces that gradually speed up, with Chirp voices at higher rates and shorter response windows in practice, for automaticity. Plan: after the refactor ("learning depth").

## Word XP and levels (Pokémon-style, driven by memory)

- Each word has **XP and a level**, shown on its card and in Kelimelerim.
- XP comes from correct recalls (in training, the wild, chats and requests).
- The level comes from SRS strength, so it reflects how well you really know the word:
  - Lv 1 = just caught
  - Lv 5 ≈ remembered for a week
  - Lv 10 = mastered
- A lapse costs a little XP and makes the word restless, so it wants training. Levelling up gets a short sfx and a +1 badge.
- **Evolution:** once a word reaches a level *and* you own the grammar, its longer forms unlock as collectibles of their own (ev → evim → evimize). The power tier rises with each step.
- Plan: S5a pouch/train (XP and levels over `strength()`), G1 (evolved forms via `E.build`, limited to owned rules).

## Areas are lessons with a place

Each area is a lesson space with three parts:
1. **A theme** for its harvest (word tables lean toward it).
2. **A grammar focus** that its people use and teach in context.
3. **A gym** run by a character who fits it.

Some areas are open from the start and can be harvested forever. Others lock behind a tier or gym, so reaching them feels earned.

Examples (the canon and the story bible decide the final cast):

| Area | Theme words | Grammar focus | Gym |
|---|---|---|---|
| Farm (Çamlıköy east) | animals, food, nature | plural, *var/yok* | Fadime Nine |
| Market (Limanlı / Kadıköy) | numbers, prices, food | *kaç / ne kadar*, accusative | Gül Abla |
| Business district (locked until a tier) | work, money, office | *-mAk istiyorum*, *-AbIl* | a boss who "interviews" you |
| **The library in the past** (a time-slip space) | history, family, old objects | **past tense -DI / -mIş**; everyone there talks about yesterday | the librarian |
| Train station | travel, time | future *-(y)AcAK* | the station master |
| Hospital / pharmacy | body, feelings | *-DIr*, *geçmiş olsun* | Selin (Limanlı eczane) |
| Café | likes, wants | *-mAk istemek*, *-sIn mI?* | Can |

The place teaches the grammar. In the past-tense library, every NPC line, page and wild word is about the past, so the lesson is the environment. Gyms only test what that space taught.

Plan: S2 (areas and links, with locks via `link.open`), S3 (chapters can group lesson spaces), S5b (themed resource tables), S5c (gyms as goals and an activity), then curriculum expansion (one space and gym per rule cluster).

## What the player produces grows: words → word + suffix → phrases → sentences

The owner's principle (2026-12-13): **hearing full Turkish with English underneath is immersion, and that's good. What the player is asked to *produce* starts at single words and grows.**

| Stage | Player produces | Example |
|---|---|---|
| 1 · words | one concrete word | Mehmet: "Ne istersin?" → **ekmek**. "En sevdiğin hayvan?" → **kuş** |
| 2 · word + one suffix or number | a short chunk | **iki ekmek**, **suyu**, **evde** |
| 3 · phrases | a fixed phrase or 2–3 words | **Ne kadar?**, **Bir çay, lütfen** |
| 4 · sentences | own sentences | **Berlin'den geliyorum, girişimciyim.** |

- **First catches are basic, concrete A1 nouns** (ekmek, su, çay, peynir, süt, yumurta, elma, ördek, kedi, köpek, kuş, tavuk, çiçek, ağaç). Poetic or rare words (yakamoz, gurbet, deniz feneri…) are rare spawns in later areas.
- **Quests ask for the stage the player is at.** Beginners get word chips, not sentence ideas. The goal check accepts the bare word, and the NPC answers in a full sentence, which models the next stage. Data: `q.stage` + `q.steps` on a quest (shape in `story.js`, engine in `story_engine.js`, the village table in `STORY_BIBLE.md` §Chapter 1). It applies to tier 0–1; tier ≥ 2 and imported players keep the open conversation.
- **Stages advance with word levels and gyms:** owning a grammar rule unlocks stage-2 chunks with it.
- **Early order:** get the bag → catch your first words in the grass → use one in a one-word exchange. A quest never comes before the player has the words it needs.

## Guardrails

- Never punish a beginner. No dead ends; a gym loss teaches and invites a retry (as the muhtar debate does).
- A gym only asks for what the area and its characters taught; nothing in a gym is new.
- Stronger words never need grammar the player hasn't earned.
- Story beats stay hand-written. Generated content (requests, spawns, routes) never writes the main story.
