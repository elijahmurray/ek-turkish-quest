# Ek — audit notes

The state of the code at handoff (Dec 13, 2026), and what to look at first.

## How it got here

The project was built fast, in one long chat, by layering files: `game2.js` through `game17.js` each add features. Later files often **wrap or replace** functions from earlier ones, for example:

```js
const _x = foo;
foo = (...) => { …; return _x(...); }
```

The game works and the tests pass, but finding where a behavior actually lives takes `grep` across several files. Expect dead paths.

## Known issues

- **Monkey-patch layering.** Several functions are wrapped two to four times, including `openNpc`, `dlgRender`, `gameAct`, `step`, `draw`, `sfx`, `closeDlg`, `persistGame`, `npcTurn` and `objective`. Behavior depends on build order.
- **CSS override stack.** `template.html` has a dozen appended `<style>` blocks. The type scale at the bottom uses `!important` to beat earlier rules. Some stray sizes remain:
  - 10.5px and 16px in the Kese "tiny cards"
  - 22px for the intro "Hoş geldin!"
- **Dead code.**
  - The old `BOSS` set in `game2.js` is replaced by `BOSS2` in `game17.js`.
  - The legacy study-app views in `app.js` (Today, Drill hub, Hands-free, Rules/Lab) are hidden but still built.
  - `art.js` and `lab_tpl.js` are not in the build.
  - Quests `q2b` and `q8` exist only to auto-complete.
- **Chapters 2 and 3 (Limanlı, Istanbul) predate the village redesign.**
  - They have no lesson cards (`TEACH`), so their gates and goals are still the old "hand-held" style.
  - The Limanlı boss still uses the old dialog flow, not battle mode.
- **Not built yet:**
  - Grammar stones that gate quests.
  - Wild nouns that quests require.
- **AI dependence.** Help-or-not (`english`, `score`), grading and boss "type" mode trust Claude's JSON (`english`, `score`, `goal_met`). The scripted fallback is thinner than the AI path.
- **Saves.** The format is described in `ARCHITECTURE.md` §3. Migration is ad hoc: see the bottom of `game17.js` and scattered `g.x = g.x || …` lines. There is no version field.
- **Tests.**
  - The Playwright scripts are screenshot-driven smoke tests, not assertions. Each one prints `ERRORS []` if no page errors occurred, and you have to look at `shots/` to judge the visuals.
  - `shoot3.py` holds the shared `MOCK` for `window.claude`.

## Suggested audit order

1. **Map the patch chains.** For each wrapped function, list every layer and fold them into one definition where possible. That is the biggest readability win.
2. **Consolidate the CSS** into one stylesheet that follows `DESIGN.md`'s type scale and tokens, then drop the `!important` overrides. Check with the storybook (`` ` `` key) on a 390px and a desktop viewport.
3. **Delete dead code** (old boss, legacy views if not wanted, unused files). Run the tests after each removal.
4. **Add a save version** and one `migrate(g)` function.
5. **Bring Limanlı and Istanbul up to the village design:**
   - lesson cards
   - soft gates
   - 4–5 main quests per town
   - the boss in battle mode
6. **Turn the smoke tests into real assertions** on game state (quest states, XP, help and the turn cap), not just "no errors".
7. Consider moving from concatenated files to ES modules with a tiny bundler (esbuild), still emitting one HTML file.
