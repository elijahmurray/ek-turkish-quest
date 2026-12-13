import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
CHROME = os.environ.get('CHROME') or None  # None = Playwright's bundled Chromium
import asyncio, json
from playwright.async_api import async_playwright
exec(open('tests/shoot12.py').read().split('async def main')[0])
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':390,'height':844}, device_scale_factor=2, color_scheme='dark'); errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.add_init_script(MOCK)
        await pg.goto('file://'+ROOT+'/index_t.html'); await pg.wait_for_timeout(900)
        await pg.evaluate(E("closeDlg(); const g=game(); g.intro=1; g.gender='m'; g.start='lots'; g.career='ent'; persistGame()"))
        print(await pg.evaluate(E("JSON.stringify({sk:skill(), tier:tier(), produce:produce(), lv:npcLevel().slice(0,60)})")))
        await pg.evaluate(E("adapt(12)")); await pg.wait_for_timeout(200)
        await pg.screenshot(path='shots/p1-toast.png')
        await pg.evaluate(E("openBag()")); await pg.wait_for_timeout(300)
        await pg.click('[data-act=g-adapt][data-v=\"-10\"]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/p2-bag.png', full_page=True)
        print(await pg.evaluate(E("JSON.stringify({sk:skill(), tier:tier()})")))
        print('ERRORS', errs)
        await b.close()
asyncio.run(main())
