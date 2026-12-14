"""World snapshot: dumps every map on a fresh page and compares it to the pack's golden copy
(game.json tests.golden; Nazar: games/nazar-tr/tests/golden/world.json).
Per map: TER rows, SOLID rows (# = solid, . = open), BLD, DECOR, OBJ, NPC home positions, spawn, size,
SPOTS and ORBS on that map, GRASS rects. Any change in the built world fails with a readable diff.

  python3 engine/tests/world_snapshot.py            # compare (run build.py first; EK_GAME picks the pack)
  python3 engine/tests/world_snapshot.py --update   # rewrite the golden file after an intended world change
Prints "WORLD OK" / "WORLD DIFF n" and "ERRORS [...]"."""
import os, sys, json, asyncio, difflib
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))
from harness import ROOT, PACK_DIR, E, make_page, open_page, pack

GOLDEN = os.path.join(PACK_DIR, pack().get('tests', {}).get('golden', 'tests/golden/world.json'))  # the pack's golden copy

DUMP = r"""(() => {
  const plain = v => JSON.parse(JSON.stringify(v === undefined ? null : v));
  const row = r => Array.isArray(r) ? r.join('') : String(r);
  const out = {};
  for (const id of Object.keys(MAPS).sort()) {
    const m = MAPS[id];
    out[id] = {
      name: m.name, w: m.w || 22, h: m.h || 28, bus: m.bus !== false, parent: m.parent || null, spawn: plain(m.spawn),
      TER: m.TER.map(row),
      SOLID: m.SOLID.map(r => Array.from(r, s => s ? '#' : '.').join('')),
      BLD: plain(m.BLD), DECOR: plain(m.DECOR), OBJ: plain(m.OBJ || null),
      NPCS: (m.NPCS || []).map(n => ({ id: n.id, x: n.hx != null ? n.hx : n.x, y: n.hy != null ? n.hy : n.y })),
      SPOTS: plain(SPOTS.filter(s => (s.m || 'village') === id)),
      ORBS: plain(ORBS.filter(o => (o.m || 'village') === id)),
      GRASS: plain(GRASS[id] || []),
    };
  }
  return out;
})()"""


def diff(old, new):
    """Readable differences between two snapshots: row-by-row for grids, a unified diff for the rest."""
    out = []
    for mid in sorted(set(old) | set(new)):
        if mid not in old: out.append(f'+ new map {mid}'); continue
        if mid not in new: out.append(f'- map {mid} is gone'); continue
        a, b = old[mid], new[mid]
        for k in sorted(set(a) | set(b)):
            x, y = a.get(k), b.get(k)
            if x == y: continue
            if k in ('TER', 'SOLID') and isinstance(x, list) and isinstance(y, list):
                out.append(f'{mid}.{k}:' + (f' {len(x)} rows -> {len(y)} rows' if len(x) != len(y) else ''))
                for j in range(max(len(x), len(y))):
                    r0, r1 = x[j] if j < len(x) else '', y[j] if j < len(y) else ''
                    if r0 != r1:
                        cols = ''.join('^' if i >= len(r0) or i >= len(r1) or r0[i] != r1[i] else ' ' for i in range(max(len(r0), len(r1))))
                        out.append(f'  y={j:<3} was {r0}\n        now {r1}\n            {cols.rstrip()}')
            else:
                ja = json.dumps(x, ensure_ascii=False, indent=1).splitlines()
                jb = json.dumps(y, ensure_ascii=False, indent=1).splitlines()
                out.append(f'{mid}.{k}:')
                out += ['  ' + l for l in difflib.unified_diff(ja, jb, 'golden', 'now', n=1, lineterm='')]
    return out


async def main():
    make_page()
    async with open_page() as (pg, errs):
        snap = await pg.evaluate(E(DUMP))
    if '--update' in sys.argv or not os.path.exists(GOLDEN):
        os.makedirs(os.path.dirname(GOLDEN), exist_ok=True)
        with open(GOLDEN, 'w', encoding='utf-8') as f: json.dump(snap, f, ensure_ascii=False, indent=1); f.write('\n')
        print('wrote', os.path.relpath(GOLDEN, ROOT), 'maps:', ', '.join(snap))
        print('ERRORS', errs); return 1 if errs else 0
    with open(GOLDEN, encoding='utf-8') as f: gold = json.load(f)
    d = diff(gold, snap)
    for l in d: print(l)
    print('WORLD OK' if not d else f'WORLD DIFF {sum(not l.startswith(" ") for l in d)} field(s)', '(maps: ' + ', '.join(snap) + ')')
    if d: print('If the change is intended, rerun with --update and commit tests/golden/world.json.')
    print('ERRORS', errs)
    return 1 if d or errs else 0

sys.exit(asyncio.run(main()))
