import test from 'node:test'; import assert from 'node:assert/strict';
import * as L from '../js/live.js'; import { clean, asDone } from '../js/state.js';
const x = { id: 'a', name: 'A', load: 'dumbbell', step: 2, kind: 'reps', needs: [], each: false, parts: ['chest'], style: 'weights' };
const row = (id, o = {}) => ({ id, ex: id, part: 'chest', kind: 'reps', sets: 2, lo: 8, hi: 12, rest: 90, offered: [id], ...o });
const go = (rows = [row('a'), row('b')]) => L.start({ items: rows, parts: ['chest'] }, { goal: 'muscle', hard: 2, minutes: 45 }, 1000);
const reload = s => clean({ live: JSON.parse(JSON.stringify(s)) }).live;

test('a whole session, closed and opened again after every single step', () => {
  let s = go(), t = 2000; const step = f => { f(s); s = reload(s); };
  assert.equal(L.current(s).ex, 'a');
  step(s => L.log(s, { w: 20, r: 10 }, t)); assert.equal(s.rest.until, t + 90000); assert.equal(s.ask, false);
  assert.equal(L.tick(s, x, t + 89999), null); step(s => assert.equal(L.tick(s, x, t + 90500).late, 500)); assert.equal(s.rest, undefined);
  step(s => L.log(s, { w: 20, r: 9 }, t + 95000)); assert.equal(s.ask, true); assert.equal(s.rest, undefined);
  step(s => L.answer(s, 'right', t + 99000)); assert.equal(L.current(s).ex, 'b'); assert.equal(s.ask, false);
  step(s => L.log(s, { w: 10, r: 10 }, t + 2e5)); step(s => L.more(s, 30, t + 2e5 + 1000)); assert.equal(s.rest.until, t + 2e5 + 120000); step(s => L.endRest(s, t + 2.1e5));
  step(s => L.log(s, { w: 10, r: 10 }, t + 3e5)); step(s => assert.equal(L.answer(s, 'easy', t + 3.1e5), false)); assert.ok(L.ended(s));
  const d = asDone(s); assert.deepEqual(d.items.map(i => [i.ex, i.sets.length, i.feel]), [['a', 2, 'right'], ['b', 2, 'easy']]);
});
test('the numbers start at the suggestion, then at the last set', () => {
  const s = go(), i = L.current(s), old = [{ at: 1, lo: 8, hi: 12, feel: 'right', sets: [{ w: 20, r: 10 }, { w: 20, r: 10 }] }];
  assert.deepEqual([L.target(i, x, [], 'kg').w, L.target(i, x, [], 'kg').first], [null, true]);
  const a = L.target(i, x, old, 'kg'); assert.deepEqual([a.w, a.r, a.first], [20, 11, false]);
  L.log(s, { w: 24, r: 8 }, 5); const b = L.target(i, x, old, 'kg'); assert.deepEqual([b.w, b.r], [24, 8]);
});
test('sets can be added, skipped and corrected', () => {
  const s = go(); L.addSet(s, 1); assert.equal(L.current(s).plan, 3); L.skipSet(s, 2); L.skipSet(s, 3); assert.equal(L.current(s).plan, 1);
  const t = L.log(s, { w: 20, r: 10 }, 4); assert.ok(s.ask); L.addSet(s, 5); assert.equal(s.ask, false); assert.equal(L.current(s).plan, 2);
  L.fixSet(L.current(s), t.id, { r: 12 }, 6); assert.equal(L.current(s).sets[0].r, 12);
  L.fixSet(L.current(s), t.id, { x: 1 }, 7); assert.equal(L.logged(L.current(s)).length, 0);
  L.skipSet(s, 8); L.skipSet(s, 9); assert.equal(L.current(s).ex, 'b', 'skipping every set moves on'); assert.equal(L.shown(s).length, 1);
});
test('a swap keeps sets already done, and undo puts it back', () => {
  const s = go(); L.log(s, { w: 20, r: 10 }, 2); const u = L.swap(s, s.cur, row('c', { sets: 2 }), 3);
  assert.equal(L.current(s).ex, 'c'); assert.equal(L.current(s).plan, 1); assert.deepEqual(L.shown(s).map(i => i.ex), ['a', 'c', 'b']); assert.equal(s.rest, undefined);
  assert.ok(L.unswap(s, u, 4)); assert.equal(L.current(s).ex, 'a'); assert.equal(L.current(s).plan, 2); assert.deepEqual(L.shown(s).map(i => i.ex), ['a', 'b']);
  const f = go(), v = L.swap(f, f.cur, row('c'), 3); assert.deepEqual(L.shown(f).map(i => i.ex), ['c', 'b']); L.unswap(f, v, 4); assert.deepEqual(L.shown(f).map(i => i.ex), ['a', 'b']); assert.equal(L.current(f).plan, 2);
});
test('taking them in another order still reaches every one', () => {
  const s = go([row('a', { sets: 1 }), row('b', { sets: 1 }), row('c', { sets: 1 })]); L.jump(s, s.items[2].id, 2); const seen = [];
  for (let k = 0; k < 3; k++) { seen.push(L.current(s).ex); L.log(s, { r: 8 }, 3 + k); L.answer(s, 'right', 3 + k); } assert.deepEqual(seen, ['c', 'a', 'b']);
});
test('a hold logs itself when the clock says so, even after the phone slept', () => {
  const h = { ...x, kind: 'time', load: 'body', each: true }, s = go([row('a', { kind: 'time', lo: 20, hi: 40 })]); s.hold = { from: 1000, secs: 30 };
  assert.equal(L.tick(s, h, 60000), null); const r = L.tick(s, h, 99000); assert.equal(r.what, 'held'); assert.equal(r.late, 28000); assert.equal(L.current(s).sets[0].s, 30); assert.equal(L.current(s).sets[0].at, 71000); assert.equal(s.rest.until, 161000, 'the rest counts from when the hold ended');
});
test('cardio and warm-ups move straight on without a question', () => { const s = go([row('a', { kind: 'cardio', sets: 1 }), row('b')]); L.log(s, { s: 600, km: 2 }, 5, true); assert.equal(s.ask, false); assert.equal(L.current(s).ex, 'b'); });
