"""Verbs, stage 2: the request step (rica) — Ayşe's bakkal errand and Fatma Hanım's daily requests.
- after the bread, Ayşe has a ★ and asks "Bakkaldan ayran alır mısın?" (a food you own); you build "Tabii, ayran alırım." from tiles
  (a wrong order shows the line and shuffles); the first time, almak is caught (a v: card, not a word);
- Hüseyin then has the ★: "Ne lazım?" → "Ayran, lütfen." without the abil stone (typing works too), "Ayran alabilir miyim?" with it;
- back at Ayşe, the report: "Aldın mı?" → "Evet!" with no stones, "Evet, ayranı aldım." with past + accusative, "Ayran alıyor
  musun?" → "Evet, alıyorum." with only iyor; then the errand is done, she has no ★, and it never comes back (once);
- the report plays the first time for a verb, then only now and then;
- the story comes first: a person with a quest to give doesn't offer a request;
- Fatma: one request a day (al from Selin's pharmacy, or pişir in Zeynep's kitchen with -iyor), it counts as a daily request;
- every storybook state renders, on a phone and a desktop."""
import os, sys, asyncio, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import E, make_page, open_page, ROOT  # shared harness: engine/tests/lib/harness.py
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
SETUP = ("closeDlg(); const g=game(); g.intro=1; g.gender='f'; g.name='Deniz'; g.start='some'; g.career='ent'; g.pouch=999; g.xp=2400; g.q={q1:'done',q2:'done',q2b:'done'}; g.hiDone=1; "
         "g.seen={pouch:1,tame:1,selim:1,nhouse:1,road1:1,rwalk:1,necati:1,k_sofra:1}; g.nhouse=1; g.tips={move:1,grass:1,sparkle:1,talk:1,catch:1,menu:1,pouch:1,restless:1,energy:1}; "
         "g.walked=1; g.mornDay=dkey(); g.lastDay=dkey(); g.en=EMAX; g.runes={}; g.words={}; g.verbs={}; g.adjs={}; delete g.rica; g.act={}; persistGame(); W.noWander=1; hud(); "
         "['ayran', 'ekmek', 'çay'].forEach(t => catchWord(t, 'x')); closeDlg(); ''")
BUILD = "(() => { const D = DLG; D.t.words.forEach((_, i) => ricaTile(i)); return DLG.phase; })()"


async def main():
    make_page(); fails = []
    def check(ok, what):
        print(('ok  ' if ok else 'FAIL'), what)
        if not ok: fails.append(what)
    async with open_page() as (pg, errs):
        ev = lambda s: pg.evaluate(E(s))
        await ev(SETUP)
        await pg.set_viewport_size({'width': 390, 'height': 844})

        # ---- the ask
        check(await ev("npcMarker('ayse')") == '★', 'Ayşe has a ★ after the bread')
        got = json.loads(await ev("(() => { closeDlg(); DLG = null; openNpc(NPC.ayse); return JSON.stringify([DLG.kind, DLG.step, DLG.line[0], DLG.t.words, DLG.newVerb]); })()"))
        check(got == ['rica', 'ask', 'Bakkaldan ayran alır mısın?', ['Tabii', 'ayran', 'alırım'], 1], f'she asks with a food you own ({got})')
        h = await ev("$('#dlg').innerHTML")
        check('almak' in h and 'YENİ FİİL' in h and 'mo-tiles' in h, 'the card names the new verb (almak) and shows tiles')
        await pg.screenshot(path='shots/s59-ask.png')
        got = await ev("(() => { const D = DLG; [2, 1, 0].forEach(i => ricaTile(i)); return [D.phase, D.miss, /Şöyle de denir/.test($('#dlg').innerHTML)].join(','); })()")
        check(got == 'build,1,true', f'a wrong order shows the line and lets you build again ({got})')
        check(await ev(BUILD) == 'done', 'the right order answers')
        got = json.loads(await ev("JSON.stringify([verbOwned('al'), !!S.cards['v:al'], !game().words.al, game().rica && game().rica.step, game().rica && game().rica.o])"))
        check(got == [True, True, True, 'do', 'ayran'], f'almak is caught as a verb, the errand goes on to the shop ({got})')
        h = await ev("$('#dlg').innerHTML")
        check('Hüseyin’e git' in h, 'the card says where to go (Hüseyin’e git)')
        await ev("closeDlg(); ''")

        # ---- the shop
        check(await ev("npcMarker('huseyin')") == '★' and await ev("npcMarker('ayse')") != '★', 'Hüseyin has the ★ now')
        got = json.loads(await ev("(() => { DLG = null; openNpc(NPC.huseyin); return JSON.stringify([DLG.kind, DLG.step, DLG.line[0], DLG.t.words]); })()"))
        check(got == ['rica', 'do', 'Hoş geldiniz! Ne lazım?', ['Ayran', 'lütfen']], f'without the abil stone: "Ayran, lütfen." ({got})')
        await pg.screenshot(path='shots/s59-shop.png')
        got = await ev("(() => { ricaTyped('su lütfen'); const a = DLG.phase; ricaTyped('Ayran lütfen'); return [a, DLG.phase, game().rica && game().rica.step].join(','); })()")
        check(got == 'build,done,report', f'typing works (the wrong noun doesn’t) ({got})')
        await ev("closeDlg(); ''")

        # ---- the report (the first time for almak)
        got = json.loads(await ev("(() => { DLG = null; openNpc(NPC.ayse); return JSON.stringify([DLG.kind, DLG.step, DLG.line[0], DLG.t.words]); })()"))
        check(got == ['rica', 'report', 'Aldın mı?', ['Evet']], f'no stones: you hear "Aldın mı?" and say "Evet!" ({got})')
        await ev(BUILD)
        got = json.loads(await ev("JSON.stringify([!game().rica, !!actPeek('verbs').once.bakkal, game().verbs.al.rep, npcMarker('ayse') === '★', DLG.finished])"))
        check(got == [True, True, 1, False, 1], f'the errand is done, once ({got})')
        await ev("closeDlg(); ''")

        # ---- stones change what you say
        got = json.loads(await ev("(() => { game().runes = { abil: 1, past: 1, accusative: 1 }; const r = ricaById('bakkal'); return JSON.stringify([ricaTiles(r, 'ayran', 'do').tr, ricaTiles(r, 'ayran', 'do').words, ricaTiles(r, 'ayran', 'report').tr, ricaReportAsk(r, 'ayran')[0]]); })()"))
        check(got == ['Ayran alabilir miyim?', ['Ayran', 'alabilir', 'miyim'], 'Evet, ayranı aldım.', 'Aldın mı?'], f'with abil, past, accusative ({got})')
        got = json.loads(await ev("(() => { game().runes = { iyor: 1 }; const r = ricaById('bakkal'); return JSON.stringify([ricaReportAsk(r, 'ayran')[0], ricaTiles(r, 'ayran', 'report').tr]); })()"))
        check(got == ['Ayran alıyor musun?', 'Evet, alıyorum.'], f'with only iyor ({got})')
        got = await ev("(() => { const r = ricaById('bakkal'); let n = 0; for (let i = 1; i <= 60; i++) if (ricaWantsReport(r, '2027-01-' + i)) n++; game().verbs.al.rep = 0; const first = ricaWantsReport(r, '2027-01-02'); game().verbs.al.rep = 1; return [n, first].join(','); })()")
        n, first = got.split(',')
        check(5 <= int(n) <= 35 and first == 'true', f'the report plays the first time, then about one time in three ({n} of 60 days)')

        # ---- the story comes first
        got = await ev("(() => { const g = game(); g.act.verbs.once = {}; delete g.q.q2b; const a = ricaFree(NPC.ayse) && !!ricaFor('ayse'); g.q.q2b = 'done'; delete g.q.q3; return [a, ricaFree(NPC.hasan)].join(','); })()")
        check(got == 'false,false', f'no request while the story needs that person ({got})')

        # ---- Fatma's daily requests
        got = json.loads(await ev("(() => { const g = game(); g.q.l1 = 'done'; g.runes = { iyor: 1 }; delete g.rica; ['hamsi', 'ilaç'].forEach(t => catchWord(t, 'x')); closeDlg(); const r = ricaFor('fatma'); return JSON.stringify([!!r, r && r.id, npcMarker('fatma')]); })()"))
        check(got[0] and got[1] in ('fatma-ilac', 'fatma-pisir') and got[2] == '★', f'Fatma has a request today ({got})')
        got = json.loads(await ev("(() => { closeDlg(); DLG = null; const r = ricaById('fatma-pisir'); ricaShow(NPC.fatma, r, 'hamsi', 'ask'); const a = DLG.line[0]; " + BUILD.replace('(() => {', '').replace('return DLG.phase; })()', '') + " closeDlg(); DLG = null; ricaShow(NPC.zeynep, r, 'hamsi', 'do'); const b = DLG.t.tr; return JSON.stringify([a, b]); })()"))
        check(got == ['Hamsi pişirir misin?', 'Hamsi pişiriyorum.'], f'pişir: asked by Fatma, done in Zeynep’s kitchen with -iyor ({got})')
        got = await ev("(() => { " + BUILD.replace('(() => {', '').replace('return DLG.phase; })()', '') + " closeDlg(); DLG = null; openNpc(NPC.fatma); if (DLG && DLG.kind === 'rica' && DLG.step === 'report') { " + BUILD.replace('(() => {', '').replace('return DLG.phase; })()', '') + " closeDlg(); } return [!game().rica, (actPeek('daily').n || 0) >= 1, ricaFor('fatma') === null].join(','); })()")
        check(got == 'true,true,true', f'done counts as a daily request; one a day ({got})')
        got = await ev("ricaAskLine(ricaById('fatma-ilac'), 'ilaç')[0]")
        check(got == 'Eczaneden ilaç alır mısın?', f'the place is built in -DAn ({got})')

        # ---- storybook states, phone and desktop
        for w, hgt in ((390, 844), (1280, 800)):
            await pg.set_viewport_size({'width': w, 'height': hgt})
            bad = json.loads(await ev("(() => { const out = []; for (const [name, fn] of activity('verbs').sbk) { try { closeDlg(); DLG = fn(); dlgRender(); const d = $('#dlg .dbox'), r = d.getBoundingClientRect(); if (!/mo-|mo-said/.test(d.innerHTML)) out.push(name + ': empty'); if (r.bottom > innerHeight + 1 || r.top < 0) out.push(name + ': off screen'); } catch (e) { out.push(name + ': ' + e.message); } } closeDlg(); return JSON.stringify(out); })()"))
            check(bad == [], f'storybook states render at {w}px ({bad})')
            await ev("closeDlg(); DLG = activity('verbs').sbk[0][1](); dlgRender(); ''")
            await pg.screenshot(path=f'shots/s59-sbk-{w}.png')
            await ev("closeDlg(); DLG = activity('verbs').sbk[3][1](); dlgRender(); ''")
            await pg.screenshot(path=f'shots/s59-sbk-shop-{w}.png')
        await ev("closeDlg(); ''")

        print('FAILS', fails)
        print('ERRORS', errs + fails)

asyncio.run(main())
