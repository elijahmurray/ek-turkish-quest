"""The world registry (refactor S2): areas, the link graph, routing, fast travel, doors and edge walks.
- routeTo() over open links: the coast road until you've walked it, the dolmuş after; the ferry after l6; nothing past
  a closed link; the objective follows the route (a person for a ride, an exit tile for a walk);
- the bus and ferry stops open their link or say why not; the people at them offer the ride in their menu;
- walking off the village lane onto the road and back by keys; the Limanlı end "not yet" before q8;
- Nermin's door: the story the first time, then in and out of the room;
- the district picker's way back; fast travel from the bag's map (Yolculuk) once both ends are visited;
- an old save without g.visited is seeded; worldCheck() is clean (no open edge leads nowhere);
- wayposts: the signpost's plate names where the exit goes, says "Henüz değil" and a gate closes the lane until q1.
Screenshots: shots/world-*.png."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import ROOT, CHROME, MOCK, MOCK12, PAGE, E, make_page  # noqa: E402  (shared harness: engine/tests/lib/harness.py)
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
import asyncio
from playwright.async_api import async_playwright
MOCK = MOCK12; make_page()
SETUP = ("closeDlg(); const g=game(); g.intro=1; g.gender='f'; g.name='Deniz'; g.start='some'; g.career='ent'; g.pouch=8; g.xp=1400; "
         "g.seen={pouch:1,tame:1,selim:1,nhouse:1,road1:1,rwalk:1}; g.nhouse=1; g.tips={move:1,grass:1,sparkle:1,talk:1,catch:1,menu:1,pouch:1,restless:1}; "
         "['q1','q2','q2b','q3','q4','q5','q6','q7'].forEach(k=>g.q[k]='done'); g.mornDay=dkey(); g.lastDay=dkey(); persistGame(); W.noWander=1; hud()")


async def main():
    fails = []
    def check(ok, what):
        print(('ok  ' if ok else 'FAIL'), what)
        if not ok: fails.append(what)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2); errs = []
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.add_init_script(MOCK)
        await pg.goto('file://' + PAGE + ''); await pg.wait_for_timeout(1200)
        ev = lambda s: pg.evaluate(E(s))
        async def press(key, n=1):
            for _ in range(n):
                await pg.keyboard.down(key); await pg.wait_for_timeout(40); await pg.keyboard.up(key); await pg.wait_for_timeout(190)
        async def clear(limit=8):
            for _ in range(limit):
                k = await ev("DLG ? DLG.kind : ''")
                if k == 'cut': await pg.click('[data-act=g-cut]'); await pg.wait_for_timeout(250)
                elif k in ('arrive', 'note', 'blocked', 'morning'): await ev("closeDlg()"); await pg.wait_for_timeout(400)
                else: break
        async def place(x, y, face='right', m=None):
            go = f"useMap('{m}'); game().map='{m}'; W.st=paintStatic(); " if m else ''
            await ev(f"closeDlg(); {go}const p=W.pl; Object.assign(p,{{x:{x},y:{y},px:{x}*16,py:{y}*16,path:[],face:'{face}'}}); game().pos={{x:{x},y:{y}}}")
            await pg.wait_for_timeout(250)
        where = lambda: ev("CURMAP + ' ' + W.pl.x + ',' + W.pl.y")
        hops = lambda a, z: ev(f"(r => r ? r.map(h => h.link.id).join('>') : null)(routeTo('{a}', '{z}'))")

        # ---- the registry
        check(await ev("JSON.stringify(Object.keys(MAPS))") == '["village","liman","kadikoy","nhouse","road"]', 'five areas, in the old order')
        check(len(await ev("worldCheck()")) == 0, f'worldCheck clean: {await ev("worldCheck()")}')
        check(await ev("LINKS.map(l => l.id).join()") == 'dolmus,ferry,nhouse-door,road-w,road-e', 'one link graph')
        check(await ev("MAPS.village.bus && MAPS.liman.bus && !MAPS.kadikoy.bus && objAt(17, 2) === 'bus' && SOLID[3][18] && !SOLID[5][18]"), 'the bus stop is data (stops), solid and looked at')

        # ---- before meeting Ayşe: the lane's end is closed, the dolmuş too
        await ev("closeDlg(); const g=game(); g.intro=1; g.gender='f'; g.start='some'; persistGame(); W.noWander=1")
        await place(34, 7)
        await press('ArrowRight', 1); await pg.wait_for_timeout(300)
        check((await ev("DLG && DLG.kind")) == 'note' and (await where()) == 'village 34,7', 'the road waits until you’ve met Ayşe (a note, one step back)')
        await ev("closeDlg()"); await place(32, 7); await pg.wait_for_timeout(300)
        wp = await ev("[...document.querySelectorAll('#wps .wp')].filter(e => e.style.visibility !== 'hidden').map(e => e.textContent).join(' | ')")
        check('Sahil yolu → Limanlı' in wp and 'Ayşe Teyze seni bekliyor' in wp, f'the waypost names the road and says not yet: {wp}')
        check(await ev("objAt(34, 8)") == 'post:road-w:village' and 'Limanlı' in await ev("LOOK[objAt(34, 8)][0]"), 'tapping the signpost reads it')
        check(await ev("drawSpots(W.fx, 0, 0) && linkWhy(linkById('road-w'), 'village') === 'tooEarly'"), 'a gate stands across the closed lane')
        await pg.screenshot(path='shots/world-gate-village.png')
        await ev("closeDlg(); openThing('bus')"); await pg.wait_for_timeout(200)
        check(await ev("DLG && DLG.kind === 'blocked' && DLG.what === 'bus' && DLG.n.id === 'erol'"), 'the bus: no ticket yet')
        await ev(SETUP); await pg.wait_for_timeout(300)

        # ---- routes before q8: the road is a stroll, Limanlı is not yet
        check(await hops('village', 'road') == 'road-w', f'village → road on foot: {await hops("village", "road")}')
        await place(32, 7); await pg.wait_for_timeout(300)
        wp = await ev("[...document.querySelectorAll('#wps .wp')].map(e => e.textContent).join(' | ')")
        check('Henüz' not in wp and 'the coast road to Limanlı' in wp, f'after Ayşe the waypost is open: {wp}')
        check(await hops('village', 'liman') is None, 'no way to Limanlı before q8')
        check(await hops('road', 'village') == 'road-w', 'road → village')
        await place(46, 7, 'right', 'road')
        await press('ArrowRight', 2); await pg.wait_for_timeout(300)
        check((await ev("DLG && DLG.kind")) == 'note' and (await ev("CURMAP")) == 'road', 'the Limanlı end says not yet before q8')
        await place(17, 7, 'down', 'village')

        # ---- q8 done, not walked: the route and the objective take the road
        await ev("const g=game(); g.q.q8='done'; delete g.walked; delete g.walkOld; delete g.arrived2; delete g.arrived; persistGame()")
        check(await hops('village', 'liman') == 'road-w>road-e', f'village → Limanlı walks the road: {await hops("village", "liman")}')
        check(await hops('village', 'kadikoy') is None, 'no ferry before l6')
        o = await ev("JSON.stringify(objective())")
        check('"exit":[35,7]' in o and '"walk":1' in o and '"npc":null' in o, f'the objective walks to the lane’s end: {o[:140]}')
        await ev("closeDlg(); openThing('bus')"); await pg.wait_for_timeout(200)
        check(await ev("DLG && DLG.kind === 'blocked' && DLG.what === 'walk'"), 'Erol: the dolmuş is full, walk')
        await ev("closeDlg(); DLG = { kind: 'menu', n: NPC.erol }; dlgRender()")
        check(not await ev("!!$('#dlg [data-act=g-travel]')"), 'no ride in Erol’s menu yet')
        # the pill walks you to the exit
        await place(30, 7)
        await ev("closeDlg(); gameAct('g-quest', document.body)"); await pg.wait_for_timeout(1200)
        check((await where()).startswith('road '), f'the objective pill walks you off the lane onto the road: {await where()}')
        await clear()
        await pg.screenshot(path='shots/world-road-arrive.png')
        o = await ev("objective().text")
        check('Limanlı' in o and 'yürü' in o, f'on the road the objective says walk on to Limanlı: {o}')
        check(await ev("JSON.stringify(objective().exit)") == '[47,7]', 'its exit is the road’s east end')
        # walk back west by keys, then east again
        await place(1, 7, 'left', 'road')
        await press('ArrowLeft', 1); await pg.wait_for_timeout(700)
        check((await where()) == 'village 34,7', f'back into the village by keys: {await where()}')
        await press('ArrowRight', 1); await pg.wait_for_timeout(700)
        check((await where()) == 'road 1,7', f'and out again: {await where()}')
        await clear()
        # the east end into Limanlı: the arrival card, walked → the dolmuş opens
        await place(46, 8, 'right', 'road')
        await press('ArrowRight', 1); await pg.wait_for_timeout(800)
        check((await where()).startswith('liman 1,7') and (await ev("DLG && DLG.kind")) == 'arrive', f'walked into Limanlı, chapter card: {await where()}')
        await clear(); await pg.wait_for_timeout(500); await clear()
        check(await ev("dolmusOk() && game().walked === 1 && game().visited.road && game().visited.liman"), 'walked, visited road and Limanlı')
        check(await hops('village', 'liman') == 'dolmus', 'village → Limanlı is the dolmuş now')
        await ev("closeDlg(); DLG = { kind: 'menu', n: NPC.erol2 }; dlgRender()")
        check(await ev("!!$('#dlg [data-act=g-travel][data-v=village]')"), 'Erol in Limanlı offers the ride back')
        await ev("closeDlg()")

        # ---- the objective from Limanlı back to the village rides with Erol (a village quest left open, Limanlı's done)
        await ev("const g=game(); delete g.q.q7; ['l1','l2','l3','l4','l5','l6'].forEach(k => g.q[k]='done'); persistGame()")
        o = await ev("JSON.stringify((o => ({ npc: o.npc, to: o.to, travel: o.travel }))(objective()))")
        check(o == '{"npc":"erol2","to":"village","travel":1}', f'Limanlı → village: Erol: {o}')
        await ev("closeDlg(); openNpc(NPC.erol2)"); await pg.wait_for_timeout(300)
        check(await ev("DLG && DLG.kind === 'ride' && DLG.to === 'village' && /Köye/.test($('#dlg').textContent)"), 'talking to Erol opens the ride')
        await pg.click('#dlg [data-act=g-travel][data-v=village]'); await pg.wait_for_timeout(700); await clear()
        check((await ev("CURMAP")) == 'village', 'rode back to the village')
        await ev("const g=game(); g.q.q7='done'; ['l1','l2','l3','l4','l5','l6'].forEach(k => delete g.q[k]); persistGame()")

        # ---- the ferry: blocked before l6, the picker after, the way back from Kadıköy
        await place(17, 20, 'down', 'liman')
        await ev("closeDlg(); openThing('ferry')"); await pg.wait_for_timeout(200)
        check(await ev("DLG && DLG.kind === 'blocked' && DLG.what === 'ferry' && DLG.n.id === 'necati'"), 'the ferry is full before l6')
        await ev("closeDlg(); ['l1','l2','l3','l4','l5','l6'].forEach(k => game().q[k]='done'); persistGame(); openThing('ferry')"); await pg.wait_for_timeout(200)
        check(await ev("DLG && DLG.kind === 'imap'") and not await ev("/Back to/.test($('#dlg').textContent)"), 'the pier opens the district picker (no way back from Limanlı itself)')
        check(await hops('village', 'kadikoy') == 'dolmus>ferry', f'village → Kadıköy: {await hops("village", "kadikoy")}')
        await pg.click('#dlg [data-act=g-travel][data-v=kadikoy]'); await pg.wait_for_timeout(700); await clear()
        check((await ev("CURMAP")) == 'kadikoy' and await ev("!!game().visited.kadikoy"), 'took the ferry to Kadıköy')
        await ev("closeDlg(); openThing('ferry')"); await pg.wait_for_timeout(200)
        check(await ev("/Back to Limanlı/.test($('#dlg').textContent)"), 'the picker in Kadıköy has the way back to Limanlı')
        await pg.screenshot(path='shots/world-picker.png')
        o = await ev("routeHint('kadikoy', 'village')")
        check(o and o['npc'] == 'kenan' and 'Kenan' in o['text'], f'Kadıköy → village starts with Kenan: {o}')

        # ---- fast travel from the bag's map
        await ev("closeDlg(); bagOpen('map')"); await pg.wait_for_timeout(300)
        row = await ev("!!$('#dlg [data-act=g-fast]')")
        check(row, 'the map pocket has Yolculuk · Travel')
        await pg.screenshot(path='shots/world-bag-map.png')
        if row:
            await pg.click('#dlg [data-act=g-fast]'); await pg.wait_for_timeout(300)
            names = await ev("[...document.querySelectorAll('#dlg [data-act=g-fast][data-v]')].map(b => b.dataset.v).join()")
            check(names == 'village,liman,road', f'fast travel from Kadıköy: {names}')
            await pg.screenshot(path='shots/world-fast.png')
            await pg.click('#dlg [data-act=g-fast][data-v=village]'); await pg.wait_for_timeout(800); await clear()
            check((await ev("CURMAP")) == 'village', 'fast travel took you to the village')
        # a place you haven't been is not offered; a closed link isn't either
        await ev("delete game().visited.kadikoy; persistGame()")
        check('kadikoy' not in await ev("fastTargets().map(t => t.a).join()"), 'not to a place you haven’t been')
        await ev("const g=game(); g.visited.kadikoy=1; delete g.q.l6; persistGame()")
        check('kadikoy' not in await ev("fastTargets().map(t => t.a).join()"), 'not over a closed link (the ferry before l6)')
        await ev("game().q.l6='done'; persistGame()")

        # ---- Nermin's door: the story the first time, then in and out
        await ev("const g=game(); delete g.nhouse; delete g.seen.nhouse; persistGame()")
        await place(27, 8, 'up', 'village')
        await press('ArrowUp', 2); await pg.wait_for_timeout(600)
        check(await ev("!!game().nhouse") and (await ev("CURMAP")) in ('village', 'nhouse'), 'the doorstep the first time: the old house story')
        await clear(); await pg.wait_for_timeout(300)
        await place(27, 6, 'up', 'village')
        await press('ArrowUp', 1); await pg.wait_for_timeout(700)
        check((await where()) == 'nhouse 5,7', f'walked into Nermin’s house: {await where()}')
        await pg.screenshot(path='shots/world-nhouse.png')
        check(await ev("objective().text.length > 0 && areaTop() === 'village'"), 'the room counts as the village')
        await press('ArrowDown', 1); await pg.wait_for_timeout(700)
        check((await where()) == 'village 27,6', f'and out again: {await where()}')

        # ---- an old save with no g.visited: seeded from what it has done
        await ev("const g=game(); delete g.visited; g.walked=1; g.arrived2=1; g.q.k1='done'; persistGame()")
        v = await ev("Object.keys(visitedAreas()).sort().join()")
        check(v == 'kadikoy,liman,road,village', f'visited seeded from an old save: {v}')
        await pg.close()

        # ---- the fast travel card and the picker on a desktop width
        dp = await b.new_page(viewport={'width': 1280, 'height': 800})
        dp.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        await dp.add_init_script(MOCK); await dp.goto('file://' + PAGE + ''); await dp.wait_for_timeout(1200)
        await dp.evaluate(E(SETUP + "; closeDlg(); DLG = { kind: 'fast', demo: ['liman', 'kadikoy'] }; dlgRender()")); await dp.wait_for_timeout(300)
        await dp.screenshot(path='shots/world-fast-d.png')
        await dp.close()
        print('FAILS', fails)
        print('ERRORS', errs + fails)
        await b.close()
asyncio.run(main())
