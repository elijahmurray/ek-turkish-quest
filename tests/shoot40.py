import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
CHROME = os.environ.get('CHROME') or None  # None = Playwright's bundled Chromium
import asyncio, json
from playwright.async_api import async_playwright
exec(open('tests/shoot12.py').read().split('async def main')[0])
# the player’s own identity (askName, setPlayerName, q1, the boss) and the cloud save (wait for it, never lose progress to a fresh save)

# a fake per-user cloud: window.__CFG = { docs, delay, failFirst }. Writes land in window.__SETS.
CLOUD = r"""
(() => {
  const cfg = window.__CFG || { docs: {} }; window.__SETS = []; window.__READS = 0;
  const db = {
    collection: p => ({ get: () => { const n = ++window.__READS; const fail = cfg.failFirst && n === 1;
      return new Promise((res, rej) => setTimeout(() => fail ? rej(new Error('network')) : res({ docs: Object.entries(cfg.docs).map(([id, d]) => ({ id, data: () => JSON.parse(JSON.stringify(d)) })), metadata: { fromCache: false } }), cfg.delay || 0)); } }),
    doc: p => ({ set: async d => { window.__SETS.push([p.split('/').pop(), JSON.parse(JSON.stringify(d))]); } }),
  };
  const base = window.claude.use;
  window.claude = { use: async n => n === 'user' ? { id: async () => 'u1' } : n === 'db' ? db : base(n) };
})();
"""
def seed_local(settings):
    # seed this tab's local save once (survives reloads in the same tab)
    return "if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('ek.v1', JSON.stringify(%s)); }" % json.dumps({'cards': {}, 'log': {}, 'settings': settings})
def cloud_cfg(docs, delay=0, failFirst=False):
    return 'window.__CFG = %s;' % json.dumps({'docs': docs, 'delay': delay, 'failFirst': failFirst})

PROGRESS = {'intro': 1, 'gender': 'm', 'name': 'Deniz', 'from': 'Berlin', 'start': 'some', 'career': 'ent', 'q': {'q1': 'done', 'q2': 'done', 'q3': 'done'}, 'xp': 640, 'map': 'village', 'pos': {'x': 5, 'y': 7},
            'tips': {'move': 1, 'grass': 1, 'sparkle': 1, 'talk': 1, 'catch': 1, 'menu': 1, 'pouch': 1}, 'seen': {'pouch': 1, 'tame': 1}}
def settings(game, t):
    return {'newPerDay': 10, 'v': 2, 'sfx': 0, 't': t, 'game': game}

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        errs = []; fails = []
        def check(ok, what):
            print(('ok   ' if ok else 'FAIL ') + what)
            if not ok: fails.append(what)
        async def page(*scripts, w=390, h=844):
            ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2)
            pg = await ctx.new_page()
            pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
            pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            await pg.add_init_script(MOCK)
            for s in scripts: await pg.add_init_script(s)
            return ctx, pg
        ev = lambda pg, s: pg.evaluate(E(s))

        # (a) no setup screen for the name; until it's set, q1 and the boss read naturally without it
        ctx, pg = await page()
        await pg.goto('file://' + ROOT + '/index_t.html'); await pg.wait_for_timeout(1200)
        await pg.click('[data-act=g-ipage]'); await pg.wait_for_timeout(200); await pg.click('[data-act=g-ipage]'); await pg.wait_for_timeout(200); await pg.click('[data-act=g-intro]'); await pg.wait_for_timeout(700)
        check(not await ev(pg, "DLG && DLG.kind"), 'no setup screen after the letter: dropped straight into the village')
        await ev(pg, "openNpc(NPC.ayse)"); await pg.wait_for_timeout(300)
        check(await ev(pg, "DLG && DLG.hello && DLG.hello.stage") == 'who' and await pg.query_selector('#mName') is None, 'first talk: Ayşe asks who you are in the conversation, no form')
        await ev(pg, "closeDlg()"); await pg.wait_for_timeout(200)
        q1 = await ev(pg, "QMAP.q1.opts[0][0] + ' | ' + QMAP.q1.win[0]"); print('q1 no name', q1)
        check('Elijah' not in q1 and 'Miami' not in q1 and q1 == 'Merhaba! Çok uzaktan geliyorum. | Ne güzel! Hoş geldin. Evimiz senin evin.', 'no name yet: q1 needs no name')
        check(await ev(pg, "bossSet().some(b => b[0] === 'Adınız ne?')") is False, 'no name yet: the boss skips “Adınız ne?”')
        check(await ev(pg, "S.settings.interests") == '' and await ev(pg, "S.settings.script.some(l => /Elijah|Miami|şirket/.test(l.tr))") is False, 'new player: generic script and empty interests')

        # askName(): Turkish-first dialog, tap path and Enter path, calls setPlayerName
        await ev(pg, "closeDlg(); window.__then = 0; askName(() => { window.__then = 1; })"); await pg.wait_for_timeout(300)
        check(await ev(pg, "DLG && DLG.kind") == 'name' and await pg.query_selector('#gName') is not None and await pg.query_selector('#gFrom') is not None, 'askName opens the name dialog')
        await pg.screenshot(path='shots/name-ask.png')
        await pg.click('[data-act=g-name]'); await pg.wait_for_timeout(200)
        check(await ev(pg, "DLG && DLG.kind") == 'name' and not await ev(pg, "game().name"), 'Tamam with no name stays open')
        await pg.fill('#gName', 'Deniz'); await pg.fill('#gFrom', 'Paris')
        await pg.screenshot(path='shots/name-filled.png')
        await pg.focus('#gFrom'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(500)
        g = json.loads(await ev(pg, "JSON.stringify({n: game().name, f: game().from, k: DLG && DLG.kind, then: window.__then})")); print(g)
        check(g['n'] == 'Deniz' and g['f'] == 'Paris' and g['then'] == 1, 'Enter saves name and home and runs the callback')
        q1 = await ev(pg, "QMAP.q1.opts[0][0] + ' | ' + QMAP.q1.win[0] + ' | ' + QMAP.q1.learn[1][0]"); print('q1', q1)
        check(q1 == 'Benim adım Deniz. Paris’ten geliyorum. | Ne güzel! Hoş geldin Deniz. Evimiz senin evin. | Paris’ten geliyorum.', 'q1 uses the name and Paris’ten (buffer t)')
        boss = await ev(pg, "BOSS2[0][2][0] + ' | ' + BOSS2[1][2][0]"); print('boss', boss)
        check(boss == 'Benim adım Deniz. | Paris’ten geliyorum.' and await ev(pg, "bossSet().length") == 7, 'boss asks and expects the player’s name and home')
        for city, want in [('Berlin', 'Berlin’den'), ('Miami', 'Miami’den'), ('New York', 'New York’tan'), ('Tokyo', 'Tokyo’dan')]:
            got = await ev(pg, f"fromAbl({json.dumps(city)})"); check(got == want, f'ablative {city} -> {got}')
        await ev(pg, "setPlayerName('Deniz', '')")
        check(await ev(pg, "QMAP.q1.opts[0][0]") == 'Benim adım Deniz. Çok uzaktan geliyorum.' and await ev(pg, "game().from") is None, 'setPlayerName with no home: a line with no suffix')
        check(await ev(pg, "setPlayerName('  ', 'X')") is False, 'setPlayerName ignores an empty name')
        await ev(pg, "setPlayerName('Deniz', 'Paris')")
        # tap path: type, then Tamam
        await ev(pg, "askName()"); await pg.wait_for_timeout(200)
        await pg.fill('#gName', 'Ozan'); await pg.click('[data-act=g-name]'); await pg.wait_for_timeout(400)
        _v = await ev(pg, "game().name + ' ' + game().from + ' ' + !!(DLG && DLG.kind === 'name')"); check(_v == 'Ozan Paris false', 'tap Tamam saves the edited name and closes')
        await ev(pg, "setPlayerName('Deniz', 'Paris')")
        # the boss in typed mode: the typed name matches without a judge call
        await ev(pg, "closeDlg(); const g=game(); g.start='some'; g.career='ent'; g.sk=60; g.seen={...(g.seen||{}), pouch:1}; persistGame(); bossStart2(); DLG.mode='type'; DLG.order=[0,1,2,3,4,5,6]; DLG.phase='ask'; bossAsk2()")
        await pg.wait_for_timeout(300)
        await ev(pg, "bossType('benim adim deniz')"); await pg.wait_for_timeout(300)
        check(await ev(pg, "DLG.cur.q + ' ' + DLG.phase + ' ' + (DLG.pick === 'Benim adım Deniz.') + ' ' + DLG.hearts") == 'Adınız ne? hit true 3', 'boss accepts “benim adim deniz” for Adınız ne?')
        await ev(pg, "closeDlg()"); await pg.reload(); await pg.wait_for_timeout(1400)
        check(await ev(pg, "game().name + ' | ' + QMAP.q1.opts[0][0]") == 'Deniz | Benim adım Deniz. Paris’ten geliyorum.', 'name survives a reload and is applied to q1')
        await ctx.close()

        # (b) a cloud save with progress plus a fresh, newer local save: the cloud progress wins
        cloud = {'settings': settings({**PROGRESS, 'q': {'q1': 'done', 'q2': 'done', 'q3': 'done'}}, 1000)}
        fresh = "if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('ek.v1', JSON.stringify({cards:{}, log:{}, settings:{v:2, sfx:0, t:Date.now(), game:{q:{}, xp:0, pos:{x:17,y:7}}}})); }"
        ctx, pg = await page(fresh, cloud_cfg(cloud, delay=300), CLOUD)
        await pg.goto('file://' + ROOT + '/index_t.html'); await pg.wait_for_timeout(1500)
        st = json.loads(await ev(pg, "JSON.stringify({q: game().q, xp: game().xp, n: game().name, intro: game().intro, k: DLG && DLG.kind, x: W && W.pl.x, y: W && W.pl.y, map: CURMAP, sync: SYNC})")); print(st)
        check(st['q'].get('q3') == 'done' and st['xp'] == 640 and st['n'] == 'Deniz' and st['intro'] == 1, 'fresh local save does not replace cloud progress')
        check(st['q'].get('q2b') == 'done', 'old-save migration ran on the cloud save (q2b)')
        check(st['k'] != 'intro' and st['k'] != 'who', 'no intro or name step for a cloud save that has them')
        check(st['x'] == 5 and st['y'] == 7 and st['map'] == 'village', 'world starts at the cloud save position')
        sets = json.loads(await ev(pg, "JSON.stringify(window.__SETS.filter(s => s[0] === 'settings').map(s => s[1].game && s[1].game.q))"))
        check(all(q and q.get('q3') == 'done' for q in sets), 'nothing pushed the fresh save over the cloud (%d settings writes)' % len(sets))
        check(await ev(pg, "QMAP.q1.opts[0][0]") == 'Benim adım Deniz. Berlin’den geliyorum.', 'identity comes from the cloud save')
        await ctx.close()

        # a local save with intro but less progress, newer than the cloud: still the cloud wins
        behind = seed_local(settings({**PROGRESS, 'q': {'q1': 'done'}, 'xp': 90}, 9e12))
        ctx, pg = await page(behind, cloud_cfg(cloud), CLOUD)
        await pg.goto('file://' + ROOT + '/index_t.html'); await pg.wait_for_timeout(1200)
        check(await ev(pg, "game().q.q3 + ' ' + game().xp") == 'done 640', 'a newer local save that is behind does not replace the cloud')
        await ctx.close()

        # the other way: the cloud is newer but fresh, the local save has progress: keep it and put it back
        ctx, pg = await page(seed_local(settings(PROGRESS, 1000)), cloud_cfg({'settings': settings({'q': {}, 'xp': 0}, 9e12)}), CLOUD)
        await pg.goto('file://' + ROOT + '/index_t.html'); await pg.wait_for_timeout(1500)
        check(await ev(pg, "game().q.q3 + ' ' + game().xp") == 'done 640', 'a newer but fresh cloud save does not replace local progress')
        check(await ev(pg, "window.__SETS.some(s => s[0] === 'settings' && s[1].game && s[1].game.q.q3 === 'done')"), 'local progress is pushed back to the cloud')
        await ctx.close()

        # (c) a slow cloud read: the world and the intro wait for it
        ctx, pg = await page(cloud_cfg(cloud, delay=2500), CLOUD)
        await pg.goto('file://' + ROOT + '/index_t.html'); await pg.wait_for_timeout(1000)
        early = json.loads(await ev(pg, "JSON.stringify({w: !!W, gw: !!$('#gwrap'), dlg: DLG && DLG.kind, boot: !!$('.boot'), booted: BOOTED})")); print('at 1s', early)
        check(not early['w'] and not early['gw'] and not early['dlg'] and early['boot'], 'slow cloud: loading screen, no world, no intro yet')
        await pg.screenshot(path='shots/boot-loading.png')
        await pg.wait_for_timeout(2500)
        late = json.loads(await ev(pg, "JSON.stringify({w: !!W, dlg: DLG && DLG.kind, q3: game().q.q3, x: W && W.pl.x})")); print('at 3.5s', late)
        check(late['w'] and late['q3'] == 'done' and late['dlg'] != 'intro' and late['x'] == 5, 'after the slow read the world starts from the cloud save')
        await ctx.close()

        # a failed first read is retried, not dropped
        ctx, pg = await page(cloud_cfg(cloud, failFirst=True), CLOUD)
        await pg.goto('file://' + ROOT + '/index_t.html'); await pg.wait_for_timeout(2600)
        check(await ev(pg, "window.__READS + ' ' + game().q.q3 + ' ' + SYNC + ' ' + !!DB") == '2 done cloud true', 'a failed read is retried and the cloud save loads')
        await ctx.close()

        print('FAILS', fails)
        print('ERRORS', errs + fails)
        await b.close()
asyncio.run(main())
