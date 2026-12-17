"""Verbs and adjectives, stage 3: adjective pairs at Mehmet's bakery and Gül's stall, the Fiiller shelf and the forms row.
- Mehmet asks "Taze ekmek mi, bayat ekmek mi?" (a noun you own, particles by harmony); you build "<choice> ekmek, lütfen" from
  tiles: the adjective must come first, either one is right; the first time, it is caught (a: card) and his reply fits the choice;
- the noun's word card then shows the adjective form (taze ekmek); one request a day per person; typing works;
- Gül asks about fruit you own (büyük / küçük, olgun / ham);
- Kelimelerim has a Fiiller chip once you own a verb or adjective; a verb's card shows its forms row, lit by your stones, the
  locked ones show the stone; Çalış starts a round with that card first;
- the storybook states render."""
import os, sys, asyncio, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import E, make_page, open_page, ROOT  # shared harness: engine/tests/lib/harness.py
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
SETUP = ("closeDlg(); const g=game(); g.intro=1; g.gender='f'; g.name='Deniz'; g.start='some'; g.career='ent'; g.pouch=999; g.xp=2400; g.q={q1:'done',q2:'done',q2b:'done',q3:'done'}; g.hiDone=1; "
         "g.seen={pouch:1,tame:1,selim:1,nhouse:1,road1:1,rwalk:1,necati:1,k_sofra:1}; g.nhouse=1; g.tips={move:1,grass:1,sparkle:1,talk:1,catch:1,menu:1,pouch:1,restless:1,energy:1}; "
         "g.walked=1; g.mornDay=dkey(); g.lastDay=dkey(); g.en=EMAX; g.runes={}; g.words={}; g.verbs={}; g.adjs={}; delete g.rica; g.act={}; persistGame(); W.noWander=1; hud(); "
         "['ekmek', 'karpuz', 'ayran'].forEach(t => catchWord(t, 'x')); closeDlg(); ''")


async def main():
    make_page(); fails = []
    def check(ok, what):
        print(('ok  ' if ok else 'FAIL'), what)
        if not ok: fails.append(what)
    async with open_page() as (pg, errs):
        ev = lambda s: pg.evaluate(E(s))
        await ev(SETUP)
        await pg.set_viewport_size({'width': 390, 'height': 844})

        # ---- Mehmet: taze or bayat (or sıcak / soğuk: one of his two a day)
        got = json.loads(await ev("(() => { const r = ricaFor('mehmet'); return JSON.stringify([npcMarker('mehmet'), r && r.id]); })()"))
        check(got[0] == '★' and got[1] in ('mehmet-taze', 'mehmet-sicak'), f'Mehmet has an adjective request ({got})')
        got = json.loads(await ev("(() => { closeDlg(); DLG = null; ricaShow(NPC.mehmet, ricaById('mehmet-taze'), 'ekmek', 'ask'); return JSON.stringify([DLG.line[0], DLG.t.words]); })()"))
        check(got == ['Taze ekmek mi, bayat ekmek mi?', ['Taze', 'Bayat', 'ekmek', 'lütfen']], f'he asks with your noun ({got})')
        h = await ev("$('#dlg').innerHTML")
        check('YENİ SIFAT' in h and 'taze ↔ bayat' in h, 'the card names the pair')
        await pg.screenshot(path='shots/s60-mehmet.png')
        got = await ev("(() => { ricaTile(2); const a = DLG.miss; ricaTile(1); ricaTile(0); ricaTile(2); ricaTile(3); return [a, DLG.phase, DLG.choice, DLG.said, DLG.reply[0]].join('|'); })()")
        check(got == '1|done|taze|Taze ekmek, lütfen.|Taze tabii! Daha yeni çıktı.', f'the adjective comes first; either is right; the reply fits ({got})')
        got = json.loads(await ev("JSON.stringify([adjOwned('taze'), adjOwned('bayat'), game().adjs.taze.n, !!S.cards['a:taze'], vUnit('a:taze').tr, !!game().words.taze])"))
        check(got == [True, False, 'ekmek', True, 'taze ekmek', False], f'taze is caught on ekmek, as an adjective ({got})')
        await ev("closeDlg(); ''")
        check(await ev("ricaFor('mehmet') === null && npcMarker('mehmet') !== '★'"), 'one request a day from Mehmet')
        await ev("bagOpen(); bagAct('g-bag-word', 'ekmek'); ''")
        check('taze ekmek' in await ev("$('#dlg').innerHTML"), 'ekmek’s card shows taze ekmek')
        await pg.screenshot(path='shots/s60-ekmek-card.png')
        await ev("closeDlg(); ''")
        got = await ev("(() => { DLG = null; ricaShow(NPC.mehmet, ricaById('mehmet-sicak'), 'ekmek', 'ask'); ricaTyped('soğuk ekmek lütfen'); const r = [DLG.phase, DLG.choice].join(','); closeDlg(); return r; })()")
        check(got == 'done,soğuk', f'typing the choice works ({got})')

        # ---- Gül
        got = json.loads(await ev("(() => { DLG = null; ricaShow(NPC.gul, ricaById('gul-buyuk'), 'karpuz', 'ask'); const a = DLG.line[0]; closeDlg(); const b = ricaAskLine(ricaById('gul-olgun'), 'karpuz')[0]; return JSON.stringify([a, b, ricaObjs(ricaById('gul-buyuk'))]); })()"))
        check(got[0] == 'Büyük karpuz mu, küçük karpuz mu?' and got[1] == 'Olgun karpuz mu, ham karpuz mu?' and got[2] == ['karpuz'], f'Gül asks about fruit you own ({got})')

        # ---- the Fiiller shelf and a verb's card
        got = await ev("(() => { game().runes = { iyor: 1 }; catchVerb('al', 'test', 'ekmek'); bagOpen(); bagAct('g-bag-chip', 'fiil'); const h = $('#dlg').innerHTML; return [/Fiiller/.test(h), /alıyorum/.test(h), /almak/.test(h), /taze ekmek/.test(h)].join(','); })()")
        check(got == 'true,true,true,true', f'the Fiiller shelf lists verbs (in a sentence form, the infinitive small) and adjectives ({got})')
        await pg.screenshot(path='shots/s60-shelf.png')
        got = json.loads(await ev("(() => { gameAct('g-vb-card', { dataset: { v: 'al' } }); const d = $('#dlg'); return JSON.stringify([d.querySelectorAll('.bg-forms .bg-fr:not(.lock)').length, d.querySelectorAll('.bg-forms .bg-fr.lock').length, /Ekmek alıyorum\\.|Ayran alıyorum\\.|Karpuz alıyorum\\./.test(d.innerHTML), !/Geçmiş Taşı/.test(d.innerHTML)]); })()"))
        check(got == [3, 3, True, True], f'the forms row: 3 lit (with iyor), 3 locked without naming unintroduced stones ({got})')
        await pg.screenshot(path='shots/s60-verb-card.png')
        got = await ev("(() => { bagAct('g-bag-stone'); const a = DLG.pocket; closeDlg(); trainStart({ ids: ['v:al'] }); const b = DLG.ids[0]; closeDlg(); return [a, b].join(','); })()")
        check(got == 'stones,v:al', f'a locked form opens the stones; Çalış starts with the verb ({got})')

        # ---- storybook states
        for w, hgt in ((390, 844), (1280, 800)):
            await pg.set_viewport_size({'width': w, 'height': hgt})
            bad = json.loads(await ev("(() => { const out = []; for (const [name, fn] of activity('verbs').sbk) { try { closeDlg(); DLG = fn(); if (!DLG) { out.push(name + ': no state'); continue; } dlgRender(); const d = $('#dlg .dbox'), r = d.getBoundingClientRect(); if (d.innerHTML.length < 200) out.push(name + ': empty'); if (r.bottom > innerHeight + 1 || r.top < 0) out.push(name + ': off screen'); } catch (e) { out.push(name + ': ' + e.message); } } closeDlg(); return JSON.stringify(out); })()"))
            check(bad == [], f'storybook states render at {w}px ({bad})')
            for k, nm in ((7, 'gul'), (9, 'verbcard')):
                await ev(f"closeDlg(); DLG = activity('verbs').sbk[{k}][1](); dlgRender(); ''")
                await pg.screenshot(path=f'shots/s60-sbk-{nm}-{w}.png')
        await ev("closeDlg(); ''")

        print('FAILS', fails)
        print('ERRORS', errs + fails)

asyncio.run(main())
