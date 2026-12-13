import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
CHROME = os.environ.get('CHROME') or None  # None = Playwright's bundled Chromium
import asyncio, json
from playwright.async_api import async_playwright
MOCK = open('tests/shoot3.py').read().split('MOCK = r"""')[1].split('"""')[0]
MOCK = MOCK.replace("if (prompt.includes('role-playing'))", """if (prompt.includes('tapped the word')) { await new Promise(r=>setTimeout(r,400)); text = JSON.stringify({en:'in our houses', root:'ev', root_en:'house', parts:[{m:'ev',g:'house'},{m:'ler',g:'plural'},{m:'imiz',g:'our'},{m:'de',g:'in'}], note:''}); }
    else if (prompt.includes('role-playing'))""")
h=open('index.html').read(); i=h.rindex('initCloud();'); open('index_t.html','w').write(h[:i]+'window.__ek=s=>eval(s);'+h[i:])
def E(s): return "__ek(%s)" % json.dumps(s)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':390,'height':844}, device_scale_factor=2); errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.add_init_script(MOCK)
        await pg.goto('file://'+ROOT+'/index_t.html'); await pg.wait_for_timeout(900)
        await pg.evaluate(E("closeDlg(); const g=game(); g.intro=1; g.gender='m'; g.start='lots'; g.career='ent'; persistGame(); openNpc(NPC.ayse)"))
        await pg.wait_for_timeout(500)
        n = await pg.evaluate("document.querySelectorAll('.tw').length"); print('tw count', n)
        await pg.click('.nl .tw >> nth=1'); await pg.wait_for_timeout(100)
        await pg.screenshot(path='shots/o1-guess.png')
        await pg.wait_for_timeout(600)
        await pg.screenshot(path='shots/o2-gloss.png')
        await pg.click('[data-act=gloss-save]'); await pg.wait_for_timeout(200)
        await pg.mouse.click(200, 300); await pg.wait_for_timeout(200)
        print('hidden after outside', await pg.evaluate("document.querySelector('#gloss').hidden"), 'dlg still', await pg.evaluate(E("!!DLG")))
        await pg.goto('file://'+ROOT+'/index_t.html#rules'); await pg.wait_for_timeout(600)
        await pg.click('[data-act=rule] >> nth=1') if await pg.query_selector('[data-act=rule]') else None
        await pg.wait_for_timeout(500)
        html = await pg.evaluate("(document.querySelector('.ex .tr')||{}).innerHTML")
        print('rule ex html', html)
        if await pg.query_selector('.ex .tw'):
            await pg.click('.ex .tw >> nth=0'); await pg.wait_for_timeout(900)
            await pg.screenshot(path='shots/o3-rule.png')
        print('ERRORS', errs)
        await b.close()
asyncio.run(main())
