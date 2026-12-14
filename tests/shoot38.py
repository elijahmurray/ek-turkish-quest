import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
CHROME = os.environ.get('CHROME') or None  # None = Playwright's bundled Chromium
import asyncio
from playwright.async_api import async_playwright
exec(open('tests/shoot12.py').read().split('async def main')[0])
MOCK3 = MOCK.replace("text = JSON.stringify({goal_met: met,", "const eng = /hello|please|bread/i.test(last); text = JSON.stringify({english: eng, score: eng ? 1 : 3, goal_met: met && !eng,")
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':390,'height':844}, device_scale_factor=2); errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.add_init_script(MOCK3)
        await pg.goto('file://'+ROOT+'/index_t.html'); await pg.wait_for_timeout(1200)
        await pg.evaluate(E("closeDlg(); const g=game(); g.intro=1; g.gender='m'; g.start='some'; g.career='ent'; g.tips={move:1,grass:1,sparkle:1,talk:1,catch:1,menu:1,pouch:1}; persistGame(); W.noWander=1; hud()"))
        await pg.wait_for_timeout(500)
        print('objective', await pg.evaluate(E("objective().q.id")), 'markers', await pg.evaluate(E("NPCS.filter(n=>npcMarker(n.id)==='!').map(n=>n.id).join(',')")))
        # collect pieces from villagers for q1
        for who in ['mehmet','hasan','ali','kemal']:
            await pg.evaluate(E(f"closeDlg(); game().enc.{who}=dkey(); openNpc(NPC.{who})")); await pg.wait_for_timeout(300)
            t = await pg.evaluate(E("($('#dlg .teach .tcard b')||{}).textContent || '-'")); print(who, 'teaches', t)
        await pg.evaluate(E("closeDlg(); openNpc(NPC.ayse)")); await pg.wait_for_timeout(400)
        print('ayse notes', await pg.evaluate(E("($('#dlg .qnotes')||{}).textContent")))
        await pg.screenshot(path='shots/v-ayse.png')
        # english costs hearts (not in Ayşe's first talk, which is the onboarding and never runs out: use the bakery)
        await pg.evaluate(E("closeDlg(); const g=game(); g.q.q1='done'; g.given.q2=1; persistGame(); openNpc(NPC.mehmet)")); await pg.wait_for_timeout(400)
        for t in ['hello my name is elijah','hello please','hello bread']:
            await pg.fill('#gIn', t); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(1300)
            print('pat', await pg.evaluate(E("DLG.pat + ' ended ' + !!DLG.ended + ' out ' + !!DLG.out")))
        await pg.screenshot(path='shots/v-out.png')
        await pg.click('[data-act=g-bye]'); await pg.wait_for_timeout(400)
        await pg.screenshot(path='shots/v-outcard.png')
        print('bye', await pg.evaluate(E("DLG.kind + ' ' + $('#dlg .qd-t').textContent")))
        await pg.click('[data-act=g-trstart]'); await pg.wait_for_timeout(400)
        print('focused practice', await pg.evaluate(E("DLG.kind + ' ' + DLG.ids.slice(0,4).map(id=>unitOf(id).tr).join(' | ')")))
        # run the chain quickly with correct local answers
        chain = [('ayse','q1'),('ayse','give'),('mehmet','q2'),('hasan','q3'),('ali','q4')]
        for who,qid in chain:
            await pg.evaluate(E(f"closeDlg(); game().enc.{who}=dkey(); openNpc(NPC.{who})")); await pg.wait_for_timeout(300)
            k = await pg.evaluate(E("DLG.kind"))
            if k == 'give': await pg.click('[data-act=g-accept]'); await pg.wait_for_timeout(300); k = await pg.evaluate(E("DLG ? DLG.kind : 'none'"))
            if k == 'quest':
                right = await pg.evaluate(E("DLG.q.opts.find(o=>o[2])[0]"))
                await pg.fill('#gIn', right); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(900)
            print(qid, k, '->', await pg.evaluate(E(f"(game().q['{qid}']||'-') + ' ' + (DLG && DLG.kind)")))
        print('objective now', await pg.evaluate(E("objective().q && objective().q.id + ' ' + objective().text")))
        print('ERRORS', errs); await b.close()
asyncio.run(main())
