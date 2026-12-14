import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import ROOT, CHROME, MOCK, MOCK12, PAGE, E, make_page  # noqa: E402  (shared harness: engine/tests/lib/harness.py)
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
import asyncio
from playwright.async_api import async_playwright
MOCK = MOCK12; make_page()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':1100,'height':820}); errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.add_init_script(MOCK)
        await pg.goto('file://'+PAGE + ''); await pg.wait_for_timeout(1200)
        await pg.click('[data-act=g-ipage]'); await pg.wait_for_timeout(200); await pg.click('[data-act=g-ipage]'); await pg.wait_for_timeout(200); await pg.click('[data-act=g-intro]'); await pg.wait_for_timeout(700)
        print('after intro', await pg.evaluate(E("DLG && DLG.kind")))
        await pg.screenshot(path='shots/y-who.png')
        await pg.evaluate(E("openNpc(NPC.ayse)")); await pg.wait_for_timeout(400); assert await pg.evaluate(E("DLG && DLG.hello && DLG.hello.stage")) == 'who', 'Ayşe asks who you are in the conversation (no meet card)'; await pg.evaluate(E("game().gender='f'; setStart('some'); persistGame()")); await pg.wait_for_timeout(600)
        print('then', await pg.evaluate(E("DLG && DLG.kind + ' gender:' + game().gender + ' id:' + myId()")))
        await pg.evaluate(E("closeDlg(); game().career='ent'; persistGame()")); await pg.wait_for_timeout(600)
        for i in range(6):
            if await pg.query_selector('[data-act=g-cut]'): await pg.click('[data-act=g-cut]'); await pg.wait_for_timeout(300)
        await pg.evaluate(E("closeDlg(); game().tips={move:1,grass:1,sparkle:1,talk:1,catch:1,menu:1,pouch:1}; game().pouch=5; persistGame(); hud()")); await pg.wait_for_timeout(300)
        print('markers', await pg.evaluate(E("NPCS.map(n=>n.id+':'+npcMarker(n.id)).join(' ')")))
        await pg.screenshot(path='shots/y-world.png')
        # wander
        await pg.wait_for_timeout(9000)
        print('moved', await pg.evaluate(E("NPCS.filter(n=>n.x!==n.hx||n.y!==n.hy).map(n=>n.id).join(',')")))
        # hint
        await pg.evaluate(E("IDLE=80; hud()")); await pg.wait_for_timeout(200)
        print('nazar btn', await pg.evaluate(E("!$('#gnz').hidden")))
        await pg.screenshot(path='shots/y-nazar.png')
        await pg.keyboard.press('h'); await pg.wait_for_timeout(300)
        print('hint dlg', await pg.evaluate(E("DLG && DLG.kind")))
        await pg.screenshot(path='shots/y-hint.png')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        # door
        await pg.evaluate(E("closeDlg(); openDoor(BLD.find(b=>b.x===2&&b.y===3))")); await pg.wait_for_timeout(300)
        print('door', await pg.evaluate(E("DLG.kind + ' ' + $('#dlg').textContent.slice(0,80)")))
        await pg.evaluate(E("closeDlg(); openDoor(BLD.find(b=>b.x===14&&b.y===17))")); await pg.wait_for_timeout(300)
        print('door2', await pg.evaluate(E("$('#dlg').textContent.slice(0,60)")))
        # training at the desk
        await pg.evaluate(E("closeDlg(); ['ev','su','kum','deniz','çiçek'].forEach(w=>catchWord(w,'x')); openNpc(NPC.desk)")); await pg.wait_for_timeout(400)
        k = await pg.evaluate(E("DLG && DLG.kind"))
        if k != 'desk':
            for i in range(5):
                if await pg.query_selector('[data-act=g-cut]'): await pg.click('[data-act=g-cut]'); await pg.wait_for_timeout(300)
            await pg.evaluate(E("closeDlg(); openNpc(NPC.desk)")); await pg.wait_for_timeout(400)
        print('desk', await pg.evaluate(E("DLG && DLG.kind")))
        await pg.screenshot(path='shots/y-desk.png')
        await pg.click('[data-act=g-trstart]'); await pg.wait_for_timeout(500)
        modes=[]
        for i in range(14):
            st = await pg.evaluate(E("DLG && DLG.kind==='train' ? DLG.phase + '|' + DLG.mode : 'x'"))
            if st == 'x' or st.startswith('done'): break
            ph, mode = st.split('|')
            if ph == 'ask':
                modes.append(mode)
                if i == 1: await pg.screenshot(path=f'shots/y-train-{mode}.png')
                if mode in ('type','hear'):
                    await pg.fill('#gTr', await pg.evaluate(E("DLG.u.tr"))); await pg.keyboard.press('Enter')
                elif mode == 'pick':
                    idx = await pg.evaluate(E("DLG.opts.indexOf(DLG.u.en)+1")); await pg.keyboard.press(str(idx))
                else:
                    await pg.click('[data-act=g-trskip]')
                await pg.wait_for_timeout(300)
                if i == 0: await pg.screenshot(path='shots/y-train-res.png')
            else:
                await pg.keyboard.press('Enter'); await pg.wait_for_timeout(250)
        print('modes', modes, await pg.evaluate(E("JSON.stringify({ph: DLG && DLG.phase, right: DLG && DLG.right, xp: DLG && DLG.xp, calmed: DLG && DLG.calmed})")))
        await pg.screenshot(path='shots/y-train-done.png')
        await pg.evaluate(E("closeDlg()")); await pg.wait_for_timeout(200)
        await pg.click('[data-act=g-mute]'); await pg.wait_for_timeout(200)
        print('muted', await pg.evaluate(E("JSON.stringify({sfx:S.settings.sfx, music:S.settings.music})")))
        await pg.screenshot(path='shots/y-hud.png', clip={'x':0,'y':0,'width':1100,'height':110})
        print('lv', await pg.evaluate(E("level() + ' xp ' + game().xp")))
        print('ERRORS', errs); await b.close()
asyncio.run(main())
