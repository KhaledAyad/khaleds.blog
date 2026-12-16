// Every worked example must start unmet and be reachable. The moves here are the ones a learner could make on screen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EXAMPLES, met } from './examples.js';
import { LABS } from '../../js/labs/index.js';
import * as M from '../../js/labs/models.js';
import * as K from '../../js/labs/models-market.js';

const P = id => EXAMPLES[id].params, goal = id => EXAMPLES[id].goal;
const range = (a, b, step = 1) => Array.from({ length: Math.floor((b - a) / step + 1e-9) + 1 }, (_, i) => a + i * step);
// start: the metrics before anything is touched. tries: metrics for a set of moves that the controls allow.
const CASES = {
  breakeven: () => ({ start: M.breakeven(P('breakeven')), tries: range(29, 90).map(price => M.breakeven({ ...P('breakeven'), price })) }),
  discount: () => ({ start: M.discount({ ...P('discount'), discount: 0 }), tries: range(0, 50).map(discount => M.discount({ ...P('discount'), discount })) }),
  demand: () => ({ start: M.demand(P('demand'), P('demand').price), tries: range(28, 90).map(price => M.demand(P('demand'), price)) }),
  unit: () => ({ start: M.unitEconomics(P('unit')), tries: range(49, 60).flatMap(price => range(1.25, 2, 0.25).map(orders => M.unitEconomics({ ...P('unit'), price, orders }))) }),
  funnel: () => ({ start: M.funnel(P('funnel'), [0, 0, 0, 0]), tries: range(0, 6).flatMap(a => range(0, 6 - a).flatMap(b => range(0, 6 - a - b).map(c => M.funnel(P('funnel'), [a, b, c, 6 - a - b - c])))) }),
  loyalty: () => { const C = P('loyalty'), pen = Math.round(K.brandFromShare(C.category, C.brands[0].share).pen); return { start: K.loyalty(C, pen, 0), tries: range(pen, 40).map(p => K.loyalty(C, p, 0)) }; },
  memory: () => { const { weeks, decay, threshold } = P('memory'), run = blocks => K.memoryStats(blocks.map(n => n * 2.5), decay, threshold); return { start: run(Array(weeks).fill(0)), tries: [run([5, ...Array(weeks - 1).fill(1)]), run(Array(weeks).fill(1)), run([40, ...Array(weeks - 1).fill(0)])] }; },
  reach: () => ({ start: K.reach(P('reach'), 6), tries: range(1, 12).map(times => K.reach(P('reach'), times)) }),
  split: () => ({ start: K.split(P('split').budget, 0), tries: range(0, 100).map(share => K.split(P('split').budget, share)) }),
  allocate: () => { const { channels, budget } = P('allocate'), best = K.bestAllocation(channels, budget, 20).sales, run = n => ({ gap: (1 - K.allocSales(channels, n.map(x => x * budget / 20)) / best) * 100 }); return { start: run([0, 0, 0, 0]), tries: [[6, 10, 3, 1], [5, 5, 5, 5], [0, 20, 0, 0]].map(run) }; },
  auction: () => ({ start: K.auction(P('auction'), 3, P('auction').quality), tries: range(1, 10).flatMap(quality => range(0.5, 6, 0.1).map(bid => K.auction(P('auction'), bid, quality))) }),
  credit: () => ({ start: M.credit(P('credit')), tries: range(0, 100).map(baseline => M.credit({ ...P('credit'), baseline })) }),
  cohort: () => ({ start: M.cohort(P('cohort')), tries: range(10, 40).flatMap(churn1 => range(3, 12).map(churn2 => M.cohort({ ...P('cohort'), churn1, churn2 }))) }),
  forces: () => { const W = { pushes: P('forces').for, barriers: P('forces').against }; return { start: M.forces(W, [0, 0], [0, 0, 0]), tries: [[[3, 3], [0, 0, 0]], [[0, 0], [3, 2, 1]], [[2, 0], [3, 1, 0]]].map(([a, b]) => M.forces(W, a, b)) }; },
};

test('every lab has an example whose goal uses one of its own metrics', () => {
  assert.deepEqual(Object.keys(EXAMPLES).sort(), Object.keys(LABS).sort()); assert.equal(Object.keys(LABS).length, 19);
  for (const id in EXAMPLES) { const g = goal(id); assert.ok(LABS[id].metrics.includes(g.metric), id); assert.ok(['>=', '<=', 'between'].includes(g.op), id); if (g.op === 'between') assert.ok(g.value < g.value2, id); }
});
for (const id in CASES) test(`${id}: the goal is not met at the start, some moves meet it and some do not`, () => {
  const { start, tries } = CASES[id](), hits = tries.filter(m => met(goal(id), m)).length;
  assert.equal(met(goal(id), start), false, 'met at the start'); assert.ok(hits > 0, 'never met'); assert.ok(hits < tries.length, 'always met');
});
test('some goals cannot be met by one control alone', () => {
  const c = P('cohort'), r = P('reach');
  for (const v of range(10, 40)) assert.ok(!met(goal('cohort'), M.cohort({ ...c, churn1: v })), 'month one alone'); for (const v of range(3, 12)) assert.ok(!met(goal('cohort'), M.cohort({ ...c, churn2: v })), 'later months alone');
  assert.ok(!met(goal('reach'), K.reach({ ...r, budget: 2000 }, 6)), 'money alone');
  for (const bid of range(0.1, 9, 0.1)) assert.ok(!met(goal('auction'), K.auction(P('auction'), bid, P('auction').quality)), 'bid alone');
});
