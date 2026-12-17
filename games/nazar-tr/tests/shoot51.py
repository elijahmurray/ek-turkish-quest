"""The sandbox layer, part 1 (refactor S5a + S5b): activities, area resources, respawn, review re-encounters, save versions.
- the activity registry: the engine's loops and the pack's cat are registered, activityCheck() is clean, and the S1 hook
  points dispatch to them (the trainer's menu and practice menu, the ★ marker from Limanlı's resources.daily, the morning
  card's restless row, the tall grass through the `tile` hook, the cat through `poke`);
- the area resource tables build SPOTS / GRASS / GPOOL / ORBS (every map's spots are where the golden snapshot has them);
- respawn OFF (the default): a caught spot stays empty, the grass brings only new everyday words once its own are caught, g.area stays unset;
- respawn ON: a spot caught on an earlier day rolls a word you haven't caught first, then a review encounter (src 'review')
  of a word you have; searching it opens the wild card, calming it spends the spot for the day; a new day rolls again;
  the grass brings back a caught word as a review; review picks lean toward restless words;
- the Oyun settings row toggles S.settings.respawn;
- save versions: an old save (no g.v) loads with g.v = 1, g.seed and g.visited.
Screenshots: shots/s5-*.png."""
import os, sys, asyncio, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import E, make_page, open_page, ROOT  # shared harness: engine/tests/lib/harness.py
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
SETUP = ("closeDlg(); const g=game(); g.intro=1; g.gender='f'; g.name='Deniz'; g.start='some'; g.career='ent'; g.pouch=8; g.xp=2400; "
         "g.seen={pouch:1,tame:1,selim:1,nhouse:1,road1:1,rwalk:1,necati:1,k_sofra:1}; g.nhouse=1; g.tips={move:1,grass:1,sparkle:1,talk:1,catch:1,menu:1,pouch:1,restless:1,energy:1}; "
         "['q1','q2','q2b','q3','q4','q5','q6','q7','q8','l1'].forEach(k=>g.q[k]='done'); g.walked=1; g.mornDay=dkey(); g.lastDay=dkey(); persistGame(); W.noWander=1; hud(); ''")
# catch every ordinary word of an area "two days ago" (calm, not restless)
CATCH_OLD = """(m => { const g = game(), t = Date.now() - 2 * 864e5; g.words = g.words || {};
  const ws = [...new Set([...SPOTS.filter(s => s.m === m && s.k !== 'glow').map(s => s.w), ...(GPOOL[m] || [])])].filter(w => WDX[w]);
  for (const w of ws) { g.words[w] = { t, src: 'spot' }; const id = 'z:' + w; addCustom(id, 'word', { kind: 'sent', tr: w, en: WDX[w].en }); const c = S.cards[id]; Object.assign(c, { reps: 3, ivl: 10, due: Date.now() + 5 * 864e5 }); }
  g.fled = {}; persistGame(); return ws.length; })"""


async def main():
    make_page(); fails = []
    def check(ok, what):
        print(('ok  ' if ok else 'FAIL'), what)
        if not ok: fails.append(what)
    async with open_page() as (pg, errs):
        ev = lambda s: pg.evaluate(E(s))
        await ev(SETUP)

        # ---- the registry
        ids = await ev("ACTIVITIES.map(a => a.id).join()")
        for a in ['harvest', 'pouch', 'train', 'trials', 'listen', 'rest', 'chat', 'daily', 'reactions', 'cat']:
            check(a in ids.split(','), f'activity {a} registered ({ids})')
        check(await ev("activityCheck().length") == 0, 'activityCheck is clean: ' + str(await ev("activityCheck()")))
        check(await ev("JSON.stringify(Object.keys(MAPS.village.resources).sort())") == '["glows","grass","orbs","spots","tables"]', 'village resources: spots, glows, orbs, grass, tables')
        check(await ev("SPOTS.filter(s => s.m === 'road').map(s => s.w).join()") == 'kaya,koy,çeşme,sıla', 'road spots come from its area file')
        check(await ev("GRASS.kadikoy.length === 3 && GPOOL.kadikoy.slice(0, 4).join() === 'kaşık,tatlı,demet,lokum' && GPOOL.kadikoy.includes('künefe')"), 'Kadıköy grass and pool from its area file (with the culture words, games/nazar-tr/words/culture.js)')
        check(await ev("ORBS.filter(o => o.m === 'liman').length") == 10, 'Limanlı orbs from its area file')
        check(await ev("dailyRes('liman').pool === DAILY && dailyRes('village') === null"), "Limanlı's daily pool is its resources.daily")

        # ---- dispatch through the hook points
        menu = await ev("closeDlg(); game().en = 1; game().rest = {}; DLG = { kind: 'menu', n: NPC.nuri }; dlgRender(); const h = $('#dlg').innerHTML; DLG.sub = 'practice'; dlgRender(); const h2 = $('#dlg').innerHTML; closeDlg(); game().en = EMAX; JSON.stringify([h.indexOf('g-sub'), h.indexOf('g-rest'), h2.indexOf('g-tame'), h2.indexOf('g-trials'), h2.indexOf('g-hands')])")
        a = json.loads(menu)
        check(all(x >= 0 for x in a) and a[0] < a[1] and a[2] < a[3] < a[4], f'trainer menu (train, rest) and practice (train, trials, listen) from activities {a}')
        await ev("travel('liman'); closeDlg()"); await pg.wait_for_timeout(300)
        # The main hand-off wins when a daily pick is also the objective.
        check(await ev("objective().npc === 'zeynep' && npcMarker('zeynep') === '!'"), 'Zeynep points to the story first')
        await ev("QUESTS.filter(q=>q.map==='liman').forEach(q=>game().q[q.id]='done'); hud()")
        star = await ev("const p = dailyPicks(); JSON.stringify(p.map(d => [d.npc, npcMarker(d.npc)]))")
        check(all(m == '★' for _, m in json.loads(star)) and len(json.loads(star)) == 2, f'★ on today\'s two requests in Limanlı {star}')
        check(await ev("requestsToday().list.length") == 2, 'requestsToday in Limanlı')
        await ev("travel('village'); closeDlg()"); await pg.wait_for_timeout(300)
        check(await ev("requestsToday()") is None, 'no requests in the village')
        rows = await ev("const id = 'z:ev'; catchWord('ev', 'spot'); Object.assign(S.cards[id], { reps: 2, ivl: 1, due: Date.now() - 1000 }); JSON.stringify(morningRows().map(r => r[0]))")
        check(json.loads(rows)[0] == 'words', f'morning card: the pouch activity\'s restless row first {rows}')
        check(await ev("const g = game(), c = g.cat; g.cat = 1; W.cat = { x: W.pl.x + 1, y: W.pl.y, px: 0, py: 0, dir: 'left', anim: 0, trail: [] }; const r = !!hooks.first('poke', W.pl.x + 1, W.pl.y, 'tap'); const k = DLG && DLG.kind; closeDlg(); g.cat = c; W.cat = null; r && k === 'cat'"), 'the cat answers a tap through the activity (poke → onInteract)')

        # ---- respawn OFF (default)
        n = await ev(CATCH_OLD + "('village')")
        check(n >= 8, f'caught the village words ({n})')
        check(await ev("!S.settings.respawn"), 'respawn is off by default')
        check(await ev("SPOTS.filter(s => s.m === 'village' && s.k !== 'glow').every(s => !spotLive(s))"), 'respawn off: caught spots stay empty')
        await ev("closeDlg(); useMap('village'); Object.assign(W.pl, { x: 6, y: 9, path: [] }); W.grassCD = 0; window.__R = Math.random; Math.random = () => 0.01")
        r = await ev("const r = onTile(6, 9); const k = DLG && [DLG.kind, DLG.src, !!DLG.w.gen, caught(DLG.w.tr)]; closeDlg(); JSON.stringify([r, k])")
        check(json.loads(r) == [True, ['wild', 'grass', True, False]], f'respawn off: once its words are caught, the grass brings only new everyday words (activities/freq.js), never an old one {r}')
        check(await ev("game().area === undefined"), 'respawn off: g.area is never written')

        # ---- respawn ON
        await ev("S.settings.respawn = 1; persistSettings()")
        live = await ev("JSON.stringify(SPOTS.filter(s => s.m === 'village' && s.k !== 'glow').map(s => spotNow(s)))")
        L = json.loads(live)
        check(all(x and x['src'] == 'review' for x in L), f'respawn on, nothing new left: every caught spot holds a review encounter {L[:3]}')
        check(len(set(x['w'] for x in L if x)) == len(L), 'each review word once a day')
        check(await ev("Object.keys(game().area.village.spot).length") == len(L), 'rolls saved in g.area.village.spot')
        # a new word in the area's table is rolled first
        await ev("delete game().words.bayrak; Object.values(game().area.village.spot).forEach(e => { e.d = 'old'; }); game().area.village.rv = null")
        got = await ev("JSON.stringify(SPOTS.filter(s => s.m === 'village' && s.k !== 'glow').map(s => spotNow(s)).filter(x => x && x.src === 'spot'))")
        check(json.loads(got) == [{'w': 'bayrak', 'src': 'spot'}], f'a new day: an uncaught word (bayrak) is rolled first, once {got}')
        # searching a review spot
        sp = await ev("const s = SPOTS.find(s => s.m === 'village' && s.k !== 'glow' && (spotNow(s) || {}).src === 'review'); window.__S = s; s.x + ',' + s.y")
        await ev("closeDlg(); searchSpot(__S)"); await pg.wait_for_timeout(300)
        d = json.loads(await ev("JSON.stringify([DLG.kind, DLG.src, DLG.phase, DLG.w.tr])"))
        check(d[:3] == ['wild', 'review', 'ask'], f'searching it opens a review encounter {d}')
        await pg.screenshot(path='shots/s5-review-spot.png')
        await ev(f"$('#gWi').value = '{d[3]}'; wildType('{d[3]}')"); await pg.wait_for_timeout(300)
        check(await ev("DLG.phase") == 'known', 'typing it calms it (phase known)')
        check(await ev("spotNow(__S) === null"), 'the spot is spent for the day after a review')
        await ev("closeDlg(); const e = game().area.village.spot[__S.x + ',' + __S.y]; e.d = 'old'")
        check(await ev("!!spotNow(__S)"), 'the next day it holds a word again')
        # a word caught today grows back tomorrow
        check(await ev("const s = SPOTS.find(s => s.m === 'village' && s.k !== 'glow'); delete game().area.village.spot[s.x + ',' + s.y]; game().words[s.w].t = Date.now(); spotNow(s) === null"), 'a spot caught today stays empty until tomorrow')
        # the grass brings back a word you have
        await ev("game().words.bayrak = { t: Date.now() - 2 * 864e5, src: 'grass' }; game().area.village.rv = null; W.grassCD = 0")
        r = await ev("const r = onTile(6, 9); const k = DLG && [DLG.kind, DLG.src].join(); JSON.stringify([r, k])")
        check(json.loads(r) == [True, 'wild,review'], f'respawn on: the grass brings back a caught word as a review {r}')
        await pg.screenshot(path='shots/s5-review-grass.png')
        await ev("closeDlg(); Math.random = __R")
        # review picks lean toward restless words
        share = await ev("""const g = game(), ws = Object.keys(g.words).filter(w => wordArea(w) === 'village'), rs = ws[0]; Object.assign(S.cards['z:' + rs], { reps: 2, ivl: 1, due: Date.now() - 1000 });
          let n = 0; for (let i = 0; i < 400; i++) { g.area.village.rv = null; if (reviewPick('village') === rs) n++; } [n / 400, 1 / ws.length]""")
        check(share[0] > share[1] * 2, f'restless words come back more often ({share[0]:.2f} vs uniform {share[1]:.2f})')

        # ---- the Oyun settings row
        await ev("closeDlg(); S.settings.respawn = 0; bagOpen('settings', 'play')"); await pg.wait_for_timeout(300)
        t = await ev("$('#dlg').textContent")
        for _ in range(3):
            if 'Kelimeler her gün geri gelsin' in t: break
            await ev("bagTurn(1)"); await pg.wait_for_timeout(200); t = await ev("$('#dlg').textContent")
        check('Kelimeler her gün geri gelsin' in t and 'Words come back every day' in t, 'Oyun page has the respawn row')
        await pg.screenshot(path='shots/s5-settings-respawn.png')
        await ev("setStep('respawn', 1)")
        check(await ev("S.settings.respawn") == 1, 'the row turns respawn on')
        await ev("setStep('respawn', 1); closeDlg()")
        check(await ev("S.settings.respawn") == 0, 'and off again')

        # ---- save versions: an old save loads at v1 with a seed and visited
        await ev("const s = JSON.parse(localStorage.getItem('ek.v1')); const g = s.settings.game; delete g.v; delete g.seed; delete g.visited; delete g.area; g.map = 'village'; localStorage.setItem('ek.v1', JSON.stringify(s)); ''")
        await pg.reload(); await pg.wait_for_timeout(1500)
        v = json.loads(await ev("const g = game(); JSON.stringify([g.v, typeof g.seed, g.seed >>> 0 === g.seed, !!g.visited && !!g.visited.village, !!g.visited.road, migrations.latest()])"))
        check(v == [1, 'number', True, True, True, 1], f'old save → v1, g.seed (32-bit), g.visited seeded (walked → road) {v}')
        check(await ev("game().words.ev ? 1 : 0") == 1, 'the old save keeps its words')
        e = list(errs)
    print('FAILS', fails)
    print('ERRORS', e + fails)

asyncio.run(main())
