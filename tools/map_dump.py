"""Dump each map's final terrain as a pasteable `grid` for world/areas/<id>.js, plus the `solid` overrides.

  python3 tools/map_dump.py              # every map (run build.py first)
  python3 tools/map_dump.py road liman   # some maps

For each map it prints a JS block:
  grid: [ 'TTTT…', … ],                 the final TER rows (tall grass `h` included)
  solid: { extra: [[x, y], …], walk: [[x, y], …] },
`solid` is what defineArea() needs on top of its standard rule (areaRuleSolid in world.js: solid tiles
`TowtFKXW`, buildings, bus stops, decor except walk-through kinds, room objects) to give back today's SOLID.
Cells under a wild-word spot are left out: the code that places the spots marks them.
Use it after a terrain change made in code, or to check an area file: an area that matches prints no overrides."""
import os, sys, json, asyncio
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'engine', 'tests', 'lib'))
from harness import E, make_page, open_page

DUMP = r"""(() => {
  const rule = typeof areaRuleSolid === 'function' ? areaRuleSolid : m => {
    /* the same rule as world.js, for pages built before it existed */
    const S = m.TER.map(r => Array.from(r, c => 'TowtFKXW'.includes(c)));
    const put = (x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (S[j] && i >= 0 && i < S[j].length) S[j][i] = true; };
    (m.BLD || []).forEach(b => put(b.x, b.y, b.w, b.h));
    (m.stops || (m.bus !== false ? [{ kind: 'bus', x: 17, y: 0, w: 2, h: 5 }] : [])).forEach(s => { if (s.kind === 'bus') put(s.x, s.y + 1, s.w, s.h - 1); });
    (m.DECOR || []).forEach(d => { if (!['boat', 'ferry', 'bunting', 'hen', 'fence2'].includes(d.k) && !d.tier) put(d.x, d.y, 1, 1); });
    (m.OBJ || []).forEach(o => { if (!o.walk) put(o.x, o.y, o.w, o.h); });
    return S;
  };
  const out = {};
  for (const id of Object.keys(MAPS)) {
    const m = MAPS[id], R = rule(m), spot = new Set(SPOTS.filter(s => (s.m || 'village') === id && s.k !== 'glow').map(s => s.x + ',' + s.y));
    const extra = [], walk = [];
    m.SOLID.forEach((r, y) => r.forEach((s, x) => { if (s && !R[y][x] && !spot.has(x + ',' + y)) extra.push([x, y]); if (!s && R[y][x]) walk.push([x, y]); }));
    out[id] = { grid: m.TER.map(r => Array.from(r).join('')), extra, walk };
  }
  return out;
})()"""


async def main():
    make_page()
    async with open_page() as (pg, errs):
        maps = await pg.evaluate(E(DUMP))
    want = sys.argv[1:] or list(maps)
    for id in want:
        m = maps.get(id)
        if not m: print(f'// no map {id}'); continue
        print(f'// {id}: {len(m["grid"][0])}x{len(m["grid"])}')
        print('  grid: [\n' + ''.join(f"    '{r}',\n" for r in m['grid']) + '  ],')
        if m['extra'] or m['walk']:
            print('  solid: { extra: ' + json.dumps(m['extra'], separators=(', ', ': ')) + ', walk: ' + json.dumps(m['walk'], separators=(', ', ': ')) + ' },')
        print()
    if errs: print('// page errors:', errs, file=sys.stderr)
    return 1 if errs else 0

sys.exit(asyncio.run(main()))
