"""Scaffold a new game pack: games/<id>/, built to out/<id>/.

    python3 tools/new_game.py demo --lang xx [--name 'Demo'] [--dry-run] [--no-check]

Writes a minimal pack that builds and loads on the engine as it is today:
  game.json             branding placeholders, lang (target xx, support en), storage prefix, start, every engine slot
  branding/copy.js      BRAND, LETTER (the opening letter)      branding/logo.js   NAZAR (the logo; the engine's name for it)
  lang/core.js          a stub EK: the language contract as the engine reads it today, documented, with trivial functions
  engine_names.js       the other names the engine still reads from a pack (Nazar defines them in its content files);
                        neutral stand-ins, each with where the engine reads it. Stage L / S6 removes them one by one.
  world/areas/village.js one small area (a tree line all round, no exits; 'village' because opening.js reads it)                world/links.js (empty)
  chapters/one/         people.js (NPCS, NPC, QUESTS, ENC, AMB: two people, one quest q1), story.js, pages.js, chapter.js
  public/manifest.webmanifest, tests/lang_test.js (the stub's contract check), tests/regression.json
Then builds it (out/<id>/index.html), runs registry_check, writes the world snapshot's golden copy and lists the
engine-side copy that is still Nazar's / Turkish (it shows up in this pack's page too). Refuses to overwrite."""
import argparse, json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scaffold_lib import ROOT, Plan, check_id, die, finish, game_json_text, js_str  # noqa: E402

# engine-side strings a new pack still inherits (docs/EXTENDING.md §14 lists where they live)
COUPLED = [
    ('engine/core/opening.js, battle.js', "ids: the start area must be 'village' and the first quest 'q1' (read at load: MAPS.village, GPOOL.village, QMAP.q1)"),
    ('engine/core/opening.js', 'Ayşe’s first talk and the bakery (the opening scene), BREAD_WORDS, the Turkish starter words; NPC.ayse / NPC.mehmet in play'),
    ('engine/core/storybook.js', 'most states show Nazar’s people (NPC.ayse, NPC.mehmet …): the storybook does not run on a new pack yet'),
    ('engine/core/words.js', 'the base WORDS list (Turkish), TRIALS / RUNES (Turkish grammar stones)'),
    ('engine/core/beats.js', 'STORY beats, CHATS / MYCHATS, REST, energy copy'),
    ('engine/core/talk.js', 'IDIOMS, BLOCK, the shared VLINES lead-ins'),
    ('engine/core/teach.js', 'TEACH (lesson pieces per Nazar quest)'),
    ('engine/core/battle.js', 'BOSS / BOSS2 (the muhtar), Q7, NPC.muhtar'),
    ('engine/core/story_engine.js', 'NPC_VOICE, Nazar’s cast names in the token scan, the Turkish token resolvers ({abi}, {oğlum} …)'),
    ('engine/core/game.js', 'Turkish UI lines (menus, gates, tips), the "desk" room object, n.cat / n.desk'),
    ('engine/core/bag.js, settings.js, game.js …', 'Turkish-first UI strings everywhere (Stage L: full UI string extraction)'),
    ('engine/ui/app.js', 'the tutor / judge / gloss prompts say Turkish; say() uses tr-TR; starter phrases'),
]


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0], formatter_class=argparse.RawDescriptionHelpFormatter, epilog=__doc__)
    ap.add_argument('id', help='pack id (folder name), e.g. demo or pueblo-es')
    ap.add_argument('--lang', required=True, help='target language code, e.g. es')
    ap.add_argument('--name', help='the game\'s name (default: from the id)')
    ap.add_argument('--dry-run', action='store_true')
    ap.add_argument('--no-check', action='store_true')
    a = ap.parse_args()
    gid = a.id
    if not re.match(r'^[a-z][a-z0-9-]*$', gid) or gid.startswith('_'): die('pack id: lowercase letters, digits and - (e.g. pueblo-es)')
    if not re.match(r'^[a-z]{2,3}$', a.lang): die('--lang is a 2–3 letter language code')
    if a.lang == 'en': die('--lang en: the support language is English; pick the language the game teaches')
    P = f'games/{gid}'
    if os.path.exists(os.path.join(ROOT, P)): die(f'{P} already exists')
    name = a.name or gid.split('-')[0].capitalize()
    L = a.lang
    storage = re.sub(r'[^a-z0-9]', '', gid)
    if storage == 'ek': die('storage prefix "ek" is Nazar\'s; pick another id')

    with open(os.path.join(ROOT, 'engine', 'manifest.json'), encoding='utf-8') as f: man = json.load(f)
    engine_slots = [x['slot'] for x in man['game'] if isinstance(x, dict)]
    slots = {s: [] for s in engine_slots}
    slots.update({
        'pack.branding': ['branding/copy.js', 'branding/logo.js'],
        'pack.people': ['chapters/one/people.js', 'engine_names.js'],
        'pack.areas': ['world/areas/village.js', 'world/links.js'],
        'pack.story': ['chapters/one/story.js', 'chapters/one/pages.js', 'chapters/one/chapter.js'],
    })
    g = {
        'id': gid, 'version': '0.1.0', 'engine': '>=1',
        'branding': {
            'name': name, 'title': f'{name} · TODO tagline in the target language',
            'description': f'TODO: one or two sentences: {name}, a cozy pixel-art game where you learn by talking.',
            'shortDescription': 'TODO: one short sentence.', 'shareTitle': f'{name} · TODO share title',
            'ogAlt': f'TODO: what the share image shows', 'search': 'TODO: a paragraph for search (what the app is, who it is for).',
            'themeColor': '#0b1222', 'public': 'public/', 'copy': 'branding/copy.js', 'logo': 'branding/logo.js'},
        'lang': {'target': L, 'bcp47': f'{L}-TODO', 'nameEn': 'TODO language name in English', 'nameSelf': 'TODO the language in itself',
                 'support': 'en', 'core': 'lang/core.js',
                 'tts': {'voices': {L: f'TODO-{L}-voice (a Google TTS voice name, e.g. xx-XX-Chirp3-HD-Aoede)', 'en': 'en-US-Chirp3-HD-Aoede'}}},
        'storage': storage,
        'start': {'area': 'village', 'pos': [10, 7]},
        'chapters': ['one'], 'areas': ['village'],
        'slots': slots,
        'server': {'model': 'claude-haiku-5-5'},
        'tests': {'lang': 'tests/lang_test.js', 'regression': 'tests/regression.json', 'golden': 'tests/golden/world.json'},
    }
    plan = Plan()
    plan.add(f'{P}/game.json', game_json_text(g))
    plan.add(f'{P}/branding/copy.js', f"""/* ================= {name}'s branding copy, read by the engine (made by tools/new_game.py). Loaded right after engine/core/hooks.js.
   BRAND: the title screen's name and tagline, the book's title (bag, book). LETTER: the letter that opens the game (onboarding.js),
   [target language, English] per line. ================= */
const BRAND = {{ name: PACK.branding.name, tagline: ['TODO tagline ({L})', 'TODO tagline (English)'], book: ['TODO the book ({L})', 'TODO the book'] }};
const LETTER = [
  ['TODO ({L}): Dear friend,', 'Dear friend,'],
  ['TODO ({L}): Come and find the words.', 'Come and find the words.'],
];
""")
    plan.add(f'{P}/branding/logo.js', """/* ================= the logo (title screen, letter, hint button). The engine reads it as NAZAR (Nazar's bead); any small inline SVG works ================= */
const NAZAR = `<svg class="nazar" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="#2f8f6f"/><circle cx="20" cy="20" r="11" fill="#fff"/><circle cx="20" cy="20" r="5" fill="#111"/></svg>`;
""")
    plan.add(f'{P}/lang/core.js', f"""/* ================= the language engine: a STUB (made by tools/new_game.py). Inlined at the template's __CORE__ marker, before the app
   script; it must define EK. The engine reads it as `E` (engine/ui/app.js: const E = EK). This is the contract as the engine
   uses it TODAY (Nazar's lang/core.js is the full Turkish one; stage S6a puts a LANG object in front of it):

   text   lc(s) lower-case · norm(s) trim + strip punctuation · loose(s) norm + no diacritics (answer matching everywhere: 50+ calls)
   words  ROOTS [{{ id, tr, en, kind }}] · NOUNS · VERBS · typedRoot(s) · findRoot(s) → a root or null
   build  build(root, keys) → {{ w, parts }} (a word with suffixes) · options(state) · apply(state, key) · newState()
          SUF {{ key: suffix }} · PERS · POSS · CASES · GROUPS · CAUS · formAlts(w) · causAlts(w)
   rules  RULES [{{ id, name, ex: [[tr, en]] }}] · RULE {{ id: rule }} (the grammar stones, the rule book) · GLUE [[tr, en, why]]
   drills ITEMS · POOL · UNITS · UPOOL (the hands-free lesson) · SOUNDS (pronunciation tips) · FEATURED (the suffix lab)
          check(answer, accepted) → 'right' | 'close' | 'wrong' | 'empty' · answersFor(item)
   The engine's grammar stones (words.js RUNES / TRIALS) and the suffix lab name Turkish rules: with empty RULES they show nothing.
   tests/lang_test.js checks the keys exist. ================= */
const EK = (() => {{
  const lc = s => String(s).toLocaleLowerCase({js_str(L)});
  const norm = s => lc(String(s)).trim().replace(/[’‘`´]/g, "'").replace(/[.!?,;:]+$/g, '').replace(/\\s+/g, ' ');
  const loose = s => norm(s).normalize('NFD').replace(/[\\u0300-\\u036f']/g, '');   /* TODO: the language's own folding */
  function check(answer, accepted) {{
    const x = norm(answer); if (!x) return 'empty';
    const acc = accepted.map(norm);
    if (acc.includes(x)) return 'right';
    if (acc.map(loose).includes(loose(x))) return 'close';
    return 'wrong';
  }}
  const ROOTS = [], NOUNS = [], VERBS = [], RULES = [], RULE = {{}}, GROUPS = [], ITEMS = [], POOL = [], CAUS = [], FEATURED = [];
  const SUF = {{}}, PERS = {{}}, POSS = {{}}, CASES = {{}}, UNITS = [], UPOOL = [], GLUE = [], SOUNDS = [];
  const build = (root, keys) => ({{ w: (root && (root.tr || root.id)) || String(root || ''), parts: [] }});
  const findRoot = s => ROOTS.find(r => r.tr === lc(s)) || null;
  return {{ SUF, PERS, POSS, CASES, NOUNS, VERBS, ROOTS, RULES, RULE, GROUPS, ITEMS, POOL, CAUS, FEATURED,
    build, options: () => [], apply: s => s, newState: () => ({{}}), typedRoot: findRoot, findRoot, check, answersFor: it => it.ans || [],
    norm, lc, loose, UNITS, UPOOL, formAlts: () => [], causAlts: () => [], GLUE, SOUNDS }};
}})();
if (typeof module !== 'undefined') module.exports = EK;
""")
    plan.add(f'{P}/engine_names.js', """/* ================= names the engine still reads from a pack (made by tools/new_game.py). Nazar defines each of these in its own
   content files; a new pack must define them too until the engine stops reading them (S6 / Stage L). Neutral stand-ins:
   replace one when your pack has the real thing. Loaded in the pack.people slot (before engine/core/game.js). ================= */
const RIDE = {};                       /* world.js rideLine(): a ride link's lines, { key: [tr, en] } (Nazar: chapters/liman/quests.js) */
const ENCW = {};                       /* reactions.js, bag.js: the word a person's quick reaction gives, { npc: word } */
const CAREERS = { ent: { t: 'TODO', en: 'Traveler', goal: 'TODO', look: {} } };   /* game.js, words.js, book.js: the player's job (Nazar: activities/careers.js) */
const careerLook = c => ({ ...PLAYER, ...((CAREERS[String(c).split(':')[0]] || CAREERS.ent).look) });   /* game.js: the player's sprite per career */
const myLook = () => careerLook(game().career || 'ent');                                               /* game.js, battle.js */
const myId = () => 'me-' + (game().career || 'ent') + (game().gender === 'f' ? ':f' : '');            /* game.js, battle.js */
const Q7 = null;                       /* battle.js, words.js: the boss quest (Nazar: the muhtar's interview) */
const dtier = id => (game().dtier || {})[id] || 1;   /* game.js: a district's level (Nazar: chapters/istanbul/istanbul.js) */
const DISTRICTS = [];                  /* the district picker (Nazar: İstanbul) */
function dlgIMap() { return ''; }      /* words.js: the 'imap' dialog (the district picker) */
const trialList = () => TRIALS;        /* words.js: which grammar stones have a trial */
/* game.js / world.js: walking onto an edge or a door tile (the tile:exit hook: world.js handles the links) */
function mapExit(x, y) { return !!hooks.first('tile:exit', x, y); }
/* game.js, keys.js: a room object under a tile (interiors with obj: [...]) */
const roomObjAt = (x, y) => (MAPS[CURMAP].OBJ || []).find(o => x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h);
""")
    W, H = 20, 14
    rows = []
    for y in range(H):
        r = ''.join('T' if x in (0, W - 1) or y in (0, H - 1) else 'g' for x in range(W))
        rows.append(r)
    rows[7] = rows[7][:3] + 'p' * 14 + rows[7][17:]
    grid = ''.join(f"    '{r}',\n" for r in rows)
    plan.add(f'{P}/world/areas/village.js', f"""/* the start area (made by tools/new_game.py): a field inside a tree line. Its id must be 'village' today: engine/core/opening.js
   reads MAPS.village and GPOOL.village when it loads (the opening scene's bread basket and starter words); keep it ≥ 8×14. Every edge tile you can walk to must be an exit
   (worldCheck); add one with tools/new_area.py <id> --game {gid} --link village:e. Tile codes: docs/EXTENDING.md §6. */
defineArea({{
  id: 'village', name: 'TODO Home', sub: 'home', others: 'around here', spawn: [10, 7], song: 'village',
  desc: 'TODO: one line for the AI: what this place is, what it looks and sounds like',
  resources: {{ spots: [], glows: [], orbs: [], grass: {{ rects: [], table: 'grass' }}, tables: {{ grass: {{ respawn: 'step', entries: [] }}, spots: {{ respawn: 'daily' }} }} }},
  npcs: NPCS, buildings: [], decor: [], stops: [],
  grid: [
{grid}  ],
}});
""")
    plan.add(f'{P}/world/links.js', """/* the link graph: every way from one area to another (world.js: link({ id, kind: 'walk' | 'door' | 'ride' | 'ferry', … })).
   tools/new_area.py appends a walk link here. */
""")
    plan.add(f'{P}/chapters/one/people.js', f"""/* ================= chapter one's people and quests (made by tools/new_game.py). Loaded in pack.people, before engine/core/game.js,
   which reads these five tables: NPCS (the start area's people), NPC (everyone, by id), QUESTS (story order), ENC (fixed quick
   reactions: [situation, line, [right, wrong, wrong], tip]), AMB (what each person says when you walk up: [target, English]).
   Every target-language line here is a TODO for the pack's language ({L}). ================= */
let NPCS = [
  {{ id: 'host', x: 7, y: 5, name: 'TODO Host', sub: 'your host', where: 'by the path, west of the middle',
    look: {{ hair: '#3a2418', shirt: '#2f8f6f', pants: '#3a3a44', skin: '#e2a87f' }}, role: 'TODO: who the host is, for the AI' }},
  {{ id: 'friend', x: 13, y: 9, name: 'TODO Friend', sub: 'a neighbour', where: 'south of the path, east of the middle',
    look: {{ cap: '#2f4a6b', shirt: '#e0533a', pants: '#4a5a6a', skin: '#c98d66' }}, role: 'TODO: who the friend is, for the AI' }},
];
const NPC = Object.fromEntries(NPCS.map(n => [n.id, n]));
/* the first quest must be q1 today: engine/core/battle.js (applyIdentity) and opening.js rewrite QMAP.q1's lines with the
   player's name when they load (Nazar: Ayşe's first talk), so q1's opts[0], win and learn[1] get Turkish lines */
const QUESTS = [
  {{ id: 'q1', npc: 'host', after: [], lv: 1, xp: 100, title: 'TODO Hello', goal: 'TODO: Say hello to your host.',
    success: 'TODO: the learner greeted the host in the target language',
    open: ['TODO ({L}): Hello! Welcome!', 'Hello! Welcome!'],
    opts: [['TODO ({L}): Hello!', 'Hello!', 1], ['TODO ({L}): Goodbye!', 'Goodbye!', 0], ['TODO ({L}): Thank you!', 'Thank you!', 0]],
    win: ['TODO ({L}): Nice to meet you!', 'Nice to meet you!'], nudge: ['TODO ({L}): Say hello!', 'Say hello!'],
    learn: [['TODO ({L}): Hello!', 'Hello!']], words: [] }},
];
const ENC = {{}};
const AMB = {{
  host: ['TODO ({L}): Hello! How are you?', 'Hello! How are you?'],
  friend: ['TODO ({L}): Nice day!', 'Nice day!'],
}};
""")
    plan.add(f'{P}/chapters/one/story.js', f"""/* chapter one's story data (made by tools/new_game.py): QUEST_WHY, PIECES, VLINES, ENCPOOL, NPCX (shapes: engine/core/story_shapes.js;
   storyCheck() checks them). tools/new_chapter.py writes a full example of each. */
Object.assign(QUEST_WHY, {{ q1: {{ need: ['TODO ({L})', 'TODO: who needs it'], why: ['TODO ({L})', 'TODO: why you'], change: ['TODO ({L})', 'TODO: what changes'] }} }});
Object.assign(PIECES, {{ q1: [{{ tr: 'TODO ({L}): Hello!', en: 'Hello!', by: ['friend'], hook: {{ friend: ['TODO ({L}): Say it like this:', 'Say it like this:'] }} }}] }});
Object.assign(NPCX, {{ host: {{ reg: 'sen', knows: 'TODO' }}, friend: {{ reg: 'sen', knows: 'TODO' }} }});
""")
    plan.add(f'{P}/chapters/one/pages.js', """/* the book's pages (PAGES[qid] = { by, title, lines }: engine/core/story_shapes.js) — none yet */
""")
    plan.add(f'{P}/chapters/one/chapter.js', f"""/* chapter one (made by tools/new_game.py); every field: engine/core/chapters.js */
defineChapter({{
  id: 'one', n: 1, name: 'TODO Chapter one', sub: 'home', lockedLabel: 'Lv 1+', unlock: () => true,
  areas: ['village'], hub: 'village',
  quests: {{ prefix: 'q', finale: 'q1' }},
  greeter: 'host', morning: ['TODO ({L}): Good morning{{n}}!', 'Good morning{{n}}!'],
  trainer: {{ npc: 'host', place: 'TODO: where you train' }},
  doneText: 'TODO: what the objective says when the chapter is done',
  cards: {{ end: {{ lead: 'Chapter 1 complete', h2: 'TODO', p: 'TODO: what you did, and what comes next.' }} }},
  map: {{ en: 'home' }}, book: {{ name: 'TODO' }},
}});
""")
    plan.add(f'{P}/public/manifest.webmanifest', json.dumps({
        'name': f'{name} · TODO', 'short_name': name, 'start_url': '/', 'display': 'standalone', 'background_color': '#0b1222', 'theme_color': '#0b1222',
        'icons': [{'src': '/icon-192.png', 'sizes': '192x192', 'type': 'image/png'}, {'src': '/icon-512.png', 'sizes': '512x512', 'type': 'image/png'}]}, indent=1) + '\n')
    plan.add(f'{P}/tests/lang_test.js', """/* the language engine's tests (tests/run_all.py runs this; it must print "bad 0"). Today: the contract's keys exist. */
const EK = require('../lang/core.js');
const KEYS = ['SUF', 'PERS', 'POSS', 'CASES', 'NOUNS', 'VERBS', 'ROOTS', 'RULES', 'RULE', 'GROUPS', 'ITEMS', 'POOL', 'CAUS', 'FEATURED', 'build', 'options',
  'apply', 'newState', 'typedRoot', 'findRoot', 'check', 'answersFor', 'norm', 'lc', 'loose', 'UNITS', 'UPOOL', 'formAlts', 'causAlts', 'GLUE', 'SOUNDS'];
let bad = 0;
for (const k of KEYS) if (!(k in EK)) { console.log('missing', k); bad++; }
if (EK.check('Hello!', ['hello']) !== 'right') { console.log('check() should accept a case/punctuation difference'); bad++; }
console.log(`${KEYS.length + 1 - bad} ok, bad ${bad}`);
""")
    plan.add(f'{P}/tests/regression.json', '{ "playwright": [] }\n')
    if not plan.apply(a.dry_run): return 0
    ok = True
    r = subprocess.run(['node', os.path.join(P, 'tests', 'lang_test.js')], cwd=ROOT, capture_output=True, text=True)
    print('lang_test:', (r.stdout.strip().splitlines() or ['?'])[-1])
    from scaffold_lib import build, registry_check
    if a.no_check:
        ok = build(gid); print('build:', 'ok' if ok else 'FAILED')
    else:
        ok = registry_check(gid)  # builds first
        if ok:
            r = subprocess.run([sys.executable, os.path.join('engine', 'tests', 'world_snapshot.py'), '--update'], cwd=ROOT, capture_output=True, text=True, env=dict(os.environ, EK_GAME=gid))
            print('world_snapshot:', (r.stdout.strip().splitlines() or ['?'])[0])
    print(f'\nbuilt: out/{gid}/index.html (python3 build.py --game {gid}; standalone: python3 build_standalone.py --game {gid} → out/{gid}/dist/)')
    print('\nstill Nazar / Turkish on the engine side (shows up in this pack too; docs/EXTENDING.md §14):')
    for f, what in COUPLED: print(f'  - {f}: {what}')
    return finish(gid, [
        f'branding: every TODO in {P}/game.json and branding/; icons and og.png in {P}/public/',
        f'the language: {P}/lang/core.js (the contract is in its header); tests/lang_test.js',
        f'the world: python3 tools/new_area.py <id> --game {gid} --link village:e (then new_chapter.py <id> --game {gid} --hub <id> …)',
        f'the engine names in {P}/engine_names.js: replace each stand-in when the pack has the real thing',
        f'tests: python3 tests/run_all.py --game {gid} (hooks_check pins Nazar\'s handler ids today, so it fails on a new pack)'], check=False) if ok else 1


if __name__ == '__main__':
    sys.exit(main())
