import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import ROOT, CHROME, MOCK, MOCK12, PAGE, E, make_page  # noqa: E402  (shared harness: engine/tests/lib/harness.py)
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':390,'height':844}, device_scale_factor=2)
        errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.add_init_script(MOCK)
        await pg.goto('file://'+ROOT+'/index.html#today'); await pg.wait_for_timeout(1000)
        await pg.screenshot(path='shots/v2-1-today.png')
        await pg.click('[data-act=step-warm]'); await pg.wait_for_timeout(300)
        modes=set(); shot=set()
        for i in range(24):
            html = await pg.inner_html('#main')
            if 'Round done' in html: break
            lead = await pg.eval_on_selector('.wrap p.lead', 'e=>e.textContent')
            key = lead.split(' ')[0]
            if key not in shot:
                await pg.screenshot(path=f'shots/v2-m-{key}.png'); shot.add(key)
            if await pg.query_selector('[data-act=pick]:not([disabled])'):
                await pg.click('[data-act=pick] >> nth=0')
            elif await pg.query_selector('[data-act=place]'):
                while await pg.query_selector('[data-act=place]'):
                    await pg.click('[data-act=place] >> nth=0')
            elif await pg.query_selector('[data-act=reveal]'):
                await pg.click('[data-act=reveal]'); await pg.wait_for_timeout(100)
                if 'say-rev' not in shot: await pg.screenshot(path='shots/v2-say-reveal.png'); shot.add('say-rev')
                await pg.click('[data-act=sg][data-g=good]')
            await pg.wait_for_timeout(250)
            if 'fb-'+key not in shot and await pg.query_selector('.fb'):
                await pg.screenshot(path=f'shots/v2-fb-{key}.png'); shot.add('fb-'+key)
            if await pg.query_selector('#cont'):
                await pg.click('#cont')
            await pg.wait_for_timeout(150)
        await pg.screenshot(path='shots/v2-2-summary.png')
        await pg.click('[data-act=home]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/v2-3-today-after.png')
        await pg.click('[data-tab=talk]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/v2-4-talk.png')
        await pg.click('[data-act=scene][data-id=cafe]'); await pg.wait_for_timeout(500)
        await pg.click('[data-act=sugg] >> nth=0'); await pg.wait_for_timeout(200)
        await pg.click('[data-act=conv-send]'); await pg.wait_for_timeout(500)
        await pg.screenshot(path='shots/v2-5-conv.png')
        await pg.click('[data-act=word] >> nth=0'); await pg.wait_for_timeout(200)
        await pg.click('[data-act=mnemonic]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/v2-6-word.png')
        await pg.click('.sh [data-act=save-word]'); await pg.click('.sh button.line[data-act=peek-close]')
        await pg.click('[data-act=conv-end]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/v2-7-convsum.png')
        await pg.click('[data-act=conv-drill]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/v2-8-convdrill.png')
        await pg.click('[data-act=end]'); await pg.wait_for_timeout(200)
        await pg.goto('file://'+ROOT+'/index.html?x=1#drill'); await pg.wait_for_timeout(800)
        await pg.screenshot(path='shots/v2-9-drill.png')
        await pg.click('[data-act=hands]'); await pg.wait_for_timeout(400)
        await pg.screenshot(path='shots/v2-10-hands.png')
        await pg.click('[data-act=hands-stop]'); await pg.wait_for_timeout(200)
        await pg.goto('file://'+ROOT+'/index.html?x=2#me'); await pg.wait_for_timeout(800)
        await pg.screenshot(path='shots/v2-11-me.png')
        await pg.goto('file://'+ROOT+'/index.html?x=3#rules'); await pg.wait_for_timeout(600)
        await pg.click('[data-act=rule][data-id=glue]'); await pg.wait_for_timeout(200)
        await pg.screenshot(path='shots/v2-12-glue.png')
        await pg.emulate_media(color_scheme='dark')
        await pg.goto('file://'+ROOT+'/index.html?x=4#today'); await pg.wait_for_timeout(800)
        await pg.screenshot(path='shots/v2-13-today-dark.png')
        print('modes shot', sorted(shot)); print('ERRORS', errs)
        await b.close()
asyncio.run(main())
