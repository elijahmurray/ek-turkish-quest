# Ek — audit notes

The state of the code at handoff (Dec 13, 2026), and what to look at first.

## How it got here

The project was built fast, in one long chat, by layering files: `game2.js` through `game18.js` each added features (since refactor S4 they are `engine/core/<name>.js` and pack files; `docs/ARCHITECTURE.md` §2 maps the old names). Later files often **wrapped or replaced** functions from earlier ones (gone since S1), for example:

```js
const _x = foo;
foo = (...) => { …; return _x(...); }
```

The game works and the tests pass, but finding where a behavior actually lives takes `grep` across several files. Expect dead paths.

## Known issues

- **Monkey-patch layering: fixed (refactor S1).** Function reassignment is gone and the build fails on it; later files extend earlier ones through `hooks.js` (hooks, `dialog()`, `action()`), listed in `docs/ARCHITECTURE.md` §10.
- **CSS override stack.** `engine/ui/template.html` has a dozen appended `<style>` blocks. The type scale at the bottom uses `!important` to beat earlier rules. Some stray sizes remain:
  - 10.5px and 16px in the Kese "tiny cards"
  - 22px for the intro "Hoş geldin!"
- **Dead code.**
  - The old `BOSS` set in `engine/core/words.js` is replaced by `BOSS2` in `engine/core/battle.js`.
  - The legacy study-app views in `engine/ui/app.js` (Today, Drill hub, Hands-free, Rules/Lab) are hidden but still built.
  - Quests `q2b` and `q8` exist only to auto-complete.
- **Chapters 2 and 3 (Limanlı, Istanbul) predate the village redesign.**
  - They have no lesson cards (`TEACH`), so their gates and goals are still the old "hand-held" style.
  - The Limanlı boss still uses the old dialog flow, not battle mode.
- **Not built yet:**
  - Grammar stones that gate quests.
  - Wild nouns that quests require.
- **AI dependence.** Help-or-not (`english`, `score`), grading and boss "type" mode trust Claude's JSON (`english`, `score`, `goal_met`). The scripted fallback is thinner than the AI path.
- **Saves.** The format is described in `ARCHITECTURE.md` §3. Since S5 there is a version field (`g.v`) and `migrations.add(n, fn)` (`engine/core/saves.js`); older migration is still `migrateSave` at the bottom of `engine/core/battle.js` and scattered `g.x = g.x || …` lines.
- **Tests.**
  - Most Playwright scripts (`games/nazar-tr/tests/shoot*.py`) are screenshot-driven smoke tests, not assertions. Each one prints `ERRORS []` if no page errors occurred, and you have to look at `shots/` to judge the visuals. The engine checks (`engine/tests/world_snapshot.py`, `registry_check.py`, `hooks_check.py`) and `tests/scaffold_check.py` do assert.
  - `engine/tests/lib/harness.py` holds the shared `MOCK` for `window.claude`.

## Suggested audit order

1. ~~**Map the patch chains.**~~ Done in refactor S1 (`hooks.js`).
2. **Consolidate the CSS** into one stylesheet that follows `DESIGN.md`'s type scale and tokens, then drop the `!important` overrides. Check with the storybook (`` ` `` key) on a 390px and a desktop viewport.
3. **Delete dead code** (old boss, legacy views if not wanted, unused files). Run the tests after each removal.
4. ~~**Add a save version**~~ Done in refactor S5 (`saves.js`); fold `migrateSave`'s old steps into numbered migrations.
5. **Bring Limanlı and Istanbul up to the village design:**
   - lesson cards
   - soft gates
   - 4–5 main quests per town
   - the boss in battle mode
6. **Turn the smoke tests into real assertions** on game state (quest states, XP, help and the turn cap), not just "no errors".
7. Consider moving from concatenated files to ES modules with a tiny bundler (esbuild), still emitting one HTML file.
