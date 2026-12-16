// One thin line over time. Touch or point at it to read a day.
import { h, s, fill } from './dom.js';
import { dayWords, show } from './progress.js';

export function chart(points, { unit = '', label, now, quiet }) { // points: [{at, v}], oldest first. quiet: the latest is already written above it
  const box = h('div', { class: 'chart' }), H = 158, L = 6, R = 8, T = 34, B = 34, vs = points.map(p => p.v), lo0 = Math.min(...vs), hi0 = Math.max(...vs), pad = Math.max((hi0 - lo0) * 0.08, hi0 * 0.005, 0.25), lo = lo0 - pad, hi = hi0 + pad;
  const first = points[0], last = points.at(-1), a = first.at, z = last.at, say = p => `${show(p.v)} ${unit}`.trim();
  let W = 0, at = () => {};
  const X = t => L + (z === a ? 1 : (t - a) / (z - a)) * (W - L - R), Y = v => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  function draw() {                         // drawn at its real width, so its words are the size they say they are
    const word = (x, y, t, cls, end) => s('text', { class: cls, x, y, 'text-anchor': end }, t), dot = s('circle', { class: 'dot', r: 6 }), line = s('line', { class: 'grid', y1: 24, y2: H - B }), text = word(0, 16, '', 'at', 'start');
    const ends = [word(0, Y(first.v) - 12, say(first), '', 'start'), ...(quiet ? [] : [word(W, Y(last.v) - 14, say(last), 'at', 'end')])];
    at = p => { const q = p || last, x = X(q.at); dot.setAttribute('cx', x); dot.setAttribute('cy', Y(q.v)); for (const e of [line, text]) e.setAttribute('visibility', p ? 'visible' : 'hidden'); for (const e of ends) e.setAttribute('visibility', p ? 'hidden' : 'visible');
      line.setAttribute('x1', x); line.setAttribute('x2', x); text.setAttribute('x', x > W * 0.65 ? W : x < W * 0.35 ? 0 : x); text.setAttribute('text-anchor', x > W * 0.65 ? 'end' : x < W * 0.35 ? 'start' : 'middle'); text.textContent = `${say(q)}, ${dayWords(q.at, now)}`; };
    fill(box, s('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `${label}. From ${say(first)} to ${say(last)}.` }, s('line', { class: 'grid', x1: 0, x2: W, y1: H - B, y2: H - B }), line,
      s('path', { class: 'ln', d: points.map((p, i) => (i ? 'L' : 'M') + X(p.at).toFixed(1) + ' ' + Y(p.v).toFixed(1)).join('') }), dot, ends, text, word(0, H - 10, dayWords(a, now, true), '', 'start'), word(W, H - 10, dayWords(z, now, true), '', 'end')));
    at(null);
  }
  const near = e => { const x = e.clientX - box.getBoundingClientRect().left; at(points.reduce((b, p) => Math.abs(X(p.at) - x) < Math.abs(X(b.at) - x) ? p : b)); };
  new ResizeObserver(() => { const w = Math.round(box.clientWidth); if (w && w !== W) { W = w; draw(); } }).observe(box);
  box.addEventListener('pointermove', near); box.addEventListener('pointerdown', near); box.addEventListener('pointerleave', () => at(null)); box.addEventListener('pointercancel', () => at(null));
  return box;
}
