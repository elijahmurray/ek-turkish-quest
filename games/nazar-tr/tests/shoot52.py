"""The sandbox layer, part 2 (refactor S5c): goals that don't need the story, word XP feedback.
- goals: the families exist (area collections, friendships, activity milestones), goalCheck via activityCheck is clean;
  a goal completes quietly (g.goals[id].t), shows ready in Günlük › Hedefler with a badge, and pays out when collected
  (XP, a title, the area stamp on Kelimelerim's area tab); "Hepsini al" collects all;
- friendship: a new heart emits `heart`, 3 hearts completes friend:<id>, and the village person's friendship event (a STORY
  beat) plays once;
- the objective's fallback: when the main thread is done, the pill text gets "· Hedef: …" and o.goal; the pill opens Hedefler;
- the morning card has a goal row when there's room;
- word XP: a right answer shows "+XP", a new level shows "Lv up!" (the `wordLevel` hook) with its jingle; a miss on a word
  you knew makes it restless (not a new-word slot).
Screenshots: shots/s5-goals-*.png (phone and desktop)."""
import os, sys, asyncio, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import E, make_page, open_page, ROOT  # shared harness: engine/tests/lib/harness.py
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
SETUP = ("closeDlg(); const g=game(); g.intro=1; g.gender='f'; g.name='Deniz'; g.start='some'; g.career='ent'; g.pouch=8; g.xp=2400; "
         "g.seen={pouch:1,tame:1,selim:1,nhouse:1,road1:1,rwalk:1,necati:1,k_sofra:1}; g.nhouse=1; g.tips={move:1,grass:1,sparkle:1,talk:1,catch:1,menu:1,pouch:1,restless:1,energy:1}; "
         "['q1','q2','q2b','q3','q4','q5','q6'].forEach(k=>g.q[k]='done'); g.mornDay=dkey(); g.lastDay=dkey(); g.goals = {}; persistGame(); W.noWander=1; hud(); ''")


async def main():
    make_page(); fails = []
    def check(ok, what):
        print(('ok  ' if ok else 'FAIL'), what)
        if not ok: fails.append(what)
    for vw in [(390, 844), (1280, 800)]:
      async with open_page(viewport=vw) as (pg, errs):
        ev = lambda s: pg.evaluate(E(s))
        tag = 'm' if vw[0] < 600 else 'd'
        await ev(SETUP)
        if tag == 'm':
            ids = await ev("goalsAll().map(g => g.id)")
            for want in ['harvest:25', 'area:village:half', 'area:village:all', 'friends:village', 'friend:ayse', 'pouch:calm10', 'train:5', 'trials:3', 'daily:5', 'reactions:10', 'chat:5']:
                check(want in ids, f'goal {want} defined')
            check(await ev("activityCheck().length") == 0, 'activityCheck (with goals) is clean: ' + str(await ev("activityCheck()")))

        # ---- a goal completes quietly, then is collected in Günlük › Hedefler
        await ev("const g = game(); g.words = g.words || {}; const ws = myWords().filter(w => wordArea(w.tr) === 'village').map(w => w.tr); ws.slice(0, Math.ceil(ws.length / 2)).forEach(w => { g.words[w] = { t: Date.now() - 864e5, src: 'spot' }; }); persistGame(); hud()")
        st = json.loads(await ev("JSON.stringify([!!goalRec('area:village:half'), !!(goalRec('area:village:half') || {}).c, goalsReady().map(g => g.id)])"))
        check(st[0] and not st[1] and 'area:village:half' in st[2], f'half the village words: the goal is done, not collected yet {st}')
        xp0 = await ev("game().xp")
        await ev("closeDlg(); bagOpen('journal')"); await pg.wait_for_timeout(300)
        t = await ev("$('#dlg').textContent")
        check('Hedefler' in t and 'Bugün' in t, 'Günlük has Bugün / Hedefler tabs')
        check(await ev("!!$('#dlg .bg-pk[data-v=journal] .newb') || !!$('#dlg .bg-chip[data-v=goals] .newb')"), 'a badge says a goal is ready')
        await ev("$('#dlg .bg-chip[data-v=goals]').click()"); await pg.wait_for_timeout(300)
        t = await ev("$('#dlg').textContent")
        check('kelimelerin yarısı' in t and 'Hazır' in t, 'Hedefler lists the ready goal first: ' + t[:160])
        await pg.screenshot(path=f'shots/s5-goals-list-{tag}.png')
        fit = await ev("const b = $('#dlg .bg-body'), r = b.getBoundingClientRect(), last = [...b.querySelectorAll('[data-i]')].pop(); last ? last.getBoundingClientRect().bottom <= r.bottom + 1 : true")
        check(fit, 'the goal list fits its page (no scrolling)')
        await ev("$('#dlg [data-act=g-goal][data-v=\"area:village:half\"]').click()"); await pg.wait_for_timeout(300)
        xp1 = await ev("game().xp")
        check(xp1 - xp0 >= 40 and await ev("!!goalRec('area:village:half').c"), f'collecting pays XP ({xp0} → {xp1})')
        # every village word → the area stamp
        await ev("closeDlg(); const g = game(); myWords().filter(w => wordArea(w.tr) === 'village').forEach(w => { g.words[w.tr] = g.words[w.tr] || { t: Date.now() - 864e5, src: 'spot' }; }); persistGame(); hud(); goalCollect(goalsReady().map(g => g.id))")
        check(await ev("!!(goalRec('area:village:all') || {}).c"), 'every village word: the collection goal is collected')
        await ev("closeDlg(); bagOpen('words', 'words', { area: 'village' })"); await pg.wait_for_timeout(300)
        check(await ev("!!$('#dlg .bg-area .bg-stamp')"), 'Kelimelerim: the village tab has its stamp')
        await pg.screenshot(path=f'shots/s5-goals-stamp-{tag}.png')
        check(await ev("const t = myTitle(); !!t && t[0] === 'Kelime avcısı'"), 'a title from a collected goal (Kelime avcısı)')

        # ---- friendship: hearts → goal + the friendship event (once)
        await ev("closeDlg(); const g = game(); g.rel = {}; window.__H = []; hooks.on('heart', (id, n) => __H.push([id, n]), { id: 'test:heart' }); persistGame()")
        await ev("bumpRel('hasan', 4); bumpRel('hasan', 4); bumpRel('hasan', 4)")
        check(json.loads(await ev("JSON.stringify(__H)")) == [['hasan', 1], ['hasan', 2], ['hasan', 3]], 'each new heart emits heart(id, n)')
        await ev("hud()")
        check(await ev("!!goalRec('friend:hasan')"), '3 hearts with Hasan: friend:hasan is done')
        # closeDlg schedules nextSetup too. Do not dismiss the scene if it already opened.
        await ev("if (!DLG) nextSetup()"); await pg.wait_for_timeout(300)
        b = json.loads(await ev("JSON.stringify(DLG ? [DLG.kind, DLG.b && DLG.b.id] : null)"))
        check(b == ['cut', 'friend:hasan'], f"Hasan's friendship event plays {b}")
        await pg.screenshot(path=f'shots/s5-goals-friend-{tag}.png')
        await ev("for (let i = 0; i < 4 && DLG && DLG.kind === 'cut'; i++) gameAct('g-cut', document.body)"); await pg.wait_for_timeout(200)
        check(await ev("!!game().seen['friend:hasan'] && (closeDlg(), nextSetup(), !DLG || DLG.b === undefined || DLG.b.id !== 'friend:hasan')"), 'the friendship event plays once')
        await ev("closeDlg()")

        # ---- objective fallback in Limanlı, before the final dinner triggers Nermin’s letter
        await ev("const g = game(); QUESTS.forEach(q => { g.q[q.id] = 'done'; }); g.endSeen = 0; delete g.seen.k_sofra; g.walked = 1; persistGame(); GOALNEXT = null; travel('liman'); closeDlg()"); await pg.wait_for_timeout(300)
        o = json.loads(await ev("const o = objective(); JSON.stringify([o.done, o.goal || '', o.text])"))
        check(o[0] and o[1] and 'Hedef' in o[2] and o[2].startswith('Istanbul awaits'), f'thread done: the objective falls back to a goal {o}')
        await ev("closeDlg(); gameAct('g-quest', document.body)"); await pg.wait_for_timeout(300)
        check(await ev("DLG && DLG.kind === 'bag' && DLG.pocket === 'journal' && DLG.chip === 'goals'"), 'the pill opens Günlük › Hedefler')
        await ev("closeDlg(); SESSW = 5; hud()")
        check(await ev("!$('#gq').hidden && /Hedef/.test($('#gq').textContent)"), 'the pill shows the goal for the first seconds of a session')
        await ev("SESSW = 30; hud()")
        rows = json.loads(await ev("JSON.stringify(morningRows().map(r => r[0]))"))
        check('goal' in rows, f'the morning card has a goal row {rows}')
        await ev("DLG = { kind: 'morning', who: 'zeynep', rows: morningRows() }; dlgRender()"); await pg.wait_for_timeout(200)
        await pg.screenshot(path=f'shots/s5-goals-morning-{tag}.png')
        await ev("closeDlg(); travel('village'); closeDlg()")

        # ---- word XP: +XP, Lv up!, lapses
        await ev("closeDlg(); addCustom('z:ev', 'word', { kind: 'sent', tr: 'ev', en: 'house' }); Object.assign(S.cards['z:ev'], { reps: 3, ivl: 3, lapses: 0, due: Date.now() - 1000 }); window.__SFX = []; ")
        f = json.loads(await ev("const a = wordLv('ev'); record('z:ev', zUnit('z:ev'), 'good'); JSON.stringify([a, wordLv('ev'), $('.wxpf') && $('.wxpf').textContent, !!$('.wxpf.up')])"))
        check(f[1] > f[0] and f[3] and 'Lv up!' in f[2], f'a new level: "Lv up!" float {f}')
        await pg.screenshot(path=f'shots/s5-goals-lvup-{tag}.png')
        f = json.loads(await ev("Object.assign(S.cards['z:ev'], { ivl: 60 }); record('z:ev', zUnit('z:ev'), 'good'); JSON.stringify([$('.wxpf').textContent, !!$('.wxpf.up')])"))
        check(not f[1] and '+XP' in f[0], f'a right answer without a new level: "+XP" {f}')
        f = json.loads(await ev("const lvl = hooks.list().wordLevel; JSON.stringify(lvl || [])"))
        m = json.loads(await ev("record('z:ev', zUnit('z:ev'), 'again'); const md = mood('ev'); JSON.stringify([md.s, md.restless, pouchWords().includes('ev'), restlessWords().includes('ev')])"))
        check(m == [0, True, False, True], f'a miss on a known word: restless, not a new-word slot {m}')
        m = json.loads(await ev("delete game().words.su; delete S.cards['z:su']; catchWord('su', 'spot'); record('z:su', zUnit('z:su'), 'again'); const md = mood('su'); JSON.stringify([md.restless, pouchWords().includes('su')])"))
        check(m == [False, True], f'a miss on a brand-new word keeps it new (a slot) {m}')

        # ---- storybook states
        if tag == 'm':
            names = await ev("sbkCollect().map(s => s[0])")
            for n in ['Bag · journal: Hedefler · goals', 'Bag · journal: Hedefler (empty)', 'Morning · a goal (the story is done)', 'Word XP · level up', 'Cat · winning her over']:
                check(n in names, f'storybook state: {n}')
        await ev("sbkShow(sbkCollect().findIndex(s => s[0] === 'Bag · journal: Hedefler · goals'))"); await pg.wait_for_timeout(300)
        await pg.screenshot(path=f'shots/s5-goals-sbk-{tag}.png')
        e = list(errs)
      print('ERRORS-PAGE', e)
      fails += e
    print('ERRORS', fails)

asyncio.run(main())
