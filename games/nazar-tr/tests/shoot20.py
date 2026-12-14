import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import ROOT, CHROME, MOCK, MOCK12, PAGE, E, make_page  # noqa: E402  (shared harness: engine/tests/lib/harness.py)
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':390,'height':844}, device_scale_factor=2); errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        calls=[]
        async def handle(route):
            body = route.request.post_data_json; calls.append(route.request.headers.get('x-api-key'))
            txt = json.dumps({"goal_met": False, "reply": {"tr":"Hoş geldin! Nasılsın?","en":"Welcome! How are you?"}, "fix": None, "options": [{"tr":"İyiyim","en":"I'm fine"}], "mood":1, "remember":"", "outcome":"", "grade":"", "praise":"Nice!"})
            await route.fulfill(status=200, content_type='application/json', body=json.dumps({"content":[{"type":"text","text":txt}]}))
        await pg.route('https://api.anthropic.com/v1/messages', handle)
        await pg.goto('file://'+ROOT+'/dist/index.html'); await pg.wait_for_timeout(1000)
        await pg.screenshot(path='shots/u1-standalone.png')
        await pg.click('[data-act=g-ipage]'); await pg.click('[data-act=g-intro]'); await pg.wait_for_timeout(600)
        await pg.click('[data-act=g-start][data-v=lots]'); await pg.wait_for_timeout(300); await pg.click('[data-act=g-close]'); await pg.wait_for_timeout(700)
        await pg.click('[data-act=g-career][data-v=ent]'); await pg.wait_for_timeout(500)
        # settings via menu
        await pg.click('[data-act=g-pmenu]'); await pg.wait_for_timeout(200); await pg.click('[data-act=g-bag-pk][data-v=settings]'); await pg.wait_for_timeout(200); await pg.click('[data-act=g-bag-chip][data-v=save]'); await pg.wait_for_timeout(200); await pg.click('[data-act=g-sv-aikey]'); await pg.wait_for_timeout(500)
        await pg.screenshot(path='shots/u2-settings.png')
        await pg.fill('#ekKey', 'sk-ant-test'); await pg.click('[data-sa=save]'); await pg.wait_for_timeout(1500)
        await pg.click('.toworld') if await pg.query_selector('.toworld:visible') else None
        await pg.goto('file://'+ROOT+'/dist/index.html#world'); await pg.wait_for_timeout(1200)
        n = await pg.evaluate("1")
        # talk to Ayse via quest pill
        await pg.click('#gq'); await pg.wait_for_timeout(6000)
        if await pg.query_selector('#gIn'):
            await pg.fill('#gIn', 'merhaba ben Elijah'); await pg.click('[data-act=g-send]'); await pg.wait_for_timeout(1500)
        await pg.screenshot(path='shots/u3-ai.png')
        print('api calls', calls)
        print('ERRORS', errs)
        await b.close()
asyncio.run(main())
