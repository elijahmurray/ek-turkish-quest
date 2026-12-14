import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import ROOT, CHROME, MOCK, MOCK12, PAGE, E, make_page  # noqa: E402  (shared harness: engine/tests/lib/harness.py)
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
import asyncio
from playwright.async_api import async_playwright
MOCK = MOCK12; make_page()
# the AI judge answers (a wrong typed answer is a real miss; an AI outage now falls back to picks, see shoot41)
MOCK = MOCK.replace("else if (prompt.includes('keyword mnemonic'))", "else if (prompt.includes('Is their reply appropriate')) text = JSON.stringify({ok: false, better: '', note: ''});\n    else if (prompt.includes('keyword mnemonic'))", 1)
assert 'Is their reply appropriate' in MOCK
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        for (w,h,tag,start,xp) in [(1100,820,'d','new',0),(390,844,'m','lots',0)]:
            pg = await b.new_page(viewport={'width':w,'height':h}, device_scale_factor=2 if tag=='m' else 1); errs=[]
            pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
            pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
            await pg.add_init_script(MOCK)
            await pg.goto('file://'+PAGE + ''); await pg.wait_for_timeout(1200)
            await pg.evaluate(E(f"closeDlg(); const g=game(); g.intro=1; g.gender='m'; g.start='{start}'; g.career='ent'; g.tips={{move:1,grass:1,sparkle:1,talk:1,catch:1,menu:1,pouch:1}}; persistGame(); W.noWander=1; hud(); gameAct('g-boss', document.body)"))
            await pg.wait_for_timeout(900)
            print(tag, 'mode', await pg.evaluate(E("DLG.mode + ' ' + DLG.phase")))
            await pg.screenshot(path=f'shots/bt-start-{tag}.png')
            await pg.keyboard.press('Enter'); await pg.wait_for_timeout(500)
            await pg.screenshot(path=f'shots/bt-ask-{tag}.png')
            for i in range(9):
                st = await pg.evaluate(E("DLG && DLG.kind==='boss' ? DLG.phase : (DLG ? DLG.kind : 'none')"))
                if st != 'ask': break
                if i == 1:
                    await pg.keyboard.press('1' if await pg.evaluate(E("DLG.cur.opts[0] !== DLG.cur.right")) else '2'); await pg.wait_for_timeout(300)
                    await pg.screenshot(path=f'shots/bt-miss-{tag}.png'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(600); continue
                idx = await pg.evaluate(E("DLG.mode==='type' ? -1 : DLG.cur.opts.indexOf(DLG.cur.right)+1"))
                if idx < 0:
                    await pg.fill('#gBt', await pg.evaluate(E("DLG.cur.right"))); await pg.keyboard.press('Enter')
                else:
                    await pg.keyboard.press(str(idx))
                await pg.wait_for_timeout(300)
                if i == 0: await pg.screenshot(path=f'shots/bt-hit-{tag}.png')
                await pg.wait_for_timeout(1000)
            await pg.wait_for_timeout(1800)
            print(tag, 'end', await pg.evaluate(E("DLG && DLG.kind")), 'battle hidden', await pg.evaluate(E("$('#battle').hidden")), 'musx', await pg.evaluate(E("MUSX")))
            await pg.screenshot(path=f'shots/bt-end-{tag}.png')
            print(tag, 'ERRORS', errs); await pg.close()
        await b.close()
asyncio.run(main())
