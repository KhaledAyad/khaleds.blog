// node --test "marketing/tests/labs/*.test.mjs"
import test from 'node:test'; import assert from 'node:assert/strict';
import * as A from '../../js/labs/models.js';
const close = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} is not within ${e} of ${b}`);

test('read: missing and odd params fall back, then clamp', () => {
  for (const v of [undefined, null, '', 'abc', NaN, {}, [], true, Infinity]) assert.equal(A.read(v, 7), 7);
  assert.equal(A.read('12', 7), 12); assert.equal(A.read(-5, 7, 0), 0); assert.equal(A.read(500, 7, 0, 100), 100); assert.equal(A.read(0, 7), 0);
  assert.deepEqual(A.list(undefined), []); assert.deepEqual(A.list([null, { t: 'a' }, 3]), [{ t: 'a' }]);
});

test('breakeven: by hand', () => {
  // 49 - 28 = 21 a tree. 9,000 / 21 = 428.6, so 429. 600 x 21 - 9,000 = 3,600.
  const r = A.breakeven({ price: 49, unit: 28, fixed: 9000, units: 600 });
  assert.equal(r.margin, 21); assert.equal(r.breakevenUnits, 429); assert.equal(r.profit, 3600);
});
test('breakeven: selling exactly that many is the first time you do not lose', () => {
  for (const [price, unit, fixed] of [[49, 28, 9000], [60, 30, 9000], [89, 41.5, 12345], [5, 1.2, 777]]) {
    const n = A.breakeven({ price, unit, fixed, units: 0 }).breakevenUnits;
    assert.ok(A.breakeven({ price, unit, fixed, units: n }).profit >= -1e-6); assert.ok(A.breakeven({ price, unit, fixed, units: n - 1 }).profit < 0);
  }
});
test('breakeven: edges', () => {
  assert.equal(A.breakeven({ price: 20, unit: 28, fixed: 9000, units: 100 }).breakevenUnits, Infinity);
  assert.equal(A.breakeven({ price: 20, unit: 28, fixed: 9000, units: 100 }).profit, -9800);
  assert.equal(A.breakeven({ price: 28, unit: 28, fixed: 10, units: 5 }).breakevenUnits, Infinity);
  assert.equal(A.breakeven({ price: 49, unit: 28, fixed: 0, units: 5 }).breakevenUnits, 0);
});

test('discount: by hand', () => {
  // Price 49, cost 28, so 21 profit. 10% off takes 4.90, leaving 16.10. 4.90 / 16.10 = 30.4% more. 600 x 21 / 16.10 = 782.6.
  const r = A.discount({ price: 49, unit: 28, units: 600, discount: 10 }); close(r.extraPct, 30.4348, 1e-3); assert.equal(r.unitsNeeded, 783);
  // 30% margin, 10% off: the classic 50% more.
  close(A.discount({ price: 100, unit: 70, units: 200, discount: 10 }).extraPct, 50); assert.equal(A.discount({ price: 100, unit: 70, units: 200, discount: 10 }).unitsNeeded, 300);
});
test('discount: the extra sales really do earn the same profit', () => {
  for (let d = 0; d < 42; d += 3) { const r = A.discount({ price: 49, unit: 28, units: 600, discount: d }); close(600 * (1 + r.extraPct / 100) * r.after, 600 * 21, 1e-6); }
});
test('discount: edges', () => {
  assert.equal(A.discount({ price: 49, unit: 28, units: 600, discount: 0 }).extraPct, 0); assert.equal(A.discount({ price: 49, unit: 28, units: 600, discount: 0 }).unitsNeeded, 600);
  for (const d of [30, 60]) { const r = A.discount({ price: 100, unit: 70, units: 600, discount: d }); assert.equal(r.possible, false); assert.equal(r.extraPct, undefined); }
  assert.equal(A.discount({ price: 20, unit: 28, units: 600, discount: 5 }).possible, false);
});

const D = { price: 49, unit: 28, base: 600, elasticity: 2 };
test('demand: elasticity 2 means 10% dearer sells 20% less', () => {
  close(A.demandUnits(D, 49), 600); close(A.demandUnits(D, 53.9), 480); close(A.demandUnits(D, 44.1), 720); assert.equal(A.demandUnits(D, 500), 0);
});
test('demand: the best price beats every price on a fine grid', () => {
  for (const d of [D, { ...D, elasticity: 0.6 }, { ...D, elasticity: 1 }, { ...D, elasticity: 4 }, { price: 5, unit: 1.2, base: 900, elasticity: 1.5 }]) {
    let top = -Infinity, at = 0; for (let p = 0; p <= A.chokePrice(d); p += 0.01) { const v = A.demandUnits(d, p) * (p - d.unit); if (v > top) { top = v; at = p; } }
    close(A.bestPrice(d), at, 0.011); assert.ok(A.demand(d, A.bestPrice(d)).profit >= top - 1e-9); close(A.demand(d, A.bestPrice(d)).profitGap, 0);
  }
  close(A.bestPrice(D), 50.75); // (73.5 + 28) / 2
});
test('demand: edges', () => {
  const dear = { price: 49, unit: 90, base: 600, elasticity: 2 }; // costs more than anyone will pay
  assert.equal(A.demand(dear, 49).profitGap, 100); assert.equal(A.demand(dear, 80).profitGap, 0);
  close(A.demand({ ...D, elasticity: 0 }, 60, 20, 90).bestAt, 90); // price never matters: charge the most allowed
  close(A.demand(D, 60, 20, 45).bestAt, 45);
});

test('one customer: by hand', () => {
  // 21 x 2 orders = 42 a year. Lose half a year: 2 years. 84 over a 30 cost = 2.8. 30 / 3.50 a month = 8.6 months.
  const r = A.unitEconomics({ cac: 30, price: 49, unit: 28, orders: 2, churn: 50 }); close(r.ltv, 84); close(r.ratio, 2.8); close(r.payback, 30 / 3.5);
});
test('one customer: churn changes lifetime value, never payback', () => {
  const a = A.unitEconomics({ cac: 30, price: 49, unit: 28, orders: 2, churn: 50 }), b = A.unitEconomics({ cac: 30, price: 49, unit: 28, orders: 2, churn: 25 });
  close(b.ltv, a.ltv * 2); assert.equal(a.payback, b.payback);
});
test('one customer: average years stayed matches adding up who is left each year', () => {
  for (const churn of [10, 40, 80]) { let left = 1, years = 0; for (let y = 0; y < 2000; y++) { years += left; left *= 1 - churn / 100; } close(years, A.unitEconomics({ cac: 1, price: 2, unit: 1, orders: 1, churn }).years, 1e-6); }
});
test('one customer: edges', () => {
  assert.equal(A.unitEconomics({ cac: 30, price: 20, unit: 28, orders: 2, churn: 50 }).payback, Infinity); assert.ok(A.unitEconomics({ cac: 30, price: 20, unit: 28, orders: 2, churn: 50 }).ltv < 0);
  assert.equal(A.unitEconomics({ cac: 0, price: 49, unit: 28, orders: 2, churn: 50 }).payback, 0); assert.equal(A.unitEconomics({ cac: 30, price: 49, unit: 28, orders: 0, churn: 0 }).ltv, 0);
});

const F = { visits: 10000, value: 21, steps: [{ t: 'a', rate: 40, ceiling: 55 }, { t: 'b', rate: 12, ceiling: 30 }, { t: 'c', rate: 50, ceiling: 85 }, { t: 'd', rate: 80, ceiling: 90 }] };
test('funnel: by hand', () => {
  // 10,000 x 40% x 12% x 50% x 80% = 192 orders
  const r = A.funnel(F, [0, 0, 0, 0]); close(r.orders, 192); close(r.money, 4032);
  close(A.stepRate({ rate: 12, ceiling: 30 }, 1), 18); close(A.stepRate({ rate: 12, ceiling: 30 }, 2), 22); assert.ok(A.stepRate({ rate: 12, ceiling: 30 }, 50) <= 30);
  close(A.stepRate({ rate: 12, ceiling: 5 }, 3), 12); // a ceiling below today never makes things worse
});
test('funnel: the best plan really is best, by trying every one', () => {
  const P = 6; let top = 0;
  for (let a = 0; a <= P; a++) for (let b = 0; b <= P - a; b++) for (let c = 0; c <= P - a - b; c++) top = Math.max(top, A.funnel(F, [a, b, c, P - a - b - c]).money);
  const best = A.bestFunnel(F, P); close(best.money, top); assert.equal(best.spend.reduce((a, b) => a + b), P);
});
test('funnel: edges', () => {
  assert.equal(A.funnel({ visits: 100, value: 5, steps: [] }, []).orders, 100); assert.equal(A.funnel({ ...F, visits: 0 }, [1, 1, 1, 1]).money, 0);
  const z = A.bestFunnel({ visits: 100, value: 5, steps: [{ rate: 0, ceiling: 10 }, { rate: 50, ceiling: 60 }] }, 3); assert.ok(z.money > 0);
});

test('credit: by hand', () => {
  // 300 claimed, 70% would have bought anyway: 90 extra. 300 x 21 / 2,000 = 3.15 claimed. 90 x 21 / 2,000 = 0.945 true.
  const r = A.credit({ attributed: 300, baseline: 70, spend: 2000, value: 21 }); close(r.extra, 90); close(r.claimedReturn, 3.15); close(r.trueReturn, 0.945);
  const b = A.breakEvenBaseline({ attributed: 300, spend: 2000, value: 21 }); close(A.credit({ attributed: 300, baseline: b, spend: 2000, value: 21 }).trueReturn, 1);
  assert.equal(A.credit({ attributed: 300, baseline: 70, spend: 0, value: 21 }).trueReturn, undefined); assert.equal(A.breakEvenBaseline({ attributed: 10, spend: 2000, value: 21 }), undefined);
});

test('cohort: by hand', () => {
  // 1,000, lose 40% then 10% a month: 1,000, 600, 540. After month three, 486 are left.
  const r = A.cohort({ start: 1000, churn1: 40, churn2: 10, months: 3, value: 5 });
  assert.deepEqual(r.active.map(Math.round), [1000, 600, 540]); close(r.left, 486); close(r.activeMonths, 2.14); close(r.money, 10700);
});
test('cohort: edges', () => {
  assert.equal(A.cohort({ start: 100, churn1: 0, churn2: 0, months: 12, value: 1 }).left, 100); assert.equal(A.cohort({ start: 100, churn1: 100, churn2: 10, months: 12, value: 1 }).activeMonths, 1);
  assert.equal(A.cohort({ start: 0, churn1: 10, churn2: 10, months: 12, value: 1 }).activeMonths, 0);
});

test('fermi: steps multiply, and off counts the same both ways', () => {
  const s = [{ answer: 100 }, { answer: 0.2 }, { answer: 3 }]; const r = A.fermi(s, [200, 0.2, 3]); close(r.total, 120); close(r.answer, 60); close(r.off, 2); assert.equal(r.big, true);
  close(A.fermi(s, [50, 0.2, 3]).off, 2); close(A.fermi(s, [100, 0.2, 3]).off, 1); assert.equal(A.timesOff(0, 5), Infinity); assert.equal(A.timesOff(0, 0), 1);
  close(A.fermi(s, [200, 0.1, 3]).off, 1); // two mistakes can cancel out
});
test('forecast: a range catches the answer, ends included, either way round', () => { assert.ok(A.inRange(10, 20, 10)); assert.ok(A.inRange(20, 10, 15)); assert.ok(!A.inRange(10, 20, 21)); });

const W = { pushes: [{ v: 3, max: 6 }, { v: 2, max: 5 }], barriers: [{ v: 5, min: 1 }, { v: 4, min: 2 }] };
test('forces: by hand, and lowering barriers first is best by trying every plan', () => {
  assert.equal(A.forces(W, [0, 0], [0, 0]).net, -4); assert.equal(A.forces(W, [2, 0], [0, 0]).net, -3); assert.equal(A.forces(W, [0, 0], [2, 0]).net, -2);
  for (const P of [0, 3, 6, 8, 12]) { let top = -Infinity; for (let a = 0; a <= 3; a++) for (let b = 0; b <= 3; b++) for (let c = 0; c <= 4; c++) for (let d = 0; d <= 2; d++) if (a + b + c + d <= P) top = Math.max(top, A.forces(W, [a, b], [c, d]).net); assert.equal(A.bestForces(W, P), top); }
});
