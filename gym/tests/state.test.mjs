import test from 'node:test'; import assert from 'node:assert/strict';
import * as S from '../js/state.js'; import { rng } from '../js/plan.js';
const rand = rng(99), one = a => a[Math.floor(rand() * a.length)], T = 1.79e12; let n = 0;
const stable = v => JSON.stringify(v ?? null, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(m => [m, x[m]])) : x));
const id = p => p + (n++).toString(36);
const set = () => ({ id: id('t'), at: T + n * 1000, w: Math.round(rand() * 80) / 2, r: 1 + Math.floor(rand() * 12), m: T + n * 1000 });
const item = () => ({ id: id('i'), ex: one(['a', 'b', 'c']), part: 'chest', kind: 'reps', plan: 3, lo: 8, hi: 12, rest: 90, sets: Array.from({ length: Math.floor(rand() * 4) }, set), offered: ['a'], m: T + n * 1000 });
const session = live => { const items = [item(), item(), item()], s = { id: id('s'), at: T + n * 1000, m: T + n * 1000, parts: ['chest'], items }; return live ? { ...s, cur: items[0].id } : { ...s, end: s.at + 3e6 }; };
const copy = o => JSON.parse(JSON.stringify(o));
function state() { const s = S.fresh(); s.set = { ...s.set, ready: true, hard: one([1, 2, 3]), m: T + n }; s.sessions = Array.from({ length: Math.floor(rand() * 4) }, () => session()); if (rand() < 0.5) s.live = session(true); if (rand() < 0.5) s.body['2026-12-1' + Math.floor(rand() * 9)] = { kg: 80 + Math.floor(rand() * 9), m: T + n }; for (let k = 0; k < rand() * 4; k++) s.swaps.push({ id: id('w'), ex: 'a', n: one([1, 1, -1, 0]), at: T + n }); return s; }
function change(s) {                        // what a person does on one phone while the other is away
  const k = Math.floor(rand() * 7), all = [...s.sessions, ...(s.live ? [s.live] : [])];
  if (k < 3 && s.live) { const i = one(s.live.items); i.sets.push(set()); i.m = s.live.m = T + n++ * 1000; }
  else if (k === 3 && all.length) { const i = one(one(all).items); if (i && i.sets.length) { const t = one(i.sets); t.r = 99; t.m = T + n++ * 1000 + 5e6; } }
  else if (k === 4 && s.live) { s.sessions.push(S.asDone({ ...s.live, end: T + n * 1000 + 9e6 })); s.live = null; }
  else if (k === 5 && !s.live) s.live = session(true);
  else s.swaps.push({ id: id('w'), ex: one(['a', 'b']), n: 1, at: T + n });
  return s;
}
const setIds = s => [...s.sessions, ...(s.live ? [s.live] : [])].flatMap(x => x.items.flatMap(i => i.sets.map(t => t.id))).sort();

test('two phones never lose a set, whatever order they join in', () => {
  for (let k = 0; k < 4000; k++) {
    const start = state(), a = copy(start), b = copy(start), c = copy(start);
    for (let m = 0; m < 6; m++) { change(a); change(b); if (m < 3) change(c); }
    const ab = S.merge(a, b), ba = S.merge(b, a), want = [...new Set([...setIds(a), ...setIds(b)])].sort();
    assert.deepEqual(setIds(ab), want, 'a set was lost or doubled');
    assert.equal(stable(ab), stable(ba), 'the two phones disagree');
    assert.equal(stable(S.merge(ab, ab)), stable(ab)); assert.equal(stable(S.merge(ab, a)), stable(ab), 'joining again changes nothing'); assert.equal(stable(S.merge(ab, b)), stable(ab));
    const all = S.merge(ab, c), other = S.merge(a, S.merge(c, b)); assert.deepEqual(setIds(all), setIds(other));
    assert.deepEqual(setIds(all), [...new Set([...want, ...setIds(c)])].sort());
    assert.equal(new Set(ab.sessions.map(s => s.id)).size, ab.sessions.length);
  }
});
test('a set corrected later wins, and a set taken out stays out', () => {
  const a = S.fresh(), s = session(); s.items = [{ ...item(), sets: [{ id: 'q', at: T, r: 8, m: T }] }]; a.sessions = [s]; const b = copy(a), c = copy(a);
  b.sessions[0].items[0].sets[0] = { id: 'q', at: T, r: 10, m: T + 5 }; c.sessions[0].items[0].sets[0] = { id: 'q', at: T, r: 10, m: T + 9, x: 1 };
  assert.equal(S.merge(a, b).sessions[0].items[0].sets[0].r, 10); assert.equal(S.merge(S.merge(c, a), b).sessions[0].items[0].sets[0].x, 1);
});
test('finished on one phone is finished on both; deleted is deleted', () => {
  const a = S.fresh(); a.live = session(true); a.live.items[0].sets.push(set()); const b = copy(a); b.sessions = [S.asDone({ ...b.live, m: T + 9e9 })]; b.live = null;
  const m = S.merge(a, b); assert.equal(m.live, null); assert.equal(m.sessions.length, 1);
  const d = copy(m); d.gone[d.sessions[0].id] = T + 9e9; d.sessions = []; assert.equal(S.merge(m, d).sessions.length, 0); assert.equal(S.merge(d, a).live, null);
});
test('delete my data reaches the other phone and doesn\'t come back', () => {
  const a = state(); a.sessions.push(session()); const b = copy(a), w = { ...S.fresh(), wiped: T + 9e9 }, m = S.merge(w, b);
  assert.equal(m.sessions.length + m.swaps.length + Object.keys(m.body).length, 0); assert.equal(m.live, null); assert.equal(m.set.ready, false); assert.equal(stable(S.merge(m, b)), stable(m));
  const later = copy(m); later.sessions = [{ ...session(), at: T + 9.1e9, m: T + 9.1e9 }]; assert.equal(S.merge(later, b).sessions.length, 1);
});
test('swaps count up, down and back, from either phone', () => {
  const e = (n, at, ex = 'a') => ({ id: 'e' + at, ex, n, at });
  assert.deepEqual(S.swapCounts([e(1, 1), e(1, 2), e(-1, 3)]), { a: 1 }); assert.deepEqual(S.swapCounts([e(-1, 1), e(1, 2)]), { a: 1 }); assert.deepEqual(S.swapCounts([1, 2, 3, 4, 5, 6, 7].map(k => e(1, k))), { a: 7 }); assert.deepEqual(S.swapCounts([e(1, 1), e(1, 2), e(0, 3)]), {});
});
test('anything damaged still gives a working app', () => {
  const junk = [null, undefined, 1, 'x', [], {}, { v: 1 }, { set: 5 }, { set: { hard: 9, minutes: 'x', kit: [1, 'bench', null], unit: 'stone' } }, { sessions: [null, 3, {}, { id: 'a' }, { id: 'a', at: 1, items: [null, { id: 'i', ex: 'a', sets: [null, { id: 't', w: 'NaN', r: -4 }] }] }] }, { live: { id: 'x' } }, { live: { id: 'x', at: 1, items: [] } }, { live: { id: 'x', at: 1, items: [{ id: 'i', ex: 'a' }], rest: { until: 'soon' }, cur: 'zzz' } }, { body: { x: 1, '2026-01-01': { kg: 'a', m: 1 } }, swaps: [{}], gone: [], draft: { items: 4 } }, JSON.parse('{"__proto__":{"a":1},"sessions":{"length":5}}')];
  for (const j of junk) for (const k of junk) { const c = S.clean(j); assert.equal(c.v, 1); assert.ok(Array.isArray(c.sessions) && Array.isArray(c.set.kit) && [1, 2, 3].includes(c.set.hard)); assert.equal(stable(S.clean(copy(c))), stable(c)); S.merge(j, k); }
  const live = S.clean(junk[12]).live; assert.equal(live.cur, 'i'); assert.equal(live.rest, undefined);
});
test('a real state comes through cleaning untouched', () => { for (let k = 0; k < 200; k++) { const s = S.clean(state()); assert.equal(stable(S.clean(copy(s))), stable(s)); } });
