import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import ROOT, CHROME, MOCK, MOCK12, PAGE, E, make_page  # noqa: E402  (shared harness: engine/tests/lib/harness.py)
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
import asyncio, json
from playwright.async_api import async_playwright
MOCK = open(os.path.join(HERE, 'shoot13.py')).read().split('MOCK = open')[0]
exec(open(os.path.join(HERE, 'shoot13.py')).read().split('async def main')[0])
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':390,'height':844}, device_scale_factor=2); errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        await pg.add_init_script(MOCK)
        await pg.goto('file://'+PAGE + '#rules'); await pg.wait_for_timeout(700); await pg.click('[data-act=rule][data-id=possessive]'); await pg.wait_for_timeout(600)
        print(await pg.evaluate("[...document.querySelectorAll('.ex .tr')].slice(0,2).map(e=>e.innerHTML).join('\\n')"))
        el = await pg.query_selector('.ex .tw'); await el.scroll_into_view_if_needed(); await pg.wait_for_timeout(300)
        await el.click(); await pg.wait_for_timeout(900)
        await pg.screenshot(path='shots/o4-rule.png')
        print('ERRORS', errs)
        await b.close()
asyncio.run(main())
