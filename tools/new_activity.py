"""Scaffold a pack activity: a loop the player can do any day without the story.

    python3 tools/new_activity.py fishing [--game nazar-tr] [--npc ismail] [--areas road,liman] [--dry-run]

Writes games/<game>/activities/<id>.js with defineActivity() (engine/core/activities.js): a button in a person's menu
(--npc, default: whoever greets you in the morning where you are), one dialog kind '<id>' with a storybook state, two
actions (g-<id> opens the card, g-<id>-do does the thing: a counter in g.act[<id>], a toast and a sound), and one goal
('<id>:5', collected in Günlük › Hedefler). Lists it in game.json's pack.activities slot (after engine/core/train.js,
before icons/storybook). Builds and runs registry_check (activityCheck) unless --no-check.
docs/EXTENDING.md §8 lists every other field (onTile, onInteract, draw, practice, marker, morningRow, onDay, bagTile, resources)."""
import argparse, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scaffold_lib import ROOT, Plan, check_id, default_game, die, finish, js_str, load_game, pack_path, slot_insert  # noqa: E402


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0], formatter_class=argparse.RawDescriptionHelpFormatter, epilog=__doc__)
    ap.add_argument('id')
    ap.add_argument('--game', default=None)
    ap.add_argument('--npc', help='the person whose menu offers it (default: the morning greeter where you are)')
    ap.add_argument('--areas', help="comma-separated top-level areas (default: '*' = everywhere)")
    ap.add_argument('--name', help='the Turkish name (default: TODO)')
    ap.add_argument('--en', help='the English name (default: the id)')
    ap.add_argument('--dry-run', action='store_true')
    ap.add_argument('--no-check', action='store_true')
    a = ap.parse_args()
    gid = a.game or default_game(); g = load_game(gid)
    aid = check_id('activity', a.id)
    rel = pack_path(gid, 'activities', aid + '.js')
    if os.path.exists(os.path.join(ROOT, rel)): die(f'{rel} already exists')
    for f in g.get('slots', {}).values():
        if f'activities/{aid}.js' in f: die(f'game.json already lists activities/{aid}.js')
    if os.path.exists(os.path.join(ROOT, 'engine', 'activities', aid + '.js')): die(f'the engine already has an activity file {aid}.js')
    en = a.en or aid.replace('_', ' ')
    tr = a.name or f'TODO {en}'
    areas = "'*'" if not a.areas else '[' + ', '.join(js_str(x.strip()) for x in a.areas.split(',') if x.strip()) + ']'
    who = f"n.id === {js_str(a.npc)}" if a.npc else 'n.id === morningWho()'
    sbk_n = f"NPC[{js_str(a.npc)}]" if a.npc else 'NPC[morningWho()]'
    k = js_str(aid)
    plan = Plan()
    plan.add(rel, f"""/* ================= {en}: a pack activity (made by tools/new_activity.py). The registry: engine/core/activities.js; every field:
   docs/EXTENDING.md §8. Loaded in the pack.activities slot (after engine/core/train.js; hooks.js, activities.js and goals.js
   load first, so defineActivity / dialog / action / defineGoal are ready).
   - State: actState({k}) is g.act.{aid} (made on first write); actPeek({k}) reads it without making it. Never move old save fields.
   - Every action plays a short sfx(kind) (ok, no, quest, level, menu, select …: engine/core/audio.js) and has a tap path
     (the button) and a keyboard path (dialog buttons take Tab / Enter; see DESIGN.md's key table).
   - Copy: Turkish first, English second (smaller). One phone screen, no scrolling; a result replaces the card. ================= */
const {aid.upper()}_N = 5;   /* the goal's target */
defineActivity({{
  id: {k}, name: [{js_str(tr)}, {js_str(en.capitalize())}], areas: {areas}, legacy: [],
  /* a button in this person's menu (the `npcMenu` filter, before the ride buttons) */
  npcMenu: n => {who} ? [`<button data-act="g-{aid}"><b>${{esc({js_str(tr)})}}</b><small>TODO: one line on what it is</small></button>`] : [],
  dialogs: {{
    /* the card: D.n is the person (or null) */
    {aid}: [D => `${{D.n ? dhead(D.n) : ''}}<div class="nl"><b>TODO: Türkçe bir satır.</b><div class="mute">TODO: the English line.</div></div>
      <p class="note">${{esc(`${{actPeek({k}).n || 0}} / ${{{aid.upper()}_N}}`)}}</p>
      <div class="row end"><button class="btn alt" data-act="g-close">Kapat</button><button class="btn co" data-act="g-{aid}-do">TODO Yap ▶</button></div>`,
      {{ sbk: [[{js_str(f'{en.capitalize()} · the card')}, () => ({{ kind: {k}, n: {sbk_n} || null }})]] }}],
  }},
  actions: {{
    'g-{aid}': () => {{ DLG = {{ kind: {k}, n: DLG && DLG.n }}; dlgRender(); sfx('menu'); }},
    'g-{aid}-do': () => {{ const s = actState({k}); s.n = (s.n || 0) + 1; persistGame(); toast('TODO: Oldu! · Done!'); sfx('ok'); closeDlg(); }},
  }},
  /* a goal that doesn't need the story: done quietly, collected in Günlük › Hedefler */
  goals: [{{ id: {js_str(aid + ':5')}, title: [{js_str(f'{tr}: 5 kez')}, {js_str(f'{en.capitalize()} 5 times')}], progress: () => [actPeek({k}).n || 0, {aid.upper()}_N], reward: {{ xp: 40 }} }}],
}});
""")
    slot_insert(g, 'pack.activities', f'activities/{aid}.js')
    plan.set_json(pack_path(gid, 'game.json'), g, 'slot pack.activities')
    if not plan.apply(a.dry_run): return 0
    return finish(gid, [
        f'write it: the TODO copy in {rel}; give the card its real content (one phone screen, Turkish first)',
        f'look at it: the storybook (` in the game) has "{en.capitalize()} · the card"; check 390px and desktop',
        'save data: only in g.act.' + aid + ' (actState); add a migration (engine/core/saves.js migrations.add) if you ever reshape it',
        'test it: a Playwright shoot in games/' + gid + '/tests/ (see shoot51.py), listed in tests/regression.json'], check=not a.no_check)


if __name__ == '__main__':
    sys.exit(main())
