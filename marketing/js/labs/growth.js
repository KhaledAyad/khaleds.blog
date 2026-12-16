// Three labs about growing: loyalty (buyers or devotion), memory (paint the spend), reach (who saw it, how often).
import { h, svg, slider, num, money, clamp } from '../dom.js';
import { frame, plot, text, trim, path, button, choice, nice, pct, pounds, some, widthOf } from './kit.js';
import { read, named, list } from './models.js';
import * as M from './models-market.js';

// A hundred people who buy in this category. Yours are coloured. Bigger dot, more purchases. Small brands pay twice: fewer buyers, who buy less.
export function loyalty(root, params = {}, api) {
  const category = read(params.category, 4, 1, 60), buyers = Math.round(read(params.buyers, 10000, 1, 1e9)); let brands = list(params.brands).slice(0, 7).map((b, i) => ({ t: named(b.t, `Brand ${i + 1}`), share: read(b.share, 10, 0, 70), you: b.you === true })); if (!brands.length) brands = [{ t: 'You', share: 5 }, { t: 'Rival', share: 25 }];
  const mine = brands.find(b => b.you) || brands[0], at0 = M.brandFromShare(category, mine.share), s = { pen: clamp(Math.round(at0.pen), 1, 70), extra: 0 }, C = { category, buyers }, start = M.loyalty(C, s.pen, 0);
  const rivals = brands.filter(b => b !== mine).map(b => ({ ...b, ...M.brandFromShare(category, b.share) })), maxPen = Math.min(70, Math.max(40, s.pen * 2.5)), rnd = M.seeded(11), order = Array.from({ length: 100 }, (_, i) => [rnd(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]), rank = []; order.forEach((i, k) => { rank[i] = k; });
  const f = frame(root, api, { id: 'loyalty', name: 'Buyers and loyalty model', formula: '**Sales** = buyers x times each. Loyalty far above normal is rare.' });
  const draw = (w, H) => {
    const r = M.loyalty(C, s.pen, s.extra), cols = 20, cell = Math.min(w / cols, 20), gx = (w - cell * cols) / 2, out = [], top = Math.max(M.normalFrequency(category, maxPen), ...rivals.map(b => b.freq)) * 1.2, R = v => cell * (0.2 + 0.3 * Math.min(1.1, v / top));
    for (let i = 0; i < 100; i++) { const cx = gx + (i % cols) * cell + cell / 2, cy = Math.floor(i / cols) * cell + cell / 2, yes = rank[i] < s.pen; out.push(svg('circle', { cx, cy, r: yes ? R(r.frequency) : cell * 0.2, class: yes ? 'ink thin c' : 'nobody' })); }
    const y0 = cell * 5 + 24, b = H - 20, x0 = 4, x1 = w - 4, far = Math.max(maxPen, ...rivals.map(v => v.pen)) * 1.05, X = v => x0 + v / far * (x1 - x0), low = M.baseRate(category) * 0.85, Y = v => b - (v - low) / (top * 1.02 - low) * (b - y0), line = []; for (let i = 0; i <= 40; i++) line.push([X(far * i / 40), Y(M.normalFrequency(category, far * i / 40))]);
    out.push(svg('path', { d: `M${x0} ${y0 - 6}V${b}H${x1}`, class: 'ink thin' }), svg('path', { d: path(line), class: 'ink thin dash' }), text(x0 + 7, y0 + 2, 'Times each buyer buys', 'start', 'soft halo'), text(x1, H - 4, 'Share of people who buy it', 'end', 'soft'));
    // Names go where there is room: yours first, then each rival below or above its dot, or not at all.
    const px = X(s.pen), py = Y(r.frequency), dots = rivals.map(v => ({ t: trim(v.t, w * 0.4), x: X(v.pen), y: Y(v.freq) })), taken = [{ a: px - 9, b: px + 9, t: py - 9, u: py + 9 }, ...dots.map(v => ({ a: v.x - 6, b: v.x + 6, t: v.y - 6, u: v.y + 6 }))];
    const name = (t, x, y, cls, spots) => { const n = widthOf(t) + 4; for (const [dx, dy] of spots) { const a = clamp(x + dx * n - n / 2, x0 + 4, x1 - n), me = { a, b: a + n, t: y + dy - 12, u: y + dy + 4 }; if (me.u < b && !taken.some(o => me.a < o.b && me.b > o.a && me.t < o.u && me.u > o.t)) { taken.push(me); return text(a, y + dy, t, 'start', cls); } } return null; };
    const mineName = name(trim(mine.t, w * 0.5), px, py, 'halo', [[0, -16], [0, -28], [-0.5, -16], [-0.5, -30], [0, -42]]), names = dots.map(v => name(v.t, v.x, v.y, 'soft halo', [v.x + widthOf(v.t) + 8 > x1 ? [-0.5, -11] : [0.5, 19], [0.5, 19], [0, 20], [0, -11], [-0.5, -11], [0.5, -11], [-0.5, 19]]));
    out.push(dots.map(v => svg('circle', { cx: v.x, cy: v.y, r: 5, class: 'ink thin w' })), svg('circle', { cx: px, cy: py, r: 9, class: 'ink c' }), names, mineName); return out;
  };
  const p = plot(f, { height: w => Math.min(w / 20, 20) * 5 + (w > 400 ? 176 : 142), label: 'A hundred people with your buyers coloured, above a chart of every brand', draw });
  const sync = () => {
    const r = M.loyalty(C, s.pen, s.extra), d = (r.sales / start.sales - 1) * 100; p.paint();
    f.tell(`${pct(s.pen)} buy ${mine.t === 'You' ? 'you' : mine.t}, ${num(r.frequency, 1)} times each. Sales: ${num(r.sales)}${Math.abs(d) >= 0.5 ? `, ${d > 0 ? 'up' : 'down'} ${num(Math.abs(d))}%.` : '.'}`); f.report({ penetration: r.penetration, frequency: r.frequency, sales: Math.round(r.sales) });
  };
  f.pic.append(p.el); f.ctl.append(slider({ label: 'People who buy you', min: 1, max: Math.round(maxPen), step: 1, value: s.pen, fmt: v => pct(v), onput: v => { s.pen = v; sync(); } }).el, slider({ label: 'Loyalty above normal', min: 0, max: 20, step: 1, value: 0, fmt: v => '+' + pct(v), onput: v => { s.extra = v; sync(); } }).el);
  p.start(); sync(); return f.end;
}

// Wipe money across the weeks like paint. Memory rises with each week you spend and fades in each week you do not.
export function memory(root, params = {}, api) {
  const budget = read(params.budget, 4000, 1, 1e9), weeks = Math.round(read(params.weeks, 26, 4, 52)), keep = read(params.decay, 80, 0, 99), threshold = read(params.threshold, 12, 0, 100), BLOCKS = 40, each = budget / BLOCKS, point = 100 / BLOCKS;
  const spend = Array(weeks).fill(0); let brush = 1, at = 0, past = [], keyed = false, gone = false;
  const f = frame(root, api, { id: 'memory', name: 'Memory model', formula: `**Memory** = this week's ads + ${num(keep)}% of last week's memory.` });
  const left = () => BLOCKS - spend.reduce((a, b) => a + b, 0);
  const draw = (w, H) => {
    const S = M.memoryStats(spend.map(x => x * point), keep, threshold), cw = w / weeks, bars = 54, b1 = H - bars - 24, top = 16, most = Math.max(threshold * 1.6, ...S.line, 1), Y = v => b1 - v / most * (b1 - top), b2 = H - 18, X = i => (i + 0.5) * cw, big = Math.max(5, ...spend), out = [];
    out.push(svg('rect', { x: at * cw, y: top - 6, width: cw, height: b2 - top + 6, class: keyed ? 'here' : 'none' }));
    const pts = S.line.map((v, i) => [X(i), Y(v)]); if (S.line.some(v => v > 0)) out.push(svg('path', { d: `M0 ${b1}L0 ${Y(S.line[0])}${path(pts).replace('M', 'L')}L${w} ${Y(S.line.at(-1))}V${b1}Z`, class: 'pale' }), svg('path', { d: `M0 ${Y(S.line[0])}${path(pts).replace('M', 'L')}L${w} ${Y(S.line.at(-1))}`, class: 'ink' }));
    S.line.forEach((v, i) => { if (v >= threshold - 1e-9 && threshold > 0 && v > 0) out.push(svg('circle', { cx: X(i), cy: Y(v), r: Math.min(4, cw / 2.6), class: 'ink thin c' })); });
    out.push(svg('path', { d: `M0 ${Y(threshold)}H${w}`, class: 'ink thin dash' }), text(w, Y(threshold) - 11, 'remembered enough', 'end', 'halo'), svg('path', { d: `M0 ${b1}H${w}`, class: 'ink thin' }), svg('path', { d: `M0 ${b2}H${w}`, class: 'ink thin' }));
    spend.forEach((n, i) => { const hh = Math.min(n, big) / big * (bars - 10); if (n) out.push(svg('rect', { x: i * cw + 1, y: b2 - hh, width: Math.max(2, cw - 2), height: hh, class: 'c ink thin' })); else out.push(svg('rect', { x: i * cw + 1, y: b2 - bars + 6, width: Math.max(2, cw - 2), height: bars - 8, rx: 2, class: 'empty' })); });
    out.push(text(0, H - 3, 'week 1', 'start', 'soft'), text(w, H - 3, `week ${weeks}`, 'end', 'soft')); if (!spend.some(Boolean)) out.push(text(w / 2, b2 - 20, 'Tap or swipe across the weeks', 'middle', 'halo-e')); return out;
  };
  const p = plot(f, { height: w => (w > 400 ? 250 : 206), label: 'Memory over the weeks, above a bar for each week of spending', draw, cls: 'lab-drag' }), g = p.el, purse = h('span.num'), undo = button('Undo', () => { const was = past.pop(); if (was) { was.forEach((v, i) => { spend[i] = v; }); gone = false; sync(); } });
  g.setAttribute('role', 'slider'); g.setAttribute('tabindex', '0'); g.setAttribute('aria-label', 'Week. Left and right move between weeks, up and down change the spend.'); g.setAttribute('aria-valuemin', '1'); g.setAttribute('aria-valuemax', String(weeks));
  const sync = () => {
    const S = M.memoryStats(spend.map(x => x * point), keep, threshold), l = left(), spent = budget - l * each; p.paint(); purse.textContent = `${money(l * each)} left`; undo.disabled = !past.length;
    g.setAttribute('aria-valuenow', String(at + 1)); g.setAttribute('aria-valuetext', `Week ${at + 1}: ${money(spend[at] * each)} spent, memory ${num(S.line[at])}`);
    f.tell(!spent ? `You have ${money(budget)} and ${weeks} weeks. Nobody has seen an ad yet.` : gone ? `The money has run out. ${some(S.weeksAbove, 'week')} of ${weeks} above the line.` : `People remember you enough in ${num(S.weeksAbove)} of ${weeks} weeks.`);
    f.report({ average: S.average, lowest: S.lowest, weeksAbove: S.weeksAbove, spent });
  };
  const put = (i, n) => { const can = Math.min(n, spend[i] + left()); gone = can < n; if (can === spend[i]) { if (gone) sync(); return; } spend[i] = can; sync(); };
  let on = false, touched = new Set(); const mark = () => { past.push([...spend]); if (past.length > 60) past.shift(); };
  const dab = e => { if (!on) return; const i = clamp(Math.floor(p.at(e).x / (p.width / weeks)), 0, weeks - 1); if (touched.has(i)) return; const prev = [...touched].at(-1), a = prev === undefined ? i : prev + Math.sign(i - prev); for (let k = a; ; k += Math.sign(i - a) || 1) { touched.add(k); at = k; put(k, brush); if (k === i) break; } };
  g.addEventListener('pointerdown', e => { on = true; keyed = false; touched = new Set(); mark(); g.setPointerCapture?.(e.pointerId); dab(e); }); g.addEventListener('pointermove', dab); for (const t of ['pointerup', 'pointercancel']) g.addEventListener(t, () => { on = false; });
  g.addEventListener('keydown', e => { const k = e.key; if (k === 'ArrowLeft' || k === 'ArrowRight') at = clamp(at + (k === 'ArrowLeft' ? -1 : 1), 0, weeks - 1); else if (k === 'ArrowUp') { mark(); put(at, spend[at] + 1); } else if (k === 'ArrowDown') { mark(); put(at, Math.max(0, spend[at] - 1)); } else if (k === 'Enter' || k === ' ') { mark(); put(at, brush); } else return; e.preventDefault(); e.stopPropagation(); keyed = true; sync(); });
  g.addEventListener('blur', () => { if (keyed) { keyed = false; p.paint(); } });
  f.pic.append(g); f.ctl.append(h('div.lab-purse', null, purse, undo), choice({ label: 'Spend each week you touch', options: [[0, 'None'], [1, money(each)], [2, money(each * 2)], [5, money(each * 5)]], value: 1, onput: v => { brush = v; } }).el);
  p.start(); sync(); return f.end;
}

// Two hundred people. The darker the dot, the more often that person saw it.
export function reach(root, params = {}, api) {
  const cpm = read(params.cpm, 8, 0.01, 1e5), people = Math.round(read(params.people, 80000, 1, 1e10)), budget0 = read(params.budget, 1200, 0, 1e10), s = { budget: budget0, times: read(params.times, 6, 1, 12) };
  const f = frame(root, api, { id: 'reach', name: 'Reach model', formula: `**People reached** = ads / times each. ${pounds(cpm)} buys 1,000 ads. ${num(people)} people.` });
  const N = 200, rnd = M.seeded(4), who = Array.from({ length: N }, () => ({ a: 0, b: rnd(), k: rnd() })); who.map((x, i) => i).sort((a, b) => who[a].k - who[b].k).forEach((i, r) => { who[i].a = r; }); const band = n => (n === 0 ? 0 : n === 1 ? 1 : n <= 3 ? 2 : n <= 7 ? 3 : 4), bMax = Math.max(nice(budget0 * 2), 10), bStep = nice(bMax / 60);
  const draw = (w, H) => { const r = M.reach({ budget: s.budget, cpm, people }, s.times), cols = 20, cell = Math.min(w / cols, H / 10), gx = (w - cell * cols) / 2, got = Math.round(r.reachPct / 100 * N), curve = M.seenCurve(s.times); return who.map((x, i) => svg('circle', { cx: gx + (i % cols) * cell + cell / 2, cy: Math.floor(i / cols) * cell + cell / 2, r: cell / 2 - 1.8, class: 'seen b' + band(x.a < got ? curve(x.b) : 0) })); };
  const p = plot(f, { height: w => Math.min(w / 2, 220), label: 'Two hundred people, darker the more often each one saw the ad', draw });
  const sync = () => {
    const r = M.reach({ budget: s.budget, cpm, people }, s.times); p.paint(); const spare = s.budget - r.cost;
    f.tell(r.reachPct <= 0 ? 'No money, no ads, nobody sees you.' : r.reachPct >= 99.99 ? `Everyone sees it about ${some(s.times, 'time')}, for ${money(r.cost)}${spare >= 1 ? `. ${money(spare)} is left over.` : '.'}` : `${money(r.cost)} reaches ${num(r.reachPct)}% of people, about ${some(s.times, 'time')} each.`); f.report({ reachPct: r.reachPct, frequency: r.frequency, cost: r.cost });
  };
  f.pic.append(p.el, h('p.lab-keys', { 'aria-label': 'Key: times seen' }, ['0', '1', '2 or 3', '4 to 7', '8+ times'].map((t, i) => h('span', null, h('i.b' + i), t))));
  f.ctl.append(slider({ label: 'Budget', min: 0, max: bMax, step: bStep, value: s.budget, fmt: money, onput: v => { s.budget = v; sync(); } }).el, slider({ label: 'Times each person sees it', min: 1, max: 12, step: 1, value: s.times, fmt: v => num(v), onput: v => { s.times = v; sync(); } }).el); p.start(); sync(); return f.end;
}
