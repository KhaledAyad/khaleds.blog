// Four labs about customers: unit (rows of orders), funnel (where people fall), credit (who would have bought anyway), cohort (a shrinking crowd).
import { h, svg, slider, num, money, clamp } from '../dom.js';
import { frame, plot, text, stepper, choice, button, row, nice, pounds, pct, some, sign } from './kit.js';
import * as M from './models.js';
const { read, list } = M;

// One row is exactly what a customer cost to win. Their orders fill it left to right. Row one pays you back, the rest is profit.
export function unit(root, params = {}, api) {
  const s = { cac: read(params.cac, 30, 0, 1e6), price: read(params.price, 49, 0, 1e6), unit: read(params.unit, 28, 0, 1e6), orders: read(params.orders, 1.5, 0, 365), churn: read(params.churn, 50, 5, 100) };
  const f = frame(root, api, { id: 'unit', name: 'One customer model', formula: '**Lifetime value** = profit a year x years they stay (100 / % lost a year).' });
  const ROWS = 4, draw = (w, H) => {
    const r = M.unitEconomics(s), gap = 5, y0 = 22, rh = (H - y0 - 4) / ROWS - gap, total = clamp(Number.isFinite(r.ratio) ? r.ratio : 99, 0, 99), size = s.cac > 0 ? r.margin / s.cac : 1, out = [], W = w - 4, x0 = 2;
    out.push(text(x0, 12, `One row = ${pounds(s.cac)}, what one customer cost`, 'start', 'soft'));
    for (let i = 0; i < ROWS; i++) out.push(svg('rect', { x: x0, y: y0 + i * (rh + gap), width: W, height: rh, rx: 7, class: 'ink thin lane' }));
    if (r.margin > 0) for (let i = 0; i < Math.min(total, ROWS); i++) {
      const y = y0 + i * (rh + gap), end = Math.min(1, total - i); out.push(svg('rect', { x: x0, y, width: W * end, height: rh, rx: 7, class: 'ink thin ' + (i ? 'c' : 'pale') }));
      if (size * W > 5) for (let k = Math.ceil(i / size + 1e-6); k * size < Math.min(i + 1, total) - 1e-6; k++) out.push(svg('path', { d: `M${x0 + (k * size - i) * W} ${y}v${rh}`, class: 'ink thin' }));
      if (i === 0 && end > 0.45) out.push(text(x0 + 9, y + rh / 2 + 5, end >= 1 ? 'Pays you back' : 'Not paid back yet', 'start', 'halo-p')); if (i === 1 && end > 0.3) out.push(text(x0 + 9, y + rh / 2 + 5, 'Profit', 'start', 'halo-c'));
    }
    if (total > ROWS) out.push(text(w - 10, y0 + (ROWS - 1) * (rh + gap) + rh / 2 + 5, `and ${num(total - ROWS, 1)} more rows`, 'end', 'halo-c'));
    return out;
  };
  const p = plot(f, { height: w => (w > 400 ? 200 : 146), label: 'Rows of orders. Each row is as long as the cost of winning a customer.', draw }), back = h('p.lab-fact');
  const sync = () => {
    const r = M.unitEconomics(s); back.replaceChildren(h('span', null, 'Paid back in'), h('b', null, Number.isFinite(r.payback) ? (r.payback > 120 ? 'over 10 years' : `${num(r.payback, r.payback < 10 ? 1 : 0)} months`) : 'never'));
    f.tell(r.margin <= 0 ? `You make nothing on an order, so you never get the ${pounds(s.cac)} back.` : `A customer costs ${pounds(s.cac)} and brings ${money(r.ltv)} of profit: ${num(r.ratio, 1)} times the cost.`);
    p.paint(); f.report({ ltv: r.ltv, ratio: r.ratio, payback: r.payback });
  };
  const step = (key, label, inc, min, max, fmt) => stepper({ label, value: s[key], min, max, step: inc, fmt, onput: v => { s[key] = v; sync(); } }).el;
  const inc = v => Math.max(0.01, nice(v / 14)), grid = h('div.lab-tiles', null, step('cac', 'Cost to win one', inc(s.cac || 20), 0, 1e6, pounds), step('price', 'Price', inc(s.price || 20), 0, 1e6, pounds), step('unit', 'Cost of one', inc(s.unit || 20), 0, 1e6, pounds),
    step('orders', 'Orders a year', s.orders >= 10 ? 1 : 0.25, 0, 365, v => num(v, 2)), step('churn', 'Lost each year', 5, 5, 100, v => pct(v)), back);
  f.pic.append(p.el); f.ctl.append(grid); p.start(); sync(); return f.end;
}

// Each row shows who goes on and who falls. A point closes a third of the gap to the best that step could do.
export function funnel(root, params = {}, api) {
  const visits = read(params.visits, 10000, 0, 1e9), value = read(params.value, 21, 0, 1e7), points = Math.round(read(params.points, 6, 0, 40));
  let steps = list(params.steps).slice(0, 6).map((x, i) => ({ t: M.named(x.t, `Step ${i + 1}`), rate: read(x.rate, 30, 0, 100), ceiling: read(x.ceiling, 60, 0, 100) })); if (!steps.length) steps = [{ t: 'Buy', rate: 5, ceiling: 15 }];
  const F = { visits, value, steps }, spend = steps.map(() => 0), past = [], f = frame(root, api, { id: 'funnel', name: 'Funnel model', formula: '**Orders** = visits x every step. A point closes a third of the gap to the dotted line, that step\'s likely best.' });
  const start = M.funnel(F, spend).money, tokens = h('div.lab-coins', { role: 'img' }), undo = button('Undo', () => { const i = past.pop(); if (i !== undefined) { spend[i]--; sync(i); } });
  const rows = steps.map((x, i) => {
    const fill = h('div.lab-go'), best = h('div.lab-best'), n = h('span'), rate = h('b.num'), pips = h('span.lab-pips', { 'aria-hidden': 'true' });
    const add = h('button.lab-sq', { type: 'button', onclick: () => { if (spend.reduce((a, b) => a + b, 0) < points) { spend[i]++; past.push(i); sync(i); } } }, sign('+'));
    best.style.left = Math.max(x.rate, x.ceiling) + '%';
    return { el: h('li.lab-step-row', null, h('div', null, h('div.lab-line', null, h('span', null, x.t, pips), rate), h('div.lab-bar', { 'aria-hidden': 'true' }, fill, best), h('div.lab-line.soft', null, n)), add), fill, n, rate, pips, add };
  });
  function sync() {
    const r = M.funnel(F, spend), left = points - spend.reduce((a, b) => a + b, 0);
    rows.forEach((x, i) => { const g = r.rows[i]; x.fill.style.width = g.rate + '%'; x.rate.textContent = pct(g.rate, g.rate < 10 ? 1 : 0); x.n.textContent = `${num(g.end)} of ${num(g.start)} go on`; x.pips.replaceChildren(...Array.from({ length: Math.min(spend[i], 8) }, () => h('i'))); x.add.setAttribute('aria-label', `Add a point to: ${steps[i].t}. Now ${pct(g.rate, 1)}, ${some(spend[i], 'point')} spent`); x.add.setAttribute('aria-disabled', String(left <= 0)); });
    tokens.replaceChildren(...Array.from({ length: points }, (_, i) => h('i', { class: i < left ? '' : 'off' }))); tokens.setAttribute('aria-label', `${some(left, 'point')} left`); undo.disabled = !past.length;
    f.tell(`${num(r.orders)} of ${num(visits)} visitors buy, worth ${money(r.money)}${r.money - start >= 0.5 ? `, up ${money(r.money - start)}.` : '.'}`);
    f.report({ orders: Math.round(r.orders), money: r.money, pointsLeft: left });
  }
  f.pic.append(h('div.lab-purse', null, h('span', { 'aria-hidden': 'true' }, 'Points left'), tokens, undo), h('ol.lab-list', null, rows.map(x => x.el))); f.el.querySelector('.lab-body').classList.add('one'); f.ctl.remove(); sync(); return f.end;
}

// A crowd of everyone the ads claim. Some would have come anyway. Switch the ads off and see who is still there.
export function credit(root, params = {}, api) {
  const s = { attributed: read(params.attributed, 300, 0, 1e9), baseline: clamp(Math.round(read(params.baseline, 30)), 0, 100), spend: read(params.spend, 2000, 0, 1e9), value: read(params.value, 21, 0, 1e6) }; let ads = true;
  const f = frame(root, api, { id: 'credit', name: 'Who gets the credit model', formula: '**Extra sales** = sales claimed x the share who would not buy anyway.' }), N = 100;
  const draw = (w, H) => {
    const r = M.credit(s), cols = 20, cell = Math.min(w / cols, 24), rows = N / cols, any = Math.round(s.baseline), out = [], gx = (w - cols * cell) / 2, y0 = rows * cell + 20, R = cell / 2 - 2.2;
    for (let i = 0; i < N; i++) { const col = Math.floor(i / rows), line = i % rows, cx = gx + col * cell + cell / 2, cy = line * cell + cell / 2, anyway = i < any; out.push(svg('circle', { cx, cy, r: R, class: 'ink thin ' + (anyway ? 'anyway' : ads ? 'c' : 'ghost') })); }
    const full = Math.max(r.claimedReturn || 0, 1.15), lx = 2, bw = w - 4, X = v => lx + v / full * bw, bar = (y, v, t, cls) => [text(lx, y + 13, t), text(w - 2, y + 14, `${pounds2(v)} back`, 'end', 'big'), svg('rect', { x: lx, y: y + 21, width: Math.max(3, (v || 0) / full * bw), height: 18, rx: 6, class: 'ink ' + cls }), svg('path', { d: `M${X(1)} ${y + 16}v28`, class: 'ink thin' })];
    if (r.claimedReturn !== undefined) out.push(bar(y0 - 6, r.claimedReturn, 'What the ads claim', 'w'), bar(y0 + 44, r.trueReturn, 'What was really extra', r.trueReturn >= 0.995 ? 'c' : 'bad'), text(clamp(X(1), 40, w - 40), y0 + 102, '£1 spent', 'middle', 'soft halo'));
    return out;
  };
  const pounds2 = v => '£' + (v || 0).toFixed(2);
  const p = plot(f, { height: w => Math.min(w / 20, 24) * 5 + 126, label: 'One hundred of the sales the ads claim, split into people who would have bought anyway and extra people', draw });
  const sync = () => {
    const r = M.credit(s); p.paint();
    f.tell(!ads ? `Ads off: ${num(s.attributed - r.extra)} of those ${num(s.attributed)} sales still happen.` : r.trueReturn === undefined ? `The ads claim ${num(s.attributed)} sales. ${num(r.extra)} are extra.` : `${num(s.attributed)} sales claimed, ${num(r.extra)} extra. £1 of ads really brings back ${pounds2(r.trueReturn)}.`);
    f.report({ extra: r.extra, claimedReturn: r.claimedReturn, trueReturn: r.trueReturn });
  };
  f.pic.append(p.el, h('p.lab-keys', null, h('span', null, h('i.k-any'), 'Would buy anyway'), h('span', null, h('i.k-c'), 'Extra sales')));
  f.ctl.append(slider({ label: 'Would buy anyway', min: 0, max: 100, step: 1, value: s.baseline, fmt: v => pct(v), onput: v => { s.baseline = v; sync(); } }).el, choice({ label: 'Ads', options: [[true, 'Ads on'], [false, 'Ads off']], value: true, onput: v => { ads = v; sync(); } }).el);
  p.start(); sync(); return f.end;
}

// Twenty people stand for everyone who joined. Month by month the column gets shorter.
export function cohort(root, params = {}, api) {
  const s = { start: Math.round(read(params.start, 1000, 1, 1e8)), churn1: clamp(Math.round(read(params.churn1, 40)), 0, 95), churn2: clamp(Math.round(read(params.churn2, 10)), 0, 95), months: Math.round(read(params.months, 12, 2, 24)), value: read(params.value, 5, 0, 1e6) };
  const first = M.cohort(s), f = frame(root, api, { id: 'cohort', name: 'Who is still here model', formula: '**Still here** = joined x share kept in month 1 x share kept each month after.' }), N = 20;
  const draw = (w, H) => {
    const r = M.cohort(s), cw = Math.min(w / s.months, 40), ch = (H - 24) / N, gx = (w - cw * s.months) / 2, R = Math.max(1.6, Math.min(cw, ch) / 2 - (w > 400 ? 1.4 : 0.9)), out = [], count = v => (v > 0 ? Math.max(v / s.start * N >= 0.25 ? 1 : 0, Math.round(v / s.start * N)) : 0), after1 = count(r.active[1] ?? r.left);
    r.active.forEach((v, m) => { const here = count(v); for (let i = 0; i < N; i++) out.push(svg('circle', { cx: gx + m * cw + cw / 2, cy: H - 22 - i * ch - ch / 2, r: R, class: i < here ? 'person' : i >= after1 ? 'lost1' : 'lost2' })); if (m === 0 || (m + 1) % (s.months > 12 ? 6 : 3) === 0) if (m || cw * 2.5 < 70) out.push(text(gx + m * cw + cw / 2, H - 4, m ? String(m + 1) : '1', 'middle', 'soft')); else out.push(text(gx, H - 4, 'month 1', 'start', 'soft')); });
    return out;
  };
  const p = plot(f, { height: w => (w > 400 ? 250 : 190), label: 'Twenty people for everyone who joined, shown each month as they leave', draw, cls: 'lab-cohort' });
  const sync = () => {
    const r = M.cohort(s), more = r.money - first.money; p.paint();
    f.tell(`${num(r.left)} of ${num(s.start)} are left after ${s.months} months. They paid ${money(r.money)}${Math.abs(more) >= 1 ? `, ${more > 0 ? 'up' : 'down'} ${money(Math.abs(more))}.` : '.'}`);
    f.report({ left: Math.round(r.left), activeMonths: r.activeMonths, money: r.money });
  };
  const bar = (k, label, max) => slider({ label, min: Math.ceil(s[k] / 4), max, step: 1, value: s[k], fmt: v => pct(v), onput: v => { s[k] = v; sync(); } }).el;
  f.pic.append(p.el, h('p.lab-keys', null, h('span', null, h('i.k-c'), 'Still here'), h('span', null, h('i.k-bad'), 'Left in month 1'), h('span', null, h('i.k-off'), 'Left later')));
  f.ctl.append(bar('churn1', 'Leave in month one', 95), bar('churn2', 'Leave each month after', Math.max(40, s.churn2))); p.start(); sync(); return f.end;
}
