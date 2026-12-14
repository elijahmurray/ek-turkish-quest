import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import ROOT, CHROME, MOCK, MOCK12, PAGE, E, make_page  # noqa: E402  (shared harness: engine/tests/lib/harness.py)
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
import asyncio, json
from playwright.async_api import async_playwright
MOCK = MOCK12; make_page()
# The opening with no form: title → letter → village → whoever you meet first sends you to Ayşe → Ayşe's first talk
# learns your name and home from what you say, then kızım/oğlum and your level by tapping. Screenshots: shots/op-*.png

# Ayşe's first-talk judge, scripted per learner line: window.__HELLO = { "<line>": {...json...} }, or window.__HFAIL = 1 to make it fail
HELLO_AI = r"""
(() => {
  const base = window.claude.use;
  window.claude = { use: async n => {
    const f = await base(n); if (n !== 'sample' || !f) return f;
    const g = async (p, o) => {
      if (p.includes('very first conversation')) {
        window.__HP = (window.__HP || []).concat([p]);
        if (window.__HFAIL) throw { code: 'network' };
        const last = p.split('Learner: ').pop().split('\n')[0];
        const r = Object.assign({ name: '', from: '', english: false, level: '', score: 2, reply: { tr: '', en: '' }, fix: null, praise: '', options: [] }, (window.__HELLO || {})[last] || {});
        const text = JSON.stringify(r); if (o && o.onText) o.onText({ text, delta: text }); return { text, truncated: false };
      }
      return f(p, o);
    };
    g.json = async (p, o) => JSON.parse((await g(p, o)).text);
    return g;
  } };
})();
"""
NOAI = "window.claude = { use: async n => n === 'tts' ? { speak: () => new Promise(r => setTimeout(r, 30)), stop(){}, onState(){} } : null };"
def seed(game):
    return "if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('ek.v1', JSON.stringify(%s)); }" % json.dumps({'cards': {}, 'log': {}, 'settings': {'newPerDay': 10, 'v': 2, 'sfx': 0, 't': 1000, 'game': game}})
TIPS = {'move': 1, 'grass': 1, 'sparkle': 1, 'talk': 1, 'catch': 1, 'menu': 1, 'pouch': 1}

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        errs = []; fails = []
        def check(ok, what):
            print(('ok   ' if ok else 'FAIL ') + what)
            if not ok: fails.append(what)
        async def page(*scripts, w=390, h=844, mock=True):
            ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2 if w < 600 else 1)
            pg = await ctx.new_page()
            pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
            pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            if mock: await pg.add_init_script(MOCK); await pg.add_init_script(HELLO_AI)
            for s in scripts: await pg.add_init_script(s)
            return ctx, pg
        ev = lambda pg, s: pg.evaluate(E(s))
        async def letter(pg):
            await pg.click('[data-act=g-ipage]'); await pg.wait_for_timeout(200); await pg.click('[data-act=g-ipage]'); await pg.wait_for_timeout(200); await pg.click('[data-act=g-intro]'); await pg.wait_for_timeout(600)
        async def ayse(pg):
            await ev(pg, "closeDlg(); game().tips = %s; persistGame(); openNpc(NPC.ayse)" % json.dumps(TIPS)); await pg.wait_for_timeout(500)
        async def chip(pg, v):
            await pg.click('[data-act=g-hello][data-v=%s]' % v); await pg.wait_for_timeout(650)
        last_npc = lambda pg: ev(pg, "DLG.msgs.filter(m => m.who === 'npc').pop().tr")
        stage = lambda pg: ev(pg, "DLG && DLG.hello ? DLG.hello.stage : (DLG && DLG.kind)")

        # ---- parsing what people say (local, no AI) ----
        ctx, pg = await page()
        await pg.goto('file://' + PAGE + ''); await pg.wait_for_timeout(1000)
        cases = [
            ('Benim adım Elif. Berlin’den geliyorum.', 'Elif', 'Berlin', True),
            ('benim adim deniz, paristen geliyorum', 'Deniz', 'Paris', True),
            ('Merhaba! Adım Can, İstanbul’dan geldim.', 'Can', 'İstanbul', True),
            ('Ben Mia. New York’tan geliyorum.', 'Mia', 'New York', True),
            ('Ben Ahmet, Ankaralıyım', 'Ahmet', 'Ankara', True),
            ('ben elif berlinliyim', 'Elif', 'Berlin', False),
            ('İsmim Sophie, Londra’dan geliyorum', 'Sophie', 'Londra', True),
            ('My name is John and I am from Ohio', 'John', 'Ohio', True),
            ("Hi, I'm Sarah from Toronto", 'Sarah', 'Toronto', True),
            ('Elif', 'Elif', '', False),
            ('merhaba', '', '', False),
            ('Çok uzaktan geliyorum', '', '', False),
            ('Ben iyiyim, teşekkürler', '', '', False),
            ('Berlin’de yaşıyorum, adım Lena', 'Lena', 'Berlin', True),
        ]
        for text, nm, fr, strong in cases:
            r = json.loads(await ev(pg, "JSON.stringify(parseWho(%s))" % json.dumps(text)))
            check(r['name'] == nm and r['from'] == fr and (not nm or r['strong'] == strong), f'parse {text!r} -> {r["name"]!r} {r["from"]!r} strong={r["strong"]}')
        check(json.loads(await ev(pg, "JSON.stringify(parseWho('My name is John and I am from Ohio').en)")) is True, 'an English answer is seen as English')
        await ctx.close()

        # ---- (a) a total beginner, phone, tapping: title, letter, a villager, then Ayşe with the fill-in ----
        for W, H, tag in [(390, 844, 'p'), (1280, 800, 'd')]:
            ctx, pg = await page(w=W, h=H)
            await pg.goto('file://' + PAGE + '?title'); await pg.wait_for_timeout(1300)
            await pg.screenshot(path=f'shots/op-{tag}01-title.png')
            await pg.keyboard.press('Enter'); await pg.wait_for_timeout(700)
            await pg.screenshot(path=f'shots/op-{tag}02-letter.png')
            await letter(pg)
            check(not await ev(pg, "DLG && DLG.kind"), f'[{tag}] no setup screen after the letter')
            await ev(pg, "game().tips = %s; persistGame(); hud()" % json.dumps(TIPS)); await pg.wait_for_timeout(200)
            await pg.screenshot(path=f'shots/op-{tag}03-village.png')
            # someone else first: a hello and the way to Ayşe, no questions
            await ev(pg, "openNpc(NPC.mehmet)"); await pg.wait_for_timeout(500)
            t = await ev(pg, "$('#dlg').innerText")
            check(await ev(pg, "DLG.kind") == 'teach' and 'Ayşe Teyze' in t and await pg.query_selector('[data-act=g-tgo][data-v=ayse]') is not None and not await pg.query_selector('#dlg input'), f'[{tag}] Mehmet first: greets, sends you to Ayşe, no questions, Yolu göster')
            check('Adın ne' not in t and 'tanış' not in t, f'[{tag}] Mehmet does not ask who you are')
            await pg.screenshot(path=f'shots/op-{tag}04-mehmet.png')
            await pg.click('[data-act=g-tgo]'); await pg.wait_for_timeout(400)
            check(not await ev(pg, "DLG") and await ev(pg, "!!(W.pl.path && W.pl.path.length) || !!W.pl.pend"), f'[{tag}] Yolu göster walks you toward Ayşe')
            await ev(pg, "openNpc(NPC.mehmet)"); await pg.wait_for_timeout(300)
            check(await ev(pg, "DLG.kind") != 'teach' or not await ev(pg, "DLG.t && DLG.t.point && /misafir/.test(DLG.t.line[0])"), f'[{tag}] the hello happens once per villager')
            await ayse(pg)
            check(await stage(pg) == 'who' and 'Adın ne? Nerelisin?' in await last_npc(pg), f'[{tag}] Ayşe asks: Adın ne? Nerelisin?')
            check(not await pg.query_selector('#mName') and not await pg.query_selector('#dlg .meet'), f'[{tag}] no meet card / form')
            await pg.screenshot(path=f'shots/op-{tag}05-ayse.png')
            await pg.click('[data-act=g-hfill][data-v=who]'); await pg.wait_for_timeout(300)
            check(await pg.query_selector('#hName') is not None and await pg.query_selector('#hFrom') is not None, f'[{tag}] the reply idea opens “Benim adım ___.” with blanks')
            await pg.screenshot(path=f'shots/op-{tag}06-fill.png')
            await pg.click('[data-act=g-hsay]'); await pg.wait_for_timeout(200)
            check(await ev(pg, "!!DLG.fill && !game().name"), f'[{tag}] an empty name stays in the fill-in')
            await pg.fill('#hName', 'elif'); await pg.fill('#hFrom', 'London'); await pg.wait_for_timeout(100)
            suf = await pg.inner_text('#dlg .hf-suf'); check('Londra’dan' in suf, f'[{tag}] the suffix follows the place: London -> {suf.strip()}')
            await pg.fill('#hFrom', 'Berlin'); await pg.wait_for_timeout(100)
            suf = await pg.inner_text('#dlg .hf-suf'); check(suf.strip() == '’den', f'[{tag}] Berlin -> {suf.strip()}')
            await pg.screenshot(path=f'shots/op-{tag}07-filled.png')
            await pg.click('[data-act=g-hsay]'); await pg.wait_for_timeout(900)
            me = await ev(pg, "DLG.msgs.filter(m => m.who === 'me').pop().tr")
            check(me == 'Benim adım Elif. Berlin’den geliyorum.', f'[{tag}] you said: {me}')
            g = json.loads(await ev(pg, "JSON.stringify({n: game().name, f: game().from, st: DLG.hello && DLG.hello.stage})"))
            check(g['n'] == 'Elif' and g['f'] == 'Berlin' and g['st'] == 'gender', f'[{tag}] name and home learned from the answer: {g}')
            ln = await last_npc(pg); print('   Ayşe:', ln)
            check(ln.startswith('Elif! Ne güzel isim. Berlin’den mi geldin?') and '“kızım” mı diyeyim' in ln, f'[{tag}] Ayşe uses it warmly, then asks kızım/oğlum')
            await pg.screenshot(path=f'shots/op-{tag}08-gender.png')
            await chip(pg, 'f')
            check(await ev(pg, "game().gender") == 'f' and await stage(pg) == 'level' and 'Türkçen nasıl' in await last_npc(pg), f'[{tag}] kızım picked, she asks Türkçen nasıl?')
            check(await pg.query_selector('[data-act=g-import]') is not None, f'[{tag}] “Kelime listem var” is there')
            await pg.screenshot(path=f'shots/op-{tag}09-level.png')
            await chip(pg, 'new')
            check(await ev(pg, "game().start") == 'new' and await ev(pg, "DLG.kind") == 'reward' and await ev(pg, "game().q.q1") == 'done', f'[{tag}] level set, q1 done')
            check('Evimiz senin evin' in await ev(pg, "DLG.win[0]") and 'Hiç önemli değil' in await ev(pg, "DLG.win[0]"), f'[{tag}] the welcome line answers your level')
            await pg.screenshot(path=f'shots/op-{tag}10-win.png')
            await pg.click('[data-act=g-rnext]'); await pg.wait_for_timeout(400)
            await pg.screenshot(path=f'shots/op-{tag}11-reward.png')
            ids = json.loads(await ev(pg, "JSON.stringify([QMAP.q1.opts[0][0], BOSS2[0][2][0], BOSS2[1][2][0], storyTok('x {abi} {oğlum} {ad}')])"))
            check(ids == ['Benim adım Elif. Berlin’den geliyorum.', 'Benim adım Elif.', 'Berlin’den geliyorum.', 'x abla kızım Elif'], f'[{tag}] identity everywhere: {ids}')
            check(not await pg.query_selector('#dlg .rankrow') and not await pg.query_selector('#dlg .hnote'), f'[{tag}] q1 reward card stays small (no rank row, no heart note)')
            # one scene: reward -> Nermin's pouch (3 pages) -> Ayşe asks for bread, no closing in between
            await pg.click('#dlg .btn.co'); await pg.wait_for_timeout(500)
            check(await ev(pg, "DLG && DLG.kind + ':' + DLG.b.id + ':' + DLG.b.pages.length") == 'cut:pouch:3', f'[{tag}] straight into the pouch beat, 3 pages')
            await pg.screenshot(path=f'shots/op-{tag}12-pouch.png')
            for i in range(3): await pg.click('[data-act=g-cut]'); await pg.wait_for_timeout(300)
            check(await ev(pg, "DLG && DLG.kind + ':' + DLG.q.id") == 'give:q2' and await ev(pg, "game().pouch") == 5, f'[{tag}] the cut ends on Ayşe giving the bread quest (pouch 5)')
            check('kelimeler var' in await ev(pg, "DLG.q.give[0]") and await ev(pg, "game().career") is None, f'[{tag}] she sends you to catch words first; no career picker')
            await pg.screenshot(path=f'shots/op-{tag}13-give.png')
            await pg.click('[data-act=g-accept]'); await pg.wait_for_timeout(900)
            o = await ev(pg, "objective().text"); print('   objective:', o)
            check(not await ev(pg, "DLG") and o.startswith('İlk kelimelerini topla') and not await ev(pg, "!!objective().npc"), f'[{tag}] objective: catch your first 3 words (no NPC marker yet)')
            check(await ev(pg, "!$('#tip').hidden && $('#tip').dataset.id") == 'first', f'[{tag}] a tip points to the tall grass')
            await pg.screenshot(path=f'shots/op-{tag}14-objective.png')
            await ev(pg, "tipOk()"); await pg.wait_for_timeout(500)
            # first wild words: see it, hear it, pick it (even before a level would allow it)
            for k, w in enumerate(['ördek', 'elma', 'köpek']):
                await ev(pg, f"startWild(WDX['{w}'], 'grass')"); await pg.wait_for_timeout(300)
                check(await pg.query_selector(f'#dlg [data-act=g-wsay][data-v="{w}"]') is not None, f'[{tag}] {w}: shown and picked from two')
                if k == 0: await pg.screenshot(path=f'shots/op-{tag}15-wild.png')
                await pg.click(f'#dlg [data-act=g-wsay][data-v="{w}"]'); await pg.wait_for_timeout(300)
                await ev(pg, "closeDlg(); $('#tip').hidden = true"); await pg.wait_for_timeout(200)
            check(await ev(pg, "objective().npc") == 'mehmet', f'[{tag}] 3 words caught: now the objective is Mehmet')
            check(await ev(pg, "GPOOL.village.slice(0, 4).join(',')") == 'ördek,kuş,tavuk,köpek' and await ev(pg, "SPOTS.some(s => s.w === 'ekmek' && s.m === 'village')"), f'[{tag}] starter words in the grass; ekmek in a basket by the bakery')
            # the bakery, word level: “Ne istersiniz?” -> ekmek
            await ev(pg, "openNpc(NPC.mehmet)"); await pg.wait_for_timeout(400)
            words = await ev(pg, "DLG.opts.map(o => o.tr).sort().join(',')")
            check(await ev(pg, "DLG.kind + ':' + DLG.q.id") == 'quest:q2' and words == 'ekmek,peynir,su', f'[{tag}] Mehmet: word chips for a beginner: {words}')
            await pg.screenshot(path=f'shots/op-{tag}16-bakery.png')
            if tag == 'p':
                await pg.click('#dlg [data-act=g-sugg]:has-text("su")'); await pg.wait_for_timeout(700)
                check('fırın' in await last_npc(pg) and await ev(pg, "DLG.kind") == 'quest', 'a wrong word: Mehmet smiles and offers bread')
                await pg.fill('#gIn', 'ekmek'); await pg.click('[data-act=g-send]'); await pg.wait_for_timeout(800)
            else:
                await pg.fill('#gIn', 'iki ekmek lütfen'); await pg.click('[data-act=g-send]'); await pg.wait_for_timeout(800)
            check(await ev(pg, "DLG.kind") == 'reward' and await ev(pg, "game().q.q2") == 'done', f'[{tag}] typed word “ekmek” buys the bread')
            await pg.screenshot(path=f'shots/op-{tag}17-bread.png')
            await ctx.close()

        # the bread check with the AI on and a player past day one: short lines are settled locally, offline too
        ctx, pg = await page(NOAI, mock=False)
        await pg.goto('file://' + PAGE + ''); await pg.wait_for_timeout(1000)
        await ev(pg, "closeDlg(); const g = game(); g.intro = 1; g.start = 'some'; g.gender = 'f'; g.name = 'Ada'; g.hiName = 1; g.q.q1 = 'done'; g.given.q2 = 1; g.pouch = 5; g.seen = {pouch: 1}; g.words = {ördek: {t: 1}, elma: {t: 1}, kuş: {t: 1}}; g.tips = %s; persistGame(); openNpc(NPC.mehmet)" % json.dumps(TIPS)); await pg.wait_for_timeout(400)
        await pg.click('#dlg [data-act=g-sugg]'); await pg.wait_for_timeout(200)
        ok = await ev(pg, "breadLocal({kind: 'quest', q: QMAP.q2}, 'Ekmek, lütfen') && breadLocal({kind: 'quest', q: QMAP.q2}, 'iki ekmek')")
        check(ok, 'offline: “ekmek, lütfen” / “iki ekmek” count as success')
        await ctx.close()

        # ---- (b) typed Turkish with the AI: name + home extracted; a fluent line skips the level question ----
        ctx, pg = await page()
        await pg.goto('file://' + PAGE + ''); await pg.wait_for_timeout(1000); await letter(pg)
        line1 = 'Merhaba Ayşe Teyze! Ben Deniz, aslen Paris’liyim ama uzun zamandır Türkçe öğreniyorum.'
        await ev(pg, "window.__HELLO = %s" % json.dumps({line1: {'name': 'Deniz', 'from': 'Paris', 'level': 'lots', 'score': 3, 'praise': 'Natural and warm.', 'reply': {'tr': 'Deniz! Ne güzel! Paris’ten buraya, maşallah!', 'en': 'Deniz! Lovely! From Paris all the way here!'}}}))
        await ayse(pg)
        await pg.fill('#gIn', line1); await pg.click('[data-act=g-send]'); await pg.wait_for_timeout(900)
        g = json.loads(await ev(pg, "JSON.stringify({n: game().name, f: game().from, s: game().start, st: DLG.hello && DLG.hello.stage})"))
        check(g == {'n': 'Deniz', 'f': 'Paris', 's': 'lots', 'st': 'gender'}, f'typed fluent Turkish: name, home and level from the line: {g}')
        check(await last_npc(pg) == 'Deniz! Ne güzel! Paris’ten buraya, maşallah! Sana “kızım” mı diyeyim, “oğlum” mu?', 'the AI reaction, then kızım/oğlum')
        hp = await ev(pg, "window.__HP.pop()"); check('"name"' in hp and '"from"' in hp and '"level"' in hp, 'the judge prompt asks for name / from / level')
        await pg.screenshot(path='shots/op-p20-typed.png')
        await chip(pg, 'm')
        check(await stage(pg) == 'implist' and 'Kelime listen var mı' in await last_npc(pg), 'level already known: no level question, but she offers the word-list import')
        await chip(pg, 'no')
        check(await ev(pg, "DLG.kind") == 'reward' and await ev(pg, "game().gender") == 'm', '“Yok”: straight to the welcome')
        print('   win:', await ev(pg, "DLG.win[0]"))
        await ctx.close()

        # typed simple Turkish, AI on: the level question is still asked; a lowercase "ben elif" makes her check
        ctx, pg = await page()
        await pg.goto('file://' + PAGE + ''); await pg.wait_for_timeout(1000); await letter(pg)
        await ev(pg, "window.__HELLO = %s" % json.dumps({'ben elif': {'name': '', 'score': 1}}))
        await ayse(pg)
        await pg.fill('#gIn', 'ben elif'); await pg.click('[data-act=g-send]'); await pg.wait_for_timeout(900)
        check(await stage(pg) == 'confirm' and await last_npc(pg) == 'Elif, değil mi?' and not await ev(pg, "game().name"), 'unsure: “Elif, değil mi?” with Evet / Hayır')
        await pg.screenshot(path='shots/op-p21-confirm.png')
        await chip(pg, 'no')
        check(await pg.query_selector('#hName') is not None and 'Bir daha söyle' in await last_npc(pg), 'Hayır: she asks again, with the fill-in open')
        await pg.fill('#hName', 'Eli'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(100); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(900)
        check(await ev(pg, "game().name") == 'Eli' and await ev(pg, "game().from") is None and await stage(pg) == 'gender', 'Enter, Enter: name, no home ("Çok uzaktan geliyorum")')
        check('Çok uzaktan, ha?' in await last_npc(pg), 'far away gets its own warm line')
        await chip(pg, 'n')
        check(await ev(pg, "game().gender") == 'n' and await last_npc(pg) == 'Tamam, Eli! Peki, Türkçen nasıl?', 'just my name: she uses the name')
        check(await ev(pg, "storyTok('x {abi}, {oğlum}, {ad-bh}')") == 'x canım, evladım, Eli', 'neutral tokens')
        check('never kızım/oğlum' in await ev(pg, "persona()"), 'the AI is told to keep it neutral')
        await chip(pg, 'some')
        check(await ev(pg, "game().start") == 'some' and await ev(pg, "game().q.q1") == 'done', 'level some, q1 done')
        await ctx.close()

        # ---- (c) an English answer: she catches the name and hands you the Turkish ----
        ctx, pg = await page()
        await pg.goto('file://' + PAGE + ''); await pg.wait_for_timeout(1000); await letter(pg)
        en = 'My name is John and I am from Ohio'
        await ev(pg, "window.__HELLO = %s" % json.dumps({en: {'name': 'John', 'from': 'Ohio', 'english': True, 'score': 1, 'reply': {'tr': 'Anlamadım…', 'en': ''}}}))
        await ayse(pg)
        await pg.fill('#gIn', en); await pg.click('[data-act=g-send]'); await pg.wait_for_timeout(900)
        check(await ev(pg, "game().name + '|' + game().from") == 'John|Ohio' and await stage(pg) == 'who', 'English: name and home kept, still waiting for Turkish')
        check(await ev(pg, "DLG.opts[0].tr") == 'Benim adım John. Ohio’dan geliyorum.' and 'Türkçe söyle' in await last_npc(pg), 'she hands you “Benim adım John. Ohio’dan geliyorum.”')
        check(not await ev(pg, "DLG.ended") and not await ev(pg, "!!document.querySelector('#dlg .cmeter, #dlg .patnote')"), 'the first chat never ends on English')
        await pg.screenshot(path='shots/op-p30-english.png')
        await pg.click('#dlg [data-act=g-sugg][data-i="0"]'); await pg.wait_for_timeout(900)
        check(await stage(pg) == 'gender' and 'Ohio’dan mı geldin' in await last_npc(pg), 'tapping the Turkish moves on')
        await ctx.close()

        # ---- (d) offline: no AI at all. Only the fill-in; works the same. And the AI failing mid-chat falls back to the local read ----
        ctx, pg = await page(NOAI, mock=False)
        await pg.goto('file://' + PAGE + ''); await pg.wait_for_timeout(1000); await letter(pg)
        await ayse(pg)
        check(not await pg.query_selector('#gIn') and await pg.query_selector('[data-act=g-hfill]') is not None, 'no AI: no text box, the fill-in idea is there')
        await pg.screenshot(path='shots/op-p40-offline.png')
        await pg.keyboard.press('1'); await pg.wait_for_timeout(300)
        await pg.keyboard.type('Ozan'); await pg.keyboard.press('Enter'); await pg.keyboard.type('Tokyo'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(900)
        check(await ev(pg, "game().name + '|' + game().from") == 'Ozan|Tokyo' and await stage(pg) == 'gender', 'keyboard only, offline: 1, type, Enter, type, Enter')
        check('Tokyo’dan mı geldin' in await last_npc(pg), 'Tokyo’dan')
        await pg.keyboard.press('2'); await pg.wait_for_timeout(600); await pg.keyboard.press('2'); await pg.wait_for_timeout(600)
        check(await ev(pg, "game().gender + game().start + game().q.q1") == 'msomedone', 'keyboard: 2 = oğlum, 2 = biraz')
        await ctx.close()

        ctx, pg = await page()
        await pg.goto('file://' + PAGE + ''); await pg.wait_for_timeout(1000); await letter(pg)
        await ev(pg, "window.__HFAIL = 1"); await ayse(pg)
        await pg.fill('#gIn', 'merhaba teyze'); await pg.click('[data-act=g-send]'); await pg.wait_for_timeout(700)
        check('Send it again' in await ev(pg, "DLG.err") and await pg.input_value('#gIn') == 'merhaba teyze' and await ev(pg, "DLG.msgs.filter(m => m.who === 'me').length") == 0, 'AI down and no name in the line: it goes back in the box to resend, like any chat')
        await pg.fill('#gIn', '')
        await pg.fill('#gIn', 'Benim adım Lena'); await pg.click('[data-act=g-send]'); await pg.wait_for_timeout(900)
        check(await ev(pg, "game().name") == 'Lena' and await stage(pg) == 'from' and 'nerelisin' in await last_npc(pg), 'AI down: the local read still gets the name; she asks where from')
        await pg.screenshot(path='shots/op-p41-from.png')
        await pg.fill('#gIn', 'Viyanalıyım'); await pg.click('[data-act=g-send]'); await pg.wait_for_timeout(900)
        check(await ev(pg, "game().from") == 'Viyana' and await stage(pg) == 'gender', 'from: Viyanalıyım -> Viyana')
        await ctx.close()

        # ---- (e) saves that already have an identity: never asked again ----
        old = {'intro': 1, 'name': 'Deniz', 'from': 'Paris', 'gender': 'm', 'start': 'some', 'q': {}, 'xp': 30, 'tips': TIPS, 'map': 'village', 'pos': {'x': 5, 'y': 7}}
        ctx, pg = await page(seed(old))
        await pg.goto('file://' + PAGE + ''); await pg.wait_for_timeout(1300)
        await ev(pg, "openNpc(NPC.mehmet)"); await pg.wait_for_timeout(300)
        check(await ev(pg, "DLG.kind") == 'teach' and not await pg.query_selector('#dlg input'), 'old save, q1 open: Mehmet only points to Ayşe')
        await ayse(pg)
        check(await ev(pg, "DLG.opts[0].tr") == 'Benim adım Deniz. Paris’ten geliyorum.' and 'Türkçe söyle' in await last_npc(pg), 'old meet-card save: Ayşe asks to hear it in Turkish once, with your line ready')
        await pg.screenshot(path='shots/op-p50-oldsave.png')
        await pg.click('#dlg [data-act=g-sugg][data-i="0"]'); await pg.wait_for_timeout(900)
        check(await ev(pg, "DLG.kind") == 'reward' and await ev(pg, "game().gender + game().start") == 'msome', 'old save: no gender or level question, straight to the welcome')
        await ctx.close()
        done = {**old, 'q': {'q1': 'done', 'q2': 'done'}, 'career': 'ent'}
        ctx, pg = await page(seed(done))
        await pg.goto('file://' + PAGE + ''); await pg.wait_for_timeout(1300)
        await ev(pg, "openNpc(NPC.ayse)"); await pg.wait_for_timeout(300)
        check(not await ev(pg, "!!DLG.hello") and await ev(pg, "DLG.kind") != 'teach' or not await ev(pg, "DLG.t && DLG.t.point"), 'q1 done: no hello, no pointer')
        await ev(pg, "closeDlg(); openNpc(NPC.mehmet)"); await pg.wait_for_timeout(300)
        check(not (await ev(pg, "DLG.kind == 'teach' && !!DLG.t.point && /misafir/.test(DLG.t.line[0])")), 'q1 done: Mehmet does not greet you as a guest')
        await ctx.close()
        # walked off mid-chat after giving the name: she picks up, asks only what's missing
        mid = {'intro': 1, 'name': 'Elif', 'from': 'Berlin', 'hiName': 1, 'q': {}, 'xp': 10, 'tips': TIPS, 'map': 'village', 'pos': {'x': 5, 'y': 7}}
        ctx, pg = await page(seed(mid))
        await pg.goto('file://' + PAGE + ''); await pg.wait_for_timeout(1300)
        await ayse(pg)
        check(await stage(pg) == 'gender' and 'Adın ne' not in await last_npc(pg), 'resume: straight to kızım/oğlum, no repeat of Adın ne')
        await ctx.close()

        # ---- (f) the import link under "Türkçen nasıl?" comes back to Ayşe ----
        ctx, pg = await page()
        await pg.goto('file://' + PAGE + ''); await pg.wait_for_timeout(1000); await letter(pg)
        await ayse(pg)
        await pg.click('[data-act=g-hfill][data-v=who]'); await pg.fill('#hName', 'Mia'); await pg.click('[data-act=g-hsay]'); await pg.wait_for_timeout(900)
        await chip(pg, 'f'); await pg.click('[data-act=g-import]'); await pg.wait_for_timeout(300)
        check(await ev(pg, "DLG.kind") == 'import', 'Kelime listem var opens the import')
        await pg.click('[data-act=g-impsrc][data-v=list]'); await pg.fill('#impText', 'ev — house\nkitap — book\nsu — water'); await pg.click('[data-act=g-import-go]'); await pg.wait_for_timeout(1200)
        await pg.click('[data-act=g-impdone]'); await pg.wait_for_timeout(700)
        check(await ev(pg, "DLG.kind") == 'reward' and await ev(pg, "game().start") == 'some' and 'kelimelerini' in await ev(pg, "DLG.win[0]"), 'after the import she welcomes you (level from the list)')
        await ctx.close()

        print('FAILS', fails)
        print('ERRORS', errs + fails)
        await b.close()
asyncio.run(main())
