"""Culture words (games/nazar-tr/words/culture.js): hand-picked words too rare in subtitles for the everyday list.
- about 60 of them load as ordinary hand-made words (not generated), and the everyday list skips them;
- every one has a place in the story: a quest gives it, or its area's tall grass holds it, and it files under that area
  (Çamlıköy, the coast road, Limanlı, Kadıköy); none falls back to the start area by accident; lokum is Kadıköy's;
- a quest that gives one names it in its own lines (or the person's role does), and winning the quest catches it;
- the people who own them talk about them (their AI role names the words);
- soft and vowel-ending forms build right (çaydanlığım, sucuğu, salebi, kokoreci, kayığım, yufkayı);
- Kadıköy's level-up count is unchanged (its new words carry no district `d`);
- the credits name them."""
import os, sys, asyncio, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import E, make_page, open_page, ROOT  # shared harness: engine/tests/lib/harness.py
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
SETUP = ("closeDlg(); const g=game(); g.intro=1; g.gender='f'; g.name='Deniz'; g.start='some'; g.career='ent'; g.pouch=999; g.xp=2400; "
         "g.seen={pouch:1,tame:1,selim:1,nhouse:1,road1:1,rwalk:1,necati:1,k_sofra:1}; g.nhouse=1; g.tips={move:1,grass:1,sparkle:1,talk:1,catch:1,menu:1,pouch:1,restless:1,energy:1}; "
         "g.walked=1; g.mornDay=dkey(); g.lastDay=dkey(); g.en=EMAX; persistGame(); W.noWander=1; hud(); ''")
# where each culture word should file (words given by a quest file under the quest's area)
AREA = {'ayran': 'village', 'nazar': 'village', 'imece': 'village', 'gözleme': 'village', 'kilim': 'village', 'dolmuş': 'village',
        'semaver': 'road', 'yayla': 'road', 'mola': 'road', 'nar': 'road', 'poyraz': 'road',
        'kahvaltı': 'liman', 'midye': 'liman', 'lodos': 'liman', 'hamsi': 'liman', 'meyhane': 'liman',
        'döner': 'kadikoy', 'baklava': 'kadikoy', 'sütlaç': 'kadikoy', 'künefe': 'kadikoy', 'simitçi': 'kadikoy', 'lokum': 'kadikoy'}
FORMS = {'çaydanlık': 'çaydanlığım', 'sucuk': 'sucuğu', 'salep': 'salebi', 'kokoreç': 'kokoreci', 'kayık': 'kayığım', 'yufka': 'yufkayı', 'sütlaç': 'sütlacı'}
# a word is "placed" when something in the world hands it out (the same sources wordArea reads)
PLACED = ("(() => { const s = new Set(); SPOTS.forEach(x => s.add(x.w)); ORBS.forEach(x => s.add(x.w)); Object.values(GPOOL).forEach(ws => ws.forEach(w => s.add(w))); "
          "Object.values(ENCW).forEach(w => s.add(w)); QUESTS.forEach(q => (q.words || []).forEach(w => s.add(w))); return s; })()")


async def main():
    make_page(); fails = []
    def check(ok, what):
        print(('ok  ' if ok else 'FAIL'), what)
        if not ok: fails.append(what)
    async with open_page() as (pg, errs):
        ev = lambda s: pg.evaluate(E(s))
        await ev(SETUP)

        # ---- the words
        n = await ev("WORDS.filter(w => w.culture).length")
        check(40 <= n <= 80, f'culture words loaded ({n})')
        check(await ev("WORDS.filter(w => w.culture).every(w => WDX[w.tr] === w && !w.gen && w.en && (w.ch === 'C' || w.ch === 'M' || w.ch === 'L'))"), 'each is a hand-made word in WDX (not generated)')
        check(await ev("!FREQ.nouns.some(w => w.culture || WDX[w.tr].culture)"), 'the everyday list skips them')
        check(await ev("['simit', 'lokum', 'vapur'].every(tr => WDX[tr] && !WDX[tr].gen)"), 'simit, lokum and vapur are still hand-made words')

        # ---- each has a place in the story
        miss = await ev(f"JSON.stringify(WORDS.filter(w => w.culture && !{PLACED}.has(w.tr)).map(w => w.tr))")
        check(miss == '[]', f'every culture word is given by a quest or waits in an area’s grass (unplaced: {miss})')
        areas = json.loads(await ev(f"JSON.stringify(Object.fromEntries({json.dumps(list(AREA))}.map(tr => [tr, wordArea(tr)])))"))
        bad = {k: v for k, v in areas.items() if v != AREA[k]}
        check(not bad, f'they file under the right areas (wrong: {bad})')
        counts = json.loads(await ev("JSON.stringify(['village', 'road', 'liman', 'kadikoy'].map(m => WORDS.filter(w => w.culture && wordArea(w.tr) === m).length))"))
        check(all(c >= 8 for c in counts), f'every area gets its share {counts}')

        # ---- quests name and give them
        qs = json.loads(await ev("JSON.stringify(QUESTS.filter(q => (q.words || []).some(w => WDX[w] && WDX[w].culture)).map(q => [q.id, q.words.filter(w => WDX[w].culture)]))"))
        check(len(qs) >= 15, f'{len(qs)} quests give culture words')
        unnamed = []
        for qid, ws in qs:
            for w in ws:
                stem = w[:-1] if len(w) > 3 else w
                said = await ev(f"(() => {{ const q = QMAP[{json.dumps(qid)}], n = NPC[q.npc] || {{}}; return [q.open, q.win, q.nudge, q.give, n.role].flat().filter(Boolean).join(' ').toLocaleLowerCase('tr').includes({json.dumps(stem)}); }})()")
                if not said: unnamed.append((qid, w))
        check(not unnamed, f'each quest (or its person) names the word it gives (unnamed: {unnamed})')
        got = await ev("(() => { const q = QMAP.q7; DLG = { kind: 'quest', n: NPC[q.npc], q, msgs: [{ who: 'me', tr: 'x', score: 3 }], opts: [] }; DLG.grade = 'good'; questWin(q.win); const c = DLG.caught; closeDlg(); return JSON.stringify(c); })()")
        check('nazar' in json.loads(got) and await ev("caught('nazar') && caught('mektup')"), f'winning the muhtar’s letter gives nazar with mektup ({got})')
        got = await ev("(() => { const q = QMAP.l3; DLG = { kind: 'quest', n: NPC[q.npc], q, msgs: [{ who: 'me', tr: 'x', score: 3 }], opts: [] }; DLG.grade = 'good'; questWin(q.win); const c = DLG.caught; closeDlg(); return JSON.stringify(c); })()")
        check('midye' in json.loads(got), f'Burak’s day out gives midye ({got})')
        check(await ev("bonusCount('village').total >= 5 && bonusCount('kadikoy').total >= 15 && !myWords().some(w => w.culture && !w.bonus)"), 'they are each area’s bonus words (the collection goals don’t need them)')

        # ---- people talk about them
        roles = {'ayse': 'ayran', 'hasan': 'çaydanlık', 'huseyin': 'kolonya', 'sukriye': 'semaver', 'davut': 'yayla', 'fatma': 'hamsi', 'necati': 'lodos', 'emre': 'lahmacun', 'hatice': 'sucuk', 'selim': 'baklava', 'can': 'cezve', 'kenan': 'simitçi'}
        bad = await ev(f"JSON.stringify(Object.entries({json.dumps(roles, ensure_ascii=False)}).filter(([id, w]) => !(NPC[id] && NPC[id].role.includes(w))).map(x => x[0]))")
        check(bad == '[]', f'the people who own them talk about them (missing: {bad})')

        # ---- forms
        got = json.loads(await ev(f"JSON.stringify(Object.fromEntries({json.dumps(list(FORMS), ensure_ascii=False)}.map(tr => [tr, wforms(WDX[tr])])))"))
        bad = {k: v for k, v in got.items() if FORMS[k] not in v}
        check(not bad, f'soft and vowel-ending forms build right (wrong: {bad})')

        # ---- Kadıköy's level-up count, the grass
        check(await ev("KWORDS().length") == 27, 'Kadıköy’s level-up still counts its own 27 words')
        check(await ev("['künefe', 'lokum', 'simitçi'].every(w => GPOOL.kadikoy.includes(w)) && GPOOL.village.includes('gözleme') && GPOOL.liman.includes('hamsi') && GPOOL.road.includes('nar')"), 'the grass holds the rest')

        # ---- credits
        t = await ev("CREDITS().map(x => x.join(' ')).join(' ')")
        check('Kültür kelimeleri' in t and 'by hand' in t and 'Hermit Dave' in t, 'the credits name the culture words next to the list')

        print('FAILS', fails)
        print('ERRORS', errs + fails)

asyncio.run(main())
