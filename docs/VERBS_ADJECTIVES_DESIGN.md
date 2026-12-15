# Verbs and adjectives: how they get their own practice (design, built)

Status: approved 2026-12-15 (Option B with Option C's "Cümle kur"), built in four stages. Owner's decisions: verbs are their own collection with their own goals (not an area's word goals); the report step plays the first time for each verb, then only now and then; 30 verbs at launch and 40 adjectives in opposite pairs; the 61 culture words become a bonus set.
- **Stage 1, built:** data and frames (`games/nazar-tr/words/verbs.js`, `engine/activities/verbs.js`, `E.frame` / `E.vform` in `lang/core.js`), `v:` / `a:` cards, the verb goals; culture words as bonus (shoot58).
- **Stage 2, built:** the request step: Ayşe's bakkal errand and Fatma Hanım's daily requests (`games/nazar-tr/activities/rica.js`, shoot59). Decision taken while building: with no stones the answer is the promise *alırım* (aorist, taught as a chunk inside the request), the shop step is "*Ayran, lütfen.*" until the abil stone, and the report is heard ("*Aldın mı?*") and answered "*Evet!*" until the past or -iyor stone.
- **Stage 3, built:** adjective requests at Mehmet's bakery (taze / bayat, sıcak / soğuk) and Gül's stall (büyük / küçük, olgun / ham): "*Taze ekmek mi, bayat ekmek mi?*" → you choose and build "*Taze ekmek, lütfen.*"; the first choice is caught onto that noun's card. Kelimelerim › Fiiller lists your verbs and adjectives; a verb's card has the forms row lit by your stones (shoot60).
- **Stage 4, built:** every story quest gives one or two verbs when you finish it (`defineQuestVerbs`; old saves catch up on the next day), one-step daily requests from 13 more people (Hasan, Hüseyin, Kemal, Fadime, Ali, Burak, Zeynep, Selin, Cem, Nur, Hatice, Emre, Can; some ask about a specific thing, "*Pencereyi açar mısın?*", answered with the accusative once you own it), and Cümle kur at the trainers: listen, then build the sentence for each verb you own (shoot61).
- Not built: Option A's action moments, more than 30 verbs.

**The short version.** Verbs should come from people asking you to do things, and you answer in short sentences. Adjectives should be a new evolution step on nouns you already own (*ayran* → *soğuk ayran*). I recommend **Option B, "Rica"** below. It builds on the quest `steps`, daily requests and word chains the game already has. It needs about one engine file, a small data table per verb and adjective, and one new encounter card. Rough cost: 6–8 working sessions.

## What we already have to build on

- **Verb grammar is taught, but there are no verbs to own.** The Ek stones for verbs already exist and are earned in trials and quests: *iyor* (present continuous), *aorist* (habitual present), *past*, *future*, *abil* (can), *causative*, *lazım* (need) and *mak_ma*. Today they only change phrases and noun forms. A player can hold the Geçmiş Taşı (past stone) and still own no verb to use it on.
- **The suffix engine conjugates.** `lang/core.js` has `Vb(…)` verb roots (33 today) and builds every tense and person: `E.build(root, ['past', 'p1s'])` gives *aldım*. The 105 language tests cover it.
- **The words.** The everyday list already holds 303 reviewed verbs and 318 adjectives, ranked and glossed (`FREQ.other`). They are only waiting for a way to be practised.
- **Nouns already evolve.** A noun's chain (`CHAINS` C/M/L in `engine/core/words.js`) unlocks longer forms as you earn stones: *ev* → *evim* → *evlerimizde*. Its strength comes from the review cards (`z:` cards with `strength()` / `wstage()`).
- **Short building interactions exist.**
  - Tap tiles into a sentence: `book.js` moments (`g-mtile`) and the drill's `order` mode.
  - Answer one step with a word you own: quest `steps` with `ask` / `ok` / `chips`. Ayşe's "Peynir mi, yumurta mı?" in q2b works this way.
  - Hear first: `say()` uses the Chirp voice.
  - Free typing judged by the AI: the quest chat.
- **People already ask for things.**
  - The daily requests (`engine/activities/daily.js`, Limanlı's `DAILY` pool).
  - Quest `give` lines: "Fırından iki ekmek alır mısın?" ("Could you get two loaves from the bakery?").
  - The reactions (`ENC`).
- **Words have topics.** Each word knows what it is about (food, place, animal…), so we can tell which verbs fit it: you eat food (*ye*), drink drinks (*iç*), go to places (*git*), buy things (*al*).

## The rules every option follows

1. **A verb is always practised as a sentence, never as an infinitive.** The player never meets *almak* on its own; they meet *Ekmek alıyorum* ("I'm buying bread"). The infinitive shows only as a small label on the word card.
2. **The object of the sentence is a noun the player already owns.** Every verb sentence reuses the player's own words, so it also reviews them, and each new noun makes every verb more useful. This is the "words × rules" loop from `GAME_DESIGN.md`, applied to verbs.
3. **The tense comes from stones the player owns.** A verb unlocks a new form when the player earns that stone, the same way a noun does. The *iyor* stone gives *alıyorum*, the past stone gives *aldım*, the future stone gives *alacağım*, and the *abil* stone gives *Alabilir miyim?* ("Can I…?").
4. **Hear it, build it, say it.** First the player hears the sentence, then builds it from tiles, then later types or says it. Each step is the existing pick → type → say ladder from `trainMode`, applied to sentences.
5. **Each encounter is short: under 20 seconds**, one sentence, no scrolling, one screen on a phone (`DESIGN.md`).
6. **An adjective always comes with a noun.** You never catch *soğuk* ("cold") alone; you catch *soğuk ayran* ("cold ayran"), using an *ayran* you own. Adjectives come in pairs of opposites (*sıcak / soğuk* hot / cold, *büyük / küçük* big / small, *taze / bayat* fresh / stale, *tatlı / tuzlu* sweet / salty, *ucuz / pahalı* cheap / expensive, *yeni / eski* new / old, *uzun / kısa* long / short), so each choice is a real contrast.

## Data each option needs (shared)

- **Verbs** (about 60 to start, taken from the reviewed list), each with:
  - the English meaning;
  - the case its object takes: *al* (buy) and *iç* (drink) take an object (`acc`), *git* (go) takes "to" (`dat`), *gel* (come) takes "from" (`abl`), *otur* (sit) takes "at" (`loc`), *uyu* (sleep) takes none;
  - the topics its object can come from (*ye* → food, *git* → place).

  Most of this is one row in a gloss file, like `freq_gloss.txt`. The tool that builds the everyday list would turn it into code.
- **Adjectives** (about 40): the opposite pairs, and the topics each one fits (*taze* → food, *sıcak* → food/weather/place).
- **Topics on the hand-made words.** The everyday list already has topics. The ~150 hand-made words need them too: one short tag each.
- **Sentence frames**, built only by the suffix engine (no hand-written sentences):
  - object + verb: *Ayranı içiyorum* ("I'm drinking the ayran");
  - a place, using the case the verb takes: *Limanlı'ya gidiyorum* ("I'm going to Limanlı");
  - a question: *Ekmek alabilir miyim?* ("Can I buy bread?"), using `E.mI`, so the question particle follows vowel harmony and harmony_check stays green.

  A frame is a unit like `zUnit`: a `v:al` card picks its object from the player's words and its tense from their stones.

---

## Option A: "Ne yapıyor?" (What's happening?): action moments in the world

**How it plays.** Some tall-grass meetings become a small scene. Kemal is on the dock with a fishing rod. The voice says *Kemal balık tutuyor* ("Kemal is fishing"). Three tiles drop: *Kemal · balık · tutuyor*. The player taps them into order and catches **tutmak** (to hold; here, to catch fish). Later meetings with the same verb change the tense with the player's stones: *Dün Kemal balık tuttu* ("Yesterday Kemal caught fish"), *Yarın balık tutacak* ("Tomorrow he will fish"). Then the person changes to *ben*: *Ben de balık tutuyorum* ("I'm fishing too").

For adjectives, a grass word you already own sometimes comes back "dressed". The *ayran* glass sweats: hear *soğuk ayran*, then pick *soğuk* or *sıcak*. Catching it adds the evolved form *soğuk ayran* to the *ayran* card.

**What it reuses.** The wild-encounter card (`beats.js`, phases ask → caught/fled), the moment tiles (`book.js`), people's pixel sprites and idle poses, and the grass roll (`grassStep`, with a new `src: 'action'`).

**What's new.** A small pose per action (fish, read, cook, sleep, buy…; about 15 poses cover 60 verbs), the `v:` and `a:` cards, and the frame builder.

**How it moves toward speaking.** Strong on hearing and word order. The third person comes first, which is easy because the verb has no ending, and *ben* comes later. It is weaker on use: the player describes the world but doesn't do anything with the sentence.

**Cost: about 6–8 sessions.** The art is the slow part: poses for 15 actions in every area. Risk: it competes with noun meetings in the grass, so the grass needs a balance (rarity weights already exist).

---

## Option B: "Rica" (a favour): verbs come from what people ask of you (recommended)

**How it plays.** People already ask for things; now each request carries a verb, and you answer with it.

1. **The ask (hear).** Ayşe: *Bakkaldan ayran alır mısın?* ("Could you get ayran from the bakkal?"). The verb **almak** (to buy) glows in the line, and you catch it the first time, the way a quest gives its words today.
2. **The answer (build).** A three-tile answer card: *Tabii · ayran · alırım* ("Sure, I'll get ayran"). The object is your own word. If you don't own *ayran* yet, the request uses a food you do own. Right answer: the verb's card gets a good review.
3. **The doing (use).** At the bakkal, Hüseyin asks *Ne lazım?* ("What do you need?"). You build or type *Ayran alabilir miyim?* ("Can I get ayran?"). This is a real exchange, judged the way quest steps are today (`steps` with `ok` / `chips`; free text goes to the AI).
4. **The report (tense).** Back at Ayşe's: *Aldın mı?* ("Did you get it?"). You answer *Aldım!* ("I got it!"), or with the full object, *Ayranı aldım* ("I got the ayran"), if you own the past stone. Without that stone she asks *Alıyor musun?* ("Are you getting it?") instead.

One request is three short exchanges in three places, and each one is a sentence with the same verb in a different form. Requests come from:

- **quests:** each story quest names one or two verbs, the way they name nouns now;
- **the daily requests:** two a day, rotated, with templates per person (Fatma: *al / pişir* buy / cook; Burak: *gel / buluş* come / meet; Selin: *iç / uyu* drink / sleep);
- **the reactions:** short one-step versions.

**Adjectives in requests.** The person asks for a kind of thing: Gül, *Büyük mü küçük mü?* ("Big or small?"); Mehmet, *Taze ekmek mi, dünkü mü?* ("Fresh bread, or yesterday's?"). You answer *Büyük karpuz, lütfen* ("A big watermelon, please"). The first time, the adjective is caught onto that noun's card as its evolved form (*karpuz* → *büyük karpuz*), and from then on it appears in that noun's training. Opposite pairs make the choice meaningful. Shops are full of natural adjective questions, so most come from the shopping people: Hüseyin, Gül, Fatma, Hatice, Emre.

**The verb card.** In Kelimelerim a verb is a card with a level like a noun, plus a row of forms that light up with your stones. *al*: *Al!* ("Buy!") · *alıyorum* · *aldım* · *alacağım* · *alabilir miyim?*. Training rounds (`trainIds`) mix in `v:` units as sentences, with the object picked from your nouns, so a review of *al* also reviews *ekmek*.

**What it reuses.**
- Quest `steps` (`ask` / `ok` / `chips`; the stage-1 flow already accepts "a word you own").
- The daily-request activity.
- `catchWord` and the `z:` card machinery (the new `v:` and `a:` ids follow it).
- Stones as gates (`hasRune`).
- The drill's `order` tiles.
- `say()` for hearing.
- The AI judge for free answers.

**What's new.**
- `engine/activities/verbs.js`: verb and adjective cards, the frame builder, and a `request` step kind (ask → answer → do → report).
- Gloss rows for about 60 verbs and 40 adjectives.
- Topics on the hand-made nouns.
- A verb template per person for the daily requests.
- A "forms" row on the word card.
- No new art.

**How it moves toward speaking. Strongest of the three:**
- every verb is met as something a person says to you, and answered with something you say back;
- the same verb comes in three tenses inside one small story, which is how people actually use verbs;
- *ben* forms come first (I'll get it, can I get it, I got it), which are what a learner needs to say;
- the "do" step is a real request in a shop, the core survival skill;
- with enough nouns and stones, the answer step can move from tiles to typing to speaking, so the player ends up saying full sentences built from their own words.

**Cost: about 6–8 sessions.**
1. Verb and adjective data and gloss tool, 1.
2. Cards, the frame builder and tests, 2.
3. The request step and the daily templates, 2.
4. Wiring into story quests, the word card's forms row, and the QA storybook states, 1–2.
5. A new `shoot` test.

Risks:
- requests need care so they don't feel like errands: keep the three steps short, and let the report step be skippable after the first time;
- the AI judge should accept any correct tense the player owns.

---

## Option C: "Kit upgrades": practice inside training only

**How it plays.** No new world encounters.
- Once a player owns a verb stone, the trainer offers **"Cümle kur"** (build a sentence) rounds: a picture of one of your nouns plus a verb, and you build *Ekmeği yiyorum* ("I'm eating the bread") from tiles.
- Adjectives arrive as an upgrade screen after a trial: *Artık sıfat biliyorsun: 23 kelimen yeni şekil alabilir* ("Now you know adjectives: 23 of your words can take new forms"). The pairs are then drilled on your nouns.
- Verbs are unlocked by the stones themselves, about five verbs per stone.

**What it reuses.** Training rounds, the trial flow, the drill's `order` mode, the stone payoff screen planned in `GAME_DESIGN.md` §4.

**What's new.** The frame builder, the `v:` and `a:` cards, and the "Cümle kur" round. No request steps, no art.

**How it moves toward speaking.** Weakest. It works well as practice, but verbs are never tied to a person or a reason, which is exactly what the owner asked to avoid ("not as bare dictionary forms", "tied to quests and NPC requests"). It is a good *second* place to practise verbs once they exist.

**Cost: about 3 sessions.**

---

## Recommendation

Build **Option B (Rica)** first, and include Option C's "Cümle kur" training round in it as the review path. It costs almost nothing extra, because both use the same `v:` cards and frame builder. Keep **Option A** as a later layer if the world feels quiet: once the cards and frames exist, action moments are mostly art.

**Suggested order:**

1. **Data and frames** (no UI). Verb and adjective gloss rows and topics on hand-made nouns, the `v:` and `a:` units, and the frame builder with tests. Check that every frame passes harmony_check and that every form is built by `E.build`.
2. **The request step** in two places: Ayşe's bakkal errand (*al*, early) and Fatma's daily requests (*al / pişir*).
3. **Adjective pairs** at Gül's stall and Mehmet's bakery, and the "forms" row on the word card.
4. **Roll out**: a verb on each story quest, daily templates for every person who gives requests, and "Cümle kur" at the trainers.

**For the owner to decide:**

- **Whether verbs count toward an area's word goals.** I'd say no, since they're a separate collection with its own goals: "10 verbs", "a verb in every tense you own".
- **Whether the report step happens every time.** I'd say only the first time for each verb, then occasionally.
- **How many verbs at launch.** I'd start with 30 (the most common, with obvious objects), and add the rest as the frame builder proves out.
