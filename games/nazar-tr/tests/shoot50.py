"""The chapter registry (refactor S3): chapters.js + chapters/*.js.
- arrive cards: once per chapter (g.arrived[id]); Limanlı's renders the writers' LIM_CARDS.arrive; no card by door, none twice;
- end cards ('chapterEnd'): the village's from q8's reward (g-chapter), Limanlı's from Necati's beat (K3CARD, boards the
  ferry), İstanbul's (K3CARD.end) as a storybook state; isFinale;
- the objective's done text per chapter; the morning greeter and line per area (the road has Şükriye); trainers; rest line;
- the book's sections and names (Çamlıköy, Sahil yolu, Limanlı, Kadıköy); the bag's Harita rows; journey();
- save migration: g.arrived2 → g.arrived.liman (migrateSave, and on read); chapterCheck() is clean.
Screenshots: shots/ch-*.png."""
import os, sys, asyncio
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import E, make_page, open_page, ROOT  # shared harness: engine/tests/lib/harness.py
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
SETUP = ("closeDlg(); const g=game(); g.intro=1; g.gender='f'; g.name='Deniz'; g.start='some'; g.career='ent'; g.pouch=8; g.xp=2400; "
         "g.seen={pouch:1,tame:1,selim:1,nhouse:1,road1:1,rwalk:1,necati:1,k_sofra:1}; g.nhouse=1; g.tips={move:1,grass:1,sparkle:1,talk:1,catch:1,menu:1,pouch:1,restless:1}; "
         "['q1','q2','q2b','q3','q4','q5','q6','q7','q8'].forEach(k=>g.q[k]='done'); g.walked=1; delete g.arrived; delete g.arrived2; g.mornDay=dkey(); g.lastDay=dkey(); persistGame(); W.noWander=1; hud(); ''")


async def main():
    make_page(); fails = []
    def check(ok, what):
        print(('ok  ' if ok else 'FAIL'), what)
        if not ok: fails.append(what)
    async with open_page() as (pg, errs):
        ev = lambda s: pg.evaluate(E(s))
        txt = lambda: ev("$('#dlg').hidden ? '' : $('#dlg').textContent")
        await ev(SETUP)
        check(await ev("chapterCheck().length") == 0, 'chapterCheck is clean: ' + str(await ev("chapterCheck()")))
        check(await ev("CHAPTERS.map(c => c.id).join()") == 'village,liman,istanbul', 'three chapters in order')

        # ---- arrive cards: once per chapter
        await ev("travel('liman')"); await pg.wait_for_timeout(500)
        t = await txt()
        check(await ev("DLG && DLG.kind + ':' + DLG.ch") == 'arrive:liman', 'Limanlı arrive card on the first ride')
        check('Chapter 2 · Limanlı' in t and await ev("LIM_CARDS.arrive[0]") in t and await ev("LIM_CARDS.arrive[1]") in t, "arrive card renders LIM_CARDS.arrive: " + t[:120])
        check(await ev("game().arrived.liman") == 1, 'g.arrived.liman set')
        await pg.screenshot(path='shots/ch-arrive-liman.png')
        await ev("closeDlg(); travel('village')"); await pg.wait_for_timeout(400)
        check(await ev("!DLG || DLG.kind !== 'arrive'"), 'no arrive card for the village')
        await ev("closeDlg(); travel('liman')"); await pg.wait_for_timeout(400)
        check(await ev("!DLG || DLG.kind !== 'arrive'"), 'Limanlı arrive card only once')
        await ev("closeDlg(); travel('kadikoy')"); await pg.wait_for_timeout(400)
        check(await ev("!DLG || DLG.kind !== 'arrive'"), 'no arrive card for İstanbul (it has none)')
        await ev("closeDlg(); delete game().arrived; enterMap('liman', [17, 7], 'down')"); await pg.wait_for_timeout(500)
        check(await ev("!DLG || DLG.kind !== 'arrive'"), 'no arrive card through a door')

        # ---- save migration
        r = await ev("closeDlg(); const g = game(); delete g.arrived; g.arrived2 = 1; migrateSave(); JSON.stringify([g.arrived, 'arrived2' in g])")
        check(r == '[{"liman":1},false]', 'migrateSave: arrived2 → arrived.liman ' + r)
        r = await ev("const g = game(); delete g.arrived; g.arrived2 = 1; JSON.stringify([chArrived('liman'), dolmusOk(), 'arrived2' in g])")
        check(r == '[true,true,false]', 'old flag read and migrated on read ' + r)
        await ev("travel('village'); closeDlg(); const g = game(); delete g.arrived; g.arrived2 = 1; persistGame(); travel('liman')"); await pg.wait_for_timeout(500)
        check(await ev("!DLG || DLG.kind !== 'arrive'"), 'a migrated save gets no second Limanlı card')

        # ---- end cards
        await ev("closeDlg(); travel('village'); closeDlg()")
        check(await ev("!isFinale(QMAP.q7) && isFinale(QMAP.q8) && !isFinale(QMAP.l6) && !isFinale(QMAP.q3) && !isFinale(QMAP.k9)"), 'isFinale: q8 yes (the card shows once); q7, l6 (by story), q3, k9 no')
        await ev("DLG = { kind: 'reward', n: NPC.erol, q: QMAP.q8, win: ['', ''], rshown: 1, msgs: [] }; dlgRender()")
        check(await ev("!!$('#dlg [data-act=g-chapter]')"), 'q8 reward → g-chapter')
        await pg.click('#dlg [data-act=g-chapter]'); await pg.wait_for_timeout(300)
        t = await txt()
        check(await ev("DLG.kind + ':' + DLG.ch") == 'chapterEnd:village' and 'Chapter 1 complete' in t and 'Çamlıköy → Limanlı' in t and 'Erol' in t, 'village end card: ' + t[:100])
        check(await ev("document.querySelectorAll('#dlg .journey .jn').length") == 3, 'journey strip has 3 chapters')
        await pg.screenshot(path='shots/ch-end-village.png')
        await ev("closeDlg(); game().q.l6 = 'done'; travel('liman'); closeDlg(); chapterEndLater('liman', 0)"); await pg.wait_for_timeout(300)
        t = await txt()
        check(await ev("DLG && DLG.kind + ':' + DLG.ch") == 'chapterEnd:liman', 'Limanlı end card from the beat')
        check(await ev("K3CARD.p") in t and await ev("K3CARD.note") in t and 'Vapura bin' in t and 'Board the ferry' in t, 'Limanlı end card renders K3CARD: ' + t[:120])
        check(await ev("$('#dlg [data-act=g-travel]').dataset.v") == 'kadikoy', 'its button boards the ferry')
        await pg.screenshot(path='shots/ch-end-liman.png')
        await ev("DLG = { kind: 'chapterEnd', ch: 'istanbul' }; dlgRender()")
        t = await txt()
        check('Sofra' in t and await ev("K3CARD.end.p") in t and 'Tamam' in t, 'İstanbul end card renders K3CARD.end')
        await pg.screenshot(path='shots/ch-end-istanbul.png')
        n = await ev("closeDlg(); sbkCollect().filter(s => /^Chapter \\d/.test(s[0])).length")
        check(n == 4, f'storybook states: 1 arrive + 3 end cards ({n})')

        # ---- objective done text per chapter
        await ev("const g = game(); QUESTS.forEach(q => { g.q[q.id] = 'done'; }); g.endSeen = 0; persistGame()")
        for area, want in [('village', 'Istanbul awaits'), ('road', 'Istanbul awaits'), ('liman', 'Istanbul awaits'), ('kadikoy', 'Kadıköy Level')]:
            got = await ev(f"travel('{area}'); closeDlg(); const o = objective(); (o.done ? 'done:' : '') + o.text")
            check(got.startswith('done:' + want), f'objective done text in {area}: {got}')
        check(await ev("game().q.l6 = 0; chText(chapterById('village').doneText)") == 'Chapter complete — Limanlı is next', 'village done text before l6')

        # ---- morning greeter, trainer, rest line per area
        for area, who, line, tr, rest in [('village', 'ayse', 'Kahvaltı hazır', 'desk', 'Köy'), ('nhouse', 'ayse', 'Kahvaltı hazır', 'desk', 'Köy'), ('road', 'sukriye', 'Çay hazır', 'desk', 'Herkes'),
                                         ('liman', 'zeynep', 'İyi uyudun mu', 'nuri', 'Herkes'), ('kadikoy', 'selim', 'bugün ne yapıyoruz', 'selim', 'Herkes')]:
            go = f"enterMap('nhouse', [5, 7], 'up')" if area == 'nhouse' else f"travel('{area}')"
            await ev(f"closeDlg(); {go}"); await pg.wait_for_timeout(300)
            got = await ev("closeDlg(); const w = morningWho(); DLG = { kind: 'morning', who: w, rows: morningRows() }; dlgRender(); JSON.stringify([w, $('#dlg').textContent, trainerId(), restLine()[0]])")
            import json; w, t, trn, rl = json.loads(got)
            check(w == who and line in t and 'Deniz' in t and trn == tr and rl.startswith(rest), f'{area}: greeter {w}, trainer {trn}, rest "{rl}"')
            if area == 'road': await pg.screenshot(path='shots/ch-morning-road.png')
        await ev("closeDlg(); enterMap('village', [27, 6], 'down')"); await pg.wait_for_timeout(300)
        check(await ev("closeDlg(); travel('liman'); closeDlg(); trainerPlace()") == 'Nuri Hoca’s kıraathane', 'trainerPlace in Limanlı')

        # ---- the book's sections, the bag's map rows
        names = await ev("bkChapters().map(c => bookPartName(c.m)).join()")
        check(names == 'Çamlıköy,Sahil yolu,Limanlı,Kadıköy', 'book sections: ' + names)
        await ev("travel('road'); closeDlg(); openBook({ all: 1 })"); await pg.wait_for_timeout(200)
        check('Bölüm 2 · Sahil yolu' in await txt(), 'the book opens on the road section on the road')
        rows = await ev("game().q.l6 = 'done'; mapRows().map(r => r.area + ':' + r.tr + ':' + !!r.open()).join()")
        check(rows == 'village:Çamlıköy:true,road:Sahil yolu:true,liman:Limanlı:true,kadikoy:İstanbul:true', 'Harita rows: ' + rows)
        check(await ev("closeDlg(); titleProgress().area") == 'Sahil yolu', 'title screen names the area')
        print('ERRORS', errs)
    if fails: print('FAILED', fails)
    return 1 if fails or errs else 0

sys.exit(asyncio.run(main()))
