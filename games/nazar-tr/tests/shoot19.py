import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import ROOT, CHROME, MOCK, MOCK12, PAGE, E, make_page  # noqa: E402  (shared harness: engine/tests/lib/harness.py)
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
import asyncio, json
from playwright.async_api import async_playwright
MOCK = MOCK12; make_page()
MOCK = MOCK.replace("if (prompt.includes('role-playing game')) {", "if (prompt.includes('tapped the word')) { await new Promise(r=>setTimeout(r,300)); text = JSON.stringify({en:'welcome (to you)', root:'hoş geldin', root_en:'welcome', parts:[{m:'hoş',g:'pleasant'},{m:'geldin',g:'you came'}], note:''}); } else if (prompt.includes('role-playing game')) {")
MOCK = MOCK.replace("mood: 2,", "mood: 1, praise: met ? '' : 'Natural — that’s how people say it.',")
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':390,'height':844}, device_scale_factor=2); errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.add_init_script(MOCK)
        await pg.goto('file://'+PAGE + ''); await pg.wait_for_timeout(900)
        await pg.evaluate(E("closeDlg(); const g=game(); g.intro=1; g.gender='m'; g.start='lots'; g.career='ent'; g.seen={pouch:1,tame:1}; g.pouch=5; g.moments={village:1}; ['q1','q2','q2b','q3'].forEach(k=>g.q[k]='done'); persistGame(); hud()"))
        await pg.wait_for_timeout(600)
        # chat with Hasan (enc first)
        await pg.evaluate(E("game().enc.hasan=dkey(); openNpc(NPC.hasan)")); await pg.wait_for_timeout(400)
        await pg.screenshot(path='shots/t1-menu.png')
        if await pg.query_selector('[data-act=g-tnext]'): await pg.click('[data-act=g-tnext]'); await pg.wait_for_timeout(300)  # word of the day first, then the menu
        await pg.click('[data-act=g-chat]'); await pg.wait_for_timeout(1200)
        for i in range(4):
            await pg.fill('#gIn', 'ailen nasıl'); await pg.click('[data-act=g-send]'); await pg.wait_for_timeout(1300)
            if i == 0: await pg.screenshot(path='shots/t2-praise.png')
        await pg.screenshot(path='shots/t3-ended.png')
        print(await pg.evaluate(E("JSON.stringify({ended:!!DLG.ended, done:chatDone('hasan')})")))
        await pg.click('[data-act=g-bye]'); await pg.wait_for_timeout(400); await pg.click('[data-act=g-close]'); await pg.wait_for_timeout(300)
        await pg.evaluate(E("openNpc(NPC.hasan)")); await pg.wait_for_timeout(300)
        print('chat btn after', await pg.evaluate("!!document.querySelector('[data-act=g-chat]')"))
        await pg.click('[data-act=g-close]'); await pg.wait_for_timeout(300)
        # gloss
        await pg.evaluate(E("openNpc(NPC.ayse)")); await pg.wait_for_timeout(1500)
        await pg.click('.nl .tw >> nth=0'); await pg.wait_for_timeout(200)
        await pg.screenshot(path='shots/t4-gloss.png')
        if await pg.query_selector('[data-act=gloss-more]'):
            await pg.click('[data-act=gloss-more]'); await pg.wait_for_timeout(700)
        await pg.screenshot(path='shots/t5-gloss-more.png')
        print('ERRORS', errs)
        await b.close()
asyncio.run(main())
