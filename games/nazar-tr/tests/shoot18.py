import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import ROOT, CHROME, MOCK, MOCK12, PAGE, E, make_page  # noqa: E402  (shared harness: engine/tests/lib/harness.py)
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
import asyncio, json
from playwright.async_api import async_playwright
MOCK = MOCK12; make_page()
async def tapTile(pg, tx, ty):
    pos = await pg.evaluate(E(f"(()=>{{const r=W.cv.getBoundingClientRect(); return [r.left + ({tx}*16+8 - W.cam.x)*W.U/W.dpr, r.top + ({ty}*16+6 - W.cam.y)*W.U/W.dpr]}})()"))
    await pg.evaluate("([x,y])=>document.querySelector('#gcv').dispatchEvent(new PointerEvent('pointerdown',{clientX:x,clientY:y,pointerType:'touch',bubbles:true}))", [pos[0], pos[1]])
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':390,'height':844}, device_scale_factor=2); errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.add_init_script(MOCK)
        await pg.goto('file://'+PAGE + ''); await pg.wait_for_timeout(1000)
        await pg.screenshot(path='shots/s1-intro.png')
        await pg.click('[data-act=g-ipage]'); await pg.wait_for_timeout(200); await pg.click('[data-act=g-ipage]'); await pg.wait_for_timeout(200); await pg.click('[data-act=g-intro]'); await pg.wait_for_timeout(700)
        await pg.evaluate(E("openNpc(NPC.ayse)")); await pg.wait_for_timeout(400); assert await pg.evaluate(E("DLG && DLG.hello && DLG.hello.stage")) == 'who', 'Ayşe asks who you are in the conversation (no meet card)'; await pg.evaluate(E("game().gender='m'; setStart('lots'); persistGame()")); await pg.wait_for_timeout(600)
        await pg.evaluate(E("closeDlg(); game().career='ent'; persistGame()")); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/s2-world.png')
        # finish q1 -> story
        await pg.evaluate(E("game().q.q1='done'; persistGame(); nextSetup()")); await pg.wait_for_timeout(1200)
        await pg.screenshot(path='shots/s3-story.png')
        for i in range(6):
            if await pg.query_selector('[data-act=g-cut]'): await pg.click('[data-act=g-cut]'); await pg.wait_for_timeout(300)
        await pg.wait_for_timeout(500)
        print(await pg.evaluate(E("JSON.stringify({pouch:pouchCap(), en:energy(), seen:game().seen})")))
        # walk to a spot: pot at (1,6)
        for k in range(3):
            if await pg.query_selector('#tip:not([hidden]):not(.behind)'): await pg.click('[data-act=g-tipok]'); await pg.wait_for_timeout(500)
        await tapTile(pg, 20, 4); await pg.wait_for_timeout(4000)
        await pg.screenshot(path='shots/s4-wild.png')
        right = await pg.evaluate(E("DLG && DLG.w ? DLG.w.tr : ''"))
        # the very first wild word is shown and picked (see it, hear it, pick it); typed recall comes after the first three
        if right: await pg.click(f'#dlg [data-act=g-wsay][data-v="{right}"]'); await pg.wait_for_timeout(400)
        await pg.screenshot(path='shots/s5-caught.png')
        await pg.click('[data-act=g-close]'); await pg.wait_for_timeout(300)
        # grass encounter forced
        await pg.evaluate(E("['elma','kuş'].forEach(w => catchWord(w, 'grass')); startWild(WDX['deniz'],'grass')")); await pg.wait_for_timeout(300)
        # a never-caught word is always the Bak! card (see it, pick it from two): pick the wrong one
        await pg.click('#dlg [data-act=g-wsay]:not([data-v="deniz"])'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/s6-after.png')
        await pg.click('[data-act=g-close]'); await pg.wait_for_timeout(300)
        # Ali gives the book after the career introduction.
        await pg.evaluate(E("Object.assign(game().q,{q2:'done',q2b:'done',q3:'done',q4:'done'}); game().seen.tame=1; persistGame()"))
        await pg.click('[data-act=g-pmenu]'); await pg.wait_for_timeout(300); await pg.click('[data-act=g-bag-pk][data-v=book]'); await pg.wait_for_timeout(200)
        await pg.screenshot(path='shots/s7-menu.png')
        await pg.click('[data-act=g-book]'); await pg.wait_for_timeout(500)
        await pg.screenshot(path='shots/s8-book.png')
        await pg.click('[data-act=g-grammar]'); await pg.wait_for_timeout(500)
        await pg.click('.toworld'); await pg.wait_for_timeout(800)
        # tea garden: train
        await pg.evaluate(E("game().q.q3='done'; closeDlg(); openNpc(NPC.hasan)")); await pg.wait_for_timeout(400)
        await pg.screenshot(path='shots/s9-hasan.png')
        print(await pg.evaluate(E("JSON.stringify({wild:wildWords(), seen:game().seen})")))
        print('ERRORS', errs)
        await b.close()
asyncio.run(main())
