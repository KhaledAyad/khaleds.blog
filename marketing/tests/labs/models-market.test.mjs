import test from 'node:test'; import assert from 'node:assert/strict';
import * as M from '../../js/labs/models-market.js';
const close = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} is not within ${e} of ${b}`);
const mean = a => a.reduce((x, y) => x + y, 0) / a.length, sd = a => Math.sqrt(mean(a.map(x => (x - mean(a)) ** 2)));

test('random source is steady and even', () => {
  const a = M.seeded(5), b = M.seeded(5), xs = Array.from({ length: 20000 }, a); assert.deepEqual(xs.slice(0, 5), Array.from({ length: 5 }, b)); close(mean(xs), 0.5, 0.01); assert.ok(Math.min(...xs) >= 0 && Math.max(...xs) < 1);
});
test('binomial has the right middle and spread, and sane ends', () => {
  const r = M.seeded(9); for (const [n, p] of [[500, 0.04], [100, 0.5], [80, 0.9], [20, 0.01]]) { const xs = Array.from({ length: 20000 }, () => M.binomial(n, p, r)); close(mean(xs), n * p, 4 * Math.sqrt(n * p * (1 - p) / 20000)); close(sd(xs), Math.sqrt(n * p * (1 - p)), 0.04 * Math.sqrt(n * p * (1 - p)) + 0.01); assert.ok(Math.max(...xs) <= n); }
  assert.equal(M.binomial(10, 0, r), 0); assert.equal(M.binomial(10, 1, r), 10); assert.equal(M.binomial(0, 0.5, r), 0); assert.equal(M.binomial(10, NaN, r), 0);
});

const wins = (o, runs, seed) => { const r = M.seeded(seed); let w = 0, wrong = 0; for (let i = 0; i < runs; i++) { const t = M.abTest(o, r); if (t.winner) w++; if (t.wrong) wrong++; } return [w / runs, wrong / runs]; };
const T = { base: 4, lift: 0, perDay: 400, days: 14, peek: false };
test('z score by hand', () => { // 40 of 1,000 against 60 of 1,000: pooled 5%, se 0.009747, z 2.052
  close(M.zScore(40, 1000, 60, 1000), 2.0520, 1e-3); assert.equal(M.zScore(0, 100, 0, 100), 0); assert.equal(M.zScore(1, 0, 1, 0), 0);
});
test('no real difference, no peeking: about 5% of tests still name a winner', () => { const [w, wrong] = wins(T, 8000, 1); close(w, 0.05, 0.01); assert.equal(w, wrong); });
test('no real difference, peeking every day: far more than 5%', () => {
  const [p14] = wins({ ...T, peek: true }, 4000, 2), [p28] = wins({ ...T, days: 28, peek: true }, 4000, 3); assert.ok(p14 > 0.18 && p14 < 0.27, String(p14)); assert.ok(p28 > p14, `${p28} should beat ${p14}`);
});
test('a real difference: power matches the textbook sum', () => {
  // 4% against 4.8%, 5,600 each: difference 0.008, se 0.003898, so z is centred on 2.052 and wins about 53.7% of the time
  const [w, wrong] = wins({ ...T, lift: 20 }, 6000, 4); close(w, 0.537, 0.025); assert.ok(wrong < 0.002); assert.ok(wins({ ...T, lift: 20, days: 42 }, 2000, 5)[0] > 0.9);
});

test('margin of error by hand: 50% of 1,000 is about 3.1 points', () => {
  close(M.marginOfError(50, 1000), 3.099, 1e-3); close(M.marginOfError(50, 250), 2 * M.marginOfError(50, 1000)); assert.equal(M.marginOfError(0, 100), 0); assert.equal(M.marginOfError(50, 0), 100);
});
test('95% of random surveys land inside the margin, and a biased one does not improve with size', () => {
  const r = M.seeded(6), m = M.marginOfError(62, 400); let inside = 0; for (let i = 0; i < 8000; i++) if (Math.abs(M.survey({ truth: 62, n: 400, bias: 0 }, r) - 62) <= m) inside++; close(inside / 8000, 0.95, 0.012);
  const far = n => mean(Array.from({ length: 2000 }, () => M.survey({ truth: 62, n, bias: 12 }, r))) - 62; close(far(50), 12, 0.6); close(far(2000), 12, 0.2);
  assert.equal(M.survey({ truth: 95, n: 50, bias: 20 }, r), 100); assert.equal(M.survey({ truth: 5, n: 50, bias: -20 }, r), 0);
});

test('double jeopardy: purchases x (1 - penetration) is the same for every brand', () => {
  const c = 4, w0 = M.baseRate(c); close(w0, 1.6); for (const pen of [1, 5, 20, 40, 59]) close(M.normalFrequency(c, pen) * (1 - pen / 100), w0);
  assert.ok(M.normalFrequency(c, 40) > M.normalFrequency(c, 5)); assert.equal(M.normalFrequency(1, 50), 1);
});
test('a brand rebuilt from its share has that share', () => {
  for (const c of [1, 1.5, 4, 9]) for (const s of [0, 2, 12, 30]) { const b = M.brandFromShare(c, s); close(b.pen / 100 * b.freq, s / 100 * c, 1e-9); }
});
test('loyalty: sales = people x share who buy x times each', () => { const r = M.loyalty({ category: 4, buyers: 1000 }, 20, 10); close(r.frequency, 2.2); close(r.sales, 440); });

test('memory by hand: 10, then nothing, keeping 80%', () => {
  M.memory([10, 0, 0], 80).forEach((v, i) => close(v, [10, 8, 6.4][i])); const s = M.memoryStats([10, 0, 0], 80, 8); close(s.average, 24.4 / 3); close(s.lowest, 6.4); assert.equal(s.weeksAbove, 2);
  const steady = M.memory(Array(200).fill(5), 80); close(steady.at(-1), 25, 1e-6); // 5 / (1 - 0.8)
  assert.deepEqual(M.memoryStats([], 80, 8), { line: [], average: 0, lowest: 0, weeksAbove: 0 });
});

test('reach: people x times = ads bought, and money left over stays unspent', () => {
  // 1,200 at 8 a thousand = 150,000 ads. Three each = 50,000 of 80,000 people = 62.5%.
  const r = M.reach({ budget: 1200, cpm: 8, people: 80000 }, 3); close(r.ads, 150000); close(r.reachPct, 62.5); close(r.cost, 1200);
  const all = M.reach({ budget: 1200, cpm: 8, people: 80000 }, 1); close(all.reachPct, 100); close(all.cost, 640); assert.equal(M.reach({ budget: 0, cpm: 8, people: 100 }, 2).frequency, 0);
});
test('reach: the spread of times seen averages what it says', () => { const r = M.seeded(2); for (const t of [1, 1.5, 3, 8]) { const s = M.seenCurve(t), xs = Array.from({ length: 30000 }, () => s(r())); close(mean(xs), t, 0.06 * t); assert.ok(Math.min(...xs) >= 1); } });

test('split: best over three years really is best, and year one tempts you the other way', () => {
  const b = M.bestSplit(10000); for (let s = 0; s <= 100; s++) assert.ok(M.splitLine(10000, s, 36)[36] <= b.profit + 1e-9); close(M.split(10000, b.share).gap, 0);
  const y1 = M.bestSplit(10000, 12); assert.ok(y1.share < 25 && b.share > 45 && b.share < 70, `${y1.share} ${b.share}`); assert.ok(M.split(10000, 0).profit1 > M.split(10000, b.share).profit1); assert.ok(M.split(10000, 0).profit3 < M.split(10000, b.share).profit3);
  close(M.split(20000, 40).profit3, 2 * M.split(10000, 40).profit3, 1e-6); assert.equal(M.split(0, 40).gap, 0);
});
test('split: first month by hand, all on sales ads', () => close(M.splitLine(12000, 0, 1)[1], 400)); // 1,000 spent brings 1,400

const C = [{ t: 'Search', max: 400, half: 3000 }, { t: 'Social', max: 700, half: 9000 }, { t: 'Leaflets', max: 150, half: 1500 }];
test('allocate: half the spend that gets half', () => { close(M.channelSales(C[0], 3000), 200); assert.equal(M.channelSales(C[0], 0), 0); assert.equal(M.channelSales({ max: 10, half: 0 }, 5), 10); });
test('allocate: best share-out is best by trying every one', () => {
  let top = 0; for (let a = 0; a <= 20; a++) for (let b = 0; b <= 20 - a; b++) top = Math.max(top, M.allocSales(C, [a, b, 20 - a - b].map(x => x * 600)));
  const b = M.bestAllocation(C, 12000, 20); close(b.sales, top); assert.equal(b.blocks.reduce((a, c) => a + c), 20); assert.equal(M.bestAllocation([], 100, 20).sales, 0);
});
test('allocate: at the best point the next pound earns the same everywhere', () => {
  const b = M.bestAllocation(C, 12000, 12000), next = C.map((c, i) => c.max * c.half / (b.spend[i] + c.half) ** 2); close(next[0], next[1], 1e-4); close(next[1], next[2], 1e-4);
});

const Q = { value: 4, clicks: 1000, rivals: [{ t: 'Leafhaul', bid: 3, quality: 4 }, { t: 'Bough', bid: 2, quality: 8 }, { t: 'Shed', bid: 1, quality: 5 }] };
test('auction by hand', () => {
  // Scores 12, 16, 5. Bid 2 at quality 7 = 14, so second. Pay 12 / 7 + 0.01 = 1.724. Clicks 58% of 1,000.
  const r = M.auction(Q, 2, 7); assert.equal(r.position, 2); close(r.cpc, 12 / 7 + 0.01); close(r.clicks, 580); close(r.profit, 580 * (4 - 12 / 7 - 0.01));
});
test('auction: never pay more than you bid, better quality never costs more for the same place', () => {
  for (let b = 0; b <= 8; b += 0.1) for (let q = 1; q <= 10; q++) { const r = M.auction(Q, b, q); if (r.clicks) assert.ok(r.cpc <= b + 1e-9); else assert.equal(r.cpc, undefined); }
  assert.ok(M.auction(Q, 2.2, 8).cpc < M.auction(Q, 3, 6).cpc); assert.equal(M.auction(Q, 0, 7).clicks, 0); assert.equal(M.auction(Q, 0.1, 7).position, 4); assert.equal(M.auction(Q, 0.1, 7).profit, 0); assert.equal(M.auction(Q, 2, 8).position, 2); // a tie goes to the rival
  assert.equal(M.auction({ ...Q, rivals: [] }, 2, 7).cpc, M.FLOOR);
});
test('auction: first place is not always the most profit', () => { const top = M.auction(Q, 6, 4), mid = M.auction(Q, 1.5, 4); assert.equal(top.position, 1); assert.ok(mid.profit > top.profit); });

const P = { brands: [{ x: 20, y: 20 }, { x: 80, y: 85 }], people: [{ x: 25, y: 25, size: 50 }, { x: 70, y: 30, size: 30 }] };
test('map: on top of a rival is full crowding, far from everyone is empty', () => {
  assert.equal(Math.round(M.mapScore(P, 20, 20).crowding), 100); assert.ok(M.mapScore(P, 0, 100).demand < 2); const b = M.bestSpot(P); assert.ok(b.x > 50 && b.y < 50, 'the best spot is the smaller, less crowded group'); for (const k of ['demand', 'crowding', 'score']) assert.ok(b[k] >= 0 && b[k] <= 100);
  assert.deepEqual(M.mapScore({ brands: [], people: [] }, 50, 50), { demand: 0, crowding: 0, score: 0 });
});
