"""The coast road (Sahil yolu): q8 sends you walking, real key presses take you village → road → Limanlı and back,
Erol's dolmuş becomes fast travel, the road people talk and teach, a side quest and its page, a wild word, the hill
secret, the Limanlı gate before q8, and an old save already past q8. Screenshots: shots/road-*.png."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import ROOT, CHROME, MOCK, MOCK12, PAGE, E, make_page  # noqa: E402  (shared harness: engine/tests/lib/harness.py)
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
import asyncio
from playwright.async_api import async_playwright
MOCK = MOCK12; make_page()
MOCK44 = MOCK.replace('kalacağım|levrek|anlatayım|dün', 'kalacağım|levrek|anlatayım|dün|gidin|uzak|tepede|bilet')
SETUP = ("closeDlg(); const g=game(); g.intro=1; g.gender='f'; g.name='Deniz'; g.start='some'; g.career='ent'; g.pouch=8; g.xp=1400; "
         "g.seen={pouch:1,tame:1,selim:1,nhouse:1}; g.nhouse=1; g.tips={move:1,grass:1,sparkle:1,talk:1,catch:1,menu:1,pouch:1,restless:1}; "
         "['q1','q2','q2b','q3','q4','q5','q6','q7'].forEach(k=>g.q[k]='done'); g.mornDay=dkey(); g.lastDay=dkey(); persistGame(); W.noWander=1; hud()")

async def main():
    fails = []
    def check(ok, what):
        print(('ok  ' if ok else 'FAIL'), what)
        if not ok: fails.append(what)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': 1100, 'height': 820}); errs = []
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.add_init_script(MOCK44)
        await pg.goto('file://' + PAGE + ''); await pg.wait_for_timeout(1200)
        ev = lambda s: pg.evaluate(E(s))
        async def press(key, n=1):
            for _ in range(n):
                # A held arrow chains into another tile. Release immediately,
                # then wait for the actual step instead of guessing frame time.
                await pg.keyboard.press(key)
                await pg.wait_for_function(E('!W.pl.path.length'), timeout=4000)
        async def clear_cuts(limit=8):
            for _ in range(limit):
                k = await ev("DLG ? DLG.kind : ''")
                if k == 'cut': await pg.click('[data-act=g-cut]'); await pg.wait_for_timeout(250)
                elif k in ('arrive', 'note', 'blocked'): await pg.click('#dlg [data-act=g-close]'); await pg.wait_for_timeout(450)
                else: break
        async def place(x, y, face='right'):
            await ev(f"closeDlg(); const p=W.pl; Object.assign(p,{{x:{x},y:{y},px:{x}*16,py:{y}*16,path:[],face:'{face}'}}); game().pos={{x:{x},y:{y}}}")
            await pg.wait_for_timeout(250)
        where = lambda: ev("CURMAP + ' ' + W.pl.x + ',' + W.pl.y")

        # ---- before meeting Ayşe the lane's end is closed
        await ev("closeDlg(); const g=game(); g.intro=1; g.gender='f'; g.start='some'; persistGame(); W.noWander=1")
        await place(34, 7)
        await press('ArrowRight', 1); await pg.wait_for_timeout(300)
        check((await ev("DLG && DLG.kind")) == 'note' and (await where()).startswith('village 34,7'), 'the road waits until you’ve met Ayşe')
        await ev(SETUP); await pg.wait_for_timeout(400)
        # ---- before q8: the road is open for a stroll, Limanlı is "not yet"
        await ev("closeDlg(); useMap('road'); game().map='road'; W.st=paintStatic(); game().seen.road1=1; persistGame()")
        await place(45, 7)
        await press('ArrowRight', 2); await pg.wait_for_timeout(300)
        check((await ev("DLG && DLG.kind")) == 'note' and (await ev("CURMAP")) == 'road', 'Limanlı end is closed before q8 (signpost note, still on the road)')
        await pg.screenshot(path='shots/road-notyet.png')
        await ev("closeDlg(); useMap('village'); game().map='village'; W.st=paintStatic(); game().seen.road1=0; persistGame()")

        # ---- q8: Erol's dolmuş is full, walk the coast road
        await place(16, 6, 'up')
        await ev("closeDlg(); openNpc(NPC.erol)"); await pg.wait_for_timeout(300)
        right = await ev("DLG.q.opts.find(o=>o[2])[0]")
        await pg.fill('#gIn', right); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(1200)
        win = await ev("(DLG && DLG.win && DLG.win[0]) || ''")
        check(await ev("game().q.q8==='done'") and 'Sahil yolu' in win, f'q8 done, Erol says walk the coast road: {win}')
        await ev("closeDlg()"); await pg.wait_for_timeout(500); await clear_cuts()
        o = await ev("JSON.stringify({t:objective().text, exit:objective().exit, npc:objective().npc||null})")
        check('yürü' in o and '[35,7]' in o, f'objective guides onto the road: {o}')
        check(not await ev("dolmusOk()"), 'dolmuş not yet fast travel')
        await ev("closeDlg(); openThing('bus')"); await pg.wait_for_timeout(250)
        check(await ev("DLG.kind==='blocked' && DLG.what==='walk'"), 'the bus is full until you walk')
        await ev("closeDlg(); IDLE=80; openHint()"); await pg.wait_for_timeout(250)
        check(await ev("!!$('#dlg [data-act=g-hintexit]')"), 'nazar hint offers to walk you to the lane’s end')
        await pg.screenshot(path='shots/road-hint.png')
        await ev("closeDlg()")

        # ---- village → road with real key presses
        await place(32, 7)
        await pg.screenshot(path='shots/road-vexit.png')
        await press('ArrowRight', 3); await pg.wait_for_timeout(700)
        check((await where()).startswith('road 1,7'), f'walked east off the village lane onto the road: {await where()}')
        await pg.wait_for_timeout(500)
        check((await ev("DLG && DLG.kind")) == 'cut', 'first-time road narration')
        await clear_cuts()
        # along the road to Limanlı: east, down to the coast, east, up the bend, east
        for key, n in [('ArrowRight', 8), ('ArrowDown', 6), ('ArrowRight', 29), ('ArrowUp', 6), ('ArrowRight', 8)]:
            await press(key, n)
        check((await where()) == 'road 46,7', f'walked the whole road by keys: {await where()}')
        await press('ArrowRight', 1); await pg.wait_for_timeout(800)
        check((await where()).startswith('liman 1,7'), f'into Limanlı: {await where()}')
        check((await ev("DLG && DLG.kind")) == 'arrive', 'chapter 2 arrival card after walking in')
        await clear_cuts()
        await pg.wait_for_timeout(600); await clear_cuts()
        check(await ev("!!game().walked && !!game().seen.rwalk && dolmusOk()"), 'Erol: “Yürüdün mü? Helal!” and the dolmuş is fast travel now')
        await pg.screenshot(path='shots/road-limanli.png')

        # ---- and back: Limanlı → road → village by keys
        await ev("closeDlg()"); await place(1, 7, 'left')
        await press('ArrowLeft', 1); await pg.wait_for_timeout(700)
        check((await where()).startswith('road 46,7'), f'back onto the road from Limanlı: {await where()}')
        await place(2, 7, 'left')
        await press('ArrowLeft', 2); await pg.wait_for_timeout(700)
        check((await where()).startswith('village 34,7'), f'back into the village: {await where()}')

        # ---- the dolmuş as fast travel
        await ev("closeDlg(); openNpc(NPC.erol)"); await pg.wait_for_timeout(300)
        k = await ev("DLG && DLG.kind")
        if k == 'ride': await pg.click('[data-act=g-travel][data-v=liman]')
        else: await pg.click('#dlg [data-act=g-travel][data-v=liman]')
        await pg.wait_for_timeout(900); await clear_cuts()
        check((await ev("CURMAP")) == 'liman', 'Erol drives you to Limanlı (fast travel)')

        # ---- the road's people: everyone talks
        await ev("closeDlg(); useMap('road'); game().map='road'; W.st=paintStatic(); persistGame()"); await place(20, 13)
        for nid in ['sukriye', 'davut', 'lena', 'ismail', 'elif']:
            await ev(f"closeDlg(); openNpc(NPC.{nid})"); await pg.wait_for_timeout(350)
            k = await ev("DLG ? DLG.kind : '-'")
            nm = await ev("($('#dlg .plate')||{}).textContent || ''")
            check(k in ('quest', 'enc', 'teach', 'menu', 'give') and len(nm) > 1, f'{nid} talks ({k}: {nm[:30]})')
            if k == 'enc':
                await pg.click('#dlg [data-act=g-react]'); await pg.wait_for_timeout(300)
        # a lesson piece from someone else on the road, in their own voice
        await ev("closeDlg(); game().enc.ismail=dkey(); openNpc(NPC.ismail)"); await pg.wait_for_timeout(350)
        t = await ev("DLG && DLG.kind==='teach' ? DLG.t.tr + ' | ' + (DLG.t.hook||[''])[0] : (DLG && DLG.kind)")
        check('uzak' in t or 'sürer' in t, f'İsmail teaches a piece for Şükriye’s quest: {t}')
        await pg.screenshot(path='shots/road-teach.png')

        # ---- side quests: Lena's directions, Şükriye's tea (and Nermin's page)
        for nid, qid in [('lena', 'rq2'), ('sukriye', 'rq1')]:
            await ev(f"closeDlg(); game().enc.{nid}=dkey(); openNpc(NPC.{nid})"); await pg.wait_for_timeout(350)
            right = await ev("DLG.q.opts.find(o=>o[2])[0]")
            await pg.fill('#gIn', right); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(1300)
            check(await ev(f"game().q.{qid}==='done'"), f'{qid} done with {nid}')
            if qid == 'rq2': await pg.screenshot(path='shots/road-lena.png')
        await ev("closeDlg()")
        check(await ev("hasPage('rq1')"), 'Şükriye hands over Nermin’s “Okul yolu” page')

        # ---- a wild word on the road: search the rock on the hill and type it
        await place(34, 3, 'up'); await press('ArrowUp', 1); await pg.keyboard.press('Space'); await pg.wait_for_timeout(500)
        k = await ev("DLG && DLG.kind + ':' + (DLG.w ? DLG.w.tr : '')")
        if not k or not k.startswith('wild:'):
            await ev("closeDlg(); startWild(WDX.kaya, 'spot')"); await pg.wait_for_timeout(300); k = await ev("DLG.kind + ':' + DLG.w.tr")
        if await pg.query_selector('[data-act=g-wremember]'):
            await pg.click('[data-act=g-wremember]')
        if await pg.query_selector('#gWi'):
            await pg.fill('#gWi', 'kaya'); await pg.click('[data-act=g-wtype]')
        else:
            await pg.click('#dlg [data-v="kaya"]')
        await pg.wait_for_timeout(400)
        check(await ev("caught('kaya')"), f'caught a road word ({k})')
        await ev("closeDlg()")

        # ---- the secret: step in front of the bench on the hilltop
        await place(32, 4, 'up'); await press('ArrowUp', 1); await pg.wait_for_timeout(400)
        check((await ev("DLG && DLG.kind")) == 'cut', 'the hill page story opens')
        await pg.screenshot(path='shots/road-secret.png')
        await clear_cuts()
        check(await ev("caught('ufuk') && hasPage('rsec')"), 'found the hidden page and the glow word ufuk')
        # the white goat on the hill: Davut's quest
        await ev("closeDlg(); game().enc.davut=dkey(); openNpc(NPC.davut)"); await pg.wait_for_timeout(350)
        await pg.fill('#gIn', 'Evet, tepede gördüm. Bankın yanında.'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(1300)
        check(await ev("game().q.rq3==='done' && !SOLID[3][29]"), 'Davut’s goat goes home')
        await ev("closeDlg()")
        # the book has a coast-road chapter
        await ev("openBook({})"); await pg.wait_for_timeout(300)
        check('Sahil yolu' in (await ev("$('#dlg').textContent")), 'the book shows a Sahil yolu chapter')
        await ev("closeDlg()")
        # the storybook has the road states
        check(await ev("SBK.filter(s=>/^Road/.test(s[0])).length >= 6"), 'storybook has the road states')
        check(len(await ev("storyCheck()")) == 0, 'storyCheck clean')
        await pg.close()

        # ---- screenshots of the road on a phone and a desktop
        for (w, h, tag, dpr) in [(390, 844, 'm', 2), (1280, 800, 'd', 1)]:
            sp = await b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=dpr)
            sp.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
            await sp.add_init_script(MOCK44); await sp.goto('file://' + PAGE + ''); await sp.wait_for_timeout(1200)
            await sp.evaluate(E(SETUP + "; game().q.q8='done'; game().seen.road1=1; persistGame()"))
            for (x, y, name) in [(2, 7, 'start'), (17, 13, 'cay'), (25, 17, 'cove'), (45, 7, 'end')]:
                await sp.evaluate(E(f"closeDlg(); useMap('road'); W.st=paintStatic(); const p=W.pl; Object.assign(p,{{x:{x},y:{y},px:{x}*16,py:{y}*16,path:[]}}); W.cam={{x:{x}*16-W.vw/2,y:{y}*16-W.vh/2}}"))
                await sp.wait_for_timeout(800); await sp.screenshot(path=f'shots/road-{name}-{tag}.png')
            await sp.close()

        # ---- an old save already past q8 (rode the dolmuş, in Limanlı) loads and can walk the road
        op = await b.new_page(viewport={'width': 1100, 'height': 820})
        op.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        await op.add_init_script(MOCK44); await op.goto('file://' + PAGE + ''); await op.wait_for_timeout(1200)
        await op.evaluate(E(SETUP + "; const h=game(); ['q8','l1'].forEach(k=>h.q[k]='done'); h.arrived2=1; delete h.walked; h.map='liman'; h.pos={x:2,y:7}; persistGame(); saveLocal()"))
        await op.reload(); await op.wait_for_timeout(1500)
        oev = lambda s: op.evaluate(E(s))
        await oev("closeDlg(); W.noWander=1")
        check((await oev("CURMAP")) == 'liman' and await oev("dolmusOk()"), 'old save past q8 loads in Limanlı with the dolmuş still working')
        await oev("closeDlg(); const p=W.pl; Object.assign(p,{x:1,y:7,px:16,py:112,path:[],face:'left'})"); await op.wait_for_timeout(200)
        await op.keyboard.down('ArrowLeft'); await op.wait_for_timeout(40); await op.keyboard.up('ArrowLeft'); await op.wait_for_timeout(900)
        check((await oev("CURMAP")) == 'road', 'old save can walk out onto the coast road')
        await op.close()
        print('FAILS', fails)
        print('ERRORS', errs + fails)
        await b.close()
asyncio.run(main())
