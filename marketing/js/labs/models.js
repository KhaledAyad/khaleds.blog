// The maths behind the labs, part one: money, customers and journeys.
// Pure functions only. Percentages go in and come out as 0 to 100. Tests: tests/labs/models.test.mjs

// Read a number from lesson params. Missing or odd values fall back to the default, then get clamped.
export function read(v, fallback, lo = -Infinity, hi = Infinity) {
  const x = v === null || v === undefined || v === '' || typeof v === 'boolean' || Array.isArray(v) ? NaN : Number(v);
  return Math.min(hi, Math.max(lo, Number.isFinite(x) ? x : fallback));
}
export const named = (v, fallback = '') => (typeof v === 'string' && v.trim() ? v.trim() : Number.isFinite(v) ? String(v) : fallback);
export const list = v => (Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : []);

// ---------- break-even ----------
// Profit = sales x (price less cost) less fixed costs.
export function breakeven({ price, unit, fixed, units }) {
  const margin = price - unit;
  const need = fixed <= 0 ? 0 : margin > 0 ? Math.ceil(fixed / margin - 1e-9) : Infinity;
  return { margin, profit: units * margin - fixed, breakevenUnits: need, units, price };
}

// ---------- discount ----------
// Extra sales needed = discount / (margin less discount), both in pounds a sale.
export function discount({ price, unit, units, discount }) {
  const margin = price - unit, cut = price * discount / 100, after = margin - cut;
  if (margin <= 0) return { discount, margin, cut, after, extraPct: undefined, unitsNeeded: undefined, possible: false };
  if (after <= 1e-9) return { discount, margin, cut, after, extraPct: undefined, unitsNeeded: undefined, possible: false };
  return { discount, margin, cut, after, possible: true, extraPct: cut / after * 100, unitsNeeded: Math.ceil(units * margin / after - 1e-9) };
}

// ---------- demand ----------
// A straight demand line through today's price and sales. Elasticity 2 at today's price means 10% dearer sells 20% less.
export function demandUnits({ price, base, elasticity }, p) {
  return Math.max(0, base * (1 - elasticity * (p / price - 1)));
}
// The price at which nobody buys.
export const chokePrice = ({ price, elasticity }) => (elasticity > 0 ? price * (1 + 1 / elasticity) : Infinity);
// Profit is a hill in price: the top sits halfway between the cost and the price at which nobody buys.
export function bestPrice(d, lo = 0, hi = Infinity) {
  const top = chokePrice(d), p = top <= d.unit ? top : (top + d.unit) / 2;
  return Math.min(hi, Math.max(lo, p));
}
export function demand(d, p, lo = 0, hi = Infinity) {
  const units = demandUnits(d, p), profit = units * (p - d.unit);
  const at = bestPrice(d, lo, hi), best = Math.max(0, demandUnits(d, at) * (at - d.unit));
  const gap = best > 0 ? Math.max(0, (best - profit) / best * 100) : profit < -1e-9 ? 100 : 0;
  return { price: p, units, revenue: units * p, profit, best, bestAt: at, profitGap: gap };
}

// ---------- one customer ----------
// Lifetime value = profit a year x average years they stay (1 / share lost a year).
export function unitEconomics({ cac, price, unit, orders, churn }) {
  const margin = price - unit, yearly = margin * orders, years = churn > 0 ? 100 / churn : Infinity;
  const ltv = yearly === 0 ? 0 : yearly * years;
  return { margin, yearly, years, ltv, ratio: cac > 0 ? ltv / cac : Infinity, payback: cac <= 0 ? 0 : yearly > 0 ? cac / (yearly / 12) : Infinity };
}

// ---------- funnel ----------
// Each improvement point closes a third of the gap between a step and its ceiling.
export const stepRate = ({ rate, ceiling }, points) => Math.max(rate, ceiling) - (Math.max(rate, ceiling) - rate) * (2 / 3) ** points;
export function funnel({ visits, steps, value }, spend) {
  let n = visits; const rows = steps.map((s, i) => { const rate = stepRate(s, spend[i] || 0), start = n; n = start * rate / 100; return { rate, start, end: n }; });
  return { rows, orders: n, money: n * value };
}
// The log of each step's rate has shrinking gains, so taking the best next point each time gives the best plan.
export function bestFunnel(f, points) {
  const spend = f.steps.map(() => 0);
  for (let k = 0; k < points; k++) {
    let pick = -1, gain = 1 + 1e-12;
    f.steps.forEach((s, i) => { const a = stepRate(s, spend[i]), g = a > 0 ? stepRate(s, spend[i] + 1) / a : stepRate(s, spend[i] + 1) > 0 ? Infinity : 1; if (g > gain) { gain = g; pick = i; } });
    if (pick < 0) break; spend[pick]++;
  }
  return { spend, ...funnel(f, spend) };
}

// ---------- credit ----------
// Extra sales = sales the ads claim x share who would not have bought anyway. Returns are pounds back for each £1 spent.
export function credit({ attributed, baseline, spend, value }) {
  const extra = attributed * (1 - baseline / 100);
  return { extra, claimedReturn: spend > 0 ? attributed * value / spend : undefined, trueReturn: spend > 0 ? extra * value / spend : undefined };
}
// The baseline at which the ads only just pay for themselves (undefined if they never did).
export const breakEvenBaseline = ({ attributed, spend, value }) => (attributed * value >= spend && attributed * value > 0 ? (1 - spend / (attributed * value)) * 100 : undefined);

// ---------- cohort ----------
// Everyone is here in month 1. churn1 go before month 2, then churn2 of whoever is left goes each month.
export function cohort({ start, churn1, churn2, months, value }) {
  const active = []; let n = start;
  for (let m = 1; m <= months; m++) { active.push(n); n *= 1 - (m === 1 ? churn1 : churn2) / 100; }
  const sum = active.reduce((a, b) => a + b, 0);
  return { active, left: n, activeMonths: start > 0 ? sum / start : 0, money: sum * value };
}

// ---------- market sizing by steps ----------
export function fermi(steps, guesses) {
  const total = guesses.reduce((a, b) => a * b, 1), answer = steps.reduce((a, s) => a * s.answer, 1);
  return { total, answer, off: timesOff(total, answer), big: total > answer };
}
// 1 is spot on. 3 means three times too big or three times too small.
export function timesOff(a, b) {
  if (a === b) return 1;
  if (!(a > 0) || !(b > 0)) return Infinity;
  return Math.max(a / b, b / a);
}
export const inRange = (low, high, answer) => Math.min(low, high) <= answer && answer <= Math.max(low, high);

// ---------- forces ----------
// A point of push adds one, but stirs up half a point of pushback. A point spent on a barrier takes one away.
export const PUSHBACK = 0.5;
export function forces({ pushes, barriers }, spendFor, spendAgainst) {
  const sum = a => a.reduce((x, y) => x + y, 0);
  const push = sum(pushes.map((f, i) => f.v + (spendFor[i] || 0))), added = sum(spendFor), pushback = added * PUSHBACK;
  const hold = sum(barriers.map((f, i) => f.v - (spendAgainst[i] || 0)));
  return { push, hold, pushback, net: push - hold - pushback, used: added + sum(spendAgainst) };
}
export function bestForces({ pushes, barriers }, points) {
  const room = barriers.reduce((a, f) => a + Math.max(0, f.v - f.min), 0), up = pushes.reduce((a, f) => a + Math.max(0, f.max - f.v), 0);
  const low = Math.min(points, room), high = Math.min(points - low, up), start = forces({ pushes, barriers }, [], []).net;
  return start + low + high * (1 - PUSHBACK);
}
