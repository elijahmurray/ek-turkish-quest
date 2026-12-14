import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import ROOT, CHROME, MOCK, MOCK12, PAGE, E, make_page  # noqa: E402  (shared harness: engine/tests/lib/harness.py)
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
import asyncio
from playwright.async_api import async_playwright
MOCK = MOCK12; make_page()
MOCK3 = MOCK.replace("text = JSON.stringify({goal_met: met,", "const eng = /hello|please|bread/i.test(last); text = JSON.stringify({english: eng, score: eng ? 1 : 3, goal_met: met && !eng,")
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':390,'height':844}, device_scale_factor=2); errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.add_init_script(MOCK3)
        await pg.goto('file://'+PAGE + ''); await pg.wait_for_timeout(1200)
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
        # English never costs anything: the NPC helps in character, the ideas open, the chat goes on (bakery: Ayşe's first talk is the onboarding)
        def check(ok, what):
            print('OK  ' if ok else 'BAD ', what)
            if not ok: errs.append('CHECK FAILED: ' + what)
        await pg.evaluate(E("closeDlg(); const g=game(); g.q.q1='done'; g.given.q2=1; persistGame(); openNpc(NPC.mehmet)")); await pg.wait_for_timeout(400)
        for t in ['hello my name is elijah','hello please','hello bread']:
            await pg.fill('#gIn', t); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(1300)
            st = await pg.evaluate(E("({ ended: !!DLG.ended, ideas: !!DLG.ideas, opts: DLG.opts.length, chips: document.querySelectorAll('#dlg [data-act=g-sugg]').length, npc: DLG.msgs.filter(m=>m.who==='npc').pop().tr, meter: !!document.querySelector('#dlg .cmeter, #dlg .patnote') })"))
            print('help', st)
            check(not st['ended'] and st['ideas'] and st['opts'] > 0 and st['chips'] > 0 and '«' in st['npc'] and not st['meter'], f'English “{t}”: NPC helps, ideas open, chat goes on')
        await pg.screenshot(path='shots/v-help.png')
        # the turn cap: a kind wrap-up, not a failure; the quest stays open
        await pg.evaluate(E("for (let i = DLG.msgs.filter(m=>m.who==='me').length; i < TALK_CAP - 1; i++) DLG.msgs.push({ who: 'me', tr: 'şey', score: 2 }, { who: 'npc', tr: 'Evet?', en: 'Yes?' }); dlgRender()"))
        await pg.fill('#gIn', 'hello again'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(1300)
        st = await pg.evaluate(E("({ ended: !!DLG.ended, wrapped: !!DLG.wrapped, npc: DLG.msgs.filter(m=>m.who==='npc').pop().tr, bye: storyTok(vline(NPC.mehmet, 'bye', ['x'])[0]), q2: game().q.q2 || '' })"))
        print('cap', st)
        check(st['ended'] and st['wrapped'] and st['bye'] in st['npc'] and st['q2'] != 'done', 'turn cap: kind wrap-up with the bye line, quest still open')
        await pg.screenshot(path='shots/v-wrap.png')
        await pg.click('[data-act=g-bye]'); await pg.wait_for_timeout(400)
        await pg.screenshot(path='shots/v-wrapcard.png')
        card = await pg.evaluate(E("DLG.kind + ' | ' + $('#dlg').textContent"))
        print('bye', card[:160])
        check(card.startswith('bye') and 'Quest still open' in card and 'patience' not in card.lower() and not await pg.evaluate(E("!!document.querySelector('[data-act=g-trstart]')")), 'goodbye card: friendly, quest open, no out-of-patience')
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
