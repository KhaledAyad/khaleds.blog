// Three labs about price: breakeven (fill the hole), discount (two stacks), demand (the biggest box).
import { svg, slider, num, money, clamp } from '../dom.js';
import { frame, plot, text, trim, uid, nice, pounds, short, pct, some, path } from './kit.js';
import * as M from './models.js';
const { read } = M;

// Fixed costs are a hole. Each sale drops in a brick as thick as its profit. Fill the hole and you start building up.
export function breakeven(root, params = {}, api) {
  const unit = read(params.unit, 28, 0, 1e6), price0 = read(params.price, 49, 0, 1e6), fixed0 = read(params.fixed, 9000, 0, 1e9), units0 = Math.round(read(params.units, 500, 0, 1e8));
  const s = { price: price0, unit, fixed: fixed0, units: units0 };
  const pStep = price0 >= 20 ? 1 : price0 >= 4 ? 0.1 : 0.01, pMin = Math.max(0, Math.min(price0, Math.floor(unit * 0.8 / pStep) * pStep)), pMax = Math.max(price0 * 1.6, unit * 2, 1);
  const fMax = Math.max(fixed0 * 1.6, 100), fStep = nice(fMax / 80), uMax = Math.max(units0 * 2.5, Math.ceil(fixed0 / Math.max(price0 - unit, unit * 0.2, 0.01) * 1.6), 10), uStep = nice(uMax / 120);
  const brick = Math.max(1, nice(uMax / 130)), f = frame(root, api, { id: 'breakeven', name: 'Break-even model', formula: '**Profit** = sales x (price less cost) less fixed costs.' });
  const up = uid('up'), down = uid('dn');
  const draw = (w, H) => {
    const y0 = w > 400 ? 84 : 66, k = (H - y0 - 14) / fMax, pw = Math.min(w * 0.46, 210), x0 = w > 400 ? 40 : 16, r = M.breakeven(s), floor = y0 + s.fixed * k, cols = 10, bw = pw / cols;
    const layer = Math.abs(cols * brick * r.margin * k), loses = r.margin < 0, n = Math.ceil(s.units / brick), bricks = [];
    const add = (extra) => { const g = svg('g', { 'clip-path': `url(#${extra ? up : down})` }); if (layer < 3) { const t = s.units / brick / cols * layer; g.append(svg('rect', { x: x0, width: pw, y: floor - t, height: t, class: (extra ? 'c' : 'pale') + ' ink thin' })); return g; }
      for (let i = 0; i < Math.min(n, 900); i++) { const part = Math.min(1, s.units / brick - i), row = Math.floor(i / cols); g.append(svg('rect', { x: x0 + (i % cols) * bw, y: floor - (row + 1) * layer, width: bw * part, height: layer, class: (extra ? 'c' : 'pale') + ' ink thin' })); } return g; };
    const deeper = loses ? Math.min(H - floor, s.units * -r.margin * k) : 0, tx = x0 + pw + 14, room = w - tx, over = !loses && s.units * r.margin * k - s.fixed * k > y0;
    const mid = clamp((y0 + floor) / 2, y0 + 24, H - 30);
    return [
      svg('defs', null, svg('clipPath', { id: up }, svg('rect', { x: 0, y: 0, width: w, height: y0 })), svg('clipPath', { id: down }, svg('rect', { x: 0, y: y0, width: w, height: H }))),
      svg('path', { d: `M0 ${y0}H${x0}V${floor + deeper}H${x0 + pw}V${y0}H${w}V${H}H0Z`, class: 'tint' }),
      loses && deeper > 0 ? svg('rect', { x: x0, y: floor, width: pw, height: deeper, class: 'bad' }) : null,
      loses ? null : [add(false), add(true)],
      svg('path', { d: `M0 ${y0}H${x0}V${floor + deeper}H${x0 + pw}V${y0}H${w}`, class: 'ink' }),
      over ? svg('path', { d: `M${x0 + pw / 2 - 9} 13l9 -9l9 9`, class: 'ink' }) : null,
      text(tx, y0 - 42, r.profit >= 0 ? 'Profit' : 'Still to fill'), text(tx, y0 - 20, money(Math.abs(r.profit)), 'start', 'big' + (r.profit < 0 ? ' badt' : '')),
      text(tx, mid, 'Fixed costs'), text(tx, mid + 21, money(s.fixed), 'start', 'big'),
      text(w - 8, H - 8, trim(`1 brick = ${some(brick, 'sale')}`, room - 8), 'end', 'soft'),
    ];
  };
  const p = plot(f, { height: w => (w > 400 ? 250 : 180), label: 'A hole as deep as your fixed costs, filled by a brick for each group of sales', draw });
  const sync = () => {
    const r = M.breakeven(s);
    f.tell(r.margin <= 0 ? `At ${pounds(s.price)} you ${r.margin < 0 ? `lose ${pounds(-r.margin)}` : 'make nothing'} on every sale, so the hole never fills.` : `${some(r.breakevenUnits, 'sale')} ${r.breakevenUnits === 1 ? 'fills' : 'fill'} the hole. You have ${num(s.units)}, ${r.profit >= 0 ? `so ${money(r.profit)} is profit.` : `so you lose ${money(-r.profit)}.`}`);
    p.paint(); f.report({ profit: r.profit, units: s.units, breakevenUnits: r.breakevenUnits, price: s.price });
  };
  const bar = (key, label, min, max, step, fmt) => slider({ label, min, max: min + Math.ceil((max - min) / step - 1e-9) * step, step, value: s[key], fmt, onput: v => { s[key] = +v.toFixed(2); sync(); } }).el;
  f.pic.append(p.el); f.ctl.append(bar('price', `Price (costs you ${pounds(unit)})`, pMin, pMax, pStep, pounds), bar('units', 'Sales', 0, uMax, uStep, num), bar('fixed', 'Fixed costs', 0, fMax, fStep, money));
  p.start(); sync(); return f.end;
}

// Left: what is left of the price once you cut it. Right: the sales you now need to earn the same.
export function discount(root, params = {}, api) {
  const price = read(params.price, 49, 0.01, 1e6), unit = read(params.unit, 28, 0, 1e6), units = Math.max(1, Math.round(read(params.units, 600, 1, 1e8)));
  const s = { price, unit, units, discount: clamp(Math.round(read(params.discount, 0)), 0, 60) };
  const f = frame(root, api, { id: 'discount', name: 'Discount model', formula: '**Extra sales needed** = discount / (profit less discount), per sale.' });
  const BASE = 20, draw = (w, H) => {
    const r = M.discount(s), bw = w > 400 ? 120 : 92, top = 4, tall = H - 8, k = tall / Math.max(price, unit), yOf = v => H - 4 - v * k, now = price - r.cut;
    const block = (a, b, cls, t, v) => { if (b - a <= 0) return null; const y = yOf(b), hh = (b - a) * k, two = hh > 42; return [svg('rect', { x: 2, y, width: bw, height: hh, class: 'ink ' + cls, style: cls.includes('gone') ? 'stroke-dasharray:3 7' : null }), hh < 17 ? null : two ? [text(2 + bw / 2, y + hh / 2 - 5, t, 'middle', cls.includes('onc') ? 'onc' : ''), text(2 + bw / 2, y + hh / 2 + 15, v, 'middle', 'big' + (cls.includes('onc') ? ' onc' : ''))] : text(2 + bw / 2, y + hh / 2 + 4.5, `${t} ${v}`, 'middle', cls.includes('onc') ? 'onc' : '')]; };
    const x = bw + 22, cols = 10, cell = Math.min((w - x + 2) / cols, 23), y = 46, rows = Math.floor((H - y) / cell), fits = cols * rows, want = r.possible ? Math.ceil(BASE * (1 + r.extraPct / 100) - 1e-9) : fits, dots = [];
    for (let i = 0; i < Math.min(fits, Math.max(want, 0)); i++) dots.push(svg('circle', { cx: x + (i % cols) * cell + cell / 2 - 1, cy: y + Math.floor(i / cols) * cell + cell / 2, r: cell / 2 - 2.4, class: 'ink thin ' + (!r.possible ? 'bad' : i < BASE ? 'w' : 'c') }));
    return [block(0, Math.min(unit, now), 'cost', 'Costs', pounds(unit)), now > unit ? block(unit, now, 'c onc', 'Profit', pounds(r.after)) : block(now, unit, 'bad', 'Loss', pounds(unit - now)), block(Math.max(now, unit), price, 'w gone', 'Cut', pounds(price - Math.max(now, unit))),
      text(x, 14, 'Sales needed', 'start'), text(x, 35, r.possible ? num(r.unitsNeeded) : 'No number', 'start', 'big' + (r.possible ? '' : ' badt')),
      r.possible && want > fits ? text(w, 35, `+ ${num(Math.round((want - fits) * units / BASE))} more`, 'end', 'badt') : null, dots];
  };
  const p = plot(f, { height: w => (w > 400 ? 232 : 206), label: 'The price split into costs, profit and discount, beside the number of sales needed', draw, cls: 'lab-discount' });
  const keys = ['w', 'c'];
  const sync = () => {
    const r = M.discount(s), m = price - unit;
    f.tell(m <= 0 ? `This costs ${pounds(unit)} and sells for ${pounds(price)}. There is no profit to discount.` : s.discount === 0 ? `No discount. ${some(units, 'sale')} at ${pounds(m)} profit each.` : !r.possible ? `${s.discount}% off wipes out all ${pounds(m)} of profit. No number of sales earns it back.` : `${s.discount}% off means you need ${num(r.extraPct)}% more sales to earn the same.`);
    p.paint(); f.report({ discount: s.discount, extraPct: r.extraPct, unitsNeeded: r.unitsNeeded });
  };
  const note = document.createElement('p'); note.className = 'lab-keys'; note.append(key('w', 'Sales you have now'), key('c', 'Extra sales needed'));
  f.pic.append(p.el); f.ctl.append(slider({ label: 'Discount', min: 0, max: 60, step: 1, value: s.discount, fmt: v => pct(v), onput: v => { s.discount = v; sync(); } }).el, note);
  p.start(); sync(); return f.end;
}
function key(cls, t) { const a = document.createElement('span'), i = document.createElement('i'); i.className = 'k-' + cls; a.append(i, t); return a; }

// Price runs left to right. The box is profit: its width is profit a sale, its height is sales. Make it as big as you can.
export function demand(root, params = {}, api) {
  const price = read(params.price, 49, 0.01, 1e6), unit = read(params.unit, 28, 0, 1e6), base = read(params.base, 600, 0, 1e8), elasticity = read(params.elasticity, 2, 0, 20);
  const d = { price, unit, base, elasticity }, step = price >= 20 ? 1 : price >= 4 ? 0.1 : 0.01, snap = v => Math.round(v / step) * step;
  const lo = Math.max(0, snap(Math.min(price * 0.6, unit * 0.85))), hi = Math.max(snap(Math.min(M.chokePrice(d), price * 3)), lo + step * 10);
  let p = price; const seen = new Map(), f = frame(root, api, { id: 'demand', name: 'Price and sales model', formula: `**Profit** = sales x (price less cost). 10% dearer sells ${num(elasticity * 10, 1)}% fewer.` });
  const PAD = 17, draw = (w, H) => {
    const hill = 62, top = 22, b = H - hill - 24, X = v => PAD + (v - lo) / (hi - lo) * (w - 2 * PAD), most = Math.max(M.demandUnits(d, lo), 1), Y = v => b - v / most * (b - top), r = M.demand(d, p, lo, hi), x = X(p), c = clamp(X(unit), PAD, w - PAD), y = Y(r.units);
    let top2 = 1, low = 0; for (let i = 0; i <= 40; i++) { const v = M.demand(d, lo + (hi - lo) * i / 40, lo, hi).profit; top2 = Math.max(top2, v); } low = -top2 * 0.35; const P = v => H - 4 - (Math.max(low, v) - low) / (top2 - low) * (hill - 12);
    const loss = p < unit, boxW = Math.abs(x - c), size = Math.abs(r.profit) >= 10000 ? 70 : 56;
    return [
      svg('path', { d: `M${PAD} ${b}H${w - PAD}`, class: 'ink thin' }),
      r.units > 0 ? svg('rect', { x: Math.min(x, c), y, width: boxW, height: b - y, class: 'ink ' + (loss ? 'bad' : 'c') }) : null,
      svg('path', { d: path([[X(lo), Y(M.demandUnits(d, lo))], [X(hi), Y(M.demandUnits(d, hi))]]), class: 'ink' }),
      svg('path', { d: `M${c} ${top - 6}V${b}`, class: 'ink thin dash' }), text(c + (c > w - 90 ? -6 : 6), top, `cost ${pounds(unit)}`, c > w - 90 ? 'end' : 'start', 'soft halo'),
      boxW > size && b - y > 26 ? text((x + c) / 2, b - (b - y) / 2 + 6, money(r.profit), 'middle', 'big' + (loss ? ' badt' : ' onc')) : null,
      svg('circle', { cx: x, cy: y, r: 9, class: 'ink w' }), text(x + (x > w * 0.62 ? -15 : 15), Math.max(y - 8, 14), `${num(r.units)} sold`, x > w * 0.62 ? 'end' : 'start', 'halo'),
      svg('path', { d: `M${PAD} ${P(0)}H${w - PAD}`, class: 'grid' }), text(w - PAD, P(0) - 5, '£0', 'end', 'soft'), text(PAD, b + 17, 'Profit at the prices you have tried', 'start', 'soft'),
      [...seen].map(([q, v]) => svg('circle', { cx: X(q), cy: P(v), r: 3.5, class: 'deep' })), svg('circle', { cx: x, cy: P(r.profit), r: 7, class: 'ink c' }),
    ];
  };
  const g = plot(f, { height: w => (w > 400 ? 250 : 236), label: 'Price against sales. The box between cost and price is your profit.', draw, cls: 'lab-drag' });
  const sync = () => {
    const r = M.demand(d, p, lo, hi); seen.set(p, r.profit);
    f.tell(`${num(r.units)} sold at ${pounds(p)} ${r.profit < 0 ? 'loses' : 'makes'} ${money(Math.abs(r.profit))}${r.best <= 0 ? '.' : r.profitGap < 0.5 ? '. That is about as good as it gets.' : `. The best price makes ${money(r.best - r.profit)} more.`}`);
    g.paint(); f.report({ price: p, units: Math.round(r.units), revenue: r.revenue, profit: r.profit, profitGap: r.profitGap });
  };
  const sl = slider({ label: 'Price', min: lo, max: hi, step, value: p, fmt: pounds, onput: v => { p = +v.toFixed(2); sync(); } });
  let on = false; const move = e => { if (!on) return; p = +clamp(snap(lo + (g.at(e).x - PAD) / (g.width - 2 * PAD) * (hi - lo)), lo, hi).toFixed(2); sl.set(p); sync(); };
  g.el.addEventListener('pointerdown', e => { on = true; g.el.setPointerCapture?.(e.pointerId); move(e); }); g.el.addEventListener('pointermove', move); for (const t of ['pointerup', 'pointercancel']) g.el.addEventListener(t, () => { on = false; });
  f.pic.append(g.el); f.ctl.append(sl.el); g.start(); sync(); return f.end;
}
