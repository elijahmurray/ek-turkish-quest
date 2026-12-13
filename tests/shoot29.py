import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
CHROME = os.environ.get('CHROME') or None  # None = Playwright's bundled Chromium
import asyncio
from playwright.async_api import async_playwright
exec(open('tests/shoot12.py').read().split('async def main')[0])
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':390,'height':844}, device_scale_factor=2); errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.add_init_script(MOCK)
        await pg.goto('file://'+ROOT+'/index_t.html'); await pg.wait_for_timeout(1200)
        await pg.evaluate(E("closeDlg(); setStart('new'); const g=game(); g.intro=1; g.gender='m'; g.career='ent'; g.tips={move:1,grass:1,sparkle:1,talk:1,catch:1,menu:1,pouch:1}; persistGame(); hud()"))
        await pg.wait_for_timeout(1500)
        print('pill hidden', await pg.evaluate(E("$('#gq').hidden")), 'newbie', await pg.evaluate(E("isNewbie()")))
        await pg.evaluate(E("openNpc(NPC.ayse)")); await pg.wait_for_timeout(600)
        print('ayse', await pg.evaluate(E("DLG.kind + ' goal:' + !!$('#dlg .goal') + ' notes:' + !!$('#dlg .qnotes')")))
        await pg.evaluate(E("byeChat()")); await pg.wait_for_timeout(300); await pg.evaluate(E("closeDlg()")); await pg.wait_for_timeout(300)
        for who in ['mehmet','hasan','ali']:
            await pg.evaluate(E(f"closeDlg(); openNpc(NPC.{who})")); await pg.wait_for_timeout(400)
            k = await pg.evaluate(E("DLG.kind"))
            if k == 'enc':
                await pg.click('#dlg .opts button >> nth=0'); await pg.wait_for_timeout(400)
                await pg.click('[data-act=g-encnext]'); await pg.wait_for_timeout(400)
            print(who, k, await pg.evaluate(E("DLG ? DLG.kind + ' ' + (($('#dlg .tcard')||{}).textContent || '') : 'closed'")))
            if who == 'mehmet': await pg.screenshot(path='shots/t-teach.png')
        await pg.evaluate(E("closeDlg(); openNpc(NPC.ayse)")); await pg.wait_for_timeout(600)
        print('ayse notes', await pg.evaluate(E("($('#dlg .qnotes')||{}).textContent")))
        await pg.screenshot(path='shots/t-notes.png')
        await pg.fill('#gIn', 'Merhaba, benim adım Elijah, Miamiden geliyorum'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(1800)
        print('after send', await pg.evaluate(E("DLG.kind + ' rshown:' + !!DLG.rshown + ' rnext:' + !!$('[data-act=g-rnext]')")))
        # force a win for staging
        await pg.evaluate(E("const D=DLG; D.msgs.push({who:'me',tr:'x',score:3}); D.grade='good'; questWin(['Memnun oldum!','Nice to meet you!']); dlgRender()")); await pg.wait_for_timeout(400)
        print('reward stage1', await pg.evaluate(E("DLG.kind + ' rnext:' + !!$('[data-act=g-rnext]') + ' card:' + !!$('#dlg .qdone')")))
        await pg.screenshot(path='shots/t-reward1.png')
        await pg.click('[data-act=g-rnext]'); await pg.wait_for_timeout(400)
        print('reward stage2', await pg.evaluate(E("' card:' + !!$('#dlg .qdone') + ' line:' + !!$('#dlg .nl')")))
        await pg.screenshot(path='shots/t-reward2.png')
        await pg.evaluate(E("closeDlg(); openNpc(CATNPC)")); await pg.wait_for_timeout(400)
        await pg.screenshot(path='shots/t-cat.png')
        await pg.click('[data-act=g-catsay][data-v="Pisi pisi, gel!"]'); await pg.wait_for_timeout(400)
        print('cat', await pg.evaluate(E("JSON.stringify({t: game().catT, day: game().catDay===dkey(), res: !!DLG.res, home: [CATHOME.x, CATHOME.y]})")))
        await pg.evaluate(E("closeDlg(); openNpc(CATNPC)")); await pg.wait_for_timeout(300)
        print('cat again', await pg.evaluate(E("$('#dlg').textContent.includes('asleep')")))
        await pg.evaluate(E("closeDlg(); S.settings.typeReact=1; const g=game(); g.enc={}; openNpc(NPC.kemal)")); await pg.wait_for_timeout(400)
        print('typed enc', await pg.evaluate(E("DLG.kind + ' input:' + !!$('#gRe')")))
        if await pg.query_selector('#gRe'):
            await pg.fill('#gRe', 'Kolay gelsin!'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(1500)
            print('typed res', await pg.evaluate(E("JSON.stringify({pick: DLG.pick, typed: DLG.typed})")))
            await pg.screenshot(path='shots/t-typed.png')
        await pg.evaluate(E("closeDlg(); IDLE = 80; hud()")); await pg.wait_for_timeout(200)
        print('pill after idle', await pg.evaluate(E("$('#gq').hidden + ' ' + $('#gq').textContent")))
        print('ERRORS', errs); await b.close()
asyncio.run(main())
