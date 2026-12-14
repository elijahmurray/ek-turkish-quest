"""Audit regressions: Cmd/Ctrl keys don't play the game, Esc can't skip onboarding, a hung AI call can't trap you,
a failed line can be resent once, the daily AI limit says the village is resting, the boss doesn't punish an AI outage,
and the boss clock stops while the tab is hidden."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import ROOT, CHROME, MOCK, MOCK12, PAGE, E, make_page  # noqa: E402  (shared harness: engine/tests/lib/harness.py)
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
import asyncio, json
from playwright.async_api import async_playwright
MOCK = MOCK12; make_page()
# window.__MODE steers the mock: 'hang' never answers, 'late' answers after 1.5s, 'fail' throws once, 'daily' is the server's daily limit
MOCK41 = MOCK + r"""
(() => { const use = window.claude.use; window.__calls = [];
  window.claude.use = async n => { const f = await use(n); if (n !== 'sample' || !f) return f;
    const g = async (p, o) => { window.__calls.push(p.slice(0, 60)); const m = window.__MODE;
      if (m === 'hang') return new Promise(() => {});
      if (m === 'late') { await new Promise(r => setTimeout(r, 1500)); return f(p, o); }
      if (m === 'fail') { window.__MODE = ''; throw { code: 'error' }; }
      if (m === 'daily') throw { code: 'rate_limited', daily: true };
      return f(p, o); };
    g.json = async (p, o) => JSON.parse((await g(p, o)).text); return g; }; })();
"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': 1100, 'height': 800}); errs = []
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.add_init_script(MOCK41)
        await pg.goto('file://' + PAGE + ''); await pg.wait_for_timeout(1500)
        kind = lambda: pg.evaluate(E("DLG ? DLG.kind : null"))

        # 1. Esc on Nermin's letter (and on every setup step) doesn't skip the onboarding
        assert await kind() == 'intro', await kind()
        for i in range(8):
            k = await kind()
            if not k: break
            await pg.keyboard.press('Escape'); await pg.wait_for_timeout(250)
            if await kind() != k: errs.append(f'Esc changed {k} -> {await kind()}')
            await pg.keyboard.press('Enter'); await pg.wait_for_timeout(450)
        # The letter is the only setup step now; who-you-are and level come on the first talk.
        await pg.evaluate(E("openNpc(NPC.ayse)")); await pg.wait_for_timeout(400)
        assert await pg.evaluate(E("DLG && DLG.hello && DLG.hello.stage")) == 'who', 'Ayşe asks who you are in the conversation (no meet card)'; await pg.evaluate(E("game().gender='f'; setStart('some'); persistGame()")); await pg.wait_for_timeout(500)
        await pg.evaluate(E("closeDlg(); game().career='ent'; persistGame()")); await pg.wait_for_timeout(1200)
        g = json.loads(await pg.evaluate(E("JSON.stringify({intro: game().intro, gender: game().gender, start: game().start, career: game().career})")))
        print('setup', g)
        if not (g['intro'] and g['gender'] and g['start'] and g['career']): errs.append('setup incomplete ' + str(g))
        for i in range(3):
            if await pg.evaluate(E("!$('#tip').hidden")): await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300)
        await pg.evaluate(E("W.noWander=1; game().tips={move:1,grass:1,sparkle:1,talk:1,catch:1,menu:1,pouch:1}"))

        # 2. Cmd/Ctrl/Alt + key: no walking, no action, no preventDefault; held keys clear on blur/hidden
        await pg.evaluate(E("window.__dp = []; window.addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) window.__dp.push(e.key + ':' + e.defaultPrevented); })"))
        pos0 = await pg.evaluate(E("W.pl.x + ',' + W.pl.y"))
        for combo in ['Meta+d', 'Control+d', 'Meta+ArrowRight', 'Control+s', 'Alt+a', 'Meta+1', 'Meta+Enter', 'Control+Escape']:
            await pg.keyboard.press(combo); await pg.wait_for_timeout(120)
        await pg.wait_for_timeout(400)
        pos1 = await pg.evaluate(E("W.pl.x + ',' + W.pl.y"))
        print('mod keys', pos0, pos1, await kind(), await pg.evaluate(E("window.__dp")))
        if pos0 != pos1: errs.append('modifier key moved the player')
        if await kind(): errs.append('modifier key opened ' + str(await kind()))
        if any(x.endswith(':true') for x in await pg.evaluate(E("window.__dp"))): errs.append('preventDefault on a modifier key')
        held = await pg.evaluate(E("HELD = ['d']; document.dispatchEvent(new Event('visibilitychange')); const a = HELD.length; HELD = ['d']; document.dispatchEvent(new KeyboardEvent('keyup', {key: 'Meta'})); a + HELD.length"))
        if held: errs.append('held keys not cleared')
        await pg.keyboard.press('d'); await pg.wait_for_timeout(500)
        if await pg.evaluate(E("W.pl.x + ',' + W.pl.y")) == pos1: errs.append('plain d no longer walks')

        async def talk():
            await pg.evaluate(E("closeDlg(); $('#tip').hidden = true; const n=NPC.ayse, p=W.pl; p.x=n.x; p.y=n.y+1; p.px=p.x*16; p.py=p.y*16; p.face='up'; p.path=[]"))
            await pg.wait_for_timeout(500); await pg.keyboard.press('Space'); await pg.wait_for_timeout(700)
            assert await kind() == 'quest', await kind()
        async def send(text):
            await pg.fill('#gIn', text); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300)

        # 3. a hung AI call: Leave works, the card closes, nothing breaks
        await talk(); await pg.evaluate(E("window.__MODE='hang'")); await send('Merhaba teyze, nasılsınız?')
        if not await pg.evaluate(E("DLG && DLG.busy")): errs.append('not busy while hanging')
        await pg.screenshot(path='shots/a41-hang.png')
        await pg.click('[data-act=g-bye]'); await pg.wait_for_timeout(500)
        print('after leave (hang)', await kind())
        if await kind() in ('quest', 'chat'): errs.append('could not leave a hung chat')
        await pg.evaluate(E("closeDlg()"))
        # a late reply after leaving with Esc is ignored, even with a new chat open
        await talk(); await pg.evaluate(E("window.__MODE='late'")); await send('Merhaba teyze!')
        await pg.keyboard.press('Escape'); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        print('after esc (late)', await kind())
        if await kind() in ('quest', 'chat'): errs.append('Esc did not leave a busy chat')
        await pg.evaluate(E("window.__MODE=''")); await talk()
        n0 = await pg.evaluate(E("DLG.msgs.length"))
        await pg.wait_for_timeout(1800)
        if await pg.evaluate(E("DLG.msgs.length")) != n0 or await kind() != 'quest': errs.append('late reply leaked into the new chat')

        # 4. a failed line goes back into the box and is sent once on retry
        await pg.evaluate(E("window.__MODE='fail'")); await send('Bir çay alabilir miyim?'); await pg.wait_for_timeout(300)
        st = json.loads(await pg.evaluate(E("JSON.stringify({err: DLG.err, draft: $('#gIn').value, mine: DLG.msgs.filter(m => m.who==='me').length})"))); print('fail', st)
        if 'Send it again' not in st['err'] or st['draft'] != 'Bir çay alabilir miyim?': errs.append('no resend after failure ' + str(st))
        await pg.screenshot(path='shots/a41-fail.png')
        await pg.focus('#gIn'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(900)
        mine = await pg.evaluate(E("DLG.msgs.filter(m => m.who==='me' && m.tr==='Bir çay alabilir miyim?').length"))
        print('resent', mine, await pg.evaluate(E("DLG.err")))
        if mine != 1: errs.append(f'resent line appears {mine} times')

        # 5. the daily limit: the village is resting, and word prefetching stops
        await pg.evaluate(E("window.__MODE='daily'")); await send('Çok teşekkür ederim, teyze.'); await pg.wait_for_timeout(500)
        err = await pg.evaluate(E("$('#dlg .err') ? $('#dlg .err').textContent : ''")); print('daily', err)
        if 'dinleniyor' not in err or 'resting' not in err: errs.append('no resting message: ' + err)
        await pg.screenshot(path='shots/a41-daily.png')
        await pg.evaluate(E("PREOFF = 0; DLG.msgs.push({who:'npc', tr:'Bugün hava çok sıcak, değil mi komşum?', en:'Hot today'}); dlgRender()")); await pg.wait_for_timeout(900)
        off = await pg.evaluate(E("PREOFF > Date.now()"))
        c0 = await pg.evaluate(E("__calls.length"))
        await pg.evaluate(E("DLG.msgs.push({who:'npc', tr:'Akşamleyin balıkçılar limana dönüyorlar.', en:'x'}); dlgRender()")); await pg.wait_for_timeout(900)
        c1 = await pg.evaluate(E("__calls.length")); print('prefetch backoff', off, c0, c1)
        if not off or c1 != c0: errs.append('gloss prefetch did not back off')
        await pg.evaluate(E("window.__MODE=''; closeDlg()"))

        # 6. boss in type mode: an AI outage switches the question to picks instead of costing a heart
        await pg.evaluate(E("bossStart2(); DLG.mode='type'; dlgRender()")); await pg.wait_for_timeout(500)
        await pg.click('[data-act=g-bgo]'); await pg.wait_for_timeout(500)
        await pg.evaluate(E("window.__MODE='daily'"))
        await pg.fill('#gBt', 'tamamen farklı bir cevap'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(500)
        st = json.loads(await pg.evaluate(E("JSON.stringify({phase: DLG.phase, hearts: DLG.hearts, pick: !!DLG.cur.pick, opts: document.querySelectorAll('#battle [data-act=g-bpick]').length})"))); print('boss outage', st)
        if st != {'phase': 'ask', 'hearts': 3, 'pick': True, 'opts': st['opts']} or not st['opts']: errs.append('boss outage cost a heart or no picks ' + str(st))
        await pg.screenshot(path='shots/a41-boss.png')
        # the clock stops while hidden
        await pg.evaluate(E("Object.defineProperty(document, 'hidden', {configurable: true, get: () => true}); document.dispatchEvent(new Event('visibilitychange'))"))
        left = await pg.evaluate(E("DLG.tLeft")); await pg.wait_for_timeout(600)
        if left is None or await pg.evaluate(E("DLG.tLeft")) != left: errs.append('boss clock not paused')
        await pg.evaluate(E("Object.defineProperty(document, 'hidden', {configurable: true, get: () => false}); document.dispatchEvent(new Event('visibilitychange'))"))
        if await pg.evaluate(E("DLG.tLeft")) is not None or not await pg.evaluate(E("DLG.tEnd > Date.now()")): errs.append('boss clock not resumed')
        right = await pg.evaluate(E("DLG.cur.opts.indexOf(DLG.cur.right)"))
        await pg.click(f'#battle [data-act=g-bpick] >> nth={right}'); await pg.wait_for_timeout(300)
        print('boss pick', await pg.evaluate(E("DLG.phase + ' ' + DLG.hp + '/' + DLG.max")))
        if await pg.evaluate(E("DLG.phase")) != 'hit': errs.append('pick after outage did not hit')
        await pg.evaluate(E("window.__MODE=''; closeDlg()"))

        await pg.close()

        # 7. standalone shim (dist/index.html) with a stubbed fetch: timeout, one retry for network/5xx, never for 429
        await build_dist()
        pg = await b.new_page(); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        await pg.add_init_script(STUB)
        await pg.goto('file://' + ROOT + '/dist/index.html'); await pg.wait_for_timeout(800)
        for plan, want in [(['hang'], 'timeout:1'), ([503, 200], 'ok:2'), (['net', 200], 'ok:2'), ([500, 500], 'error:2'),
                           ([429], 'rate_limited:1:daily'), (['429h'], 'rate_limited:1:hourly'), ([200], 'ok:1')]:
            got = await pg.evaluate("plan => window.__try(plan)", plan)
            print('shim', plan, got)
            if got != want: errs.append(f'shim {plan}: {got} != {want}')
        print('ERRORS', errs)
        await b.close()
async def build_dist():
    import subprocess; subprocess.run([sys.executable, 'build_standalone.py'], check=True, capture_output=True)
STUB = r"""
localStorage.setItem('ek.ai', JSON.stringify({ proxy: 'https://stub.invalid/ai' })); window.EK_TIMEOUT = 400;
let PLAN = [], N = 0;
window.fetch = (url, init) => { N++; const s = PLAN.shift();
  if (s === 'hang') return new Promise((res, rej) => init.signal.addEventListener('abort', () => rej(new DOMException('aborted', 'AbortError'))));
  if (s === 'net') return Promise.reject(new TypeError('Failed to fetch'));
  const body = s === 429 ? '{"error":"daily limit"}' : s === '429h' ? '{}' : s === 200 ? '{"text":"merhaba"}' : 'oops';
  return Promise.resolve(new Response(body, { status: s === '429h' ? 429 : s }));
};
window.__try = async plan => { PLAN = plan.slice(); N = 0; const f = await window.claude.use('sample');
  try { const r = await f('hi'); return (r.text === 'merhaba' ? 'ok' : 'bad') + ':' + N; }
  catch (e) { return e.code + ':' + N + (e.daily ? ':daily' : e.hourly ? ':hourly' : ''); } };
"""
asyncio.run(main())
