// The maths behind the labs, part two: media, memory, brands, auctions and chance.
// Pure functions only. Anything random takes a random source made by seeded(), so tests are steady.
export function seeded(seed = 1) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// How many of n people say yes, each with chance p. Exact: it jumps from one yes to the next.
export function binomial(n, p, rnd) {
  n = Math.floor(n); if (!(p > 0) || n <= 0) return 0; if (p >= 1) return n; if (p > 0.5) return n - binomial(n, 1 - p, rnd);
  const q = Math.log(1 - p); let i = 0, hits = 0;
  for (;;) { i += Math.floor(Math.log(1 - rnd()) / q) + 1; if (i > n) return hits; hits++; }
}

// ---------- A/B test ----------
export const SURE = 1.96; // the usual 95% line
export function zScore(a, na, b, nb) {
  if (!na || !nb) return 0; const p = (a + b) / (na + nb), se = Math.sqrt(p * (1 - p) * (1 / na + 1 / nb));
  return se > 0 ? (b / nb - a / na) / se : 0;
}
// One pretend test. perDay is people in each version each day. Peeking stops at the first day that looks like a win.
export function abTest({ base, lift, perDay, days, peek }, rnd) {
  const pa = base / 100, pb = Math.min(1, pa * (1 + lift / 100)), z = []; let a = 0, b = 0, day = 0, winner = null;
  for (let d = 1; d <= days; d++) {
    a += binomial(perDay, pa, rnd); b += binomial(perDay, pb, rnd); const s = zScore(a, d * perDay, b, d * perDay); z.push(s);
    if ((peek || d === days) && Math.abs(s) > SURE) { winner = s > 0 ? 'B' : 'A'; day = d; break; }
  }
  return { z, winner, day: day || days, wrong: winner !== null && (lift === 0 || (lift > 0 ? winner === 'A' : winner === 'B')) };
}

// ---------- surveys ----------
// 95% margin of error in points, for a random sample.
export const marginOfError = (truth, n) => (n > 0 ? 196 * Math.sqrt(truth / 100 * (1 - truth / 100) / n) : 100);
export const survey = ({ truth, n, bias }, rnd) => binomial(n, Math.min(1, Math.max(0, (truth + bias) / 100)), rnd) / n * 100;

// ---------- buyers and loyalty (double jeopardy) ----------
// Purchases a buyer = w0 / (1 - penetration): small brands have fewer buyers, who also buy a little less often.
export const baseRate = category => 1 + 0.2 * (Math.max(1, category) - 1);
export const normalFrequency = (category, pen) => Math.min(Math.max(1, category), baseRate(category) / (1 - Math.min(0.99, pen / 100)));
export function brandFromShare(category, share) {
  const c = Math.max(1, category), s = share / 100 * c, w0 = baseRate(c); let pen = s / (w0 + s) * 100;
  if (w0 / (1 - pen / 100) > c) pen = share;
  return { pen, freq: normalFrequency(c, pen) };
}
export function loyalty({ category, buyers }, pen, extra) {
  const frequency = normalFrequency(category, pen) * (1 + extra / 100);
  return { penetration: pen, frequency, sales: buyers * pen / 100 * frequency };
}

// ---------- memory ----------
// This week's memory = this week's spend + the part of last week's memory that is kept. 1 point = 1% of the budget.
export function memory(spend, keep) { const out = []; let m = 0; for (const s of spend) { m = m * keep / 100 + s; out.push(m); } return out; }
export function memoryStats(spend, keep, threshold) {
  const line = memory(spend, keep), n = line.length || 1;
  return { line, average: line.reduce((a, b) => a + b, 0) / n, lowest: line.length ? Math.min(...line) : 0, weeksAbove: line.filter(v => v >= threshold - 1e-9).length };
}

// ---------- reach ----------
// People reached x times each saw it = ads bought. Once everyone is reached, the rest of the budget stays in your pocket.
export function reach({ budget, cpm, people }, times) {
  const each = cpm / 1000, want = budget / each / times, got = Math.min(people, want);
  return { reachPct: got / people * 100, frequency: got > 0 ? times : 0, cost: got * times * each, ads: got * times };
}
// How often people saw it varies around the average: some once, a few many times (at least once, Poisson shaped).
export function seenCurve(times) {
  if (times <= 1.0001) return () => 1; let lo = 1e-6, hi = 60; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; m / (1 - Math.exp(-m)) < times ? lo = m : hi = m; }
  return u => { let k = 1, p = lo * Math.exp(-lo) / (1 - Math.exp(-lo)), c = p; while (u > c && k < 60) { k++; p *= lo / k; c += p; } return k; };
}

// ---------- sales now or brand ----------
// Sales ads work at once and stop at once. Brand ads build slowly, fade slowly and make the sales ads work harder. Invented numbers.
const SPLIT = { now: 1.4, slow: 2.1, help: 0.5, keep: 0.95, bendNow: 0.55, bendSlow: 0.9 };
export function splitLine(budget, share, months) {
  const b = share / 100, out = [0], s = SPLIT; let stock = 0, sum = 0;
  for (let m = 1; m <= months; m++) { stock = stock * s.keep + (1 - s.keep) * b ** s.bendSlow; sum += budget / 12 * (s.now * (1 - b) ** s.bendNow * (1 + s.help * stock) + s.slow * stock - 1); out.push(sum); }
  return out;
}
export function bestSplit(budget, months = 36) { let best = { share: 0, profit: -Infinity }; for (let s = 0; s <= 100; s++) { const profit = splitLine(budget, s, months)[months]; if (profit > best.profit) best = { share: s, profit }; } return best; }
export function split(budget, share) {
  const line = splitLine(budget, share, 36), best = bestSplit(budget).profit;
  return { brandShare: share, profit1: line[12], profit3: line[36], gap: best > 0 ? Math.max(0, (best - line[36]) / best * 100) : 0 };
}

// ---------- sharing a budget ----------
// Each channel's sales = its most possible x spend / (spend + the spend that gets half of it).
export const channelSales = ({ max, half }, spend) => (spend > 0 ? max * spend / (spend + half) : 0);
export const allocSales = (channels, spend) => channels.reduce((a, c, i) => a + channelSales(c, spend[i]), 0);
// Every next block earns less than the last, so always taking the best next block gives the best share-out.
export function bestAllocation(channels, budget, blocks) {
  const size = budget / blocks, n = channels.map(() => 0);
  for (let k = 0; k < blocks; k++) { let pick = 0, top = -1; channels.forEach((c, i) => { const g = channelSales(c, (n[i] + 1) * size) - channelSales(c, n[i] * size); if (g > top + 1e-12) { top = g; pick = i; } }); if (channels.length) n[pick]++; }
  const spend = n.map(x => x * size); return { blocks: n, spend, sales: allocSales(channels, spend) };
}

// ---------- ad auction ----------
// Score = bid x quality. Best score shows first, and only three places show. You pay just enough to beat the score below you.
export const FLOOR = 0.05, CLICK_FADE = 0.58, SLOTS = 3;
export function auction({ value, rivals, clicks }, bid, quality) {
  const all = rivals.map(r => ({ ...r, score: r.bid * r.quality })); if (bid > 0) all.push({ you: true, bid, quality, score: bid * quality });
  all.sort((a, b) => b.score - a.score || (a.you ? 1 : 0) - (b.you ? 1 : 0)); // a tie goes to the rival
  all.forEach((x, i) => { const next = all[i + 1]; x.place = i + 1; x.pays = Math.min(x.bid, Math.max(FLOOR, next ? next.score / x.quality + 0.01 : FLOOR)); x.clicks = i < SLOTS ? clicks * CLICK_FADE ** i : 0; });
  const me = all.find(x => x.you); if (!me || me.place > SLOTS) return { order: all, position: me ? me.place : all.length + 1, cpc: undefined, clicks: 0, profit: 0 };
  return { order: all, position: me.place, cpc: me.pays, clicks: me.clicks, profit: me.clicks * (value - me.pays) };
}

// ---------- positioning map ----------
// Demand: people near your pin, 100 at the busiest spot. Crowding: how close rivals sit, 100 on top of one. Score = demand x room left.
const near = (dx, dy, r) => Math.exp(-(dx * dx + dy * dy) / (2 * r * r));
const pull = (people, x, y) => people.reduce((a, p) => a + p.size * near(p.x - x, p.y - y, 18), 0);
export function mapPeak(people) { let top = 0; for (let x = 0; x <= 100; x += 2) for (let y = 0; y <= 100; y += 2) top = Math.max(top, pull(people, x, y)); return top; }
export function mapScore({ brands, people }, x, y, peak = mapPeak(people)) {
  const demand = peak > 0 ? Math.min(100, pull(people, x, y) / peak * 100) : 0;
  const crowding = (1 - brands.reduce((a, b) => a * (1 - near(b.x - x, b.y - y, 15)), 1)) * 100;
  return { demand, crowding, score: demand * (1 - crowding / 100) };
}
export function bestSpot(m) { const peak = mapPeak(m.people); let best = { score: -1 }; for (let x = 0; x <= 100; x += 2) for (let y = 0; y <= 100; y += 2) { const s = mapScore(m, x, y, peak); if (s.score > best.score) best = { x, y, ...s }; } return best; }
