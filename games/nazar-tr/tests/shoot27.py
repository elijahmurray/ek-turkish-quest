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
        pg = await b.new_page(viewport={'width':390,'height':844}, device_scale_factor=2)
        await pg.add_init_script(MOCK)
        await pg.goto('file://'+PAGE + ''); await pg.wait_for_timeout(1300)
        await pg.screenshot(path='shots/c-phone-letter2.png')
        await pg.evaluate(E("closeDlg(); const g=game(); g.intro=1; g.gender='m'; g.start='lots'; g.career='ent'; g.tips={move:1,grass:1,sparkle:1,talk:1,catch:1,menu:1}; g.pouch=5; persistGame(); hud(); openNpc(NPC.ayse); DLG.msgs.push({who:'me', tr:'Kesinlikle bal severim.', score:2, fix:{better:'Bal çok severim.', note:'In Turkish kesinlikle means definitely, so çok sounds more natural.'}}, {who:'npc', tr:'Güzel! Bizim bal kekik balı.', en:'Nice! Our honey is thyme honey.'}); DLG.msgs.push({who:'me', tr:'Ne güzel neden bal kikek yapıyorsun?', score:2, fix:{better:'Ne güzel! Neden kekik balı yapıyorsun?', note:'Say kekik balı (thyme honey).'}}, {who:'npc', tr:'Çünkü burada çok kekik var.', en:'Because there is a lot of thyme here.'}); DLG.opts=[{tr:'Hangi bal en iyi?',en:'Which is best?'}]; dlgRender()"))
        await pg.wait_for_timeout(900); await pg.screenshot(path='shots/c-phone-fix.png')
        await pg.evaluate(E("closeDlg(); gameAct('g-pmenu', document.body)")); await pg.wait_for_timeout(300)
        await pg.click('[data-act=g-bag-pk][data-v=journal]'); await pg.wait_for_timeout(200); await pg.click('[data-act=g-bag]'); await pg.wait_for_timeout(500); await pg.screenshot(path='shots/c-phone-sheet.png')
        await b.close()
asyncio.run(main())
