"""Everyday words (engine/activities/freq.js, games/nazar-tr/words/freq.js from the FrequencyWords Turkish list):
- the list loads: about 1,100 generated nouns join WORDS / WDX (gen, rank, topics), the pack's own words keep theirs, and
  soft / dropped-vowel nouns build the right forms (kitabım, ağzım);
- the first words stay the hand-made starter words (no generated word before your first words are in);
- after that the grass brings generated words, only ones within reach of your progress (rank), never caught ones;
- with the village's own words all caught and respawn off (the default), the grass still brings new words, all from the
  pool, weighted to the area's topics (village: food, home, family, animal, nature…) and to the open quest's words;
- catching one stores the area (g.words[tr].m), the bag files it there, and the area's collection goal doesn't count it;
- a caught generated word trains like any other (forms, its z: card);
- Ayarlar › Kayıt › Emeği geçenler credits the list.
Screenshots: shots/freq-*.png."""
import os, sys, asyncio, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import E, make_page, open_page, ROOT  # shared harness: engine/tests/lib/harness.py
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
SETUP = ("closeDlg(); const g=game(); g.intro=1; g.gender='f'; g.name='Deniz'; g.start='some'; g.career='ent'; g.pouch=60; g.xp=2400; "
         "g.seen={pouch:1,tame:1,selim:1,nhouse:1,road1:1,rwalk:1,necati:1,k_sofra:1}; g.nhouse=1; g.tips={move:1,grass:1,sparkle:1,talk:1,catch:1,menu:1,pouch:1,restless:1,energy:1}; "
         "g.walked=1; g.mornDay=dkey(); g.lastDay=dkey(); g.en=EMAX; persistGame(); W.noWander=1; hud(); ''")
# one grass meeting on the first tall-grass tile of the current map, with the dice loaded to `p`
MEET = ("(p => { closeDlg(); game().en = EMAX; let xy = null; for (let y = 0; y < MH && !xy; y++) for (let x = 0; x < MW; x++) if ((TER[y] || [])[x] === 'h') { xy = [x, y]; break; } "
        "const R = Math.random; Math.random = () => p; W.grassCD = 0; const ok = grassStep(xy[0], xy[1]); Math.random = R; "
        "const w = DLG && DLG.w; const out = [ok, DLG && DLG.src, w && w.tr, !!(w && w.gen), w && w.rank]; return JSON.stringify(out); })")


async def main():
    make_page(); fails = []
    def check(ok, what):
        print(('ok  ' if ok else 'FAIL'), what)
        if not ok: fails.append(what)
    async with open_page() as (pg, errs):
        ev = lambda s: pg.evaluate(E(s))
        await ev(SETUP)

        # ---- the list
        n = await ev("FREQ.nouns.length")
        check(900 <= n <= 1200, f'generated nouns loaded ({n})')
        check(await ev("FREQ.other.length") > 600, 'the other parts of speech are kept for later')
        check(await ev("FREQ.nouns.every(w => WDX[w.tr] === w && w.gen && w.rank > 0 && Array.isArray(w.topics) && (w.ch === 'C' || w.ch === 'M'))"), 'each is a word with gen, rank, topics, chain')
        check(await ev("!WDX.ekmek.gen && !WDX.ördek.gen && WDX.ekmek.en === 'bread'"), "the pack's own words keep their entries")
        check(await ev("FREQ.source && /FrequencyWords/.test(FREQ.source.name) && FREQ.source.license === 'CC-BY-SA 4.0'"), 'the source and licence travel with the data')
        forms = json.loads(await ev("JSON.stringify(['kitap', 'ağız', 'renk', 'şehir'].map(t => WDX[t] && wforms(WDX[t])[1]))"))
        check(forms == ['kitabım', 'ağzım', 'rengim', 'şehrim'], f'soft and dropped-vowel nouns build the right forms {forms}')
        check(await ev("FREQ.nouns.every(w => !/^(suç|savaş|ölüm|silah|cinayet|seks)$/.test(w.tr))"), 'no crime, war or death words in the spawn pool')

        # ---- first words: the starter words, never a generated one
        await ev("game().words = {}; useMap('village')")
        f = json.loads(await ev(MEET + "(0.05)"))
        check(f[0] and f[1] == 'grass' and not f[3], f'first words: a hand-made starter word {f}')

        # ---- after the first words: generated words within reach, never caught
        await ev("closeDlg(); const g = game(); for (const w of STARTER) g.words[w] = { t: Date.now() - 2 * 864e5, src: 'grass' }; persistGame()")
        reach = await ev("freqReach()")
        seen = []
        for i in range(40):
            f = json.loads(await ev(MEET + f"({0.01 + (i % 30) / 1000})"))
            if f[0] and f[3]: seen.append(f)
        check(len(seen) >= 5, f'after the first words, the grass brings generated words ({len(seen)} of 40 meetings)')
        check(all(s[4] <= reach for s in seen), f'all within reach (rank ≤ {reach}): {[s[4] for s in seen][:12]}')
        await ev("closeDlg()")

        # ---- the village's own words all caught, respawn off: still new words, topic-weighted, quest-weighted
        await ev("closeDlg(); const g = game(); const t = Date.now() - 2 * 864e5; for (const w of [...new Set([...SPOTS.filter(s => s.m === 'village').map(s => s.w), ...(GPOOL.village || [])])]) if (WDX[w]) g.words[w] = { t, src: 'spot' }; for (let i = 0; i < 40; i++) g.words['_x' + i] = { t, src: 'x' }; persistGame()")
        check(await ev("!S.settings.respawn"), 'respawn stays off by default')
        check(await ev("resTable('village', 'grass').entries.filter(e => fresh(e.w)).length") == 0, "the village's own grass words are all caught")
        picks = json.loads(await ev("const out = []; for (let i = 0; i < 400; i++) out.push(freqPick('village')); JSON.stringify(out)"))
        check(all(p and not p.startswith('_') for p in picks), 'freqPick always finds a word')
        topical = await ev(f"const ps = {json.dumps(picks)}; const T = new Set(MAPS.village.topics); ps.filter(p => WDX[p].topics.some(t => T.has(t))).length / ps.length")
        base = await ev("const T = new Set(MAPS.village.topics), L = FREQ.nouns.filter(w => w.rank <= freqReach() && fresh(w.tr)); L.filter(w => w.topics.some(t => T.has(t))).length / L.length")
        check(topical > base + .15, f'village picks lean to its topics ({topical:.2f} of picks vs {base:.2f} of the pool)')
        check(await ev("game().area === undefined"), 'respawn off: g.area is never written')
        f = json.loads(await ev(MEET + "(0.01)"))
        check(f[0] and f[1] == 'grass' and f[3], f'the grass keeps bringing new everyday words {f}')
        await pg.screenshot(path='shots/freq-wild.png')
        # quest words: a noun in the open quest's lines gets picked far more often
        qw = json.loads(await ev("FREQ_QW = { id: '__t', set: new Set() }; const q = { id: '__t', ask: ['Bana bir bardak ve bir kaşık getirir misin?'] }; const O = objective; window.__q = q; "
                                 "const set = (() => { FREQ_QW = { id: null, set: new Set() }; const text = E.lc(JSON.stringify(q)); return FREQ.nouns.filter(w => text.split(/[^a-zçğıöşüâîû]+/).includes(w.tr)).map(w => w.tr); })(); JSON.stringify(set)"))
        check('bardak' in qw, f'nouns in a quest line are found ({qw})')
        SHARE = ("(qs => { const id = (objective().q || {}).id || null; FREQ_QW = { id, set: new Set(qs) }; let n = 0; for (let i = 0; i < 2000; i++) if (freqPick('village') === 'bardak') n++; return n / 2000; })")
        if await ev("!caught('bardak') && WDX.bardak.rank <= freqReach()"):
            base, share = await ev(SHARE + "([])"), await ev(SHARE + "(['bardak'])")
            check(share >= .03 and share >= 5 * max(base, .001), f'a word the open quest uses comes up far more often ({share:.3f} of picks vs {base:.3f} without the quest)')
        await ev("FREQ_QW = { id: '__reset', set: new Set() }")

        # ---- catching one
        w = await ev("closeDlg(); game().pouch = 999; const w = FREQ.nouns.find(w => w.rank <= freqReach() && fresh(w.tr) && w.topics.includes('food')); startWild(w, 'grass'); wildType(w.tr); w.tr")
        check(await ev(f"DLG.phase === 'caught' && game().words['{w}'].m === 'village'"), f'catching {w}: caught, and it remembers the village ' + await ev(f"JSON.stringify([DLG.phase, game().words['{w}']])"))
        check(await ev(f"wordArea('{w}') === 'village'"), 'the bag files it under the village')
        check(await ev(f"!areaCount('village').total || myWords().filter(x => !x.gen && !x.bonus && wordArea(x.tr) === 'village').length === areaCount('village').total"), "the village's collection goal doesn't count generated words")
        check(await ev(f"myWords().some(x => x.tr === '{w}') && !myWords().some(x => x.gen && !caught(x.tr))"), 'the word list shows caught generated words only')
        check(await ev(f"!!S.cards['z:{w}'] && wforms(WDX['{w}']).length === 4"), 'it trains like any word (its card, its four forms)')
        await ev("closeDlg()")

        # ---- credits
        await ev("bagOpen('settings')"); await pg.wait_for_timeout(200)
        await ev("const b = [...document.querySelectorAll('#dlg .bg-pk, #dlg [data-act]')].find(b => /Kayıt/.test(b.textContent) && b.dataset.act !== 'g-sv-credits'); if (b) b.click()"); await pg.wait_for_timeout(200)
        has = await ev("!!document.querySelector('#dlg [data-act=g-sv-credits]')")
        check(has, 'Ayarlar › Kayıt has Emeği geçenler · Credits')
        await pg.screenshot(path='shots/freq-kayit.png')
        if has:
            await pg.click('#dlg [data-act=g-sv-credits]'); await pg.wait_for_timeout(200)
            t = await ev("$('#dlg').textContent")
            check('Hermit Dave' in t and 'CC-BY-SA 4.0' in t and 'OpenSubtitles' in t, f'the credits name the list, its author and licence: {t[:160]!r}')
            check(await ev("!!$('#dlg a[href*=creativecommons]')"), 'licence linked from the adaptation credit')
            await pg.screenshot(path='shots/freq-credits.png')
        await ev("closeDlg()")

        print('FAILS', fails)
        print('ERRORS', errs + fails)

asyncio.run(main())
