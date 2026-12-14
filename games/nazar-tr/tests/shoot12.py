import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import ROOT, CHROME, MOCK, MOCK12, PAGE, E, make_page  # noqa: E402  (shared harness: engine/tests/lib/harness.py)
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
import asyncio, json
from playwright.async_api import async_playwright
MOCK = MOCK12
make_page()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':390,'height':844}, device_scale_factor=2); errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.add_init_script(MOCK)
        await pg.goto('file://'+PAGE + ''); await pg.wait_for_timeout(900)
        await pg.evaluate(E("closeDlg(); const g=game(); g.intro=1; g.gender='m'; g.start='lots'; g.career='ent'; g.seen={pouch:1,tame:1,selim:1,necati:1}; g.pouch=8; ['q1','q2','q2b','q3','q4','q5','qc_ent','q6','q7','q8'].forEach(k=>g.q[k]='done'); g.xp=2400; g.arrived2=1; persistGame(); travel('liman')"))
        await pg.wait_for_timeout(800)
        await pg.evaluate(E("openNpc(NPC.zeynep)")); await pg.wait_for_timeout(300)
        await pg.fill('#gIn', 'ben Elijah, Miamide bir yapay zeka şirketim var'); await pg.click('[data-act=g-send]'); await pg.wait_for_timeout(800)
        await pg.fill('#gIn', 'üç gece kalacağım, kahvaltı dahil mi'); await pg.click('[data-act=g-send]'); await pg.wait_for_timeout(900)
        await pg.screenshot(path='shots/n1-reward.png')
        await pg.click('[data-act=g-close]'); await pg.wait_for_timeout(300)
        await pg.evaluate(E("rel('fatma').p = 11; game().given.l2 = 1; openNpc(NPC.fatma)")); await pg.wait_for_timeout(300)
        await pg.fill('#gIn', 'merhaba, nasılsınız'); await pg.click('[data-act=g-send]'); await pg.wait_for_timeout(900)
        await pg.screenshot(path='shots/n2-idiom.png')
        print(await pg.evaluate("window.__P[window.__P.length-1].split('\\n').filter(l=>/relationship|remember|heard|gossip|Things other/.test(l)).join('\\n')"))
        await pg.evaluate(E("closeDlg(); openBag()")); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/n3-bag.png', full_page=True)
        print(await pg.evaluate(E("JSON.stringify(game().rel)")))
        print('ERRORS', errs)
        await b.close()
asyncio.run(main())
