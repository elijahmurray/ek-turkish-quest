"""Shared test harness (refactor S4b): every Playwright script (engine checks and pack shoots) imports it.

- ROOT: the repo root (scripts chdir there; screenshots go to shots/).
- GAME: the pack under test ($EK_GAME, else games/DEFAULT). SRC is its built page (index.html at the root for the
  default pack, out/<id>/index.html for the others; $EK_SRC overrides) and PAGE the test copy (index_t.html next to
  it; $EK_PAGE overrides) with the `window.__ek = s => eval(s)` hook. make_page() writes PAGE from SRC (build first).
- MOCK: the window.claude stand-in (tts + sample; from the old tests/shoot3.py). MOCK12: MOCK plus the role-playing
  game answers (goal_met, mood, remember, outcome, grade) most shoots use (from the old tests/shoot12.py).
- E(js): wraps js for page.evaluate through the hook. open_page(): async context manager yielding (page, errors).
- CHROME: $CHROME, or None for Playwright's bundled Chromium.
Pack scripts start with:
    HERE = os.path.dirname(os.path.abspath(__file__))
    sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'engine', 'tests', 'lib'))
    from harness import ROOT, CHROME, MOCK, MOCK12, PAGE, E, make_page
"""
import os, json, contextlib
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
CHROME = os.environ.get('CHROME') or None  # None = Playwright's bundled Chromium


def _default_game():
    with open(os.path.join(ROOT, 'games', 'DEFAULT'), encoding='utf-8') as f: return f.read().strip()


GAME = os.environ.get('EK_GAME', '').strip() or _default_game()
OUT = ROOT if GAME == _default_game() else os.path.join(ROOT, 'out', GAME)
SRC = os.environ.get('EK_SRC') or os.path.join(OUT, 'index.html')
PAGE = os.environ.get('EK_PAGE') or os.path.join(OUT, 'index_t.html')
PACK_DIR = os.path.join(ROOT, 'games', GAME)


def pack():
    """The pack's game.json."""
    with open(os.path.join(PACK_DIR, 'game.json'), encoding='utf-8') as f: return json.load(f)


MOCK = r"""
window.claude = { use: async (n) => {
  if (n === 'tts') return { speak: (t, o) => new Promise(r => setTimeout(r, 60)), stop(){}, onState(){} };
  if (n !== 'sample') return null;
  let turn = 0;
  const f = async (prompt, opts) => {
    let text;
    if (prompt.includes('role-playing')) { turn++; text = JSON.stringify({
      fix: turn > 1 ? {better:'Bir latte istiyorum, lütfen.', en:'I’d like a latte, please.', note:'istiyorum on its own is fine; “alabilir miyim” sounds even politer.'} : null,
      reply: turn === 1 ? {tr:'Merhaba, hoş geldiniz! Ne içmek istersiniz?', en:'Hi, welcome! What would you like to drink?'} : {tr:'Tabii! Büyük mü, küçük mü olsun?', en:'Sure! Large or small?'},
      options: [{tr:'Bir latte alabilir miyim?', en:'Can I get a latte?'},{tr:'Ne önerirsiniz?', en:'What do you recommend?'},{tr:'Türk kahvesi var mı?', en:'Do you have Turkish coffee?'}],
      words: [{tr:'hoş geldiniz', en:'welcome'},{tr:'içmek', en:'to drink'}]}); }
    else if (prompt.includes('keyword mnemonic')) text = JSON.stringify({sounds_like:'itch neck', image:'You drink so fast your neck itches.'});
    else text = 'Plain explanation.';
    if (opts && opts.onText) opts.onText({text, delta:text});
    return {text, truncated:false};
  };
  f.json = async (p, o) => JSON.parse((await f(p, o)).text);
  return f;
}};
"""
MOCK12 = MOCK.replace("if (prompt.includes('role-playing'))", """if (prompt.includes('role-playing game')) { window.__P = (window.__P||[]); window.__P.push(prompt); const last = prompt.split('Learner: ').pop().split('\\n')[0]; const met = /kalacağım|levrek|anlatayım|dün/i.test(last);
      text = JSON.stringify({goal_met: met, reply:{tr:'Tamam canım, anlaştık!', en:'Okay dear, deal!'}, fix:null, options:[{tr:'Teşekkürler!',en:'Thanks!'},{tr:'Görüşürüz!',en:'See you!'},{tr:'Çok güzel.',en:'Very nice.'}], mood: 2, remember: met ? '' : 'He said he runs an AI company in Miami', outcome: met ? 'He talked me down to 350 lira' : '', grade: met ? 'great' : ''}); }
    else if (prompt.includes('role-playing'))""")


def make_page():
    with open(SRC, encoding='utf-8') as f: h = f.read()
    i = h.rindex('initCloud();')
    with open(PAGE, 'w', encoding='utf-8') as f: f.write(h[:i] + 'window.__ek=s=>eval(s);' + h[i:])
    return PAGE


def E(s): return "__ek(%s)" % json.dumps(s)


@contextlib.asynccontextmanager
async def open_page(wait=1200, viewport=(390, 844)):
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': viewport[0], 'height': viewport[1]}); errs = []
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.add_init_script(MOCK)
        await pg.goto('file://' + PAGE); await pg.wait_for_timeout(wait)
        try: yield pg, errs
        finally: await b.close()
