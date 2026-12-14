"""Screenshots of every map's edges and exits, to check by eye that you can see where the world ends.

  python3 tools/edge_shots.py [map ...]      (run build.py first; needs playwright, and pillow for the sheets)

Writes to shots/edges/:
  <map>-full.png              the whole map's static layer (terrain, houses, decor, landmarks), 2x
  <map>-<spot>-<m|d>.png      the game at 390x844 (m) and 1280x800 (d) with the player at each corner, the middle of
                              each edge and each exit (link edge tiles, bus and ferry stops)
  <map>-sheet-<m|d>.png       those shots side by side
State: q1..q7 done (q8 not: the Limanlı end of the road is closed) unless --open (everything open) or --new (before Ayşe)."""
import os, sys, json, asyncio, base64
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'engine', 'tests', 'lib'))
from harness import E, MOCK, make_page, PAGE

OUT = os.path.join(ROOT, 'shots', 'edges')
STATE = {
    'mid': "['q1','q2','q2b','q3','q4','q5','q6','q7'].forEach(k=>g.q[k]='done');",
    'open': "['q1','q2','q2b','q3','q4','q5','q6','q7','q8','l1','l2','l3','l4','l5','l6'].forEach(k=>g.q[k]='done'); g.walked=1; g.arrived2=1;",
    'new': "",
}
SETUP = ("closeDlg(); const g=game(); g.intro=1; g.gender='f'; g.name='Deniz'; g.start='some'; g.career='ent'; g.pouch=8; g.xp=1400; g.nhouse=1; "
         "g.seen={pouch:1,tame:1,selim:1,nhouse:1,road1:1,rwalk:1,necati:1,selim1:1,k_sofra:1}; g.tips={move:1,grass:1,sparkle:1,talk:1,catch:1,menu:1,pouch:1,restless:1}; "
         "%s g.mornDay=dkey(); g.lastDay=dkey(); persistGame(); W.noWander=1; hud()")
SPOTS_JS = r"""(id => {
  const m = MAPS[id], out = [], W0 = m.w - 1, H0 = m.h - 1;
  const walk = (x, y) => m.SOLID[y] && m.SOLID[y][x] === false && !(m.NPCS || []).some(n => n.x === x && n.y === y);
  const near = (x, y) => { let best = null, bd = 1e9; for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) if (walk(i, j)) { const d = Math.abs(i - x) + Math.abs(j - y); if (d < bd) { bd = d; best = [i, j]; } } return best; };
  const add = (name, x, y) => { const p = near(x, y); if (p) out.push([name, p[0], p[1]]); };
  if (m.parent) { add('room', m.spawn[0], m.spawn[1]); return out; }
  add('nw', 0, 0); add('n', m.w >> 1, 0); add('ne', W0, 0); add('w', 0, m.h >> 1); add('e', W0, m.h >> 1); add('sw', 0, H0); add('s', m.w >> 1, H0); add('se', W0, H0);
  for (const l of LINKS) if (l.ends.includes(id)) {
    const a = l.at && l.at[id];
    if (l.kind === 'walk') { const t = Array.isArray(a[0]) ? a[0] : a; add('exit-' + l.id, t[0], t[1]); }
    else if (l.stop === 'bus') { const s = stopsOf(id, 'bus')[0]; if (s) add('bus', s.x, s.y + s.h + 1); }
    else if (l.stop === 'ferry') { const d = m.DECOR.find(d => d.k === 'ferry'); if (d) add('ferry', d.x, d.y - 2); }
  }
  return out;
})"""


async def main():
    from playwright.async_api import async_playwright
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    state = 'open' if '--open' in sys.argv else 'new' if '--new' in sys.argv else 'mid'
    os.makedirs(OUT, exist_ok=True); make_page()
    chrome = os.environ.get('CHROME') or None
    shots = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=chrome, args=['--no-sandbox']); errs = []
        for tag, (w, h, dpr) in {'m': (390, 844, 2), 'd': (1280, 800, 1)}.items():
            pg = await b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=dpr)
            pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
            await pg.add_init_script(MOCK); await pg.goto('file://' + PAGE); await pg.wait_for_timeout(1200)
            ev = lambda s: pg.evaluate(E(s))
            await ev(SETUP % STATE[state]); await pg.wait_for_timeout(300)
            maps = args or await ev("Object.keys(MAPS)")
            for mid in maps:
                if tag == 'm':  # the whole static layer once
                    url = await ev(f"(() => {{ useMap('{mid}'); const c = paintStatic(); const o = document.createElement('canvas'); o.width = c.width * 2; o.height = c.height * 2; const x = o.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(c, 0, 0, o.width, o.height); const u = o.toDataURL(); useMap(game().map || 'village'); return u; }})()")
                    with open(os.path.join(OUT, f'{mid}-full.png'), 'wb') as f: f.write(base64.b64decode(url.split(',')[1]))
                for name, x, y in await ev(f"({SPOTS_JS})('{mid}')"):
                    await ev(f"closeDlg(); useMap('{mid}'); game().map='{mid}'; W.st=paintStatic(); const p=W.pl; Object.assign(p,{{x:{x},y:{y},px:{x}*16,py:{y}*16,path:[],face:'down'}}); W.cam={{x:{x}*16-W.vw/2,y:{y}*16-W.vh/2}}")
                    await pg.wait_for_timeout(700)
                    await ev("closeDlg()"); await pg.wait_for_timeout(200)
                    path = os.path.join(OUT, f'{mid}-{name}-{tag}.png')
                    await pg.screenshot(path=path); shots.setdefault((mid, tag), []).append(path)
            await pg.close()
        await b.close()
    try:
        from PIL import Image
        for (mid, tag), paths in shots.items():
            ims = [Image.open(x) for x in paths]
            scale = .5 if tag == 'm' else .5
            ims = [i.resize((int(i.width * scale), int(i.height * scale))) for i in ims]
            cols = 4 if tag == 'm' else 3
            rows = (len(ims) + cols - 1) // cols
            W0, H0 = ims[0].width, ims[0].height
            sheet = Image.new('RGB', (W0 * cols + 6 * (cols - 1), H0 * rows + 6 * (rows - 1)), (40, 30, 20))
            for k, im in enumerate(ims): sheet.paste(im, ((k % cols) * (W0 + 6), (k // cols) * (H0 + 6)))
            sheet.save(os.path.join(OUT, f'{mid}-sheet-{tag}.png'))
            print('sheet', mid, tag, ', '.join(os.path.basename(x).rsplit('-', 1)[0].split('-', 1)[1] for x in paths))
    except ImportError:
        print('(pillow not installed: no contact sheets)')
    print('ERRORS', errs)

asyncio.run(main())
