// The one copy of everything, saved after every tap, and sent to the code if there is one.
import { KEY, clean, merge, fresh, uid, swapCounts, asDone } from './state.js';
import { perfsOf } from './progress.js';
import { STALE, lastTouch, logged } from './live.js';

export let state = fresh();
export const now = () => Date.now();
const heard = new Set();
export const onMerged = f => heard.add(f);
export let blocked = false;                 // true when this browser won't keep anything

export function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch { blocked = true; }
  if (raw) { try { state = clean(JSON.parse(raw)); } catch { state = fresh(); try { localStorage.setItem(KEY + ':damaged', raw); } catch { /* no room */ } } }
  const s = state.live;                     // left open since yesterday: put it away
  if (s && now() - lastTouch(s) > STALE) { const d = asDone(s); state.live = null; if (d.items.length) state.sessions.push({ ...d, m: now() }); else state.gone[s.id] = now(); write(); return d.items.length ? d : null; }
  return null;
}
function write() { memo = null; try { localStorage.setItem(KEY, JSON.stringify(state)); blocked = false; } catch { blocked = true; } }
export function save() { write(); push(); }
export function change(f) { const r = f(state); save(); return r; }
export function settings(v) { Object.assign(state.set, v, { m: now() }); save(); }
export function wipe() { const t = now(), ids = [...state.sessions, state.live].filter(Boolean).map(s => s.id); state = { ...fresh(), wiped: t, gone: { ...state.gone, ...Object.fromEntries(ids.map(id => [id, t])) } }; save(); try { localStorage.removeItem(KEY + ':damaged'); } catch { /* fine */ } }

// Another tab of the same app changed something.
addEventListener('storage', e => { if (e.key === KEY && e.newValue) { try { take(merge(state, JSON.parse(e.newValue)), false); } catch { /* leave ours */ } } });
function take(s, send = true) { state = clean(s); write(); heard.forEach(f => f()); if (send) push(); }

// ---- saving with a code -----------------------------------------------------
let saver = null;
export const saving = () => saver = saver || import('/assets/save/save.js').catch(() => { saver = null; return null; });
export async function push() {
  const s = await saving(); if (!s) return 'off';
  try { return await s.sync('gym', () => state, merge, v => take(v, false)); } catch { return 'off'; }
}

// ---- things worked out from it ----------------------------------------------
let memo = null;
function worked() {
  if (memo) return memo;
  const perfs = perfsOf(state.sessions), done = {}; for (const id in perfs) done[id] = perfs[id].length;
  return memo = { perfs, done, swaps: swapCounts(state.swaps) };
}
export const perfs = id => worked().perfs[id] || [];
export const context = () => ({ done: worked().done, swaps: worked().swaps, perfs });
export function noteSwap(ex, n) { const t = state.swaps.at(-1)?.at || 0; state.swaps.push({ id: uid(), ex, n, at: Math.max(now(), t + 1) }); }
export const options = () => { const { style, goal, hard, minutes, kit, easy, cardio } = state.set; return { style, goal, hard, minutes, kit, easy, cardio }; };

export function finish() {                  // gives the finished session, or null when nothing was logged
  const s = state.live; if (!s) return null;
  const d = asDone(s); state.live = null; state.draft = null;
  if (!d.items.length) { state.gone[s.id] = now(); save(); return null; }
  d.m = now(); d.end = Math.max(d.end, Math.min(now(), d.end + 10 * 6e4)); // don't count an hour of forgetting to press Finish
  const n = swapCounts(state.swaps);
  for (const ex of new Set(d.items.filter(i => logged(i).length).map(i => i.ex))) if (n[ex]) noteSwap(ex, -1);
  state.sessions.push(d); save(); return d;
}
export function dropLive() { if (state.live) { state.gone[state.live.id] = now(); state.live = null; state.draft = null; save(); } }
