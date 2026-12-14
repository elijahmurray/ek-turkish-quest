"""Scaffold a new outdoor area, linked on foot to an existing one.

    python3 tools/new_area.py cove --game nazar-tr --w 24 --h 16 --link road:n [--name 'Koy' --en 'the cove'] [--chapter village] [--dry-run]

Writes games/<game>/world/areas/<id>.js: a defineArea() with a grass grid inside a visible natural border (a tree
line by default, --border o for olives, K for cliff rocks: the edges rule, docs/EXTENDING.md §6), one exit on the
side facing <area> with a path to the middle and a painted signpost, empty buildings / decor / npcs, and a `resources`
skeleton. Then:
- opens one tile in <area>'s <edge> edge (a tree/olive/rock at the edge whose inner neighbour you can reach from the
  spawn, nearest the middle of that edge) and appends a walk link (with wayposts at both ends) to world/links.js;
- lists the file in game.json (slot pack.areas, before world/links.js) and in "areas";
- adds the area to the chapter that holds <area> (or --chapter; --chapter none leaves it out: then new_chapter.py
  --hub <id> must give it a chapter before registry_check passes).
Builds the pack and runs engine/tests/registry_check.py (unless --no-check). Refuses to overwrite anything.
Reading <area>'s map needs Playwright (the page is built and read once)."""
import argparse, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scaffold_lib import ROOT, Plan, check_id, default_game, die, finish, js_str, load_game, page_eval, pack_path, slot_insert, game_json_text  # noqa: E402

OPP = {'n': 's', 's': 'n', 'e': 'w', 'w': 'e'}
CARVE = 'ToK'  # border tiles a path may be cut through

DATA = r"""(() => { const id = %s, m = MAPS[id]; if (!m) return { maps: Object.keys(MAPS) };
  const ch = CHAPTERS.find(c => c.areas.includes(id));
  return { maps: Object.keys(MAPS), w: m.w, h: m.h, name: m.name, parent: m.parent || null, spawn: m.spawn,
    TER: m.TER.map(r => Array.from(r).join('')), SOLID: m.SOLID.map(r => Array.from(r, Boolean)),
    npcs: (m.NPCS || []).map(n => [n.x, n.y]), chapter: ch ? ch.id : null,
    exits: LINKS.filter(l => l.kind === 'walk').flatMap(l => atList(l, id)) }; })()"""


def reach(d):
    """Tiles reachable from the spawn, people counted as obstacles (as worldCheck's link-edge check does)."""
    W, H, S = d['w'], d['h'], d['SOLID']
    ppl = {tuple(p) for p in d['npcs']}
    start = tuple(d['spawn'][:2]); seen = {start}; q = [start]
    while q:
        x, y = q.pop()
        for a, b in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= a < W and 0 <= b < H and (a, b) not in seen and not S[b][a] and (a, b) not in ppl:
                seen.add((a, b)); q.append((a, b))
    return seen


def pick_edge(d, edge):
    """(edge tile, inner tile) to open in the other area: the inner tile is reachable, the edge tile is a border tile."""
    W, H, T = d['w'], d['h'], d['TER']
    R = reach(d)
    taken = {tuple(t) for t in d['exits']}
    cands = []
    rng = range(1, H - 1) if edge in 'ew' else range(1, W - 1)
    for k in rng:
        if edge == 'e': e, i = (W - 1, k), (W - 2, k)
        elif edge == 'w': e, i = (0, k), (1, k)
        elif edge == 'n': e, i = (k, 0), (k, 1)
        else: e, i = (k, H - 1), (k, H - 2)
        if e in taken or i not in R or T[e[1]][e[0]] not in CARVE: continue
        mid = (H if edge in 'ew' else W) / 2
        cands.append((abs(k - mid), e, i))
    if not cands: return None
    cands.sort()
    return cands[0][1], cands[0][2]


def area_file(gid, area):
    """The pack file that defines `area`, its text, and the span of its grid's string rows."""
    g = load_game(gid)
    for rel in g['slots'].get('pack.areas', []):
        p = os.path.join(ROOT, pack_path(gid, rel))
        with open(p, encoding='utf-8') as f: t = f.read()
        m = re.search(r"defineArea\(\{\s*id:\s*'" + re.escape(area) + "'", t)
        if not m: continue
        gm = re.compile(r'grid:\s*\[').search(t, m.end())
        if not gm: die(f'{rel}: no grid for {area}')
        end = t.index(']', gm.end())
        return pack_path(gid, rel), t, gm.end(), end
    die(f'no defineArea for {area} in the pack.areas slot of games/{gid}/game.json')


def chapter_file(gid, ch):
    for d in sorted(os.listdir(os.path.join(ROOT, 'games', gid, 'chapters'))):
        rel = pack_path(gid, 'chapters', d, 'chapter.js')
        p = os.path.join(ROOT, rel)
        if not os.path.isfile(p): continue
        with open(p, encoding='utf-8') as f: t = f.read()
        if re.search(r"defineChapter\(\{\s*id:\s*'" + re.escape(ch) + "'", t): return rel, t
    die(f'no chapters/*/chapter.js defines chapter {ch}')


def make_grid(W, H, edge, B):
    """A border of B, grass inside, one exit on `edge` with a path to the middle. Returns rows, exit tile, spawn, signpost."""
    G = [[B if x in (0, W - 1) or y in (0, H - 1) else 'g' for x in range(W)] for y in range(H)]
    mx, my = W // 2, H // 2
    if edge in 'ew':
        xs = range(0, mx + 1) if edge == 'w' else range(mx, W)
        for x in xs: G[my][x] = 'p'
        ex = (0, my) if edge == 'w' else (W - 1, my)
        land = (1, my, 'right') if edge == 'w' else (W - 2, my, 'left')
        post = ((2, my - 1), -1) if edge == 'w' else ((W - 3, my - 1), 1)
    else:
        ys = range(0, my + 1) if edge == 'n' else range(my, H)
        for y in ys: G[y][mx] = 'p'
        ex = (mx, 0) if edge == 'n' else (mx, H - 1)
        land = (mx, 1, 'down') if edge == 'n' else (mx, H - 2, 'up')
        post = ((mx + 1, 2), 1) if edge == 'n' else ((mx + 1, H - 3), 1)
    # a few flowers, so the field isn't flat (never on the path or next to the signpost)
    for (x, y) in ((2, 2), (W - 3, H - 3), (W - 4, 2), (3, H - 3)):
        if 0 < x < W - 1 and 0 < y < H - 1 and G[y][x] == 'g' and (x, y) != post[0]: G[y][x] = 'f'
    return [''.join(r) for r in G], ex, land, post, (mx, my)


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0], formatter_class=argparse.RawDescriptionHelpFormatter, epilog=__doc__)
    ap.add_argument('id')
    ap.add_argument('--game', default=None)
    ap.add_argument('--w', type=int, default=24)
    ap.add_argument('--h', type=int, default=16)
    ap.add_argument('--link', required=True, help='<area>:<edge> — the existing area and which of ITS edges (n/s/e/w) leads here')
    ap.add_argument('--name', help='the area name (Turkish, shown on arrival; default: the id)')
    ap.add_argument('--en', help='the English gloss (default: the name)')
    ap.add_argument('--chapter', help='chapter to add it to (default: the linked area\'s; "none" = no chapter yet)')
    ap.add_argument('--border', default='T', choices=['T', 'o', 'K'], help='border tile: T trees (default), o olives, K cliff rocks')
    ap.add_argument('--dry-run', action='store_true')
    ap.add_argument('--no-check', action='store_true', help='skip the build + registry_check at the end')
    a = ap.parse_args()
    gid = a.game or default_game(); load_game(gid)
    aid = check_id('area', a.id)
    if a.w < 10 or a.h < 8: die('an area needs --w ≥ 10 and --h ≥ 8')
    if ':' not in a.link: die('--link is <area>:<edge>, e.g. road:n')
    other, edge = a.link.split(':', 1)
    if edge not in OPP: die('the edge is one of n, s, e, w')
    rel = pack_path(gid, 'world', 'areas', aid + '.js')
    if os.path.exists(os.path.join(ROOT, rel)): die(f'{rel} already exists')

    d = page_eval(gid, DATA % js_str(other))
    if aid in d['maps']: die(f'area {aid} already exists')
    if 'w' not in d: die(f'no area {other} (areas: {", ".join(d["maps"])})')
    if d['parent']: die(f'{other} is an interior; link to an outdoor area')
    hit = pick_edge(d, edge)
    if not hit: die(f'no tile on {other}\'s {edge} edge can be opened (needs a {"/".join(CARVE)} tile at the edge with a reachable tile inside)')
    (ox, oy), (ix, iy) = hit
    name, en = a.name or aid.replace('_', ' ').title(), a.en or a.name or aid.replace('_', ' ')
    oname = d['name'] or other
    my_edge = OPP[edge]
    rows, (ex, ey), land, ((px, py), pdir), (mx, my) = make_grid(a.w, a.h, my_edge, a.border)
    face = {'e': 'left', 'w': 'right', 'n': 'down', 's': 'up'}[edge]
    plate = (ox, oy - 1) if edge in 'ew' else (ox - 1, oy)

    plan = Plan()
    grid = ''.join(f"    {js_str(r)},\n" for r in rows)
    plan.add(rel, f"""/* {name} ({en}): made by tools/new_area.py. Its way in is the walk link '{aid}-{other}' in world/links.js
   ({other}'s {edge} edge ↔ this area's {my_edge} edge). Edges rule: every edge tile you can walk to must be an exit, so the
   border is a solid line ({a.border}); to add an exit, open the border and add a link (worldCheck fails otherwise).
   Grid legend (engine tile codes): T tree, o olive, K cliff rock, w water, g grass, f flowers, h tall grass, p path, r road,
   q stone, s sand, d dock, G football field, v vegetable garden, t tea table, F fountain. Solid: T o w t F K (and X W indoors). */
defineArea({{
  id: {js_str(aid)}, name: {js_str(name)}, sub: {js_str(en)}, others: 'around here', spawn: [{mx}, {my}], song: 'road',
  desc: {js_str(f'TODO: one line for the AI about {en}: what is here, what it looks and sounds like')},
  resources: {{
    spots: [],                       /* {{ k: 'rock' | 'pot' | 'bush' | 'basket' | 'barrel', x, y, w: 'word' }}: a searchable spot */
    glows: [],                       /* {{ x, y, w, when?: () => bool, hint }}: a rare glowing word */
    orbs: [],                        /* {{ x, y, w, hint }}: where the bag says a word appears */
    grass: {{ rects: [], table: 'grass' }},   /* [[x, y, w, h]] of tall grass; put 'h' in the grid there too */
    tables: {{ grass: {{ respawn: 'step', entries: [] }}, spots: {{ respawn: 'daily' }} }},   /* entries: {{ w, wt?, band?, season?, when? }} */
  }},
  npcs: [],                          /* people who live here (a chapter's people.js can push to MAPS.{aid}.NPCS) */
  buildings: [],                     /* {{ x, y, w, h, door, kind, … }}: door is the door's column, the doorstep is (door, y + h) */
  decor: [],                         /* {{ k: 'bench' | 'boat' | …, x, y }}: solid unless a walk-through kind */
  stops: [],                         /* {{ kind: 'bus', x, y, w, h }} or {{ kind: 'ferry', decor: 'ferry' }} for a ride / ferry link */
  grid: [
{grid}  ],
  solid: {{ extra: [[{px}, {py}]] /* the signpost */, walk: [] }},
}});
""")
    # the other area: open the border tile
    frel, ftext, gs, ge = area_file(gid, other)
    lits = list(re.finditer(r"'([^'\n]*)'", ftext[gs:ge]))
    if len(lits) != d['h'] or any(len(m.group(1)) != d['w'] for m in lits): die(f'{frel}: could not read {other}\'s grid as {d["h"]} rows of {d["w"]}')
    row = lits[oy].group(1)
    if row[ox] not in CARVE: die(f'{frel}: grid row {oy} has {row[ox]!r} at {ox} (a legend letter?); open the edge by hand')
    new_row = row[:ox] + 'p' + row[ox + 1:]
    s0, s1 = gs + lits[oy].start(), gs + lits[oy].end()
    g0 = ftext.rfind('grid:', 0, gs)  # from the grid's start: unique in the file even when rows repeat
    plan.edit(frel, ftext[g0:s1], ftext[g0:s0] + js_str(new_row), f'open {other} {ox},{oy} for the way to {aid}')
    # the link
    links = pack_path(gid, 'world', 'links.js')
    plan.append(links, f"""
/* {name}: on foot from {oname} ({other}'s {edge} edge, {ox},{oy}); made by tools/new_area.py. Add blocked(from) → a reason key and
   note(key) → [tr, en] (plus lock: {{ {other}: [tr, en] }}) to keep it closed until the story opens it. */
link({{ id: {js_str(aid + '-' + other)}, kind: 'walk', from: {js_str(other)}, to: {js_str(aid)}, at: {{ {other}: [[{ox}, {oy}]], {aid}: [[{ex}, {ey}]] }},
  spawn: {{ {aid}: [{land[0]}, {land[1]}, {js_str(land[2])}], {other}: [{ix}, {iy}, {js_str(face)}] }}, by: ['Yürüyerek', 'on foot'],
  hint: {{ {other}: {js_str(f'{name} → · Walk to {en}')}, {aid}: {js_str(f'← {oname} · Walk back to {oname}')} }},
  post: {{ {aid}: {{ at: [{px}, {py}], dir: {pdir}, tr: {js_str(oname)}, en: {js_str(f'back to {oname}')} }}, {other}: {{ at: [{plate[0]}, {plate[1]}],{' below: 1,' if edge == 'n' else ''} tr: {js_str(name)}, en: {js_str(en)} }} }},
  fast: true, cost: 2 }});
""", f'link {aid}-{other}')
    # game.json
    g = load_game(gid)
    slot_insert(g, 'pack.areas', f'world/areas/{aid}.js', before='world/links.js')
    if aid not in g.setdefault('areas', []): g['areas'].append(aid)
    plan.set_json(pack_path(gid, 'game.json'), g, 'slot pack.areas, areas')
    # the chapter
    ch = d['chapter'] if a.chapter is None else (None if a.chapter == 'none' else a.chapter)
    if ch:
        crel, ctext = chapter_file(gid, ch)
        m = re.search(r'areas:\s*\[([^\]]*)\]', ctext)
        if not m: die(f'{crel}: no areas: [...] list')
        plan.edit(crel, m.group(0), m.group(0)[:-1].rstrip() + f", '{aid}']", f'add {aid} to chapter {ch}')
    if not plan.apply(a.dry_run): return 0
    steps = [f'draw it: edit the grid in {rel} (python3 tools/map_dump.py {aid} prints the built one)',
             f'look at it: python3 tools/edge_shots.py {aid} (every edge and exit, phone + desktop, to shots/edges/)',
             'the world changed: python3 engine/tests/world_snapshot.py --update (after checking the diff)',
             f'people: python3 tools/new_chapter.py <id> --hub {aid} …, or push to MAPS.{aid}.NPCS from a chapter file',
             'words: fill resources (spots, grass rects + tables) with words from WORDS; activityCheck checks them']
    if not ch: steps.insert(0, f'{aid} is in no chapter yet: registry_check fails until a chapter lists it')
    return finish(gid, steps, check=not a.no_check and bool(ch))


if __name__ == '__main__':
    sys.exit(main())
