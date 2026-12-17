"""Verbs and adjectives, stage 4: story quests name verbs, every requester has a daily request, Cümle kur at the trainers.
- every story quest in QUEST_VERBS exists and together they name all 30 verbs; winning one catches its verbs (with a toast);
  a save that finished quests before gets their verbs quietly (questVerbsCatchUp, on a new day);
- a to / from / at verb (git, gel, otur…) doesn't train before the cases stone;
- each daily request builds its ask with harmony; one-step requests end at your answer and count as a daily request;
  "Pencereyi açar mısın?" is heard with the accusative and answered "Tabii, açarım." until you own that stone;
- a trainer offers Cümle kur once you own a verb: hear a sentence of yours, build it from its words; right answers review the
  card and its noun; a round ends with a count;
- the storybook states render."""
import os, sys, asyncio, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'engine', 'tests', 'lib'))
from harness import E, make_page, open_page, ROOT  # shared harness: engine/tests/lib/harness.py
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
SETUP = ("closeDlg(); const g=game(); g.intro=1; g.gender='f'; g.name='Deniz'; g.start='some'; g.career='ent'; g.pouch=999; g.xp=2400; g.q={q1:'done',q2:'done',q2b:'done'}; g.hiDone=1; "
         "g.seen={pouch:1,tame:1,selim:1,nhouse:1,road1:1,rwalk:1,necati:1,k_sofra:1}; g.nhouse=1; g.tips={move:1,grass:1,sparkle:1,talk:1,catch:1,menu:1,pouch:1,restless:1,energy:1}; "
         "g.walked=1; g.mornDay=dkey(); g.lastDay=dkey(); g.en=EMAX; g.runes={}; g.words={}; g.verbs={}; g.adjs={}; delete g.rica; g.act={}; persistGame(); W.noWander=1; hud(); "
         "['ekmek', 'çay', 'pencere', 'su', 'pazar'].forEach(t => catchWord(t, 'x')); closeDlg(); ''")


async def main():
    make_page(); fails = []
    def check(ok, what):
        print(('ok  ' if ok else 'FAIL'), what)
        if not ok: fails.append(what)
    async with open_page() as (pg, errs):
        ev = lambda s: pg.evaluate(E(s))
        await ev(SETUP)
        await pg.set_viewport_size({'width': 390, 'height': 844})

        # ---- quests name verbs
        got = json.loads(await ev("JSON.stringify([Object.keys(QUEST_VERBS).filter(q => !QMAP[q]), VLIST.filter(v => !Object.values(QUEST_VERBS).some(l => l.includes(v.id))).map(v => v.id)])"))
        check(got == [[], []], f'every quest exists and all 30 verbs are named by a quest ({got})')
        got = await ev("(() => { const q = QMAP.q3; DLG = { kind: 'quest', n: NPC[q.npc], q, msgs: [{ who: 'me', tr: 'x', score: 3 }], opts: [] }; DLG.grade = 'good'; questWin(q.win); closeDlg(); return [verbOwned('iç'), game().verbs['iç'].src].join(','); })()")
        check(got == 'true,q3', f'winning q3 catches içmek ({got})')
        got = await ev("(() => { questVerbsCatchUp(); return [verbOwned('al'), verbOwned('ye'), !verbOwned('çalış')].join(','); })()")
        check(got == 'true,true,true', f'quests already done give their verbs quietly ({got})')

        # ---- dat / abl / loc verbs wait for the cases stone
        got = await ev("(() => { catchVerb('git', 'test', 'pazar'); const a = vUnit('v:git'); game().runes = { cases: 1 }; const b = vUnit('v:git'); game().runes = {}; return [a === null, b && b.tr].join(','); })()")
        check(got == 'true,Pazara giderim.', f'gitmek trains only with the cases stone ({got})')

        # ---- daily requests for everyone
        bad = json.loads(await ev("(() => { const out = []; for (const r of RICAS) { if (!NPC[r.npc]) { out.push(r.id + ': no person'); continue; } if (r.adjs) continue; const v = VERB[r.v]; const o = r.objs.find(t => WDX[t]); if (!o) { out.push(r.id + ': no noun'); continue; } const a = ricaAskLine(r, o)[0], m = a.match(/(\\S+) (m[ıiuü])\\S*\\?$/); if (!m || E.mI(m[1]) !== m[2]) out.push(r.id + ': ' + a); for (const t of r.objs) if (!WDX[t] || !v.objs.includes(t)) out.push(r.id + ': unknown ' + t); } return JSON.stringify(out); })()"))
        check(bad == [], f'every request builds its ask with harmony ({bad})')
        check(await ev("RICAS.filter(r => r.daily).map(r => r.npc).filter((x, i, a) => a.indexOf(x) === i).length") >= 15, 'at least 15 people have daily requests')
        got = json.loads(await ev("(() => { const r = ricaById('zeynep-aç'); const a = [ricaAskLine(r, 'pencere')[0], ricaTiles(r, 'pencere', 'ask').tr]; game().runes = { accusative: 1 }; a.push(ricaTiles(r, 'pencere', 'ask').tr); game().runes = {}; return JSON.stringify(a); })()"))
        check(got == ['Pencereyi açar mısın?', 'Tabii, açarım.', 'Tabii, pencereyi açarım.'], f'a specific object: heard with -(y)I, said with it once you own the stone ({got})')
        got = await ev("(() => { game().q.q3 = 'done'; const r = ricaFor('hasan'); if (!r) return 'none'; closeDlg(); DLG = null; ricaShow(NPC.hasan, r, ricaObjs(r)[0], 'ask'); const a = DLG.line[0]; DLG.t.words.forEach((_, i) => ricaTile(i)); const out = [r.id, a, DLG.phase, !game().rica, (actPeek('daily').n || 0)].join('|'); closeDlg(); return out; })()")
        check(got.startswith('hasan-iç|') and '|done|true|1' in got and ' içer misin?' in got, f'Hasan’s one-step request ends at your answer and counts ({got})')
        h = await ev("(() => { DLG = null; ricaShow(NPC.zeynep, ricaById('zeynep-aç'), 'pencere', 'ask'); return $('#dlg').innerHTML; })()")
        await pg.screenshot(path='shots/s61-zeynep.png')
        await ev("closeDlg(); ''")

        # ---- Cümle kur at the trainer
        got = await ev("(() => { const n = Object.values(NPC).find(n => n.trainer); return n ? /g-kur/.test(actPractice(n)) : 'no trainer'; })()")
        check(got is True, f'a trainer offers Cümle kur ({got})')
        got = json.loads(await ev("(() => { kurStart(['v:al', 'v:ye']); const D = DLG; const a = [D.kind, D.words.length >= 2, D.order.join() !== D.words.map((_, i) => i).join()]; D.words.forEach((_, i) => kurTile(i)); a.push(D.phase, D.ok); kurNext(); [...DLG.words.keys()].reverse().forEach(i => kurTile(i)); a.push(DLG.ok); kurNext(); a.push(DLG.phase, DLG.right, actPeek('verbs').kur); return JSON.stringify(a); })()"))
        check(got == ['kur', True, True, 'res', True, False, 'done', 1, 1], f'hear it, build it; right and wrong; the round ends ({got})')
        await ev("kurStart(['v:al']); ''")
        await pg.screenshot(path='shots/s61-kur.png')
        await ev("closeDlg(); ''")

        # ---- storybook states
        for w, hgt in ((390, 844), (1280, 800)):
            await pg.set_viewport_size({'width': w, 'height': hgt})
            bad = json.loads(await ev("(() => { const out = []; for (const [name, fn] of activity('verbs').sbk) { try { closeDlg(); DLG = fn(); if (!DLG) { out.push(name + ': no state'); continue; } dlgRender(); const d = $('#dlg .dbox'), r = d.getBoundingClientRect(); if (d.innerHTML.length < 200) out.push(name + ': empty'); if (r.bottom > innerHeight + 1 || r.top < 0) out.push(name + ': off screen'); } catch (e) { out.push(name + ': ' + e.message); } } closeDlg(); return JSON.stringify(out); })()"))
            check(bad == [], f'storybook states render at {w}px ({bad})')
        await ev("closeDlg(); ''")

        print('FAILS', fails)
        print('ERRORS', errs + fails)

asyncio.run(main())
