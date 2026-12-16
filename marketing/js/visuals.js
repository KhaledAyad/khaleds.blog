// The little pictures beside a point. Words stay real text wherever they can, so they read aloud and wrap.
import { h, svg, inline, num } from './dom.js';
const li = (t, p) => h('li', p, inline(t));
const K = {
  bars: v => { const max = Math.max(...v.items.map(i => Math.abs(i.v))) || 1; const f = n => /^[£$€]/.test(v.unit || '') ? v.unit + num(n, 2) : num(n, 2) + (v.unit ? (/^[%x]/.test(v.unit) ? '' : ' ') + v.unit : ''); return h('ul.v-bars', null, v.items.map(i => h('li', null, h('span', null, inline(i.t)), h('span.bar', { style: { '--w': Math.abs(i.v) / max * 100 + '%' } }, h('i'), h('b.num', null, f(i.v)))))); },
  compare: v => h('div.v-compare', null, [v.left, v.right].map(s => h('div', null, h('h3', null, inline(s.t)), h('ul', null, s.items.map(x => li(x)))))),
  steps: v => h('ol.v-steps', null, v.items.map(x => h('li', null, h('span', null, inline(x))))),
  quadrant: v => h('div.v-quad', null, h('span.ax yh', null, v.y[1]), h('div.v-field', null, v.points.map(p => h('span', { class: 'pt' + (p.x > 66 ? ' left' : ''), style: { left: p.x + '%', top: (100 - p.y) + '%' } }, inline(p.t)))), h('span.ax yl', null, v.y[0]), h('div.v-x', null, h('span.ax', null, v.x[0]), h('span.ax', null, v.x[1]))),
  curve: v => { const f = { decay: x => Math.exp(-3.2 * x) * .95 + .03, s: x => 1 / (1 + Math.exp(-11 * (x - .5))), saturate: x => 1 - Math.exp(-3.4 * x), u: x => 4 * (x - .5) ** 2 * .9 + .05, hump: x => 1 - 4 * (x - .5) ** 2 * .95 }[v.shape]; const X = x => 14 + x * 312, Y = y => 190 - y * 165; const pts = Array.from({ length: 61 }, (_, i) => `${X(i / 60)},${Y(f(i / 60))}`).join(' '); const marks = v.marks || [];
    return h('div.v-curve', null, h('span.ax', null, v.y), svg('svg', { viewBox: '0 0 340 200', 'aria-hidden': 'true' }, svg('path', { d: 'M14 10V190H330', fill: 'none', stroke: 'var(--ink)', 'stroke-width': 3, 'stroke-linecap': 'round' }), svg('polyline', { points: pts, fill: 'none', stroke: 'var(--c)', 'stroke-width': 8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }), marks.map((m, i) => [svg('circle', { cx: X(m.x / 100), cy: Y(f(m.x / 100)), r: 13, fill: '#fff', stroke: 'var(--ink)', 'stroke-width': 3 }), svg('text', { x: X(m.x / 100), y: Y(f(m.x / 100)) + 5, 'text-anchor': 'middle', class: 'cv' }, i + 1)])), h('span.ax end', null, v.x), marks.length ? h('ol.v-marks', null, marks.map(m => li(m.t))) : ''); },
  equation: v => h('p.v-eq', null, v.parts.map((p, i) => { const term = h('span.term', null, h('b', null, inline(p.t)), p.small ? h('small', null, inline(p.small)) : ''), j = v.joins[i - 1]; return i ? h('span.eqpair', null, h('span.join', null, { x: '×', '*': '×', '/': '÷', '-': '−' }[j] || j), term) : term; })),
  rings: v => { let el = null; [...v.items].reverse().forEach((t, i) => { const d = h('div.ring', { style: { '--i': v.items.length - 1 - i } }, h('span', null, inline(t))); if (el) d.append(el); el = d; }); return h('div.v-rings', null, el); },
  timeline: v => h('ol.v-time', null, v.items.map(i => h('li', null, h('b', null, inline(i.t)), h('span', null, inline(i.d))))),
  big: v => h('p.v-big', null, h('b', null, inline(v.n)), h('span', null, inline(v.t))),
  ladder: v => h('ol.v-ladder', { reversed: true }, [...v.items].reverse().map((t, i) => li(t, { style: { '--k': i } }))),
  price: v => h('p.v-price', null, v.was ? h('s', null, h('span.sr', null, 'was '), v.was) : '', h('b', null, v.now), h('span', null, inline(v.t))),
};
export const visual = v => (K[v.kind] ? h('div', { class: 'v v-k-' + v.kind }, K[v.kind](v)) : null);
export const KINDS = Object.keys(K);
