# Ek: narrative audit

An audit of every player-facing word, as of Dec 13, 2026 (branch `fix/onboarding-import`). Canon is `docs/STORY_BIBLE.md`. Line numbers are for the source files, not `index.html`.

**Severity**
- **S1:** breaks the story or the teaching, or shows visibly broken text. Fix before any rewrite ships.
- **S2:** a noticeable incoherence, contradiction, register slip or wrong level.
- **S3:** polish: naturalness, repetition, small continuity.

**What was covered:**
- **Characters:** 26 NPCs plus Nermin, the player and Tarçın (29 in total).
- **Quests and story:** 31 quests (village 14, Limanlı 8, Kadıköy 9), 8 Limanlı dailies, the boss sets (`BOSS2`, old `BOSS`) and 8 story cutscenes.
- **Daily texture:** every `ENC`, `AMB`, `REST`, `IDIOMS`, `TEACH`, `NUDGE`, `MYCHATS`, `LOOK`/`DOORS`.
- **Intro and shared lines:** the letter, tips, the meet card, and shared lines like the bye card and patience.

---

## A. Systemic issues (mechanism changes needed)

These cause most of the incoherence. Each has a proposed mechanism in plain terms; engineering decides the implementation.

### A1 · S1 · Anyone teaches anything (the owner's Mehmet example)
- **Where:** `game10.js:34–43` (`teachNext`), called from `game.js:578` (menu) and `game.js:836` (`g-encnext`, after every quick reaction).
- **What happens:** any NPC who isn't the objective's NPC hands out the next unused piece of the *current main quest*. On day one, the player talks to Mehmet: quick reaction "Of, çok sıcak!", then "Mehmet Usta teaches you `___’dan geliyorum.` For Ayşe Teyze." A baker teaching where-you're-from makes no sense. The same happens with Kemal teaching "Çay, lütfen. Şekersiz." for the muhtar, Ali teaching formal introductions, and so on.
- **Proposed mechanism:**
  1. Each lesson piece carries a list of who may teach it, plus a one-line in-character hook per teacher (bible §6). `teachNext(n)` only offers a piece whose list includes `n.id`.
  2. If no piece fits, the NPC points you to someone who can help (a per-quest NUDGE that names the right teacher), or gives a **word of the day from their own trade** (a per-NPC list: Mehmet → `taze`, `Tanesi on lira`; Kemal → `Rast gele!`).
  3. The teach card shows the hook line above the piece ("Ben balıkçıyım. Sen? Şöyle de:").

### A2 · S1 · Pieces taught before the quest exists, addressed to the wrong person
- **Where:** `game10.js:36–38`. `who = NPC[o.npc]`, and `give` is allowed.
- **What happens:** while q2 is still in `give` state (Ayşe hasn't asked for bread yet), villagers teach "İki ekmek, lütfen." with the label **"For Ayşe Teyze"**. That's a spoiler, and the bread is said to Mehmet, not Ayşe. The same happens for l2 (Zeynep → Fatma) and k2 (Selim → Gül).
- **Proposed mechanism:** never teach for a quest in `give` state. The "For X" label uses `q.npc`, the person you'll say it to.

### A3 · S1 · Limanlı and Kadıköy teach the NPC's own lines
- **Where:** `game10.js:27`. `teachFor` falls back to `(q.learn || []).slice(0, 3)`.
- **What happens:** `learn` lists mix the player's lines with the NPC's lines. In Limanlı, a villager teaches "Kaç gece kalacaksınız?" (Zeynep's question) and "Oda denize bakıyor." (Zeynep's sales line) as pieces for *you* to say. The same is true for `Ne vereyim?` (k2), `Ne içmek istersin?` (k3), `Poşet ister misiniz?` (k6) and `Tadına bak!` (k7). `notesFor` shows them as "Notların" too.
- **Proposed mechanism:** remove the fallback. Only explicit `TEACH` entries are taught. Writers 2 and 3 add `TEACH` for l1–l6 and k1–k9 (bible §6). Until they do, no lesson cards outside the village.

### A4 · S1 · The same quick reaction every day, and some don't fit
- **Where:** `game.js:99–108`, `game3.js:121–130`, `game5.js:146–155`, `game7.js:58–61`. One entry per NPC, shown every day (`g.enc[id] !== dkey()`).
- **What happens:**
  - Hasan sneezes every day. Hüseyin "had the flu all week" every day. Hatice's granddaughter gets engaged every day. Burak "just got a full-time job" every day.
  - Generic reactions don't come from the NPC's life (the owner's complaint): the moment is fine for Mehmet, but it's the only thing he ever does.
  - The bug in `game.js:879` saves the tip sentence ("Say “Kolay gelsin” to anyone hard at work.") as the phrase card's *English meaning*.
- **Proposed mechanism:**
  1. `ENC[id]` becomes a pool (≥ 4 moments per NPC), picked by a day hash with no repeat until the pool is exhausted.
  2. Optional conditions per moment (`after: 'q3'`, `chapter`, `timeOfDay`), and one-time moments (`once: 1`) for news like a flu or an engagement.
  3. Each moment stores a separate short `gloss` ("Hope it goes easy!") for the phrase card.

### A5 · S1 · Gendered address is hard-coded, and one line prints a slash
- **Where:**
  - `game5.js:127`, Hatice: **"Gel kızım/oğlum, tadına bak!"** The literal slash is shown and spoken.
  - Hard-coded `abi`, said to women too:
    - Ali: `game.js:68` ("Abi, sen ne iş yapıyorsun?"), `game.js:71`, `game.js:103` ("Bak abi, bak!"), `game.js:113`, `game2.js:20`, `game2.js:21`
    - Emre: `game5.js:109`, `game5.js:111`, `game5.js:153`, `game5.js:164`
- **Proposed mechanism:**
  - Tokens in static lines: `{abi}` → abi/abla, `{oğlum}` → oğlum/kızım, `{ad}`, `{ad-bh}` (bible §9).
  - Fill them at render time and before TTS.
  - If the gender is unknown: `canım` / `evladım`.

### A6 · S2 · One-size generic lines ignore who is speaking
- **Where:**
  - `game.js:699`: out of patience, "Kusura bakma, şimdi işim var." It's sen even for the muhtar, Selin, Nur and Mert, and odd from Ayşe in her own home or from Ali, a kid.
  - `game9.js:31`: the bye card, "Güle güle! Yine bekleriz." "Yine bekleriz" is shop talk, yet it comes from Ali, Kemal and Necati.
  - `game.js:585`: `GATE`, "Biraz daha pratik yap, sonra gel!" Ali says this at the q4 level gate. A ten-year-old telling an adult to practise more is wrong in tone.
  - `game18.js:36,42`: the meet card, "Hoş geldin! Önce biraz seni tanıyayım." Whoever you meet first says it, then asks "Türkçen nasıl?". From the muhtar it's a register slip (sen). From Ali or Kemal it's odd. Since spawn is next to Erol (`game.js:121`, Erol at 16,5), Erol is often first.
- **Proposed mechanism:**
  1. Per-NPC overrides for `busy`, `bye`, `gate` and `meet`, falling back to the generic.
  2. Each writer supplies their cast's variants. Example: muhtar busy, "Kusura bakmayın, şimdi işim var. Sonra konuşalım."; Ali gate, "{abi}, önce biraz antrenman yap! Hadi, sonra gel!"
  3. Option: the meet card is always framed as Ayşe's question. If you talk to someone else first, they say a one-liner ("Ayşe Teyze seni bekliyor!") and walk you to her, or show the card with their own greeting line.

### A7 · S2 · Register (sen/siz) isn't part of the NPC's prompt
- **Where:** the `role` strings in `game.js:34–41`, `game3.js:3–13`, `game5.js:12–19`, `game7.js:33–34`; the persona in `app.js:738`.
- **What happens:** the AI improvises register and voice, so the muhtar can drift into sen, and Burak doesn't use slang. Roles don't say what each person knows about Nermin, so the AI may invent contradictory facts.
- **Proposed mechanism:**
  - Add `reg: 'siz'|'sen'|'siz→sen'` and a `knows` line to each NPC. The prompt says "Address the learner with {reg}" and "About Nermin you know only: {knows}."
  - Writers own the `role` text (bible §10).

### A8 · S2 · No chat topics or teaching outside the village
- **Where:** `game4.js:226–237`. `MYCHATS` covers village NPCs only; Limanlı and Kadıköy fall back to generic `CHATS`.
- **Proposed mechanism:** none needed. Writers add `MYCHATS` for their casts.

### A9 · S3 · Shared voice ids
- **Where:** `game18.js:76–82`.
  - Kemal and Kenan are both `Algieba`.
  - Cem shares `Iapetus` with the male player voice (line 82), so a male player's reply ideas sound like Cem.
  - Ali (10) uses `Achird`, an adult male voice.
- **Proposed mechanism:** give each NPC a unique voice. For Ali, use the lightest male voice available or raise the pitch if the TTS supports it.

---

## B. Premise and canon contradictions

| # | Sev | File:line | Current | Problem | Fix |
|---|---|---|---|---|---|
| P1 | S1 | `game6.js:3,8`; `game4.js:6,13`; `game7.js:46`; `game5.js:182`; `game10.js:6`; `game17.js:7`; `game5.js:12` | "Sevgili torunum… Seni seven babaannen, Nermin"; "Sen Nermin’in torunusun"; "O benim babaannem"; Selim "great-uncle" | The brief says Nermin is a **great-aunt**; every line in the game says **grandmother**. | The owner decides. The bible keeps grandmother. If you choose great-aunt, change all eight lines (`büyük halam`, `yeğenim`). |
| P2 | S1 | `game.js:64` | Hasan: "Fırtınada kitabının sayfaları İstanbul’a uçtu derler. Muhtar Bey sana bir mektup yazarsa, İstanbul’da arşive girebilirsin." | An **archive** is never mentioned again; it's a dead thread. The line also says all the pages went to Istanbul, which contradicts Ayşe ("her yere dağıldı", `game4.js:8`) and the village's own pages. It's B1 grammar in an A1 quest. | "Tabii tanırım! Okul arkadaşımdı. Muhtar Bey’le konuş. Sana bir mektup yazar." |
| P3 | S1 | `game.js:82` | Kemal: "Ama bilet için muhtarın mektubu lazım, haberin olsun!" | A dolmuş ticket doesn't need a letter. That makes the muhtar's letter a bureaucratic gate instead of an introduction to Necati and Selim (bible §1). `game.js:95` (Erol: "Mektubun da var, harika!") repeats it. | Kemal: "Sabah dokuzda kalkar. Ben de salı günleri giderim!" Erol: "Muhtar mektup mu yazdı? Helal olsun!" |
| P4 | S2 | `game.js:87`, `game.js:91`, `game.js:85` | q7: muhtar "Neden İstanbul?", correct answer "İstanbul’da bir şirket kurmak istiyorum." | The chapter's reason for Istanbul is Nermin's pages, and `BOSS2` (`game17.js:10`) uses that reason. The quest version uses only the career. Two motives, never joined. | Combine: "Nermin’in sayfaları orada. Bir de orada bir şirket kurmak istiyorum." (career variant via `copt`). |
| P5 | S2 | `game4.js:16`, `game.js:90`, `game.js:586`, `game2.js:249`, `game3.js:46` | "Train with Hasan Amca to tame wild words…"; muhtar "Hasan Amca sana yardım eder"; `STONEGATE` "Önce Hasan Amca’dan birkaç Ek taşı kazan"; Ek stones sheet "(Hasan Amca in Çamlıköy…)" | Hasan isn't a trainer any more (no `trainer` flag; `trainerId()` returns `desk`). The player is sent to someone who can't help. | Point to Nermin's desk: "Nermin’in masasında çalış" / "Nermin’s desk, in her old house". Muhtar gate: "Nermin Hanım’ın evine gidin, masasında çalışın." |
| P6 | S2 | `game2.js:209`, `game2.js:3–5` | Career pick: "It changes … how your journey ends in Istanbul." Goals: "Pitch investors in Istanbul", "Play a concert in Kadıköy", "Open a meyhane in Karaköy". | None of these endings exist (Kadıköy is food only; Karaköy doesn't exist). It's a broken promise. | "It changes some quests and the words you find." Keep the goals as dreams people mention, not promised endings. |
| P7 | S2 | `game13.js:113–114` | `DOORS`: `village:2,10` "Çay bahçesi · Hasan Amca serves tea out front"; `village:15,10` "Fırın · Mehmet Usta sells at the door" | They're swapped. The west building (chimney, Mehmet at its door, 4,13) is the **bakery**; the east one (Hüseyin at 17,13) is the **bakkal**; Hasan's tea garden is open-air in the square (11,10). | 2,10 → "Fırın". 15,10 → "Bakkal · Hüseyin has a bit of everything on the shelves." |
| P8 | S3 | `game4.js:6`; `game7.js:46` | Ayşe: "Gözlerin aynı."; Fadime: "Gözlerin aynı!" | The same reveal line from two people. | Fadime: "Sen Nermin’in torunusun! Aynı onun gibi bakıyorsun." |
| P9 | S3 | `game5.js:182–183` | Selim: "Sen… Nermin’in torunu musun?" then "Necati haber verdi." | If Necati sent word, Selim isn't surprised. Small, but readers notice. | "Sen Nermin’in torunusun! Necati haber verdi. Gel, sarılayım!" |
| P10 | S3 | `game2.js:159` | Tarçın: "Bir taş daha bulursan sana bir sır söylerim." | The secret never comes. | Either make the payoff (a hidden word location) or cut the line. |

---

## C. Chapter 1: Çamlıköy

| # | Sev | File:line | Current | Problem | Fix |
|---|---|---|---|---|---|
| C1 | S1 | `game10.js:4` | TEACH q1: "___’dan geliyorum." | `___` is shown although the game knows the home, and `-dan` is wrong for most places (`Berlin’den`, `Paris’ten`). `identityLines()` (`game17.js:130`) personalizes q1 but not TEACH. | `{nereden} geliyorum.` via `fromAbl`; `Benim adım {ad}.` (A5 tokens). |
| C2 | S1 | `game10.js:12` | TEACH q7 includes "Çay, lütfen. Şekersiz." and "Köyünüz çok güzel." | These only exist to pre-teach `BOSS2` trivia. Taught by random villagers "for Muhtar Rıza Bey", it reads like nonsense. | Teach the interview's real functions: `İstanbul’a gitmek istiyorum.`, `Çünkü Nermin’in sayfaları orada.`, `Memnun oldum.` Drop the tea question from the boss, or have Hasan teach it ("Muhtar çay ikram eder…"). |
| C3 | S2 | `game17.js:8–10` | BOSS2: "Çay ister misiniz?" → "Çay, lütfen. Şekersiz."; "Neden İstanbul’a…?" → "İstanbul’a gitmek istiyorum. Nermin’in sayfaları orada." | The first answer is unidiomatic as a reply to an offer ("Evet, lütfen. Şekersiz olsun."). The second repeats the question instead of answering why. | "Evet, lütfen. Şekersiz olsun." / "Çünkü Nermin’in sayfaları orada." |
| C4 | S2 | `game17.js:5` | Wrong options for "Nerelisiniz?": "Ekmek, lütfen.", "İstanbul’a gidiyorum." | Fine, but the right answer `Çok uzaktan geliyorum` is weak once `{nereden}` exists. | Already replaced by `applyIdentity`; keep the token version. |
| C5 | S2 | `game.js:90` | q7 gate: "Önce **Türkçeni** biraz daha geliştir, sonra konuşalım." | The muhtar is siz everywhere else ("oturun", "istiyormuşsunuz"). | "Önce Türkçenizi biraz daha geliştirin, sonra konuşalım. Nermin Hanım’ın masasında çalışın." |
| C6 | S2 | `game.js:88`; `game17.js:34,95`; `game2.js:192` | "Mektubunu (hemen) yazıyorum." | Register slip (sen). | "Mektubunuzu hemen yazıyorum. Yolunuz açık olsun!" |
| C7 | S2 | `game.js:86` | q7 open: "Duydum ki İstanbul’a gitmek istiyormuşsunuz. Neden?" | The `-mIş` evidential in an A1 chapter's boss line. Acceptable with English shown, but it's the hardest grammar in the chapter. | "Buyurun, oturun. İstanbul’a gitmek istiyorsunuz, değil mi? Neden?" |
| C8 | S2 | `game.js:64` | q3 win (see P2) | It's B1 (`derler`, conditional `yazarsa`, `-Abil`) for a Lv 1 quest that everyone sees. | Short A1 version (P2). |
| C9 | S2 | `game.js:61–66` | q3 `learn`: "Nasılsınız?", "Ne içersin?" | Unrelated to the quest's goal (Nermin), and "Ne içersin?" is Hasan's line, not the player's. | `learn`: `Bir çay, lütfen.`, `Nermin’i tanıyor musunuz?`, `O benim babaannem.` |
| C10 | S2 | `game.js:67` | q4 goal: "Ali is curious what you do — the muhtar asks everyone that too." | The muhtar setup is bolted on. A kid's question is reason enough. | "Ali wants to know what you do. Tell him." |
| C11 | S2 | `game.js:79–83` | q6: ask the **fisherman** what time the bus leaves, while the driver Erol stands at the bus | Unmotivated. | Canon: Kemal takes the 9 a.m. bus to the Limanlı fish market on Tuesdays. Open with "Salı günü Limanlı’ya balık götürüyorum. Sen de mi gidiyorsun?" |
| C12 | S2 | `game.js:47` | q1 option "Hoş bulduk!" marked wrong (0) | "Hoş geldin" → "Hoş bulduk" is the *correct* formula (it's taught as correct in ENC muhtar, `game.js:106`). Marking it wrong teaches confusion. | Keep it as an option but make it non-failing: Ayşe answers warmly (the nudge already does: "Hoş bulduk, güzel!"). Make the third option the clearly off one ("Ekmek var mı?"). |
| C13 | S2 | `game2.js:20` | qc_mus: "Kaç yaşındasın?" as a **wrong** option on a birthday | It's a perfect birthday question. | Replace it with "Geçmiş olsun!" (already present) and "Afiyet olsun!". |
| C14 | S2 | `game2.js:23–25` | qc_chef (Mehmet): open "Bu börek köyün en iyisi, biliyor musun?"; nudge English "Do you want something, **son**?" | "son" genders the player (`evladım`). Börek is Ayşe's dish in the village (ENC, REST). | Make it the rivalry: "Benim böreğim Ayşe’ninkinden iyi, biliyor musun?" English: "Do you want something, dear?" |
| C15 | S2 | `game.js:100` | Mehmet ENC: "Of, çok sıcak!" → "Kolay gelsin!" | Fine as one moment, but it's his only moment, and the teach card that follows is off-topic (A1). | Build the pool: a burnt tray ("Eyvah, yandı!" → "Geçmiş olsun!"), a big order ("Bugün düğün var, yüz ekmek!" → "Kolay gelsin!"), fresh simit ("Buyurun, sıcak simit!" → "Eline sağlık!"). |
| C16 | S2 | `game.js:104` | Hüseyin ENC: "Bütün hafta hastaydım." every day | A one-time fact repeated daily (A4). | Mark it `once`, and add shop-life moments. |
| C17 | S2 | `game.js:102` | Hasan ENC sneeze, daily | It's funny once, odd on day five. | Pool (A4). |
| C18 | S3 | `game.js:106` | Muhtar ENC: "The muhtar greets you at his door." | `DOORS` says the muhtarlık is closed and he's outside (`game13.js:112`). | "The muhtar is fixing the flag outside the muhtarlık." |
| C19 | S3 | `game.js:61,63` | "Nermin’i tanıyor musunuz?" glossed "Did you know Nermin?" | The Turkish is present ("Do you know…"). Fine colloquially, but the gloss mismatches. | Gloss: "Do you know Nermin?" (He answers "Tabii tanırım!"). |
| C20 | S3 | `game.js:51,53` | q2 open: "Günaydın!" | Always morning. Minor. | Use "Merhaba!", or a time-of-day token. |
| C21 | S3 | `game.js:55` | "İki ekmek yirmi lira." | Low for 2026 (~15–20 TL a loaf). | "İki ekmek otuz lira." |
| C22 | S3 | `game.js:93`, `game.js:586`, `game3.js:369` | English "brother" for `kardeşim` | Genders the player in English. | "mate". |
| C23 | S3 | `game7.js:59` | Fadime ENC: egg gift → "Eline sağlık, Fadime Nine!"; tip "thanks anyone for something they made **or gave**" | `Eline sağlık` is for things made or prepared, not a raw egg. The tip is wrong. | Right answer: "Çok naziksin, sağ ol!" Or change the moment to her handing you warm bread or gözleme she made. |
| C24 | S3 | `game3.js:245` | Hasan proverb: "Bir fincan kahvenin kırk yıl hatırı vardır." | A coffee proverb from the tea man. It's correct Turkish and a famous saying, but it doesn't fit him. | Give it to Can (Kadıköy coffee, replacing his “Kahve bahane…” or adding to it) and give Hasan a real proverb that fits the village’s memory, e.g. "Ateş olmayan yerden duman çıkmaz." Don’t invent proverbs. |
| C25 | S3 | `game10.js:21` | NUDGE q2: "Ekmek mi lazım? Fırın şurada." | Said by anyone anywhere (Kemal on the dock): "şurada" (right there) is spatially off. | "Fırın meydanda, batı tarafında." |
| C26 | S3 | `game2.js:162–171`, `game2.js:176–200` | The old `BOSS` set ("Gitmeni istiyorum.", "Kahveyi seviyorsun.") | Dead code, but `applyIdentity` still writes to it. The Turkish in its wrong options is fine. | Delete (engineering). |
| C27 | S3 | `game6.js:4` | Letter: "Orada bir kitap yazdım: Kelimeler Kitabı." | Elsewhere it's "Nermin’s Book of Words" / "Nermin’in Kitabı" (the grammar book in the menu, `game4.js:200`). Two things share one name. | The book of words is always `Kelimeler Kitabı`. Rename the grammar menu tile to "Dil bilgisi" or "Nermin’in notları". |

---

## D. Chapter 2: Limanlı

| # | Sev | File:line | Current | Problem | Fix |
|---|---|---|---|---|---|
| L1 | S1 | `game3.js:94` | l5e correct option: "Yatırım şirketleri için yapay zekâyla veri altyapısı kuruyoruz. Raporları otomatik olarak okuyup düzenliyoruz." | A specific real-world company is hard-coded as *the player's*, and it's C1 vocabulary in a B1 scene. | A generic, B1 version that uses the q4 career line: "Küçük şirketler için bir uygulama yapıyoruz. İşlerini kolaylaştırıyor." Better: a `{şirketim}` field the player can set. |
| L2 | S1 | (A3) `game3.js:71,79,85,91,97,103,109,117` | `learn` lists used as lesson pieces | They include NPC lines ("Kaç gece kalacaksınız?", "Tok karnına", "Sahne senin!", "Önlüğünü getir.", "Yarın sabah yedide burada ol!"). | Write `TEACH` per bible §6. Keep `learn` for the reward card. |
| L3 | S2 | `game3.js:82` | l3 option: "Sabah **otobüsle** geldim…" | You came by Erol's dolmuş. | "Sabah dolmuşla geldim, pansiyona yerleştim, sonra denize girdim." |
| L4 | S2 | `game3.js:81` | Burak: "Selam! Dün seni iskelede gördüm galiba." | `role` says slang, but his lines are textbook. | "Selam kanka! Dün seni iskelede gördüm valla. Ne yaptın dün?" (gloss `kanka`). |
| L5 | S2 | `game3.js:125` | Selin ENC: locking up after a long shift → "Kolay gelsin, iyi akşamlar!" | `Kolay gelsin` is for work in progress; she's finished. | "İyi dinlenmeler, iyi akşamlar!" Tip: "“İyi dinlenmeler” — rest well — for someone done with work." |
| L6 | S2 | `game3.js:116` vs `game.js:586` | `STONEGATE` (unused fallback) points to Hasan | P5. | Point to Nuri Hoca / Nermin's desk. |
| L7 | S2 | `game3.js:124` | Burak ENC: "Yeni işe başladım!" daily | A one-time fact repeated (A4). | `once`. |
| L8 | S2 | `game3.js:189–193` | Necati daily: "Hiç uzun bir yolculuk yaptın mı?" with the model "Geçen yıl Fransa’ya gittim. Arabayla bütün kıyıyı gezdik." | It assumes a European player. Fine as a model, but the AI path should accept anything. | Keep, and add `{memleket}`-aware ideas. |
| L9 | S3 | `game3.js:140` vs `game5.js:165` | Necati: "İstanbul vapuru haftada iki kere kalkıyor."; Kenan: "Vapur her yarım saatte bir kalkıyor." | Different ferries, but players read it as a contradiction. | Kenan: "Karaköy vapuru her yarım saatte bir kalkıyor." |
| L10 | S3 | `game3.js:110` | l6 open: "Vapur dolu evlat, yer yok." | Good. But the muhtar's letter (bible: an introduction to Necati) is never acknowledged. | Add to the win: "Muhtarın mektubu da var… Nermin’in torunu ha. Peki." |
| L11 | S3 | `game3.js:136` | Nuri AMB English: "Come, **son**, sit." | Genders the player. | "Come, kid, sit." |
| L12 | S3 | `game3.js:196–197` | Nuri daily: the win "Aferin! “Kazansam … alırdım” — mükemmel kullandın." | Shown only on the scripted path, where the player tapped exactly that line. Praising "perfect use" of a tapped line is hollow. | "Aferin! Ben kazansam bu kıraathaneyi alırdım!" (a joke, no grammar praise). |
| L13 | S3 | `game3.js:220` | Arrival card: "Nobody here slows down for you." | The AI tier still slows down. A tone promise the engine doesn't keep. | "Things move faster here." |
| L14 | S3 | `game3.js:126` | Cem ENC: "Yine internet yok" | Fits ent (café) only. In mus and chef he runs a bar or meyhane. | Neutral: "Yine elektrik kesildi, inanamıyorum!" |

---

## E. Chapter 3: İstanbul · Kadıköy

| # | Sev | File:line | Current | Problem | Fix |
|---|---|---|---|---|---|
| K1 | S1 | `game5.js:127` | "Gel kızım/oğlum, tadına bak!" | The literal slash is printed and spoken (A5). | "Gel {oğlum}, tadına bak!" |
| K2 | S1 | (A3) `game5.js:101,107,125,131` | `learn` pieces become lesson cards: "Ne vereyim?", "Ne içmek istersin?", "Poşet ister misiniz?", "Tadına bak!" | These are the NPCs' lines. | `TEACH` per bible §6. |
| K3 | S2 | `game5.js:116` | k5 option: "Bugün ne var? Mercimek çorbası alayım. Sonra hesabı alabilir miyim?" | Ordering and asking for the bill in one breath is not how a meal goes. | Split it: the quest has two beats (order, then the AI moves to the end of the meal), or the goal becomes order + ask about a dish. The bill moves to k8. |
| K4 | S2 | `game5.js:109,111,153,164` | Emre "Buyur abi", "Tamamdır abi", "Pardon abi", "… mu abi?" | Gendered (A5). | `{abi}`. |
| K5 | S2 | `game5.js:137,132` | "Fındık alerjim var" glossed "allergic to **nuts**"; the goal says "nut allergy (fındık/fıstık)" | `fındık` = hazelnut; `fıstık` = peanut or pistachio. | Gloss "I’m allergic to hazelnuts." The goal: "hazelnut allergy (fındık)". |
| K6 | S2 | `game5.js:176` | Kenan proverb: "Su akar, yolunu bulur." | The standard form is **"Su akar, yatağını bulur."** | Fix the text. Gloss: "Water flows and finds its bed." |
| K7 | S2 | Curriculum: `game5.js:88–125` after `game3.js:110` | Kadıköy tier 1 (A2 shopping) after Limanlı's conditional boss (B1) | It feels like a step back unless it's framed. | Bible §3: chapter 3 is about speed and naturalness. Writer 3 writes faster, colloquial esnaf lines. Kadıköy arrival text says so: "Burada herkes hızlı konuşur." |
| K8 | S3 | `game5.js:88` | k1 title: "Hoş geldin, yeğenim" | Selim is a *great*-uncle. `yeğen` is used loosely in families. Acceptable, but note it. | Keep. The bible marks it as family warmth. |
| K9 | S3 | `game5.js:104` | "Bir de internet şifresi nedir?" | Natural enough, but cafés say "Wi-Fi şifresi ne?" | "Bir de Wi-Fi şifresi ne?" |
| K10 | S3 | `game5.js:127` | "Bu ezine, bu da tulum." | Capitalize the place cheese: "Bu Ezine, bu da tulum." | |
| K11 | S3 | `game5.js:156` | `ENCW`: kenan → `menü`, hatice → `lokum` | The word you catch from the ferry man is "menu"; from the cheese seller, "Turkish delight". | kenan → `vapur` (or `iskele`); hatice → `peynir`/`zeytin` (check for duplicates with quest words). |
| K12 | S3 | `game5.js:172` | Emre "proverb": "Karnım zil çalıyor." | An idiom, not a saying. The card says "teaches you a saying". | Fine to keep as an idiom. The card label could say "a saying" generically. |
| K13 | S3 | `game5.js:91,141` | Selim: "Nermin seninle gurur duyardı."; "Kitaptaki “Sofra” bölümü tamamlandı sayılır." | Good. There's no ending beat yet after k9. | Writer 3 adds a short closing cut: Selim reads the first restored page aloud; "soon" districts teased. |

---

## F. Shared UI copy and smaller notes

| # | Sev | File:line | Current | Problem | Fix |
|---|---|---|---|---|---|
| U1 | S2 | `game9.js:30` | Out-of-patience card: "Practice your notes at Nermin’s desk, ask the villagers…" | Shown in Limanlı and Kadıköy too. | Use `trainerPlace()` and "ask around town". |
| U2 | S3 | `game10.js:67` | Notes: "… to learn — ask around the village" | The same in other towns. | "ask around". |
| U3 | S3 | `game.js:879` | ENC success saves `[formula, tip sentence]` as a phrase card | The card's "English" is a whole tip (A4). | Store a short gloss. |
| U4 | S3 | `game14.js:281` | "{who} biraz şaşırdı." | Fine. | Keep. |
| U5 | S3 | `game13.js:117` | `LOCKED`: "İçeride biri horluyor…" | Charming. | Keep. |

---

## G. Turkish checked and found correct

So writers don't "fix" what works:
- Every proverb in `IDIOMS`, except Kenan's (K6) and the fit notes (C24, K12).
- The ENC formulas, except C23 and L5.
- The letter (`game6.js`).
- The Limanlı and Kadıköy quest openers.
- Necati's "Vapurumda torpil yok evlat."
- Fatma's "Senin hatırın için".
- Hatice's "Damak zevkin varmış!"
- Nur's "gönül rahatlığıyla yiyebilirsiniz".
- Zeynep's "denize sıfır".
- Kemal's "Balıklar bugün naz yapıyor."

These are natural, idiomatic, and should stay.

---

## H. Top 10, in order

1. **A1.** Lesson pieces are handed out by anyone (Mehmet teaching where-you're-from).
2. **A3.** Limanlı and Kadıköy teach the NPCs' own lines as yours.
3. **A2.** Pieces are taught before the quest is given, labelled with the giver's name.
4. **K1 / A5.** "kızım/oğlum" is printed literally, and `abi` is hard-coded for women.
5. **P1.** Grandmother vs great-aunt (owner decision).
6. **A4.** The same daily reaction every day; one-time news repeats.
7. **P2 / P3.** The muhtar's letter has three contradictory purposes (archive, bus ticket, introduction).
8. **P5.** The game sends players to train with Hasan, who isn't a trainer.
9. **L1.** The player's company is hard-coded as a specific AI data-infra firm, at C1 level.
10. **C5 / C6 / A6.** The muhtar slips into sen; generic busy, bye, gate and meet lines ignore who's speaking.
