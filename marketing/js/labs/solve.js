// Only for our own checks. index.js loads this when the address has ?test, so learners never download it.
// window.__solveLab() wins the lab on screen through its real controls. window.__labPlan() says how, without doing it.
import * as A from './models.js';
import * as B from './models-market.js';
import { nice } from './kit.js';
const { read, list } = A, round2 = v => Math.round(v * 100) / 100;

export const CMP = { '>=': (m, g) => m >= g.value, '<=': (m, g) => m <= g.value, between: (m, g) => m >= g.value && m <= g.value2 };
const meets = (m, g) => { const v = m && m[g.metric]; return Number.isFinite(v) && CMP[g.op](round2(v), g); };

// ---------- labs made of sliders: what each setting would report, in the order the sliders appear ----------
const SLIDERS = {
  breakeven: p => ([price, units, fixed]) => { const r = A.breakeven({ price, unit: read(p.unit, 28), fixed, units }); return { profit: r.profit, units, breakevenUnits: r.breakevenUnits, price }; },
  discount: p => ([d]) => { const r = A.discount({ price: p.price, unit: p.unit, units: p.units, discount: d }); return { discount: d, extraPct: r.extraPct, unitsNeeded: r.unitsNeeded }; },
  demand: (p, s) => ([x]) => { const r = A.demand(p, x, s[0].min, s[0].max); return { price: x, units: Math.round(r.units), revenue: r.revenue, profit: r.profit, profitGap: r.profitGap }; },
  credit: p => ([baseline]) => A.credit({ ...p, baseline }),
  cohort: p => ([churn1, churn2]) => { const r = A.cohort({ ...p, churn1, churn2 }); return { left: Math.round(r.left), activeMonths: r.activeMonths, money: r.money }; },
  loyalty: p => ([pen, extra]) => { const r = B.loyalty({ category: p.category, buyers: p.buyers }, pen, extra); return { ...r, sales: Math.round(r.sales) }; },
  reach: p => ([budget, times]) => B.reach({ budget, cpm: p.cpm, people: p.people }, times),
  split: p => { const seen = []; return ([s]) => (seen[s] ||= B.split(read(p.budget, 10000), s)); },
  auction: p => ([bid, q]) => { const r = B.auction({ value: p.value, rivals: list(p.rivals), clicks: p.clicks }, bid, q); return { position: r.position, cpc: r.cpc, profit: r.profit }; },
};
const readSliders = el => [...el.querySelectorAll('input[type=range]')].map(i => { const min = +i.min, max = +i.max, step = +i.step || 1; return { min, max, step, now: +i.value, all: Array.from({ length: Math.floor((max - min) / step + 1e-9) + 1 }, (_, k) => +(min + k * step).toFixed(6)) }; });
// Fewest sliders moved first. Then the setting furthest from failing, so a person would land on it too.
function solveSliders(el, id, params, goal) {
  const s = readSliders(el), start = s.map(x => x.now), at = SLIDERS[id](params, s), wins = v => meets(at(v), goal);
  const routes = s.map((x, i) => { const ok = x.all.map(v => v !== x.now && wins(start.map((o, k) => (k === i ? v : o)))), runs = []; ok.forEach((y, k) => { if (!y) return; const r = runs.at(-1); if (r && r.b === k - 1) r.b = k; else runs.push({ a: k, b: k }); }); return { slider: i, name: nameOf(el, i), from: x.now, wins: runs.map(r => [x.all[r.a], x.all[r.b]]), share: ok.filter(Boolean).length / x.all.length, atEnd: ok[0] || ok.at(-1), runs }; });
  const one = routes.filter(r => r.runs.length).sort((a, b) => b.share - a.share)[0], told = routes.map(({ runs, ...r }) => r);
  if (one) { const r = [...one.runs].sort((a, b) => (b.b - b.a) - (a.b - a.a))[0], to = s[one.slider].all[Math.floor((r.a + r.b) / 2)], v = start.map((o, k) => (k === one.slider ? to : o)); return { steps: [slide(one.slider, to)], expect: at(v), routes: told }; }
  let best = null, n = 0, of = 0;
  for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) {
    const grid = s[i].all.map(a => s[j].all.map(b => wins(start.map((o, k) => (k === i ? a : k === j ? b : o)))));
    grid.forEach((row, a) => row.forEach((y, b) => { of++; if (!y) return; n++; let room = 0; while (room < 12 && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([p, q]) => grid[a + p * (room + 1)]?.[b + q * (room + 1)])) room++; if (!best || room > best.room) best = { room, i, j, a: s[i].all[a], b: s[j].all[b] }; }));
  }
  if (!best) return { steps: null, routes: told };
  return { steps: [slide(best.i, best.a), slide(best.j, best.b)], expect: at(start.map((o, k) => (k === best.i ? best.a : k === best.j ? best.b : o))), routes: told, share: n / of };
}
const nameOf = (el, i) => el.querySelectorAll('.range')[i]?.querySelector('label')?.textContent || `slider ${i + 1}`;

// ---------- the other labs ----------
const SOLVE = {
  unit(el, p, goal) {
    const inc = v => Math.max(0.01, nice(v / 14)), s = { cac: read(p.cac, 30, 0), price: read(p.price, 49, 0), unit: read(p.unit, 28, 0), orders: read(p.orders, 1.5, 0, 365), churn: read(p.churn, 50, 5, 100) };
    const K = [['cac', inc(s.cac || 20), 0, 1e6], ['price', inc(s.price || 20), 0, 1e6], ['unit', inc(s.unit || 20), 0, 1e6], ['orders', s.orders >= 10 ? 1 : 0.25, 0, 365], ['churn', 5, 5, 100]];
    const move = ([k, step, lo, hi], d) => { let v = s[k]; for (let i = 0; i < Math.abs(d); i++) { const n = Math.min(hi, Math.max(lo, Math.round((v + Math.sign(d) * step) / step * 1e6) / 1e6 * step)); if (n === v) return null; v = n; } return v; };
    // Paying less for each customer is the easy way out, and lessons tend to forbid it, so it is tried last.
    for (const from of [1, 0]) for (let total = 1; total <= 24; total++) for (let i = from; i < 5; i++) for (let j = i; j < 5; j++) for (let n = total; n >= (i === j ? total : 1); n--) for (const a of [1, -1]) for (const b of i === j ? [1] : [1, -1]) {
      const x = { ...s }, m = total - n, v = move(K[i], n * a); if (v === null) continue; x[K[i][0]] = v; if (m) { const w = move(K[j], m * b); if (w === null) continue; x[K[j][0]] = w; }
      const r = A.unitEconomics(x); if (meets(r, goal)) return { steps: [press('.lab-step button', i * 2 + (a > 0 ? 1 : 0), n), ...(m ? [press('.lab-step button', j * 2 + (b > 0 ? 1 : 0), m)] : [])], expect: r };
    }
  },
  funnel(el, p, goal) {
    const F = { visits: read(p.visits, 10000), value: read(p.value, 21), steps: list(p.steps).slice(0, 6) }, max = Math.round(read(p.points, 6, 0, 40));
    for (let t = 1; t <= max; t++) { const r = A.bestFunnel(F, t), m = { orders: Math.round(r.orders), money: r.money, pointsLeft: max - t }; if (meets(m, goal)) return { steps: r.spend.map((n, i) => n && press('.lab-step-row button', i, n)).filter(Boolean), expect: m, share: oddsFunnel(F, max, goal) }; }
  },
  allocate(el, p, goal) {
    const budget = read(p.budget, 12000), ch = list(p.channels).slice(0, 5).map(c => ({ max: read(c.max, 300, 0), half: read(c.half, budget / 4, 0) })), best = B.bestAllocation(ch, budget, 20).sales, m = r => ({ sales: r.sales, gap: Math.max(0, (best - r.sales) / best * 100), left: budget * (1 - r.blocks.reduce((a, b) => a + b, 0) / 20) });
    for (let t = 1; t <= 20; t++) { const r = B.bestAllocation(ch, budget * t / 20, t); if (meets(m(r), goal)) return { steps: r.blocks.map((n, i) => n && press('.lab-chan .lab-pair button:last-child', i, n)).filter(Boolean), expect: m(r), share: oddsSpread(ch.length, 20, n => m({ blocks: n, sales: B.allocSales(ch, n.map(x => x * budget / 20)) }), goal) }; }
  },
  forces(el, p, goal) {
    const side = v => list(v).slice(0, 5).map(x => ({ v: read(x.v, 3, 0, 20), max: read(x.max, read(x.v, 3, 0, 20) + 3, 0, 20), min: read(x.min, 0, 0, 20) })), W = { pushes: side(p.for), barriers: side(p.against) }, max = Math.round(read(p.points, 6, 0, 30)), a = W.pushes.map(() => 0), b = W.barriers.map(() => 0);
    for (let t = 1; t <= max; t++) { const i = W.barriers.findIndex((x, k) => x.v - b[k] > x.min), j = W.pushes.findIndex((x, k) => x.v + a[k] < x.max); if (i >= 0) b[i]++; else if (j >= 0) a[j]++; else break;
      const m = { net: A.forces(W, a, b).net, pointsLeft: max - t }; if (meets(m, goal)) return { steps: [...b.map((n, k) => n && press('.lab-force', W.pushes.length + k, n)), ...a.map((n, k) => n && press('.lab-force', k, n))].filter(Boolean), expect: m }; }
  },
  memory(el, p, goal) {
    const budget = read(p.budget, 4000, 1), W = Math.round(read(p.weeks, 26, 4, 52)), keep = read(p.decay, 80, 0, 99), line = read(p.threshold, 12, 0, 100), PT = 2.5;
    const stat = s => { const r = B.memoryStats(s.map(x => x * PT), keep, line); return { average: r.average, lowest: r.lowest, weeksAbove: r.weeksAbove, spent: s.reduce((a, b) => a + b, 0) * budget / 40 }; };
    const paint = parts => { const s = Array(W).fill(0); let left = 40; for (const [b, i, j] of parts) for (let k = i; k <= j; k++) { const n = Math.min(b, s[k] + left); left += s[k] - n; s[k] = n; } return s; };
    const go = parts => { const steps = []; let brush = 1; for (const [b, i, j] of parts) { if (b !== brush) steps.push(pick('.lab-choice input', [0, 1, 2, 5].indexOf(b))); brush = b; steps.push({ kind: 'swipe', from: i, to: j, weeks: W }); } return { steps, expect: stat(paint(parts)), spend: paint(parts).join(' ') }; };
    const BR = [1, 2, 5]; for (const b of BR) for (let j = W - 1; j >= 0; j--) if (meets(stat(paint([[b, 0, j]])), goal)) return go([[b, 0, j]]);
    let best = null; for (const b of BR) for (let a = 0; a < Math.min(W - 1, 12); a++) for (const c of BR) if (c !== b) for (let j = a + 1; j < W; j++) { const s = paint([[b, 0, a], [c, a + 1, j]]), m = stat(s); if (meets(m, goal) && (!best || m.spent < best.m.spent)) best = { m, parts: [[b, 0, a], [c, a + 1, j]] }; }
    if (best) return go(best.parts);
    // Nothing that simple works. Give each week just enough to stay over the line.
    const parts = []; let m = 0, left = 40; for (let k = 0; k < W; k++) { let n = Math.min(left, Math.max(0, Math.ceil((line - m * keep / 100) / PT - 1e-9))); if (n) parts.push([n, k]); left -= n; m = m * keep / 100 + n * PT; }
    const s = Array(W).fill(0); parts.forEach(([n, k]) => { s[k] = n; }); if (meets(stat(s), goal)) return { steps: [{ kind: 'weeks', spend: s }], expect: stat(s), spend: s.join(' ') };
  },
  fermi(el, p, goal) {
    const steps = list(p.steps).slice(0, 7), ladder = fermiLadder(steps), at = ladder.map((v, i) => { let b = 0; v.forEach((x, k) => { if (A.timesOff(x, steps[i].answer) < A.timesOff(v[b], steps[i].answer)) b = k; }); return b; }), r = A.fermi(steps, ladder.map((v, i) => v[at[i]])), lazy = A.fermi(steps, ladder.map(v => v[50]));
    if (meets(r, goal)) return { steps: at.flatMap(k => [slide(0, k), press('.lab-ask .btn.main', 0, 1)]), expect: { total: r.total, off: r.off }, lazy: { total: lazy.total, off: lazy.off, wins: meets(lazy, goal) } };
  },
  forecast(el, p) {
    const items = list(p.items).slice(0, 12), say = v => String(+v.toPrecision(8)), out = [];
    items.forEach(x => { const a = +x.answer, d = Math.max(Math.abs(a) * 0.1, 1); out.push({ kind: 'type', q: '.lab-in', i: 0, text: say(a - d) }, { kind: 'type', q: '.lab-in', i: 1, text: say(a + d) }, press('.lab-form .btn.main', 0, 1), press('.lab-ctl > .btn.main', 0, 1)); });
    return { steps: out, expect: { asked: items.length, hits: items.length } };
  },
  map(el, p, goal) {
    const w = { brands: list(p.brands).slice(0, 8), people: list(p.people).slice(0, 8) }, peak = B.mapPeak(w.people); let best = null, n = 0, of = 0;
    for (let x = 0; x <= 100; x += 2) for (let y = 0; y <= 100; y += 2) { of++; const m = B.mapScore(w, x, y, peak); if (!meets(m, goal)) continue; n++; const r = [[6, 0], [-6, 0], [0, 6], [0, -6]].filter(([a, b]) => meets(B.mapScore(w, x + a, y + b, peak), goal)).length + m.score / 1000; if (!best || r > best.r) best = { r, x, y, m }; }
    return best && { steps: [{ kind: 'tap', x: best.x, y: best.y }], expect: best.m, loose: 3, share: n / of };
  },
  sample(el, p, goal) {
    const s = readSliders(el)[0], bias = read(p.bias, 0), steps = [], sure = goal.metric === 'lastError' && goal.op === '<=';
    if (sure && bias) steps.push(pick('.lab-choice input', 1)); if ((sure || goal.metric === 'margin') && s.now !== s.max) steps.push(slide(0, s.max)); if (goal.metric === 'n') { const r = solveN(p, s, goal); if (r !== undefined) steps.push(slide(0, r)); }
    if (goal.metric !== 'margin' && goal.metric !== 'n') steps.push({ ...press('.lab-row .btn', goal.metric === 'surveys' ? 1 : 0, 1), until: 60 }); return { steps, expect: null };
  },
  abtest(el, p, goal) {
    const s = { base: read(p.base, 4), lift: read(p.lift, 0), perDay: Math.round(read(p.perDay, 400)), days: Math.round(read(p.days, 14)) }, rnd = B.seeded(5), opts = [];
    for (let d = s.days, k = 0; d <= 84 && k < 12; d = Math.min(84, (Math.round((d + 7) / 7 * 1e6) / 1e6) * 7), k++) { for (const peek of [false, true]) { let won = 0, wrong = 0; for (let i = 0; i < 1000; i++) { const r = B.abTest({ ...s, days: d, peek }, rnd); won += !!r.winner; wrong += r.wrong; } opts.push({ k, peek, m: { runs: 200, falseWins: wrong / 5, winRate: won / 10 } }); } if (d === 84) break; }
    // Each press adds 200 more tests to the tally, so the rate settles on the true one: choose a setting at least 4 points clear of the line.
    const v = o => o.m[goal.metric], room = o => (goal.op === '>=' ? v(o) - goal.value : goal.op === '<=' ? goal.value - v(o) : Math.min(v(o) - goal.value, goal.value2 - v(o))), cost = o => (room(o) < 4 ? 100 - room(o) : o.k + (o.peek ? 1 : 0));
    const ok = opts.filter(o => meets(o.m, goal)).sort((a, b) => cost(a) - cost(b) || room(b) - room(a))[0];
    return ok && { steps: [...(ok.peek ? [pick('.lab-tally input', 1)] : []), ...(ok.k ? [press('.lab-step button', 1, ok.k)] : []), { ...press('.lab-row .btn', 1, 1), until: 12 }], expect: null, table: opts.map(o => `${s.days + o.k * 7}d ${o.peek ? 'peek' : 'wait'} ${o.m.winRate}%`) };
  },
};
const solveN = (p, s, goal) => s.all.find(i => meets({ n: sizesOf(p)[i] }, goal));
const sizesOf = p => [...new Set([10, 20, 50, 100, 200, 300, 400, 600, 800, 1000, 1500, 2000, 3000, 5000, Math.round(read(p.n, 50, 1, 100000))])].sort((a, b) => a - b);
// The 101 stops on each guess's slider, worked out the way the lab does it.
export function fermiLadder(steps) {
  return steps.map(x => { const low = Math.min(+x.low, +x.high), high = Math.max(+x.low, +x.high), wide = low > 0 && high / low >= 30, tidy = v => { const p = 10 ** (Math.floor(Math.log10(Math.max(v, 1e-9))) - 1); return v >= high ? high : v <= low ? low : Math.round(v / p) * p; }; return Array.from({ length: 101 }, (_, i) => tidy(wide ? low * (high / low) ** (i / 100) : low + (high - low) * i / 100)); });
}
// How many of all the ways to spend everything would win.
function oddsSpread(parts, total, at, goal) { let n = 0, of = 0; const go = (i, left, got) => { if (i === parts - 1) { of++; n += meets(at([...got, left]), goal); return; } for (let k = 0; k <= left; k++) go(i + 1, left - k, [...got, k]); }; go(0, total, []); return n / of; }
const oddsFunnel = (F, max, goal) => (F.steps.length <= 5 && max <= 12 ? oddsSpread(F.steps.length, max, s => { const r = A.funnel(F, s); return { orders: Math.round(r.orders), money: r.money, pointsLeft: 0 }; }, goal) : undefined);

// ---------- steps, and doing them ----------
const slide = (i, to) => ({ kind: 'slide', q: 'input[type=range]', i, to }), press = (q, i, times) => ({ kind: 'press', q, i, times }), pick = (q, i) => ({ kind: 'pick', q, i });
const count = steps => steps.reduce((a, s) => a + (s.kind === 'press' ? s.times : s.kind === 'weeks' ? s.spend.reduce((x, y) => x + y, 0) : 1), 0);
const nap = ms => new Promise(r => setTimeout(r, ms)), key = (el, k) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
const DO = {
  slide(el, s) { el.value = String(s.to); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); },
  async press(el, s, lab, won) { for (let i = 0; i < (s.until || s.times); i++) { (i ? lab.querySelectorAll(s.q)[s.i] : el).click(); await nap(s.until ? 60 : 15); if (s.until && won()) break; } },
  pick(el) { el.click(); },
  type(el, s) { el.focus(); el.value = s.text; el.dispatchEvent(new Event('input', { bubbles: true })); },
  tap(el, s, lab) { const { x, y } = spotOn(lab, s); lab.querySelector('.lab-map').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1, clientX: x, clientY: y })); },
  swipe(_, s, lab) { const g = lab.querySelector('.lab-drag'); for (let k = 0; k < s.weeks; k++) key(g, 'ArrowLeft'); for (let k = 0; k <= s.to; k++) { if (k) key(g, 'ArrowRight'); if (k >= s.from) key(g, 'Enter'); } },
  weeks(_, s, lab) { const g = lab.querySelector('.lab-drag'); s.spend.forEach((n, k) => { if (k) key(g, 'ArrowRight'); for (let i = 0; i < n; i++) key(g, 'ArrowUp'); }); },
};
// Where a point of the map, 0 to 100 each way, sits on the screen.
export function spotOn(lab, { x, y }) { const g = lab.querySelector('.lab-map'), r = g.getBoundingClientRect(), [, , w, H] = g.getAttribute('viewBox').split(' ').map(Number); return { x: r.left + (2 + x / 100 * (w - 4)) * r.width / w, y: r.top + (22 + (1 - y / 100) * (H - 44)) * r.height / H }; }

// The goal belongs to the lesson slide, not the lab, so it is looked up in the lesson that is open.
async function goalOf(now) {
  if (now.goal) return now.goal; const n = /lesson\/(\d+)/.exec(location.hash)?.[1]; if (!n) return null;
  const L = await (await fetch(new URL(`../../lessons/${n.padStart(2, '0')}.json`, import.meta.url))).json(), same = JSON.stringify(now.params);
  return (now.goal = L.slides.find(s => s.type === 'lab' && s.lab === now.id && JSON.stringify(s.params) === same)?.goal || null);
}
async function ready() { for (let i = 0; i < 100; i++) { const now = window.__lab; if (now?.root.isConnected && now.root.querySelector('.lab')) { now.id = now.root.querySelector('.lab').dataset.lab; return now; } await nap(50); } throw new Error('No lab on screen'); }
export async function plan(given) {
  const now = await ready(), goal = given || await goalOf(now), el = now.root.querySelector('.lab'); if (!goal) throw new Error('No goal found for this lab');
  const r = (SLIDERS[now.id] ? solveSliders(el, now.id, now.params, goal) : SOLVE[now.id](el, now.params, goal)) || { steps: null };
  return { lab: now.id, goal, ...r, actions: r.steps ? count(r.steps) : null };
}
// Plays the winning actions. Resolves to { ok, actions, metrics }. ok is judged by what the lab itself reported.
export async function solve(given) {
  const p = await plan(given), now = window.__lab, el = now.root.querySelector('.lab'), won = () => meets(now.metrics, p.goal); if (!p.steps) return { ok: false, lab: p.lab, actions: 0, why: 'No winning setting exists', metrics: now.metrics };
  for (const s of p.steps) { await DO[s.kind](s.q ? el.querySelectorAll(s.q)[s.i] : null, s, el, won); await nap(20); }
  for (let i = 0; i < 60 && !won(); i++) await nap(50); return { ok: won(), lab: p.lab, actions: p.actions, metrics: now.metrics };
}
window.__labPlan = plan; window.__solveLab = solve; window.__labSpot = s => spotOn(window.__lab.root, s);
