import test from 'node:test'; import assert from 'node:assert/strict';
import { all, byId } from './data.mjs';
import * as G from '../js/progress.js';
const DAY = 864e5, at = Date.parse('2026-12-16T18:00:00');
const db = { id: 'a', name: 'A', load: 'dumbbell', step: 2, kind: 'reps', needs: [], each: false, parts: ['chest'], style: 'weights' }, body = { ...db, id: 'b', load: 'body', step: 0 }, help = { ...db, id: 'h', load: 'machine', step: 5, needs: ['assisted-pullup'], assist: true }, hold = { ...body, id: 't', kind: 'time' };
const aim = { lo: 8, hi: 12 }, perf = (w, reps, feel, o = {}) => ({ at, lo: 8, hi: 12, feel, sets: reps.map(r => ({ w, r })), ...o });

test('next weight: every rule in the spec', () => {
  const s = (p, x = db, a = aim, u = 'kg') => { const r = G.suggest(x, p, a, u); return [r.w, r.r]; };
  assert.deepEqual(G.suggest(db, [], aim), { w: null, r: 10, first: true, way: 'first' });
  assert.equal(s([perf(20, [12, 12, 12], 'right')])[0], 22, 'top of the range goes up a step');
  assert.equal(s([perf(20, [12, 12, 12])])[0], 22, 'and without an answer too');
  assert.equal(s([perf(20, [12, 12, 12], 'hard')])[0], 20, 'not when it was too hard');
  assert.equal(s([perf(20, [12, 11, 12], 'right')])[0], 20, 'not until every set is there');
  assert.equal(s([perf(40, [10, 10, 10], 'easy')])[0], 44, 'too easy goes up two'); assert.equal(s([perf(20, [10, 10, 10], 'easy')])[0], 22, 'but one when two would be over a tenth');
  assert.equal(s([perf(20, [8, 7, 6], 'right')])[0], 20, 'missed once stays');
  assert.equal(s([perf(20, [8, 7, 6], 'right'), perf(20, [8, 8, 6], 'right')])[0], 18, 'twice comes down about a tenth');
  assert.equal(s([perf(20, [9, 9, 9], 'hard'), perf(20, [10, 9, 9], 'hard')])[0], 18);
  assert.equal(s([perf(18, [8, 7, 7], 'hard'), perf(20, [8, 7, 6], 'hard')])[0], 18, 'the count starts again after coming down');
  assert.equal(s([perf(2, [5, 5, 5], 'hard'), perf(2, [5, 5, 5], 'hard')])[0], 2, 'never below one step');
  assert.deepEqual(s([perf(20, [10, 10, 10], 'right')]), [20, 11], 'one more rep next time');
  assert.deepEqual(s([perf(20, [10, 9, 9], 'hard')]), [20, 9], 'but not after a hard one');
});
test('next weight on the machine that helps you goes the other way', () => {
  const s = p => G.suggest(help, p, aim).w;
  assert.equal(s([perf(30, [12, 12, 12], 'right')]), 25); assert.equal(s([perf(5, [12, 12, 12], 'easy')]), 0); assert.equal(s([perf(30, [6, 6, 6], 'hard'), perf(30, [6, 6, 6], 'hard')]), 35);
});
test('pounds move in sensible jumps', () => {
  const p = w => [perf(G.toKg(w, 'lb'), [12, 12, 12], 'right')];
  assert.equal(G.suggest(db, p(45), aim, 'lb').w, 50); assert.equal(G.suggest({ ...db, step: 5 }, p(100), aim, 'lb').w, 110); assert.equal(G.toUnit(G.toKg(45, 'lb'), 'lb'), 45);
  for (let w = 1; w < 500; w++) assert.equal(G.toUnit(G.toKg(w, 'lb'), 'lb'), w);
  for (const s of [0.5, 1, 1.25, 2, 2.5, 4, 5, 10]) assert.ok([1, 2.5, 5, 10, 20].includes(G.stepIn('lb', s)), s + ' ' + G.stepIn('lb', s));
});
test('a new goal works the weight out again', () => {
  const r = G.suggest(db, [perf(20, [12, 12, 12], 'right')], { lo: 3, hi: 6 }); assert.ok(r.w >= 20 && r.w <= 24, r.w); assert.equal(r.w % 2, 0);
  const l = G.suggest({ ...db, step: 2.5 }, [perf(80, [5, 5, 5], 'right', { lo: 3, hi: 6 })], { lo: 10, hi: 15 }); assert.ok(l.w >= 55 && l.w <= 62.5, l.w);
});
test('a first try at the body moves, holds and added weight', () => {
  assert.deepEqual(G.suggest(body, [], aim), { w: null, r: 8, first: false, way: 'first' });
  assert.equal(G.suggest({ ...body, load: 'body-plus' }, [], aim).w, 0);
  assert.equal(G.suggest(hold, [{ at, lo: 20, hi: 45, kind: 'time', sets: [{ s: 25 }, { s: 25 }] }], { lo: 20, hi: 45 }).r, 30);
});
test('targets grow for moves with nowhere harder to go', () => {
  const p = [{ ...perf(null, [12, 12, 12], 'right') }];
  assert.deepEqual(G.growAim(body, p, aim, false), { lo: 11, hi: 15 }); assert.deepEqual(G.growAim(body, p, aim, true), aim); assert.deepEqual(G.growAim(db, p, aim, false), aim);
  assert.deepEqual(G.growAim(body, [{ ...perf(null, [11, 9], 'hard'), lo: 11, hi: 15 }], aim, false), aim);
});
test('ladders: up after two, down after two', () => {
  const L = [1, 2, 3, 4].map(r => ({ id: 'r' + r, name: 'R' + r, ladder: { id: 'l', rung: r } })), top = t => ({ ...perf(null, [12, 12], 'right'), at: t }), hard = t => ({ ...perf(null, [8, 8], 'hard'), at: t }), yes = () => true;
  const now = (h, ok = yes) => { const r = G.rungNow(L, id => h[id] || [], ok); return r && [r.x.id, r.dir]; };
  assert.equal(now({}), null); assert.deepEqual(now({ r2: [top(5)] }), ['r2', undefined]); assert.deepEqual(now({ r2: [top(5), top(4)] }), ['r3', 1]);
  assert.deepEqual(now({ r2: [hard(5), hard(4)] }), ['r1', -1]); assert.deepEqual(now({ r2: [top(5), top(4)], r3: [hard(6)] }), ['r3', undefined]);
  assert.deepEqual(now({ r2: [top(5), top(4)] }, x => x.ladder.rung < 3), ['r2', undefined], 'never above what is allowed'); assert.deepEqual(now({ r2: [top(5), top(4)] }, x => x.id !== 'r3'), ['r4', 1]);
  assert.deepEqual(now({ r1: [hard(5), hard(4)] }), ['r1', undefined]);
});
const ses = (id, day, items) => ({ id, at: at - day * DAY, end: at - day * DAY + 40 * 6e4, parts: [], items: items.map(([ex, sets, feel], n) => ({ id: id + n, ex, kind: 'reps', sets: sets.map((t, k) => ({ id: id + n + k, at: 0, ...t })), feel })) });
test('bests: only when beaten, never the first time', () => {
  const by = { a: db, b: body, h: help }, old = [ses('x', 7, [['a', [{ w: 20, r: 10 }, { w: 22, r: 8 }]], ['b', [{ r: 12 }]], ['h', [{ w: 30, r: 10 }]]])];
  const got = (items) => G.newBests(ses('y', 0, items), old, by).map(n => n.x.id + ' ' + G.setWords(n.x, n.set, 'kg'));
  assert.deepEqual(got([['a', [{ w: 22, r: 8 }]]]), []); assert.deepEqual(got([['a', [{ w: 22, r: 9 }]], ['b', [{ r: 13 }]]]), ['a 22 kg for 9', 'b 13 reps']);
  assert.deepEqual(got([['a', [{ w: 24, r: 1 }]]]), ['a 24 kg for 1']); assert.deepEqual(got([['h', [{ w: 25, r: 8 }]]]), ['h 25 kg of help for 8']); assert.deepEqual(G.newBests(ses('y', 0, [['a', [{ w: 99, r: 9 }]]]), [], by), []);
});
test('weeks in a row forgive this week not being over, and start again quietly', () => {
  const s = d => ses('s' + d, d, [['a', [{ w: 1, r: 1 }]]]), w = l => { const r = G.weeks(l.map(s), at); return [r.now, r.row]; }; // a Wednesday
  assert.deepEqual(w([]), [0, 0]); assert.deepEqual(w([0]), [1, 1]); assert.deepEqual(w([0, 1, 7, 14]), [2, 3]); assert.deepEqual(w([7, 14]), [0, 2]); assert.deepEqual(w([14, 21]), [0, 0]); assert.deepEqual(w([0, 14]), [1, 1]);
  assert.deepEqual(G.weeks([s(0), s(2)], at).days, [true, false, true, false, false, false, false]);
  const march = Date.parse('2027-03-30T12:00:00'); assert.equal(G.weeks([0, 7, 14, 21].map(d => ({ at: march - d * DAY })), march).row, 4, 'the clocks changing does not break it');
});
test('totals count both dumbbells and both sides', () => {
  const t = G.totals(ses('y', 0, [['a', [{ w: 20, r: 10 }]], ['e', [{ w: 10, r: 10 }]], ['h', [{ w: 30, r: 10 }]], ['b', [{ r: 20 }]]]), { a: db, e: { ...db, id: 'db-row', each: true }, h: help, b: body });
  assert.deepEqual([t.sets, t.kg, t.secs], [4, 600, 2400]);
});
test('a hold runs by the clock, with a side change', () => {
  const n = (s, each) => { const h = G.holdNow(0, 30, each, s * 1000); return h.name + ' ' + h.left; };
  assert.equal(n(0), 'ready 5'); assert.equal(n(4.9), 'ready 1'); assert.equal(n(5), 'hold 30'); assert.equal(n(34.5), 'hold 1'); assert.equal(n(35), 'done 0'); assert.equal(n(35, true), 'switch 5'); assert.equal(n(40, true), 'hold2 30'); assert.equal(n(70, true), 'done 0');
  assert.equal(G.left(90000, 1), 90); assert.equal(G.left(90000, 89999), 1); assert.equal(G.left(90000, 5e6), 0); assert.equal(G.clock(65), '1:05'); assert.equal(G.clock(3725), '1:02:05');
});
test('words for a set have no dashes', () => {
  assert.equal(G.setWords(db, { w: 22.5, r: 10 }, 'kg'), '22.5 kg for 10'); assert.equal(G.setWords(body, { r: 1 }, 'kg'), '1 rep'); assert.equal(G.setWords(hold, { s: 30 }, 'kg'), '30 seconds'); assert.equal(G.setWords({ ...body, load: 'body-plus' }, { w: 0, r: 5 }, 'kg'), '5 reps');
  assert.equal(G.setWords({ kind: 'cardio', load: 'none' }, { s: 600, km: 2.1 }, 'kg'), '10:00 and 2.1 km');
});
test('not trained for longest: two at most, and not before five days', () => {
  const by = { a: db, b: { ...body, parts: ['legs'] }, h: { ...help, parts: ['back'] } }, L = [ses('1', 6, [['a', [{ r: 1 }]]]), ses('2', 9, [['b', [{ r: 1 }]]]), ses('3', 2, [['h', [{ r: 1 }]]])];
  assert.deepEqual(Object.keys(G.longest(L, by, at)), ['legs', 'chest']); assert.equal(G.dayWords(at - 6 * DAY, at), 'Thursday'); assert.equal(G.dayWords(at - 9 * DAY, at), '7 December'); assert.equal(G.dayWords(at - DAY, at), 'yesterday');
});
test('the spreadsheet can\'t carry a formula, and every set is in it', () => {
  const csv = G.toCsv({ sessions: [ses('y', 0, [['a', [{ w: 20, r: 10 }, { w: 20, r: 9, x: 1 }], 'right']])], body: { '2026-12-16': { kg: 82.5 } }, sizes: { '2026-12-16': { waist: 90, m: 5 } } }, { a: { name: '=HYPERLINK("x")' } });
  assert.match(csv, /'=HYPERLINK/); assert.equal(csv.trim().split('\r\n').length, 4); assert.match(csv, /Body weight,,82\.5/); assert.match(csv, /Waist \(cm\): 90/);
});
test('every real exercise gives a sensible suggestion', () => {
  for (const x of all) { if (x.kind === 'cardio') continue; for (const u of ['kg', 'lb']) { const t = x.kind === 'time', r = G.suggest(x, [{ at, lo: 8, hi: 12, kind: x.kind, feel: 'right', sets: [t ? { s: 12 } : { w: 20, r: 12 }] }], aim, u); assert.ok(r.r >= 8 && r.r <= 12, x.id + r.r); if (G.hasWeight(x)) assert.ok(r.w > 0 && G.stepIn(u, x.step) > 0, x.id); else assert.equal(r.w, null); } }
  assert.ok(Object.keys(byId).length === all.length);
});
test('two weeks away starts about a tenth lighter', () => {
  const p = [perf(40, [12, 12, 12], 'right')]; assert.equal(G.suggest(db, p, aim, 'kg', at + 13 * DAY).w, 42); const b = G.suggest(db, p, aim, 'kg', at + 14 * DAY); assert.equal(b.w, 36); assert.equal(b.way, 'back');
  assert.equal(G.suggest(help, [perf(30, [10, 10, 10], 'right')], aim, 'kg', at + 20 * DAY).w, 35, 'more help, not less');
});
test('warm-up sets are lighter, never under the bar, and only for big lifts', () => {
  const b = { ...db, big: true }, bar = { ...b, load: 'barbell', step: 2.5 };
  assert.deepEqual(G.warmups(b, 20, 'kg'), [8, 16]); assert.deepEqual(G.warmups(bar, 60, 'kg'), [25, 47.5]); assert.deepEqual(G.warmups(bar, 30, 'kg'), [20, 25]); assert.deepEqual(G.warmups(bar, 20, 'kg'), []); assert.deepEqual(G.warmups(db, 20, 'kg'), []); assert.deepEqual(G.warmups({ ...b, assist: true }, 20, 'kg'), []); assert.deepEqual(G.warmups(b, null, 'kg'), []);
});

test('a row of sets reads as a person would say it', () => {
  const x = byId['db-bench-press'], w = G.setsWords;
  assert.equal(w(x, [{ w: 35, r: 11 }, { w: 35, r: 12 }, { w: 35, r: 12 }], 'kg'), '35 kg for 11, 12 and 12');
  assert.equal(w(x, [{ w: 35, r: 11 }, { w: 37.5, r: 9 }], 'kg'), '35 kg for 11, 37.5 kg for 9');
  assert.equal(w(byId['push-up'], [{ r: 8 }, { r: 9 }], 'kg'), '8 and 9 reps'); assert.equal(w(byId['push-up'], [{ r: 1 }, { r: 1 }], 'kg'), '1 and 1 reps'); assert.equal(w(byId.plank, [{ s: 20 }, { s: 25 }, { s: 25 }], 'kg'), '20, 25 and 25 seconds'); assert.equal(w(x, [{ w: 35, r: 11 }], 'kg'), '35 kg for 11');
});
