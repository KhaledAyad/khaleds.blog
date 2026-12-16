// Two labs about luck: abtest (twenty tests race) and sample (every survey drops a dot).
import { h, svg, slider, num, clamp } from '../dom.js';
import { frame, plot, text, path, stepper, choice, button, row, pct, some, glide, uid } from './kit.js';
import { read, named, list } from './models.js';
import * as M from './models-market.js';
const seedOf = p => (Number.isFinite(p.seed) ? p.seed : (Date.now() ^ (Math.random() * 1e9)) >>> 0);

// Twenty pretend tests run day by day. In the shaded bands a test looks like a win. Peek, and you stop the moment it does.
export function abtest(root, params = {}, api) {
  const s = { base: read(params.base, 4, 0.1, 95), lift: read(params.lift, 0, -90, 500), perDay: Math.round(read(params.perDay, 400, 1, 20000)), days: Math.round(read(params.days, 14, 2, 84)), peek: false };
  const f = frame(root, api, { id: 'abtest', name: 'Test simulator', formula: `**A win** = a gap luck gives under 5 times in 100. ${num(s.perDay)} people a day see each.` });
  const rnd = M.seeded(seedOf(params)), real = s.lift !== 0, N = 20, fresh = () => ({ runs: 0, won: 0, wrong: 0 }); let tally = { wait: fresh(), peek: fresh() }, show = [], day = 0, stopRun = null;
  const mine = () => tally[s.peek ? 'peek' : 'wait'], wrongOf = t => t.wrong;
  const draw = (w, H) => {
    const x0 = 2, x1 = w - 8, top = 2, bot = H - 20, mid = (top + bot) / 2, X = d => x0 + d / s.days * (x1 - x0), Y = z => mid - clamp(z, -4.4, 4.4) / 4.6 * (bot - top) / 2, out = [];
    out.push(svg('rect', { x: x0, y: top, width: x1 - x0, height: Y(M.SURE) - top, class: 'tint' }), svg('rect', { x: x0, y: Y(-M.SURE), width: x1 - x0, height: bot - Y(-M.SURE), class: 'tint' }), svg('path', { d: `M${x0} ${Y(M.SURE)}H${x1}M${x0} ${Y(-M.SURE)}H${x1}`, class: 'ink thin dash' }), svg('path', { d: `M${x0} ${mid}H${x1}`, class: 'grid' }));
    show.forEach(t => { const upto = Math.min(day, t.z.length), done = t.winner && day >= t.day, pts = [[X(0), mid], ...t.z.slice(0, upto).map((z, i) => [X(i + 1), Y(z)])]; out.push(svg('path', { d: path(pts), class: 'run ' + (done ? (t.wrong ? 'wrong' : 'right') : '') })); });
    show.forEach(t => { if (t.winner && day >= t.day) { const z = t.z[t.day - 1]; out.push(svg('circle', { cx: X(t.day), cy: Y(z), r: 6.5, class: 'ink thin ' + (t.wrong ? 'redfill' : 'greenfill') })); } });
    out.push(text(x0 + 6, top + 15, 'Looks like B wins', 'start', 'halo-t'), text(x0 + 6, bot - 7, 'Looks like A wins', 'start', 'halo-t'), text(x0, H - 4, 'day 1', 'start', 'soft'), text(x1, H - 4, `day ${s.days}`, 'end', 'soft'));
    if (!show.length) out.push(text((x0 + x1) / 2, mid + 5, 'Press Run to start 20 tests', 'middle', 'halo'));
    return out;
  };
  const p = plot(f, { height: w => (w > 400 ? 236 : 158), label: 'Twenty tests wandering day by day between A wins and B wins', draw });
  const name = uid('when'), bars = ['wait', 'peek'].map(k => { const fill = h('div.lab-go'), n = h('b.num'), i = h('input', { type: 'radio', name, value: k }); i.checked = k === 'wait'; i.addEventListener('change', () => { if (i.checked) { s.peek = k === 'peek'; change(); } }); return { k, fill, n, el: h('label.lab-tally', null, i, h('span', null, k === 'wait' ? 'Wait to the end' : 'Peek every day'), h('div.lab-bar', { 'aria-hidden': 'true' }, fill), n) }; });
  const score = () => bars.forEach(b => { const t = tally[b.k], r = t.runs ? t.won / t.runs * 100 : 0; b.fill.style.width = r + '%'; b.fill.className = 'lab-go' + (real ? ' good' : ' badf'); b.el.classList.toggle('on', (b.k === 'peek') === s.peek); b.n.textContent = t.runs ? `${num(t.won)} of ${num(t.runs)}` : '0 tests'; });
  const report = () => { const t = mine(); score(); f.report({ runs: t.runs, falseWins: wrongOf(t), winRate: t.runs ? t.won / t.runs * 100 : undefined }); };
  const words = () => {
    const t = mine(), rate = t.runs ? num(t.won / t.runs * 100) : 0, how = s.peek ? 'peeking every day' : `waiting to day ${s.days}`;
    f.tell(!t.runs ? (real ? `B really is ${num(Math.abs(s.lift))}% ${s.lift > 0 ? 'better' : 'worse'} here. Will your test notice?` : 'A and B are exactly the same here. Will a test still name a winner?') : real ? `By ${how}, ${rate}% of tests named a winner. The rest missed a real difference.` : `By ${how}, ${rate}% of tests named a winner. Every one is false.`);
  };
  const make = n => { const t = mine(), got = []; for (let i = 0; i < n; i++) { const r = M.abTest(s, rnd); got.push(r); t.runs++; if (r.winner) t.won++; if (r.wrong) t.wrong++; } return got; };
  const settle = () => { day = s.days; p.paint(); words(); report(); };
  const run = n => {
    stopRun?.(); show = make(n).slice(-N); day = 0; if (n > N) { settle(); return; }
    f.tell(s.peek ? 'Watching every day, stopping at the first win...' : 'Waiting until the last day to look...', ''); stopRun = glide(f, 1900, q => { const d = Math.round(q * s.days); if (d !== day) { day = d; p.paint(); } }, () => { stopRun = null; settle(); });
  };
  const change = () => { stopRun?.(); stopRun = null; show = []; day = 0; p.paint(); words(); report(); };
  f.pic.append(p.el);
  f.ctl.append(h('div.lab-tallies', { role: 'radiogroup', 'aria-label': 'When do you look at the result? The bars show how many tests named a winner.' }, bars.map(b => b.el)),
    row(stepper({ label: 'Days', hideLabel: true, value: s.days, min: 7, max: 84, step: 7, fmt: v => some(v, 'day'), onput: v => { s.days = v; tally = { wait: fresh(), peek: fresh() }; change(); } }).el), row(button('Run 20', () => run(N), 'main.small'), button('Run 200', () => run(200))));
  p.start(); words(); report(); return f.end;
}

// The truth is fixed. Each survey lands somewhere near it, or reliably somewhere else if the wrong people answer.
const SIZES = [10, 20, 50, 100, 200, 300, 400, 600, 800, 1000, 1500, 2000, 3000, 5000];
export function sample(root, params = {}, api) {
  const truth = read(params.truth, 60, 0, 100), bias = read(params.bias, 0, -100, 100), label = named(params.label, 'would buy again'), n0 = Math.round(read(params.n, 50, 1, 100000)), sizes = [...new Set([...SIZES, n0])].sort((a, b) => a - b);
  const s = { n: n0, keen: bias !== 0 }, rnd = M.seeded(seedOf(params)); let now = [], old = [], count = 0, last;
  const f = frame(root, api, { id: 'sample', name: 'Survey simulator', formula: '**Margin of error** = about 1 / square root of the number you ask.' });
  const reachOf = Math.max(22, Math.min(40, Math.abs(bias) + 16)), lo = Math.max(0, Math.min(truth - reachOf, 100 - 2 * reachOf)), hi = Math.min(100, Math.max(truth + reachOf, 2 * reachOf)), BINS = 37;
  const bin = v => clamp(Math.floor((v - lo) / (hi - lo) * BINS), 0, BINS - 1);
  const draw = (w, H) => {
    const PAD = 8, X = v => PAD + (clamp(v, lo, hi) - lo) / (hi - lo) * (w - 2 * PAD), base = Math.round(H * 0.6), m = M.marginOfError(truth, s.n), bw = (w - 2 * PAD) / BINS, out = [], fade = old.length > 0;
    out.push(svg('rect', { x: X(truth - m), y: 18, width: Math.max(3, X(truth + m) - X(truth - m)), height: base - 18, class: 'tint' }), svg('path', { d: `M${X(truth)} 16V${base}`, class: 'ink' }));
    const stack = (vals, dir, room, cls) => { const bins = {}; vals.forEach((v, i) => { (bins[bin(v)] ||= []).push(i); }); const most = Math.max(1, ...Object.values(bins).map(b => b.length)), step = Math.min(bw, room / most), R = Math.max(1.3, Math.min(bw, 13) / 2 - 0.6), r = Math.min(R, Math.max(step / 2, 2.2)); for (const b in bins) bins[b].forEach((i, k) => out.push(svg('circle', { cx: PAD + (+b + 0.5) * bw, cy: base + dir * (4 + step * k + r), r, class: cls + (dir < 0 && i === vals.length - 1 ? ' newest' : '') }))); };
    stack(now, -1, base - 30, 'dot'); stack(old, 1, H - base - 40, 'dot was');
    out.push(svg('path', { d: `M0 ${base}H${w}`, class: 'ink' }), text(clamp(X(truth), 48, w - 48), 11, `truth ${pct(truth)}`, 'middle', 'halo'));
    const ticks = [], by = hi - lo > 60 && w < 400 ? 20 : 10; for (let t = Math.ceil(lo / by) * by; t <= hi; t += by) ticks.push(t); ticks.forEach(t => out.push(text(clamp(X(t), 12, w - (t === 100 ? 19 : 14)), H - 5, pct(t), 'middle', 'soft'))); const right = fade && old.reduce((a, b) => a + b, 0) / old.length < (lo + hi) / 2; if (fade) ['your last', 'surveys'].forEach((t, i) => out.push(text(right ? w : 0, base + 18 + i * 16, t, right ? 'end' : 'start', 'soft halo'))); else out.push(text(clamp(X(truth), 100, w - 100), base + 18, 'shaded: 95 in 100 random', 'middle', 'soft'), text(clamp(X(truth), 100, w - 100), base + 34, 'surveys land in here', 'middle', 'soft'));
    return out;
  };
  const p = plot(f, { height: w => (w > 400 ? 246 : 186), label: 'Each dot is the answer one survey gave. The line is the truth.', draw }), ask = button('Run 1 survey', () => go(1), 'main.small');
  const sync = () => {
    const m = M.marginOfError(truth, s.n); p.paint();
    f.tell(last === undefined || !now.length ? `In truth, ${pct(truth)} ${label}. What will your survey say?` : `${s.keen && bias ? 'They' : 'Your ' + num(s.n)} said ${pct(last, 1)}, ${num(Math.abs(last - truth), 1)} points off. ${s.keen && bias && s.n >= 400 ? 'More answers will not fix who is answering.' : `Luck can move it by ${num(m, 1)}.`}`);
    f.report({ surveys: count, n: s.n, margin: m, lastError: last === undefined ? undefined : Math.abs(last - truth) });
  };
  const go = k => { for (let i = 0; i < k; i++) { last = M.survey({ truth, n: s.n, bias: s.keen ? bias : 0 }, rnd); now.push(last); count++; } if (now.length > 400) now = now.slice(-400); sync(); };
  const change = () => { if (now.length) { old = now; now = []; } last = undefined; sync(); };
  f.pic.append(p.el);
  f.ctl.append(slider({ label: 'People asked', min: 0, max: sizes.length - 1, step: 1, value: sizes.indexOf(n0), fmt: i => num(sizes[i]), onput: i => { s.n = sizes[i]; change(); } }).el);
  if (bias) f.ctl.append(choice({ label: 'Who answers?', options: [[true, 'Whoever replies'], [false, 'Picked at random']], value: true, onput: v => { s.keen = v; change(); } }).el);
  f.ctl.append(row(ask, button('Run 20', () => go(20)))); p.start(); sync(); return f.end;
}
