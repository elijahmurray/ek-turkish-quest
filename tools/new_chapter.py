"""Scaffold a new chapter around an existing hub area.

    python3 tools/new_chapter.py cove --game nazar-tr --n 4 --hub cove --prefix c [--name 'Koy' --sub 'the cove'] [--after l6] [--dry-run]

Writes games/<game>/chapters/<id>/:
  people.js   two people (a host: greeter, trainer and quest-giver; a guest who teaches the lesson pieces), placed on
              free tiles near the hub's spawn and pushed into MAPS.<hub>.NPCS          → slot pack.quests
  quests.js   one example quest using every field (giver/give/accept, opts, win, nudge, learn, words, stage + steps
              with ok / chips / no / miss / then)                                        → slot pack.quests
  story.js    QUEST_WHY, PIECES (by + hook), VLINES, ENCPOOL (4 moments), NPCX, TRADE, AMB for the two people → slot pack.story
  pages.js    a PAGES entry for the quest (the book page its keeper hands over)          → slot pack.story
  chapter.js  defineChapter() with TODO arrive and end cards                              → slot pack.story (last)
and adds the id to game.json "chapters". If another chapter holds the hub (new_area.py adds an area to its neighbour's
chapter), the hub moves to this one. The quest comes after --after (default: the previous chapter's finale; with none,
it is a side quest so it can't take over the main thread). Builds and runs registry_check (unless --no-check).
Every line marked TODO is placeholder copy: rewrite it in the pack's voice (Nazar: games/nazar-tr/docs/STORY_BIBLE.md)."""
import argparse, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scaffold_lib import ROOT, Plan, check_id, default_game, die, finish, js_str, load_game, page_eval, pack_path, slot_insert  # noqa: E402

DATA = r"""(() => { const id = %s, h = MAPS[id], holder = CHAPTERS.find(c => c.areas.includes(id));
  return { maps: Object.keys(MAPS), npcs: Object.keys(NPC), quests: QUESTS.map(q => q.id),
    chapters: CHAPTERS.map(c => ({ id: c.id, n: c.n, finale: chFinales(c), prefix: [].concat(c.quests.prefix || []), hub: c.hub, local: Object.keys(c.local || {}) })),
    holder: holder ? holder.id : null,
    hub: h ? { w: h.w, h: h.h, name: h.name, parent: h.parent || null, spawn: h.spawn, TER: h.TER.map(r => Array.from(r).join('')),
      SOLID: h.SOLID.map(r => Array.from(r, Boolean)), npcs: (h.NPCS || []).map(n => [n.x, n.y]),
      exits: LINKS.filter(l => l.ends.includes(id)).flatMap(l => atList(l, id)) } : null }; })()"""


def free_tiles(hub, n=2):
    """n tiles for people: open ground (all 8 neighbours walkable, not a path), reachable, near the spawn, apart."""
    W, H, S, T = hub['w'], hub['h'], hub['SOLID'], hub['TER']
    taken = {tuple(p) for p in hub['npcs']} | {tuple(e) for e in hub['exits']}
    sx, sy = hub['spawn'][:2]
    seen = {(sx, sy)}; q = [(sx, sy)]
    while q:
        x, y = q.pop()
        for a, b in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= a < W and 0 <= b < H and (a, b) not in seen and not S[b][a] and (a, b) not in taken:
                seen.add((a, b)); q.append((a, b))
    def open_ground(x, y):
        return all(0 <= x + i < W and 0 <= y + j < H and not S[y + j][x + i] and T[y + j][x + i] not in 'pr' and (x + i, y + j) not in taken
                   for i in (-1, 0, 1) for j in (-1, 0, 1))
    c = sorted((abs(x - sx) + abs(y - sy), x, y) for (x, y) in seen if 2 <= abs(x - sx) + abs(y - sy) and open_ground(x, y))
    out = []
    for _, x, y in c:
        if all(abs(x - a) + abs(y - b) >= 3 for a, b in out): out.append((x, y))
        if len(out) == n: return out
    return None


def chapter_file(gid, ch):
    d = os.path.join(ROOT, 'games', gid, 'chapters')
    for x in sorted(os.listdir(d)):
        rel = pack_path(gid, 'chapters', x, 'chapter.js')
        p = os.path.join(ROOT, rel)
        if os.path.isfile(p):
            with open(p, encoding='utf-8') as f: t = f.read()
            if re.search(r"defineChapter\(\{\s*id:\s*'" + re.escape(ch) + "'", t): return rel, t
    die(f'no chapters/*/chapter.js defines chapter {ch}')


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0], formatter_class=argparse.RawDescriptionHelpFormatter, epilog=__doc__)
    ap.add_argument('id')
    ap.add_argument('--game', default=None)
    ap.add_argument('--n', type=int, required=True, help='the chapter number (its order)')
    ap.add_argument('--hub', required=True, help='an existing area (tools/new_area.py makes one)')
    ap.add_argument('--prefix', required=True, help='quest id prefix, e.g. c → c1, c2 …')
    ap.add_argument('--name', help='chapter name (default: the hub area\'s name)')
    ap.add_argument('--sub', help='a few English words under the name (default: the id)')
    ap.add_argument('--after', help='quest id the chapter opens after (default: the previous chapter\'s finale; "none" = a side quest)')
    ap.add_argument('--dry-run', action='store_true')
    ap.add_argument('--no-check', action='store_true')
    a = ap.parse_args()
    gid = a.game or default_game(); load_game(gid)
    cid = check_id('chapter', a.id)
    pf = a.prefix
    if not re.match(r'^[a-z][a-z0-9_]*$', pf): die('--prefix must be lowercase letters/digits')
    folder = pack_path(gid, 'chapters', cid)
    if os.path.exists(os.path.join(ROOT, folder)): die(f'{folder} already exists')
    d = page_eval(gid, DATA % js_str(a.hub))
    if any(c['id'] == cid for c in d['chapters']): die(f'chapter {cid} already exists')
    if any(c['n'] == a.n for c in d['chapters']): die(f'chapter number {a.n} is taken ({", ".join(c["id"] + "=" + str(c["n"]) for c in d["chapters"])})')
    hub = d['hub']
    if not hub: die(f'no area {a.hub} (areas: {", ".join(d["maps"])}); make one with tools/new_area.py')
    if hub['parent']: die(f'{a.hub} is an interior; a hub is an outdoor area')
    clash = [q for q in d['quests'] if q.startswith(pf)]
    if clash: die(f'quest ids already start with {pf!r}: {", ".join(clash[:6])}; pick another --prefix')
    if any(p.startswith(pf) or pf.startswith(p) for c in d['chapters'] for p in c['prefix']): die(f'--prefix {pf!r} overlaps another chapter\'s prefix')
    host, guest = f'{cid}_host', f'{cid}_guest'
    for x in (host, guest):
        if x in d['npcs']: die(f'person {x} already exists')
    spots = free_tiles(hub)
    if not spots: die(f'no free open ground near {a.hub}\'s spawn for two people; make the area bigger or place them by hand')
    (hx, hy), (gx, gy) = spots
    prev = sorted((c for c in d['chapters'] if c['n'] < a.n), key=lambda c: c['n'])
    after = a.after if a.after not in (None, 'none') else (prev[-1]['finale'][0] if a.after is None and prev and prev[-1]['finale'] else None)
    if after and after not in d['quests']: die(f'--after {after} is not a quest')
    side = after is None
    name = a.name or hub['name'] or cid
    sub = a.sub or cid.replace('_', ' ')
    q1 = f'{pf}1'
    CID = cid.upper()
    hubs = js_str(a.hub)

    plan = Plan()
    plan.add(f'{folder}/people.js', f"""/* ================= Chapter {a.n} · {name}: its people (made by tools/new_chapter.py). Loaded in the pack.quests slot: after the
   areas (it adds the people to MAPS.{a.hub}.NPCS) and before engine/core/talk.js. Fields: id, x, y (their home tile; they
   wander unless stay: 1), name, sub (a few words under the name), where (how the objective tells you to find them),
   look (sprite colours: hair | scarf | cap, shirt, pants, skin, optional apron, stache, tie, long, kid, pack), role
   (who they are, for the AI: age, job, temperament, sen/siz, catchphrases, what they talk about). ================= */
const {CID}_NPCS = [
  {{ id: {js_str(host)}, x: {hx}, y: {hy}, name: 'TODO Ev sahibi', sub: 'TODO · host', where: {js_str(f'TODO: where in {name} they stand')},
    look: {{ hair: '#3a2418', shirt: '#2f8f6f', pants: '#3a3a44', skin: '#e2a87f' }},
    role: 'TODO: who the host is, for the AI (age, job, temperament, sen or siz, two or three catchphrases, what they talk about)' }},
  {{ id: {js_str(guest)}, x: {gx}, y: {gy}, name: 'TODO Misafir', sub: 'TODO · guest', where: {js_str(f'TODO: where in {name} they stand')},
    look: {{ cap: '#2f4a6b', shirt: '#e0533a', pants: '#4a5a6a', skin: '#c98d66' }},
    role: 'TODO: who the guest is, for the AI' }},
];
{CID}_NPCS.forEach(n => {{ NPC[n.id] = n; MAPS[{hubs}].NPCS.push(n); }});
""")
    plan.add(f'{folder}/quests.js', f"""/* ================= Chapter {a.n} · {name}: its quests (made by tools/new_chapter.py). Loaded in the pack.quests slot, before
   engine/core/talk.js builds QMAP from QUESTS. Quest ids start with '{pf}' (chapterCheck). The list order is the story order.
   A quest: {{ id, map (its area), npc (who you say it to), giver? (who asks you first: give / accept), after: [quest ids],
     lv (level gate), xp, title, goal (what the player sees), success (what the AI checks), open (the npc's first line),
     opts: [[tr, en, right?], …] (reply ideas), win (the npc's line when it's done), nudge (when you drift), learn: [[tr, en], …]
     (the phrases on the reward card), words: [WORDS ids caught on the win], side?: 1 (not on the main thread),
     stage + steps (the beginner version, below), plus optional react, boss, rune, stones, sgate, career, tier }}. ================= */
const {CID}_QUESTS = [
  {{ id: {js_str(q1)}, map: {hubs}, npc: {js_str(host)}, giver: {js_str(guest)}, after: [{js_str(after) if after else ''}], lv: 1, xp: 100,{' side: 1, /* no --after: a side quest until the story points here */' if side else ''}
    title: 'TODO Merhaba',
    give: ['TODO: Ev sahibiyle tanıştın mı? Git, merhaba de!', 'TODO: Have you met the host? Go and say hello!'], accept: ['Tamam, gidiyorum!', 'Okay, I’m going!'],
    goal: 'TODO: Say hello to the host and tell them your name.',
    success: 'TODO: the learner greeted the host (merhaba / selam) and said their name (adım … / ben …)',
    open: ['TODO: Merhaba! Hoş geldin. Sen kimsin?', 'TODO: Hello! Welcome. Who are you?'],
    opts: [['Merhaba! Benim adım Deniz.', 'Hello! My name is Deniz.', 1], ['Güle güle!', 'Goodbye!', 0], ['Afiyet olsun!', 'Enjoy your meal!', 0]],
    win: ['TODO: Memnun oldum! Hoş geldin.', 'TODO: Nice to meet you! Welcome.'],
    nudge: ['TODO: Adın ne?', 'TODO: What’s your name?'],
    learn: [['Merhaba!', 'Hello!'], ['Benim adım …', 'My name is …'], ['Memnun oldum.', 'Nice to meet you.']],
    words: [],
    /* the beginner version (tier 0–1): stage 1 a word · 2 word + suffix or number · 3 a fixed phrase · 4 a short sentence.
       Each step passes when the line holds one of `ok` (at a word start; 'x$' = the whole word; '#num' = any number);
       `no` answers a wrong-but-reasonable word, `miss` re-asks, `then` is the npc's answer plus the next step's ask. */
    stage: 3,
    steps: [
      {{ ok: ['merhaba', 'selam'], chips: [['Merhaba!', 'Hello!'], ['Selam!', 'Hi!'], ['Güle güle!', 'Goodbye!']],
        no: {{ 'güle': ['TODO: Daha yeni geldin! Merhaba de.', 'TODO: You just got here! Say hello.'] }},
        miss: ['TODO: Merhaba de, hadi!', 'TODO: Say hello, go on!'],
        then: ['TODO: Merhaba! Adın ne?', 'TODO: Hello! What’s your name?'] }},
      {{ ok: ['adım', 'ben'], chips: [['Benim adım {{ad}}.', 'My name is … (your name).'], ['Ben Deniz.', 'I’m Deniz.'], ['Merhaba!', 'Hello!']],
        miss: ['TODO: Adın ne? “Adım …” de.', 'TODO: What’s your name? Say “Adım …”.'] }},
    ] }},
];
QUESTS.push(...{CID}_QUESTS);
""")
    plan.add(f'{folder}/story.js', f"""/* ================= Chapter {a.n} · {name}: its story data (made by tools/new_chapter.py). Shapes: engine/core/story_shapes.js;
   storyCheck() (registry_check) checks them. Loaded in the pack.story slot: after story_shapes.js, before story_engine.js
   (which wires tokens, ENCPOOL and AMB pools for everyone in these tables when it loads). Tokens: {{ad}} {{abi}} {{oğlum}} … ================= */

/* the three-line spine of each quest, shown when it is offered */
Object.assign(QUEST_WHY, {{
  {q1}: {{ need: ['TODO: Ev sahibi yeni gelenleri tanımak ister.', 'TODO: The host likes to meet newcomers.'],
        why: ['TODO: Sen yenisin.', 'TODO: You’re new here.'],
        change: ['TODO: Artık burada bir dostun var.', 'TODO: Now you have a friend here.'] }},
}});

/* the lines YOU will say in a quest, taught one per visit by other people (never by the quest's npc), each with a hook in their voice */
{{
  const P = (tr, en, hooks) => ({{ tr, en, by: Object.keys(hooks), hook: hooks }});
  Object.assign(PIECES, {{
    {q1}: [
      P('Merhaba!', 'Hello!', {{ {guest}: ['TODO: Burada herkes böyle selam verir:', 'TODO: Everyone says hello like this here:'] }}),
      P('Benim adım {{ad}}.', 'My name is … (your name).', {{ {guest}: ['TODO: Adını söyle, şöyle:', 'TODO: Say your name, like this:'] }}),
      P('Memnun oldum.', 'Nice to meet you.', {{ {guest}: ['TODO: Sonunda bunu de:', 'TODO: At the end, say this:'] }}),
    ],
  }});
}}

/* each person's own versions of the shared lines */
Object.assign(VLINES, {{
  {host}: {{ meet: ['TODO: Merhaba, hoş geldin!', 'TODO: Hello, welcome!'], bye: ['TODO: Görüşürüz!', 'TODO: See you!'],
    gate: ['TODO: Biraz daha Türkçe öğren, sonra gel.', 'TODO: Learn a bit more Turkish, then come back.'],
    point: ['TODO: {{kim}}’e sor. {{nerede}}.', 'TODO: Ask {{kim}}. {{nerede}}.'], help: ['TODO: Türkçe söyle… şöyle de:', 'TODO: Say it in Turkish… try this:'] }},
  {guest}: {{ meet: ['TODO: Selam!', 'TODO: Hi!'], bye: ['TODO: Hadi, görüşürüz!', 'TODO: Okay, see you!'] }},
}});

/* quick reactions: ≥4 moments per person, one a day; opts = [right, wrong, wrong], the wrong ones real formulas that are wrong HERE */
Object.assign(ENCPOOL, {{
  {host}: [
    {{ sit: 'TODO: They hand you a glass of tea.', line: ['Buyur, çayın.', 'Here’s your tea.'], opts: ['Teşekkürler!', 'Afiyet olsun!', 'Geçmiş olsun!'], gloss: 'Thanks!', tip: 'Teşekkürler: thanks.' }},
    {{ sit: 'TODO: You are leaving.', line: ['Hadi, görüşürüz!', 'Okay, see you!'], opts: ['Görüşürüz!', 'Hoş geldin!', 'Kolay gelsin!'], gloss: 'See you!', tip: 'Görüşürüz: see you.' }},
    {{ sit: 'TODO: They sneeze.', line: ['Hapşu!', 'Achoo!'], opts: ['Çok yaşa!', 'Afiyet olsun!', 'Hoş bulduk!'], gloss: 'Bless you!', tip: 'Çok yaşa: bless you (lit. live long).' }},
    {{ sit: 'TODO: You meet them in the morning.', line: ['Günaydın!', 'Good morning!'], opts: ['Günaydın!', 'İyi geceler!', 'Güle güle!'], gloss: 'Good morning!', tip: 'Günaydın: good morning.' }},
  ],
}});

/* for the AI: sen / siz, and what they know (one line) */
Object.assign(NPCX, {{
  {host}: {{ reg: 'sen', knows: 'TODO: what the host knows about the story, one line' }},
  {guest}: {{ reg: 'siz→sen', knows: 'TODO: what the guest knows, one line' }},
}});

/* words of the day from a person's own life, when no lesson piece fits them */
Object.assign(TRADE, {{
  {guest}: [{{ tr: 'TODO yol', en: 'TODO road', hook: ['TODO: Bu kelimeyi bil:', 'TODO: Know this word:'] }}],
}});

/* what they say when you walk up (a plain [tr, en], or {{ 0: tr, 1: en, pool: [{{ tr, en, after?, time? }}] }} to rotate) */
Object.assign(AMB, {{
  {host}: ['TODO: Merhaba! Nasılsın?', 'TODO: Hello! How are you?'],
  {guest}: ['TODO: Selam! Güzel bir gün, değil mi?', 'TODO: Hi! Lovely day, isn’t it?'],
}});
""")
    plan.add(f'{folder}/pages.js', f"""/* ================= Chapter {a.n} · {name}: the book's pages (made by tools/new_chapter.py). Shape: engine/core/story_shapes.js
   (PAGES[qid] = {{ by, title: [tr, en], lines: [[tr, en], …], found?: [tr, en] }}): handed over when you win quest qid, by its
   keeper. 2–4 short lines, the quest's key phrase in them. Loaded in the pack.story slot. ================= */
Object.assign(PAGES, {{
  {q1}: {{
    by: {js_str(host)}, found: ['TODO: Bu sayfa bendeydi. Al, senin.', 'TODO: I had this page. Here, it’s yours.'],
    title: ['TODO Merhaba', 'TODO Hello'],
    lines: [
      ['TODO: Burada herkes “merhaba” der.', 'TODO: Everyone here says “merhaba”.'],
      ['TODO: Ben de dedim: “Merhaba, benim adım …”', 'TODO: So I said: “Hello, my name is …”'],
    ],
  }},
}});
""")
    unlock = f"() => qDone({js_str(after)})" if after else '() => true'
    plan.add(f'{folder}/chapter.js', f"""/* Chapter {a.n} · {name} (made by tools/new_chapter.py). The registry and every field: engine/core/chapters.js; chapterCheck()
   (registry_check) checks it. Loaded last in the pack.story slot, so it can point at card data from the story files. */
defineChapter({{
  id: {js_str(cid)}, n: {a.n}, name: {js_str(name)}, sub: {js_str(sub)}, lockedLabel: {js_str(f'after {after}' if after else 'later')}, unlock: {unlock},
  areas: [{hubs}], hub: {hubs},
  quests: {{ prefix: {js_str(pf)}, finale: {js_str(q1)} }},          /* finaleBy: 'story' when a STORY beat ends it (chapterEndLater) */
  greeter: {js_str(host)}, morning: ['Günaydın{{n}}! TODO', 'Good morning{{n}}! TODO'],
  trainer: {{ npc: {js_str(host)}, place: {js_str(f'TODO: where in {name} you train')} }},
  doneText: 'TODO: what the objective says when this chapter is done',
  cards: {{
    arrive: {{ plate: {js_str(f'Chapter {a.n} · {name}')}, p: ['TODO: the arrival card: two or three short lines about where you are.'], btn: 'Hadi bakalım ▶' }},
    end: {{ lead: {js_str(f'Chapter {a.n} complete')}, h2: {js_str(name)}, p: 'TODO: the end card: what you did here, and what comes next.', btn: 'Devam ▶' }},
  }},
  map: {{ en: {js_str(sub)} }}, book: {{ name: {js_str(name)} }},
}});
""")
    g = load_game(gid)
    for f in ('people.js', 'quests.js'): slot_insert(g, 'pack.quests', f'chapters/{cid}/{f}')
    for f in ('story.js', 'pages.js', 'chapter.js'): slot_insert(g, 'pack.story', f'chapters/{cid}/{f}')
    if cid not in g.setdefault('chapters', []): g['chapters'].append(cid)
    plan.set_json(pack_path(gid, 'game.json'), g, 'slots pack.quests + pack.story, chapters')
    if d['holder']:
        h = next(c for c in d['chapters'] if c['id'] == d['holder'])
        if h['hub'] == a.hub: die(f'{a.hub} is the hub of chapter {h["id"]}; pick another hub')
        if a.hub in h['local']: die(f'chapter {h["id"]} has local.{a.hub}; move it by hand')
        crel, ctext = chapter_file(gid, h['id'])
        m = re.search(r'areas:\s*\[([^\]]*)\]', ctext)
        items = [x.strip() for x in m.group(1).split(',') if x.strip()]
        if js_str(a.hub) not in items: die(f'{crel}: cannot find {a.hub} in its areas list; move it by hand')
        plan.edit(crel, m.group(0), 'areas: [' + ', '.join(x for x in items if x != js_str(a.hub)) + ']', f'move {a.hub} out of chapter {h["id"]}')
    if not plan.apply(a.dry_run): return 0
    return finish(gid, [
        f'write it: every TODO in {folder}/ (the cards in chapter.js show in the game and in the storybook, `)',
        f'people: rename {host} / {guest} (ids are in saves once shipped), give them a NPC_VOICE, REST, MYCHATS, ENCW if they need one',
        f'more quests: add to {CID}_QUESTS (ids {pf}2, {pf}3 …), each with PIECES / QUEST_WHY / PAGES; move `finale` to the last one',
        'the world changed (two people): python3 engine/tests/world_snapshot.py --update after checking the diff',
        f'play it: python3 build.py, then travel to {a.hub} (fast travel in the bag, or __ek("travel(\'{a.hub}\')") in a test)'], check=not a.no_check)


if __name__ == '__main__':
    sys.exit(main())
