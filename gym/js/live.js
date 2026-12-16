// What happens during a session. Pure: each step takes the session and changes it, with the time passed in.
import { uid } from './state.js';
import { suggest, growAim, hasWeight, holdNow } from './progress.js';

export const logged = i => i.sets.filter(t => !t.x);
export const isDone = i => !!i.out || logged(i).length >= i.plan;
export const shown = s => s.items.filter(i => !i.out);
export const current = s => s.items.find(i => i.id === s.cur) || s.items[0];
const touch = (s, now, i) => { s.m = now; if (i) i.m = now; };
const clear = s => { delete s.rest; delete s.hold; delete s.run; delete s.now; s.ask = false; };

export function liveItem(d, now) {          // from a row on the list
  const { sets, ...rest } = d;
  return { ...rest, plan: sets || 1, sets: [], m: now };
}
export function start(draft, o, now) {
  const items = draft.items.map(i => liveItem(i, now));
  return { id: uid(), at: now, m: now, parts: draft.parts, o: { goal: o.goal, hard: o.hard, minutes: o.minutes }, items, cur: items[0].id, ask: false };
}

// The numbers the next set starts at.
export function target(i, x, perfs, unit, harder, now) {
  const last = logged(i).at(-1), aim = growAim(x, perfs, { lo: i.lo, hi: i.hi }, harder);
  if (last) return { w: last.w ?? null, r: last.s ?? last.r, aim, first: false };
  const s = suggest(x, perfs, aim, unit, now);
  return { w: s.w == null ? null : unit === 'lb' ? Math.round(s.w / 2.2046226218 * 1e4) / 1e4 : s.w, r: s.r, aim, first: !!s.first, way: s.way };
}
export function log(s, v, now, plain) {     // v: {w, r} or {w, s} or {s, km}
  const i = current(s), t = { id: uid(), at: now, m: now };
  for (const k of ['w', 'r', 's', 'km']) if (v[k] != null) t[k] = v[k];
  i.sets.push(t); clear(s); touch(s, now, i);
  if (!isDone(i)) { if (i.rest) s.rest = { from: now, until: now + i.rest * 1000 }; }
  else if (plain) next(s, now); else s.ask = true;
  return t;
}
export const ended = s => shown(s).every(isDone);
export function next(s, now) {              // on to the next one not finished, or stay put when there's none
  const list = shown(s), at = list.findIndex(i => i.id === s.cur), n = list.slice(at + 1).find(i => !isDone(i)) || list.find(i => !isDone(i));
  clear(s); touch(s, now); if (n) s.cur = n.id; return !!n;
}
export function answer(s, feel, now) { const i = current(s); i.feel = feel; touch(s, now, i); return next(s, now); }
export function jump(s, id, now) { if (s.items.some(i => i.id === id)) { clear(s); s.cur = id; touch(s, now); } }
export function addSet(s, now) { const i = current(s); i.plan = logged(i).length >= i.plan ? logged(i).length + 1 : i.plan + 1; s.ask = false; touch(s, now, i); }
export function skipSet(s, now, plain) {    // one fewer to do
  const i = current(s); i.plan = Math.max(logged(i).length, i.plan - 1); if (!i.plan) i.out = 1;
  clear(s); touch(s, now, i); if (!isDone(i)) return true;
  if (logged(i).length && !plain) { s.ask = true; return true; }
  return next(s, now);
}
export function more(s, secs, now) { if (s.rest) { s.rest.until = Math.max(now, s.rest.until) + secs * 1000; touch(s, now); } }
export function endRest(s, now) { delete s.rest; touch(s, now); }
export function fixSet(item, id, v, now) { const t = item.sets.find(q => q.id === id); if (t) { Object.assign(t, v, { m: now }); item.m = now; } }

// A swap leaves the old row behind, hidden, so a set logged on another phone is never lost.
export function swap(s, id, fresh, now) {
  const n = s.items.findIndex(i => i.id === id), old = s.items[n], did = logged(old).length, i = { ...liveItem(fresh, now), id: uid() };
  if (did) { i.plan = Math.max(1, old.plan - did); old.plan = did; } else old.out = 1;
  s.items.splice(n + 1, 0, i); if (s.cur === id) { clear(s); s.cur = i.id; } touch(s, now, old);
  return { old: old.id, made: i.id, did };
}
export function unswap(s, u, now) {
  const old = s.items.find(i => i.id === u.old), made = s.items.find(i => i.id === u.made); if (!old || !made || logged(made).length) return false;
  if (u.did) old.plan += made.plan; else delete old.out;
  made.out = 1; if (s.cur === made.id) { clear(s); s.cur = old.id; } touch(s, now, old); touch(s, now, made); return true;
}
export function add(s, fresh, now) { const i = { ...liveItem(fresh, now), id: uid() }; s.items.push(i); touch(s, now); return i; }

// Time passing. Says what just happened, so the app can beep and draw.
export function tick(s, x, now) {
  if (s.rest && now >= s.rest.until) { const late = now - s.rest.until; endRest(s, now); return { what: 'rested', late }; }
  if (s.hold) { const h = holdNow(s.hold.from, s.hold.secs, x.each, now); if (h.name === 'done') { const end = s.hold.from + ((x.each ? 2 : 1) * (5 + s.hold.secs)) * 1000, late = now - end; log(s, { ...(hasWeight(x) ? { w: s.hold.w } : {}), s: s.hold.secs }, Math.min(now, Math.max(end, s.hold.from)), x.style === 'warmup'); return { what: 'held', late }; } }
  return null;
}
export const STALE = 8 * 36e5;              // nothing logged for eight hours: it's over, so it's put away as done
export const lastTouch = s => Math.max(s.at, s.m || 0, ...s.items.flatMap(i => i.sets.map(t => t.at || 0)));
