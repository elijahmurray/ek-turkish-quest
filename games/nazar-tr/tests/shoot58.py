"""Verbs and adjectives, stage 1 (docs/VERBS_ADJECTIVES_DESIGN.md): data, frames, cards, goals; culture words as a bonus set.
- 30 verbs and 20 opposite pairs (40 adjectives) load; verbCheck() is clean (every object exists, enough nouns fit, every form builds);
- every frame is built by the suffix engine and its question particle agrees by vowel harmony (E.mI);
- forms open with the stones (iyor, past, future, abil), dat / abl / loc verbs need the cases stone, a specific object the accusative;
- the object is always a noun you own; v: and a: cards are sentences and stay the same all day; training picks them up;
- verbs are their own collection: catching one doesn't touch g.words or an area's count; their goals complete;
- culture words (w.bonus) still spawn and can be caught, the area goals don't need them, and the bag shows them as bonus."""
import os, sys, asyncio, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import E, make_page, open_page, ROOT  # shared harness: engine/tests/lib/harness.py
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
SETUP = ("closeDlg(); const g=game(); g.intro=1; g.gender='f'; g.name='Deniz'; g.start='some'; g.career='ent'; g.pouch=999; g.xp=2400; g.q.q1='done'; g.hiDone=1; "
         "g.seen={pouch:1,tame:1,selim:1,nhouse:1,road1:1,rwalk:1,necati:1,k_sofra:1}; g.nhouse=1; g.tips={move:1,grass:1,sparkle:1,talk:1,catch:1,menu:1,pouch:1,restless:1,energy:1}; "
         "g.walked=1; g.mornDay=dkey(); g.lastDay=dkey(); g.en=EMAX; g.runes={}; g.words={}; g.verbs={}; g.adjs={}; persistGame(); W.noWander=1; hud(); ''")
# [verb, noun, form, def, runes, expected Turkish]
FRAMES = [
    ('al', 'ekmek', 'aor1', 0, [], 'Ekmek alırım.'),
    ('al', 'ekmek', 'di1', 1, ['past', 'accusative'], 'Ekmeği aldım.'),
    ('al', 'ekmek', 'di1', 1, ['past'], 'Ekmek aldım.'),
    ('al', 'su', 'abilq', 0, ['abil'], 'Su alabilir miyim?'),
    ('ye', 'börek', 'acak1', 0, ['future'], 'Börek yiyeceğim.'),
    ('iç', 'çay', 'iyor1', 1, ['iyor', 'accusative'], 'Çayı içiyorum.'),
    ('git', 'pazar', 'iyor1', 0, ['iyor', 'cases'], 'Pazara gidiyorum.'),
    ('gel', 'liman', 'di1', 0, ['past', 'cases'], 'Limandan geldim.'),
    ('otur', 'bahçe', 'iyor1', 0, ['iyor', 'cases'], 'Bahçede oturuyorum.'),
    ('kapat', 'kapı', 'aor2q', 0, [], 'Kapıyı kapatır mısın?'),
    ('oku', 'mektup', 'di2q', 1, ['past', 'accusative'], 'Mektubu okudun mu?'),
    ('gör', 'kedi', 'iyor2q', 0, ['iyor'], 'Kedi görüyor musun?'),
    ('tut', 'balık', 'imp', 0, [], 'Balık tut!'),
]


async def main():
    make_page(); fails = []
    def check(ok, what):
        print(('ok  ' if ok else 'FAIL'), what)
        if not ok: fails.append(what)
    async with open_page() as (pg, errs):
        ev = lambda s: pg.evaluate(E(s))
        await ev(SETUP)

        # ---- data
        n = json.loads(await ev("JSON.stringify([VLIST.length, APAIRS.length, Object.keys(ADJ).length])"))
        check(n == [30, 20, 40], f'30 verbs, 20 pairs, 40 adjectives ({n})')
        bad = json.loads(await ev("JSON.stringify(verbCheck())"))
        check(bad == [], f'verbCheck is clean ({bad[:8]})')
        check(await ev("WDX.ayran.topics.includes('food') && WDX.ekmek.topics.includes('food')"), 'hand-made nouns have topics (from the list, or the pack’s table)')

        check(await ev("VLIST.every(v => vObjects(v, false).every(t => v.objs.includes(t)))"), 'only reviewed verb objects, across the full dictionary')
        check(await ev("!['ayran','çay','tarif','garson'].some(t => vObjects(VERB.ye, false).includes(t))"), 'no eating drinks, recipes or waiters')
        check(await ev("game().verbs.ye = {n:'ayran'}; const u = vUnit('v:ye'); delete game().verbs.ye; u === null"), 'old saves cannot reintroduce an invalid pairing')

        # ---- frames
        for v, tr, f, d, runes, want in FRAMES:
            got = await ev(f"(() => {{ game().runes = Object.fromEntries({json.dumps(runes)}.map(r => [r, 1])); return vSent('{v}', '{tr}', '{f}', {d}).tr; }})()")
            check(got == want, f'{v} + {tr} · {f} → {got} (want {want})')
        check(await ev("vSent('ye','ekmek','aor1').en === 'I’ll eat bread.' && vSent('gel','fırın','iyor2q').en.includes('the bakery') && vSent('gör','deniz','di1').tr === 'Denizi gördüm.'"), 'natural nouns and specific objects')
        check(await ev("game().runes={}; catchWord('kapı','x'); !verbReady(VERB.aç) && vUnit('v:aç') === null"), 'wait for accusative before practising a specific object')
        en = await ev("(() => { game().runes = { past: 1, accusative: 1 }; return [vSent('al', 'ekmek', 'di1', 1).en, vSent('al', 'kitap', 'aor1').en, vSent('iste', 'çay', 'iyor1').en, vSent('git', 'pazar', 'acak1').en, vSent('al', 'ayran', 'abilq').en].join(' | '); })()")
        check(en == 'I bought the bread. | I’ll buy a book. | I want tea. | I’m going to go to the market. | Can I buy ayran?', f'English frames ({en})')
        # harmony: every question frame of every verb with every fitting noun agrees with E.mI
        bad = json.loads(await ev("(() => { game().runes = { iyor: 1, past: 1, future: 1, abil: 1, cases: 1, accusative: 1 }; const out = []; for (const v of VLIST) for (const tr of vObjects(v, false)) for (const f of Object.keys(E.VFORMS)) { const s = vSent(v, tr, f, 1).tr, m = s.match(/(\\S+) (m[ıiuü])\\S*\\?$/); if (E.VFORMS[f].q && (!m || E.mI(m[1]) !== m[2])) out.push(s); if (/undefined|  /.test(s)) out.push(s); } return JSON.stringify(out.slice(0, 10)); })()"))
        check(bad == [], f'every question particle agrees ({bad})')

        # ---- stones gate the forms and the verbs
        got = json.loads(await ev("(() => { game().runes = {}; const a = vSayForms(); game().runes = { iyor: 1, past: 1 }; const b = vSayForms(); game().runes = { iyor: 1, past: 1, future: 1, abil: 1 }; const c = vSayForms(); return JSON.stringify([a, b, c]); })()"))
        check(got == [['aor1'], ['aor1', 'iyor1', 'di1'], ['aor1', 'iyor1', 'di1', 'acak1', 'abilq']], f'forms open with the stones ({got})')
        got = await ev("(() => { game().runes = {}; ['ekmek', 'pazar', 'çay'].forEach(t => catchWord(t, 'x')); const a = verbReady(VERB.al), b = verbReady(VERB.git); game().runes = { cases: 1 }; const c = verbReady(VERB.git); const d = verbReady(VERB.oku); return [a, b, c, d].join(','); })()")
        check(got == 'true,false,true,false', f'a verb needs an owned object, and to / from / at verbs the cases stone ({got})')
        got = json.loads(await ev("JSON.stringify(vObjects(VERB.al))"))
        check(set(got) <= {'ekmek', 'pazar', 'çay'} and 'ekmek' in got and 'çay' in got and 'pazar' not in got, f'objects are nouns you own that fit ({got})')

        # ---- cards: v: and a: are sentences, stable all day, and training picks them up
        got = await ev("(() => { game().runes = { iyor: 1 }; const v = catchVerb('al', 'test', 'ekmek'); const a = vUnit('v:al'), b = vUnit('v:al'); return JSON.stringify([!!v, a.tr, a.tr === b.tr, a.kind, !!S.cards['v:al'], unitOf('v:al').tr === a.tr]); })()")
        got = json.loads(got)
        check(got[0] and got[2] and got[3] == 'sent' and got[4] and got[5] and got[1] in ('Ekmek alıyorum.', 'Çay alıyorum.'), f'v:al is a sentence with your own noun, the same all day ({got})')
        got = json.loads(await ev("(() => { catchWord('ayran', 'x'); catchAdj('soğuk', 'test', 'ayran'); const u = vUnit('a:soğuk'); return JSON.stringify([u.tr, u.en, !!S.cards['a:soğuk']]); })()"))
        check(got == ['soğuk ayran', 'cold ayran', True], f'an adjective comes with a noun ({got})')
        got = await ev("(() => { for (let i = 0; i < 20; i++) { const ids = trainIds(40); if (ids.includes('v:al') && ids.includes('a:soğuk')) return true; } return false; })()")
        check(got, 'training rounds pick up v: and a: cards')

        # ---- their own collection, their own goals
        got = json.loads(await ev("(() => { const w = Object.keys(game().words).length, c = areaCount('village').found; ['ye', 'iç', 'ver', 'getir'].forEach(v => catchVerb(v, 'test')); return JSON.stringify([Object.keys(game().words).length === w, areaCount('village').found === c, verbsOwned().length]); })()"))
        check(got == [True, True, 5], f'verbs don’t touch the words or an area’s count ({got})')
        got = await ev("(() => { goalsTick(); verbUsed('iyor1'); goalsTick(); return [!!goalRec('verbs:5'), !!goalRec('verbs:tenses'), !goalRec('verbs:10')].join(','); })()")
        check(got == 'true,true,true', f'"5 verbs" and "a verb in every tense you own" complete ({got})')

        # ---- culture words: a bonus set
        got = json.loads(await ev("(() => { const v = areaCount('village'), b = bonusCount('village'); return JSON.stringify([WORDS.filter(w => w.culture).every(w => w.bonus), v.total, b.total, b.found]); })()"))
        check(got[0] and got[2] >= 5 and got[3] == 1, f'culture words are bonus words: not in the area count, counted apart ({got})')
        got = await ev("(() => { const g = game(), before = areaCount('village'); catchWord('gözleme', 'grass'); const after = areaCount('village'); return [before.total === after.total, before.found === after.found, bonusCount('village').found].join(','); })()")
        check(got == 'true,true,2', f'catching one doesn’t move the collection goal ({got})')
        check(await ev("GPOOL.village.includes('gözleme') && GPOOL.liman.includes('hamsi')"), 'they still spawn in the grass')
        await ev("bagOpen(); ''")
        h = await ev("$('#dlg').innerHTML")
        check('+2 bonus' in h or 'bonus' in h, 'the bag shows the bonus count')
        await ev("bagAct('g-bag-word', 'gözleme'); ''")
        h = await ev("$('#dlg').innerHTML")
        check('BONUS' in h, 'a bonus word’s card is tagged BONUS')
        await pg.set_viewport_size({'width': 390, 'height': 844}); await pg.screenshot(path='shots/s58-bonus.png')
        await ev("closeDlg(); ''")

        print('FAILS', fails)
        print('ERRORS', errs + fails)

asyncio.run(main())
