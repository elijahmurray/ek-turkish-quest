# Story design for games, applied to Nazar

Research brief for the owner of Nazar (repo: `ek-turkish-quest`). Canon read: `docs/STORY_BIBLE.md`, `docs/NARRATIVE_AUDIT.md`, plus the live story layer (`game4.js` STORY, `game6.js` letter, `story_village.js`, `story_istanbul.js`, `loop.js`). Dec 13, 2026.

> Naming note: the bible and code call the game **Ek**; the owner calls it **Nazar**. Pick one for player-facing copy. "Nazar" is the stronger title: it names the object that links the player to Nermin.

**The short answer to "is there a structure?"** Yes, but not just one. Game writers don't use a single template. They use a few lenses together:
- a **story spine** for the whole arc and for each quest
- **ludonarrative harmony**: the verbs the player performs should mean the same thing as the story
- **character first**: players remember people, not plot
- **environmental and systemic storytelling** for the world
- **storylets/salience** for the daily texture.

A language game adds two more: **comprehensible input with a low affective filter**, and **intrinsic integration**, meaning the learning is the gameplay rather than the toll you pay before it.

---

## 1. Core frameworks

**1. Ludonarrative harmony and dissonance.** Clint Hocking coined "ludonarrative dissonance" in 2007 about BioShock. His point was that the game's *rules* rewarded self-interest while its *story* argued for selflessness, so the two pulled against each other. The design goal is the reverse: what the player *does* should be what the story is *about*. Later critics argue the line is blurrier than Hocking drew it, but the working test still holds: describe the core verb, describe the theme, and check whether they agree. ([Wikipedia summary](https://en.wikipedia.org/wiki/Ludonarrative_dissonance); [Pitt Games, "What it meant and what it means"](https://www.games.pitt.edu/ludonarrative-dissonance-what-it-meant-and-what-it-means/))

**2. Narrative architecture: evoked, enacted, embedded and emergent story.** Henry Jenkins argued that designers are less storytellers than "narrative architects" who distribute story across space. He named four modes:
- **evoked**: the space calls up stories the player already knows
- **enacted**: the space is a stage for events
- **embedded**: clues to a backstory are placed in the world
- **emergent**: the systems produce stories the player authors.

([Jenkins, *Game Design as Narrative Architecture*](https://web.mit.edu/~21fms/People/henry3/games&narrative.html); [USC Scalar summary](https://scalar.usc.edu/works/interactive-storytelling-narrative-techniques-and-methods-in-video-games/environmental-storytelling.7))

**3. Environmental storytelling.** Harvey Smith and Matthias Worch (GDC 2010) define it as staging the player's space with properties that can be read "as a meaningful whole". The player interprets the clues and assembles what happened. *Unpacking* is the cozy proof: its whole story is told through about 1,000 household items. The team's rule was "No item? No trait!", and they kept things ambiguous on purpose to invite "Empathy through detective work." ([Nieman Storyboard on Smith](https://niemanstoryboard.org/2011/01/14/harvey-smith-on-environmental-storytelling-and-embedding-narrative/); [GDC Vault](https://www.gdcvault.com/play/1012647); [Game Developer on Unpacking, GDC 2022](https://www.gamedeveloper.com/gdc2022/gdc-2022-unpacking-a-narrative-through-1-000-household-items))

**4. Story spine and structure.** Kenn Adams's improv *story spine* runs: Once upon a time… Every day… But one day… Because of that… (repeat) … Until finally… Ever since then… It spread through Pixar's story training. It works at every scale: the whole game, a chapter, a single quest. ([NPR interview with Kenn Adams, 2026](https://www.npr.org/transcripts/nx-s1-5750619); [Sketchplanations](https://www.sketchplanations.com/the-story-spine))

**5. "Death to the three-act structure": character over plot, serial over film.** Tom Abernathy and Richard Rouse III (GDC 2014) argued:
- the Hollywood three-act model maps poorly onto games
- players don't retain plot, they retain characters ("Focus on character first")
- character motivations should line up with player motivations
- serialized TV, with episode and season arcs, is the better model.

For a game shipping chapter by chapter, that means each chapter is an episode with its own complete arc, and the game as a whole is a season. ([Game Developer summary](https://www.gamedeveloper.com/design/-plot-is-overrated-game-narrative-is-all-about-your-characters); [GDC Vault](https://gdcvault.com/play/1020050/Death-to-the-Three-Act))

**6. Kishōtenketsu (introduce, develop, twist, reconcile).** This is a four-beat form from East Asian poetry. Koichi Hayashida's Mario team reportedly used it to structure levels: introduce a mechanic, develop it, twist it, then resolve it. It creates interest without conflict, which suits cozy games that have no villain. ([Engadget on Mario 3D World](https://www.engadget.com/2015/03/17/super-mario-3d-world-design/); [Kotaku](https://kotaku.com/what-made-super-mario-3d-world-so-great-1691916400))

**7. Storylets, quality-based and salience-based narrative.** Emily Short describes:
- **quality-based narrative**: small story units unlocked by state variables
- **salience-based narrative**: "pick a bit of content out of a large pool", choosing the most fitting piece for the moment
- **waypoint narrative**: conversation that steers back to authored beats.

The upside: new content has few side effects, and later content can call back to earlier content. The risks: the system can pick a "poorly timed" moment, or feel thin until the pool is large. ([Short, "Beyond Branching"](https://emshort.blog/2016/04/12/beyond-branching-quality-based-and-salience-based-narrative-structures/); ["Storylets: You Want Them"](https://emshort.blog/2019/11/29/storylets-you-want-them/))

**8. Quest design: purpose, stakes and payoff.** Chris Avellone's side-quest rules:
- a good side quest "informs the main plot or the area it's located in in all respects", rewards included
- a bad one "upstages the main quest"
- aim for about 15 minutes
- "use the core gameplay mechanics" rather than special-case features.

He also holds that every conversation needs a clear purpose. ([Game Developer, Avellone pointers](https://www.gamedeveloper.com/design/designing-side-quests-study-these-7-games-and-some-chris-avellone-pointers-); [PC Gamer on dialogue](https://www.pcgamer.com/uk/the-future-of-dialogue-in-games))

**9. Pacing and payoff: "Chekhov's Armory".** Hidden Door, an LLM story platform, tracks the player's earlier choices so it can bring threads back later ("Chekhov's Armory"). Hilary Mason calls the core tension "how much freedom versus how much we should motivate the story forward." The inverse failure is a setup that never pays off, which players read as a broken promise. ([Engadget on Hidden Door](https://www.engadget.com/how-do-you-prevent-an-ai-generated-game-from-losing-the-plot-170002788.html))

**10. Cozy narrative: relationships as the plot, delivered in slices.**
- *Stardew Valley* stores story in friendship-gated **heart events** that slowly reveal each villager ([Stardew wiki](https://stardewvalleywiki.com/Hearts)). Barone has said he regrets not fleshing the characters out more, though he values how open-endedness makes the game personal ([PC Gamer](https://www.pcgamer.com/games/sim/eric-barone-has-regrets-about-not-fleshing-out-stardew-valleys-characters-more-but-likes-that-its-so-open-ended-since-it-makes-things-more-personal-for-each-player)).
- *Spiritfarer* turns grief into verbs. The hug "allowed us to reinforce mechanical ways to take care of others", the team worked at "balancing drama and lightheartedness", and saying goodbye is something you do, not watch ([Game Developer interview with Nicolas Guérin](https://gamedeveloper.com/design/inside-the-thoughtful-design-of-thunder-lotus-i-spiritfarer-i-)).
- *Animal Crossing* is built on family, friendship and community, a parallel world with its own rules ([Game Developer, Eguchi](https://www.gamedeveloper.com/design/crossing-into-the-mainstream-katsuya-eguchi-on-i-animal-crossing-i-)).

**11. Comprehensible input and the affective filter.** Krashen's hypothesis says learners acquire language by understanding input slightly above their level (i+1). The input doesn't need exact tuning if there's enough of it. Anxiety raises an "affective filter" that blocks uptake. It's contested as a full theory, but it remains the standard design heuristic for "make it understandable, make it safe." ([Wikipedia summary](https://en.wikipedia.org/wiki/Input_hypothesis); [SAGE encyclopedia](https://sk.sagepub.com/ency/edvol/embed/bilingual/chpt/comprehensible-input); [Frontiers 2025 critique](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2025.1636777/epub))

**12. Output, and tasks with a real outcome.**
- Swain's **output hypothesis**: having to *produce* language makes learners notice the gap between what they want to say and what they can say ([Wikipedia](https://en.wikipedia.org/wiki/Comprehensible_output)).
- **Task-based language teaching** (Rod Ellis and others) treats a "task" as meaning-focused communication with a real outcome, often built on an information or opinion gap ([Ellis 2017 position paper](https://www.cambridge.org/core/services/aop-cambridge-core/content/view/085B387BC1936C210BB1DE58312A1F40/S0261444817000179a.pdf/div-class-title-position-paper-moving-task-based-language-teaching-forward-div.pdf)).

A conversation quest with a goal is a task in exactly this sense.

**13. Intrinsic integration (learning as the core mechanic).** Habgood and Ainsworth's *Zombie Division* studies (Journal of the Learning Sciences, 2011) compared two versions of a maths game. In one the maths was the core mechanic; in the other it was a quiz bolted onto the game. The integrated version produced more learning, and children chose to play it longer. A 2022 pre-registered follow-up suggests the effect works through attention more than motivation. ([Habgood and Ainsworth, SHURA](https://shura.shu.ac.uk/3556); [Cutting and Iacovides 2022](https://eprints.whiterose.ac.uk/189921/1/LearningByDoingCuttingAndIacovides090822.pdf))

**14. Motivation: autonomy, competence and relatedness.** Self-determination theory research on games (Ryan, Rigby and Przybylski, 2006) links enjoyment and continued play to three feelings: autonomy, competence and relatedness. For a game about belonging, *relatedness* is the theme itself, not a side effect. ([selfdeterminationtheory.org, games research](https://selfdeterminationtheory.org/research/entertainment-media/virtual-environments-and-video-games/))

**15. Spaced retrieval.** Cepeda et al.'s 2006 meta-analysis (839 assessments) confirms that spaced practice beats massed practice. The best gap grows with how long you want to remember something. Story beats that recur days later are a natural spacing device. ([PubMed](https://pubmed.ncbi.nlm.nih.gov/16719566/))

**16. Lessons from language-learning games.**
- *Koe* wraps Japanese lessons in a full RPG: a rural town, a shrine, a fantasy world, with words used in combat ([Steam](https://store.steampowered.com/app/672430)).
- *Noun Town* uses a light "colour returns to the world as you master words" frame over spaced repetition ([Steam](https://store.steampowered.com/app/2313720/Noun_Town_Language_Learning/)).
- *Lingotopia* had a strong premise: shipwrecked, you must talk to get home. Reviewers faulted it because the game "does not test what you've learned or apply it within the game world" ([Into Indie Games review](https://intoindiegames.com/reviews/lingotopia-review/)).
- Duolingo writes Stories with recurring characters so that very short texts need little exposition ([Fast Company](https://www.fastcompany.com/90664438/duolingo-wants-to-be-the-sesame-street-for-adults)). It frames Stories as comprehensible input with comprehension checks ([Duolingo blog](https://blog.duolingo.com/duolingo-advanced-stories)).

The lesson: a premise is cheap; the words have to *do* something in the world.

**17. LLM NPCs: canon, grounding and memory.**
- **Grounding.** Ian Bicking's review of Hidden Door found that ungrounded generation, where facts exist only once they've been narrated, undermines stakes ("Ungrounded choices undermine autonomy"). He also found characters over-indexed on one trait. His advice: keep explicit world state, have the model state facts before it writes prose, and make "Story quality … the priority." ([Bicking review](https://ianbicking.org/blog/2025/08/hidden-door-design-review-llm-driven-game))
- **The fourth wall.** Inworld's "Fourth Wall" feature restricts a character to "knowledge that exists in their world" ([Inworld](https://inworld.ai/blog/introducing-fourth-wall)).
- **Memory.** Stanford's *Generative Agents* found that memory, reflection and planning each matter for believable NPCs ([Park et al. 2023](https://arxiv.org/abs/2304.03442)).

---

## 2. Audit checklist (22 items)

**Theme and throughline**
1. **One-sentence theme.** Can you state what the game is about emotionally, and does every chapter move it forward?
2. **Verb equals theme.** Does the core player action *enact* the theme (harmony), or merely sit next to it?
3. **The emotional throughline is visible in play,** not only in cutscenes. Is there an object, meter or space that changes as the arc advances?
4. **Spine at every scale.** Do the game, each chapter and each quest have a "but one day … because of that … until finally … ever since then"?
5. **Each episode is complete.** Does each chapter have its own climax and a change of state, serial-TV style, even if more content is coming?

**Quests**
6. **Motivation.** Every quest answers: who needs this, why now, and why *me*?
7. **Stakes sized to cozy.** Social stakes (a favor, face, belonging) rather than world-ending ones, and never bigger than the main thread (Avellone).
8. **Payoff is visible.** The world, a relationship or the main artifact changes when a quest ends. XP alone doesn't count.
9. **Setup ledger (Chekhov).** Every promise, mystery or named object pays off, or gets cut.
10. **Gates are diegetic.** When the game says "not yet", it says so in character and points to something the player can do.

**Characters and world**
11. **Characters are memorable.** Each has a want, a voice, a relationship to the theme, and a small arc players can unlock over time (heart-event style).
12. **The voice bible is enforced.** Register, catchphrases, what they know, what they never say. No NPC acts out of role.
13. **Relationship web.** NPCs refer to each other and to what the player did (gossip). The world remembers.
14. **Environmental storytelling.** Places and objects carry backstory: houses, desks, photos, the dock.
15. **Daily texture doesn't repeat.** Salience pools with conditions, one-time news fires once, and lines react to progress.

**Learning integration**
16. **Learning is the mechanic.** The target language is the means of acting, not a quiz before acting (intrinsic integration).
17. **Comprehensible input.** Every line is i+1 for its chapter, with English support that fades.
18. **Low affective filter.** Failure is safe, funny and recoverable. No shaming.
19. **Output with a gap.** The player has to *produce* language to close a real information or opinion gap.
20. **Spaced retrieval through story.** Old words and phrases come back days later in new situations, from people.

**AI and canon**
21. **Grounded LLM characters.** Explicit canon facts, a "knows" list, register, and forbidden inventions. World state comes before prose.
22. **Promises match content.** No copy promises endings, secrets or places that don't exist.

---

## 3. Nazar against the checklist

| # | Principle | Verdict | Evidence |
|---|---|---|---|
| 1 | Theme | **Strong** | The bible's chapter arcs are clear: "A stranger is welcomed home" → "Standing on your own" → "Family, and a life you could live." Nermin's motto, *"Kelimeler insanı insana bağlar"*, is a real thesis. |
| 2 | Verb = theme | **Partial** | The best verb is talking to people to earn their trust, which *is* the theme. But the second core verb is catching wild words in tall grass and taming them with drills (`pouch` cut: "Words hide in tall grass, under rocks…"). That's Pokémon logic: words come from bushes, not from people. It contradicts the motto. |
| 3 | Throughline visible in play | **Broken** | The Book of Words, the game's central object, is a progress bar: `bookHtml()` prints "N of M words restored". Nermin's pages have no content you can read. Only one page appears (the `nhouse` *hasret* page) before the final `k_sofra` "chapter restored". |
| 4 | Spine at every scale | **Partial** | Game-level spine: letter → village → coast → city retraces Nermin's own life path (she left at 19 on the Limanlı ferry). That's excellent and under-used. Quest-level spines are often missing: q5 charger, q6 bus (audit C11 "unmotivated"), and k2–k6, which are separate shopping errands. |
| 5 | Each chapter complete | **Partial** | Chapters 1 and 2 have bosses (muhtar interview, Necati's ferry) and clean hand-offs (K3CARD). Chapter 3 ends on "That's the story so far … coming soon". The emotional arc (grief → belonging) has no resolution beat, only a pause. |
| 6 | Quest motivation | **Partial** | Strong: q1 (Ayşe meeting you), q3 (asking Hasan about Nermin), q7 (why Istanbul), k1 (telling Selim your journey), k9 (the dinner). Weak: q2 bread, q5 charger, q6 bus, k3 coffee, k4 dürüm and k6 checkout read as phrasebook scenes with no "why me, why now". |
| 7 | Stakes | **Strong** | Social, cozy and correctly sized: the muhtar's letter, a seat on the ferry, Selim's table. |
| 8 | Visible payoff | **Weak** | Quest wins give XP, hearts and phrase cards. Few change the world or the book. The village story cuts (`pouch`, `tame`, `selim`) are the exception, and they deliver *mechanics* (pouch slots, energy), not meaning. |
| 9 | Setup ledger | **Broken (being fixed)** | The audit lists several broken setups. The muhtar's letter has three contradictory purposes: an archive, a bus ticket, an introduction (P2, P3). The archive is a dead thread. Tarçın's "secret" never comes (P10). Career "endings" are promised but don't exist (P6). Necati never acknowledges the letter (L10). |
| 10 | Diegetic gates | **Weak** | "Biraz daha pratik yap, sonra gel!" comes from a ten-year-old (A6). STONEGATE sends you to Hasan, who isn't a trainer (P5). The muhtar's friendship gate ("2 friends or 6 calmed words", `loop.js`) is a number, not a story. |
| 11 | Memorable characters | **Strong** | The bible is a good voice bible. Kemal's growing fish, the Ayşe–Mehmet börek feud, Burak's fear of Necati, and Selim crying then laughing all have hooks, wants and running jokes. Gap: few NPCs have their *own* small arc the player can unlock, the way Stardew's heart events do. |
| 12 | Voice bible enforced | **Broken (today)** | The system breaks character: any NPC teaches any piece (A1, Mehmet teaching `___'dan geliyorum`), NPCs teach their own lines as the player's (A3), the muhtar slips into sen (C5, C6), and `kızım/oğlum` is printed with a slash (K1). The rewrite (`VLINES`, `reg`, `knows`) addresses this; it needs the engine requests in `story_village.js` to land. |
| 13 | Relationship web | **Partial** | The web is written in the bible ("Necati haber verdi", Zeynep → Fatma), but the AI villagers don't share memory of the player, so gossip, the tone rule "Word travels", isn't systemic. |
| 14 | Environmental storytelling | **Partial** | Nermin's house and desk are the right instinct (the *hasret* page under the doormat). But most places are mislabeled (P7) or carry no backstory. There's no Unpacking-style object reading of her life: no photo, teacup, ferry ticket or school notebook. |
| 15 | Non-repeating texture | **Broken → in progress** | The same ENC every day: Hasan sneezes daily, Hüseyin's week-long flu repeats daily (A4). ENCPOOL and AMB pools with `after` and `once` are the correct salience fix. |
| 16 | Learning is the mechanic | **Strong** | Quests *are* conversations judged on communicative success. The boss is an interview or debate, and patience replaces HP. This is intrinsic integration done right, and Lingotopia's critics wanted exactly this. |
| 17 | Comprehensible input | **Strong, with slips** | Per-chapter CEFR rules, ≤90-character lines, Turkish first with optional English. Slips: B1 grammar in the A1 q3 win (C8), `-mIş` in the muhtar's opener (C7), C1 vocabulary in l5e (L1). |
| 18 | Low affective filter | **Strong (by rule)** | The bible bans `yanlış`, sighs and shaming, and patience running out means "busy, not offended". But marking `Hoş bulduk` wrong in q1 (C12) and `Kaç yaşındasın?` on a birthday (C13) punish *correct* Turkish, which is the worst kind of filter spike. |
| 19 | Output with a gap | **Strong** | Free conversation via AI with a goal: ask what Nermin was like (qf1), persuade Necati (l6), plan a dinner (k9). Real opinion and information gaps. |
| 20 | Spaced retrieval through story | **Partial** | SRS exists (`S.cards`, `dueCards`), but it lives at Nermin's desk and in drills. The *story* rarely brings back old phrases: the muhtar's boss reuses q1–q4, which is good, but chapters 2 and 3 never call back village phrases or people. |
| 21 | Grounded LLM characters | **Partial → improving** | The rewrite adds `reg` and `knows` per NPC (`story_village.js:559`) and roles as one-sentence prompts. Missing: a shared canon-facts block, a player-facts memory, a "never invent" list, and automated checks on generated lines. |
| 22 | Promises match content | **Broken (being fixed)** | Career endings (P6), Tarçın's secret (P10), "Nobody here slows down" (L13), and DISTRICTS blurbs for districts that don't exist yet. |

**Summary of the audit.** Nazar's *premise*, *tone* and *core verb* are genuinely good:
- an inheritance letter plus a magic object
- a cozy, shame-free voice
- talking as gameplay.

The weaknesses are **structural**:
- the emotional throughline lives in about 8 cutscenes, not in the loop
- the central artifact (the Book) is a counter
- half the quests are phrasebook errands with no motive
- the second core verb (catching words in grass) tells a different story than the motto.

That is the classic shape of mild ludonarrative dissonance.

---

## 4. The 8 highest-leverage changes, ranked

### 1. Make the Kelimeler Kitabı a real book that fills with Nermin's pages, and earn every page through a conversation
**Principles:** harmony, visible payoff, environmental and embedded story, relatedness.

**Why it's first:** it turns the throughline from cutscenes into the main loop, and it makes "talk to people" literally the way you get Nermin back.

**What to build:**
- Replace `bookHtml()`'s word counter with a book of **pages**, about one per main quest: 8 village, 6 Limanlı, 9 Kadıköy.
- Each page is 2–4 lines of **Nermin's handwriting in A1/A2 Turkish, in her voice**, the same tender register as the letter. It's tied to the person who held it and contains the phrase that quest taught.
  - Example, the q2 page, held by Mehmet since the storm: *"Mehmet'in babası her sabah bana sıcak ekmek verirdi. 'İki ekmek, lütfen' derdim. Hâlâ o kokuyu özlüyorum."*
- The NPC hands you the page at the quest win ("Fırtınadan sonra fırının çatısında buldum…"). That makes Hasan's line "the wind took them where they were needed" a mechanic: **each page went to the person who has a story about her.**
- Pages are readable with TTS, which turns them into comprehensible input. They're re-readable, and they're storylets (salience): a page can unlock an extra ambient line or chat topic for that NPC.
- Chapter title pages (Çamlıköy, Liman, Sofra) complete when their pages are found. The bar becomes a visual book with gaps.

### 2. Thread grief → belonging through three player-spoken beats per chapter, so the player *says* the emotional moments in Turkish
**Principles:** harmony, output, character first, Spiritfarer's "grief as a verb".

Today the emotional beats are things NPCs say *to* you. Make the key ones things the player must *say*. Speaking is the game's verb, so speaking about Nermin is the ludonarrative payoff:
- **Village (grief acknowledged):** the bible's single `Başın sağ olsun` → `Dostlar sağ olsun` moment, with Hasan at the tea garden after q3. Then the player's first sentence about her: `O benim babaannem.` This is the first time the player names the loss.
- **Limanlı (her past becomes yours):** at l6, persuading Necati should *require* the Nermin reason ("Babaannem bu vapurla giderdi. Ben de gideceğim. Söz veriyorum."). Then Necati's memory of young Nermin pays off the conditional and promise grammar.
- **Kadıköy (belonging):** in `k_sofra`, the **player reads Nermin's Sofra page aloud** to the table (voice or typed), not Selim. Then Selim says the line that closes the arc: "Artık sen de bu sofranın birisin" or similar.

Rule for writers: each chapter has exactly one hüzün beat the player speaks, followed immediately by warmth. This follows the bible's own "one sad line, then something warm".

### 3. Give every quest a motive chain and a payoff in the world, and make Kadıköy one arc rather than seven errands
**Principles:** story spine per quest, Avellone's purpose and payoff, kishōtenketsu.

- Write each quest as a three-line spine: **who needs it / why you / what changes after**. Kill or merge any quest that can't fill all three.
  - **q2 bread** becomes *Ayşe is setting your first sofra tonight and Mehmet's bread must be warm*. The payoff is the evening meal cut, where `Eline sağlık` is used for real.
  - **q6 bus** follows audit C11: Kemal takes fish to Limanlı on Tuesdays and offers to travel with you. The payoff is Kemal appearing in Limanlı.
  - **q5 charger** needs a reason: you want to send a photo of Nermin's house to your father abroad. That reaches the offstage family, and the son who left.
- **Kadıköy k2–k8 become "shopping for Selim's sofra"**, in kishōtenketsu form:
  - **ki** (k2–k4): Selim sends you for ingredients
  - **shō** (k5–k6): you start ordering for yourself, at speed
  - **ten**, the twist (k7–k8): Hatice and Nur reveal they knew Nermin. She shopped at these stalls, and they each hold a page.
  - **ketsu** (k9): the dinner, where everyone you bought from sits at the table.

  This also answers audit K7, that Kadıköy feels like a step back: the twist is new emotional information, not new grammar.

### 4. Turn "wild words" into Nermin's scattered words, and make taming happen by *using* a word with a person
**Principles:** harmony, intrinsic integration, spaced retrieval through story.

- Reframe the catch: the nazar glows and you find **a torn scrap of Nermin's handwriting** with one word on it. That's the same mechanic, and now it's canon.
- A word becomes calm ("tamed") when you **use it in a conversation with a villager**. The AI judge already checks utterances, so it can tick off pouch words the player used naturally. Desk drills remain the quiet practice path. This makes SRS diegetic, and it makes the motto ("words connect people to people") the literal rule.
- Story-driven spacing: villagers bring back old words days later through ENC and AMB moments conditioned on `words[tr]` age. For example, Ayşe asks "Hasret ne demek, hatırlıyor musun?" three days after the *hasret* page. This puts Cepeda-style spacing inside relationships.

### 5. Make every gate a character moment, and turn "practice more" into a rehearsal with someone
**Principles:** diegetic gates, low affective filter, autonomy and competence.

- Replace numeric gates ("2 friends or 6 calmed words") with **someone vouching for you**. Hasan: "Muhtar Bey seni sordu. Ayşe ve Kemal senden çok iyi bahsetti. Bir de şunu çalışalım…" Then a two-minute **rehearsal of the interview's three questions** with Hasan (bible: he teaches "what the muhtar will ask").
- Per-NPC gate lines (VLINES.gate) must always name *who* can help and *where*. Never "practice more".
- Never mark correct Turkish as wrong (C12, C13). A correct-but-off-goal answer gets a warm in-character reply and a nudge toward the goal.

### 6. Run a setup ledger, and fix the canon breaks that cost trust (cheap, do first in calendar time)
**Principles:** Chekhov's Armory, promises match content, voice bible.

Add a section to the bible: **"Promises ledger"**, listing every setup with its payoff location and status. Seed it with the audit:
- **Muhtar's letter.** Purpose: introduction only. Payoffs: Necati reads it at l6 ("Nermin'in torunu ha. Peki."), and Selim keeps it at k1.
- **Tarçın's secret.** Pay it off: she leads you to a hidden page, for example the last village page on the roof of Nermin's house. Or cut the line.
- **Career dreams.** Downgrade them to dreams people mention, never endings (P6).
- **Hasan as trainer.** Remove every reference (P5).
- **Archive.** Delete it (P2).

Then land the teaching-fit engine requests (A1–A3, tokens, VLINES). These are S1 because they break characters every few minutes, and characters are what players remember.

### 7. Ground the AI villagers in canon and give the village a shared memory of the player
**Principles:** grounded LLM NPCs (Bicking, Inworld's Fourth Wall), relationship web, relatedness.

- Inject into every NPC prompt, in order:
  - (a) a short **canon facts** block: Nermin's dates, the storm last summer, babaanne, Selim in Kadıköy
  - (b) that NPC's `reg` and `knows`
  - (c) a **never-invent list**: no new relatives, no new facts about Nermin, no promises of places or rewards
  - (d) a **player-facts memory**: name, home, career, and 3–5 notable things the player told *anyone*, tagged by who heard them.
- Let NPCs gossip from (d) through ambient lines ("Kemal dedi ki Berlin'de müzik yapıyorsun!"). That's the bible's "word travels" made systemic, and it's the strongest belonging signal a cozy game can send.
- Add an automated check to the Playwright suite: sample generated NPC lines for each NPC and assert register (siz for muhtar, Selin, Mert) and absence of off-canon names. Keep humans reviewing in the storybook, as Inworld's own guidance still assumes.

### 8. Give the current ending real closure: a season finale with a second letter from Nermin
**Principles:** serial structure (Abernathy and Rouse), complete episodes, emotional resolution.

- After `k_sofra`, Selim gives you **the book's last page, which Nermin left with him**: a second short letter, A2, in her voice, written *for* the grandchild she hoped would come. It resolves grief → belonging even while districts remain "coming soon". The gist: *you came, you spoke, they know your name. This is your home too.*
- **Epilogue montage:** villagers from all three chapters each say your name and one phrase you taught or learned with them. That pays off the relationship web. The return loop's morning card then shifts from "objective" to "visit someone".
- Reframe "coming soon" as **season two**. The book now has a new, blank section titled with the next district, so the cliffhanger is diegetic.

---

## 5. Sources

**Narrative craft and structure**
1. Ludonarrative dissonance (Hocking 2007), [Wikipedia](https://en.wikipedia.org/wiki/Ludonarrative_dissonance); [Pitt Games commentary](https://www.games.pitt.edu/ludonarrative-dissonance-what-it-meant-and-what-it-means/)
2. Henry Jenkins, [*Game Design as Narrative Architecture*](https://web.mit.edu/~21fms/People/henry3/games&narrative.html); [USC Scalar summary](https://scalar.usc.edu/works/interactive-storytelling-narrative-techniques-and-methods-in-video-games/environmental-storytelling.7)
3. Smith and Worch, "What Happened Here? Environmental Storytelling", [GDC Vault](https://www.gdcvault.com/play/1012647); [Nieman Storyboard interview](https://niemanstoryboard.org/2011/01/14/harvey-smith-on-environmental-storytelling-and-embedding-narrative/)
4. Abernathy and Rouse, "Death to the Three Act Structure", [GDC Vault](https://gdcvault.com/play/1020050/Death-to-the-Three-Act); [Game Developer summary](https://www.gamedeveloper.com/design/-plot-is-overrated-game-narrative-is-all-about-your-characters)
5. Kenn Adams, story spine, [NPR](https://www.npr.org/transcripts/nx-s1-5750619); [Sketchplanations](https://www.sketchplanations.com/the-story-spine)
6. Kishōtenketsu in Mario level design, [Engadget](https://www.engadget.com/2015/03/17/super-mario-3d-world-design/); [Kotaku](https://kotaku.com/what-made-super-mario-3d-world-so-great-1691916400)
7. Emily Short, ["Beyond Branching"](https://emshort.blog/2016/04/12/beyond-branching-quality-based-and-salience-based-narrative-structures/); ["Storylets: You Want Them"](https://emshort.blog/2019/11/29/storylets-you-want-them/)
8. Chris Avellone side-quest pointers, [Game Developer](https://www.gamedeveloper.com/design/designing-side-quests-study-these-7-games-and-some-chris-avellone-pointers-); [PC Gamer on dialogue](https://www.pcgamer.com/uk/the-future-of-dialogue-in-games)
9. inkle and Jon Ingold on choice, pacing and integrating words into play, [GDC Vault, "Adventures in Text"](https://gdcvault.com/play/1021774/Adventures-in-Text-Innovating-in); [Emily Short's GDC notes](https://emshort.blog/2015/04/02/interactive-narrative-gdc-talks-part-1/)
10. Meg Jayanth on 80 Days, [Camposanto, "The Art of Fiction #2"](https://www.camposanto.com/quarterlyreview/volume-2/issue-1/art-of-fiction)

**Cozy games**

11. Unpacking, [Game Developer, GDC 2022](https://www.gamedeveloper.com/gdc2022/gdc-2022-unpacking-a-narrative-through-1-000-household-items)
12. Spiritfarer, [Game Developer interview with Nicolas Guérin](https://gamedeveloper.com/design/inside-the-thoughtful-design-of-thunder-lotus-i-spiritfarer-i-)
13. Stardew Valley, [heart events (wiki)](https://stardewvalleywiki.com/Hearts); [Barone on characters (PC Gamer)](https://www.pcgamer.com/games/sim/eric-barone-has-regrets-about-not-fleshing-out-stardew-valleys-characters-more-but-likes-that-its-so-open-ended-since-it-makes-things-more-personal-for-each-player)
14. Animal Crossing, [Eguchi interview (Game Developer)](https://www.gamedeveloper.com/design/crossing-into-the-mainstream-katsuya-eguchi-on-i-animal-crossing-i-)
15. A Short Hike postmortem, [GDC Vault](https://gdcvault.com/play/1026613/Independent-Games-Summit-Crafting-A)
16. Night in the Woods, [GDC 2021 narrative review](https://media.gdcvault.com/GDC+2021/Chevis_McMillin-Brockway_NarrativeReview.pdf)

**Language learning and motivation**

17. Krashen's input hypothesis, [Wikipedia](https://en.wikipedia.org/wiki/Input_hypothesis); [SAGE](https://sk.sagepub.com/ency/edvol/embed/bilingual/chpt/comprehensible-input); [Frontiers 2025 critique](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2025.1636777/epub)
18. Swain's output hypothesis, [Wikipedia](https://en.wikipedia.org/wiki/Comprehensible_output); Ellis on TBLT, [*Language Teaching* 2017](https://www.cambridge.org/core/services/aop-cambridge-core/content/view/085B387BC1936C210BB1DE58312A1F40/S0261444817000179a.pdf/div-class-title-position-paper-moving-task-based-language-teaching-forward-div.pdf)
19. Habgood and Ainsworth 2011, intrinsic integration, [SHURA](https://shura.shu.ac.uk/3556); [Cutting and Iacovides 2022](https://eprints.whiterose.ac.uk/189921/1/LearningByDoingCuttingAndIacovides090822.pdf)
20. Self-determination theory and games (Ryan, Rigby, Przybylski), [selfdeterminationtheory.org](https://selfdeterminationtheory.org/research/entertainment-media/virtual-environments-and-video-games/)
21. Cepeda et al. 2006, spacing, [PubMed](https://pubmed.ncbi.nlm.nih.gov/16719566/)
22. Duolingo Stories, [Duolingo blog](https://blog.duolingo.com/duolingo-advanced-stories); [Fast Company](https://www.fastcompany.com/90664438/duolingo-wants-to-be-the-sesame-street-for-adults)
23. Language games:
    - [Koe (Steam)](https://store.steampowered.com/app/672430)
    - [Noun Town (Steam)](https://store.steampowered.com/app/2313720/Noun_Town_Language_Learning/)
    - [Lingotopia review](https://intoindiegames.com/reviews/lingotopia-review/)
    - [Influent (Common Sense Media)](https://www.commonsensemedia.org/app-reviews/influent)
    - [Reinhardt and Bain 2026 review](https://www.cambridge.org/core/services/aop-cambridge-core/content/view/19D629C40096CF29C8AAD240F04E195F)

**AI and LLM narrative**

24. Hidden Door, [Engadget](https://www.engadget.com/how-do-you-prevent-an-ai-generated-game-from-losing-the-plot-170002788.html); [Ian Bicking design review](https://ianbicking.org/blog/2025/08/hidden-door-design-review-llm-driven-game)
25. Inworld, ["Fourth Wall"](https://inworld.ai/blog/introducing-fourth-wall); Park et al., [*Generative Agents*](https://arxiv.org/abs/2304.03442)

*Caveats:*
- Several GDC talks (Abernathy and Rouse, A Short Hike, Night in the Woods, Smith and Worch) were read through official summaries and press coverage, not the recordings.
- The Mario kishōtenketsu framing is secondary reporting.
- No rigorous study isolates Duolingo Stories' learning effect.
- Quotes above are only those confirmed on the linked pages.
