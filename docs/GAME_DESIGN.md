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
3. **Grammar gyms.** One gym per rule cluster, run by a character who fits the rule (bible §6: grammar names come only from trainers). Built on the existing battle (`game17.js`, the muhtar). Winning sets `g.rules[id]`, which unlocks:
   - the new forms in drills and spawns
   - new reply ideas the AI may expect
   - possibly an area link
   - a badge (Ek taşı, rune).

   Plan: S5c goals plus a "gym" activity; curriculum expansion to about 45 rules after the refactor.
4. **Upgrading the kit.** When a rule is earned, show the payoff: "Artık *-e* biliyorsun: 37 kelimen yeni şekiller alabilir" (now you know *-e*: 37 of your words can take new forms), with a few examples built from the player's own words.
5. **Areas and progression.** Areas open from gyms or from sandbox goals (`link.open`). Each area's tables lean toward its themes (sea, market, farm), with power bands that rise across the world. Plan: S2 world registry, S5b tables, G4 generated routes.
6. **Daily play.** The morning card, daily requests, reactions, chats, the cat, and harvest respawn give a reason to play 10 minutes a day with no story pressure. Plan: S5 activities, G2/G3 generated requests.
7. **Speed.** Listening and speaking pieces that gradually speed up, with Chirp voices at higher rates and shorter response windows in practice, for automaticity. Plan: after the refactor ("learning depth").

## Guardrails

- Never punish a beginner. No dead ends; a gym loss teaches and invites a retry (as the muhtar debate does).
- A gym only asks for what the area and its characters taught; nothing in a gym is new.
- Stronger words never need grammar the player hasn't earned.
- Story beats stay hand-written. Generated content (requests, spawns, routes) never writes the main story.
