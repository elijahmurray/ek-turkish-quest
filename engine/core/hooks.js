/* ================= extension points: hooks, dialog kinds, actions (first file of the game block) =================
   Never reassign a top-level function to extend it (the build fails on that). Use one of these instead:
   - hooks.on(name, fn, { order, id }): handlers run by ascending `order` (ties: registration order).
       hooks.emit(name, …args)        every handler; one that throws is logged and skipped
       hooks.first(name, …args)       the first result that isn't undefined, null or false wins (and is returned)
       hooks.filter(name, v, …args)   v = fn(v, …args) through every handler; returns v
       hooks.list()                   { name: [ids] } for tests and the docs
   - dialog(kind, render, { sbk, replace }): dlgRender() draws DLG.kind with render(D). `sbk` is a list of storybook
     states ([name, () => DLG, run?]) that the storybook (game16.js) adds on its own. A kind is registered once;
     `replace: true` says on purpose that a later file takes over a kind.
   - action(name, fn) / actionPrefix(prefix, fn): gameAct(a, t) runs fn(a, t, v) (v = t.dataset.v). Prefixes first,
     then names (a later registration of the same name runs first), then gameAct's own switch.
     A handler that returns false passes the action on to the next one.
   - DECOR_PAINT[k] = fn(x, R, d, X, Y): paints a decor item of kind k in paintStatic.
   The list of hook names and where they're called from is in docs/ARCHITECTURE.md ("Extension points"). */
const HOOKS = {};
const hooks = {
  on(name, fn, { order = 0, id } = {}) {
    (HOOKS[name] || (HOOKS[name] = [])).push({ fn, order, id: id || fn.name || 'anon' });
    HOOKS[name].sort((a, b) => a.order - b.order); // stable: same order keeps registration order
  },
  emit(name, ...a) { for (const h of HOOKS[name] || []) try { h.fn(...a); } catch (e) { console.error('hook ' + name, h.id, e); } },
  first(name, ...a) { for (const h of HOOKS[name] || []) { const r = h.fn(...a); if (r != null && r !== false) return r; } },
  filter(name, v, ...a) { for (const h of HOOKS[name] || []) v = h.fn(v, ...a); return v; },
  list: () => Object.fromEntries(Object.entries(HOOKS).map(([k, v]) => [k, v.map(h => h.id)])),
};
const DIALOGS = {};
function dialog(kind, render, o = {}) {
  if (DIALOGS[kind] && !o.replace) throw new Error(`dialog kind "${kind}" is already registered (pass { replace: true } to take it over)`);
  DIALOGS[kind] = { render, sbk: o.sbk || [] };
}
const ACTIONS = {}, ACTPFX = [];
function action(name, fn) { (ACTIONS[name] || (ACTIONS[name] = [])).unshift(fn); }
function actionPrefix(prefix, fn) { ACTPFX.push([prefix, fn]); }
/* gameAct's front door: true when a registered handler took the action */
function actRun(a, t) {
  const v = t && t.dataset ? t.dataset.v : undefined;
  for (const [p, fn] of ACTPFX) if (a.startsWith(p) && fn(a, t, v) !== false) return true;
  for (const fn of ACTIONS[a] || []) if (fn(a, t, v) !== false) return true;
  return false;
}
const DECOR_PAINT = {};
