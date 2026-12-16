// The paper shop. Every shape is cut here: a flat colour, a slightly uneven hand-cut edge,
// a thin lighter edge where the light catches the card, and one small hard shadow underneath.
export const INK = '#23122E';
export const C = { ink: INK, paper: '#FFFBF2', tomato: '#F2452F', sky: '#58B7F4', grape: '#7B3FE4', leaf: '#159A58', sun: '#FFC22E', coral: '#FF7D5C', teal: '#0A9C9C', gold: '#E9A400', white: '#FFFFFF' };
// The same values as css/tokens.css (a test checks they agree).
export const PARTS = [null, ['#F2452F', '#A82312', '#FFE3DC'], ['#58B7F4', '#0B5A8E', '#DDF1FF'], ['#7B3FE4', '#5A23BD', '#ECE2FF'], ['#159A58', '#0B6337', '#D9F4E4'], ['#FFC22E', '#7A5200', '#FFF1C7'], ['#FF7D5C', '#9C3414', '#FFE7DE'], ['#0A9C9C', '#06605F', '#D5F3F2'], ['#E9A400', '#6F4C00', '#F3E9FF']];

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const memo = new Map();
export function mix(a, b, t) { const k = a + b + t; let v = memo.get(k); if (!v) { const x = rgb(a), y = rgb(b); v = '#' + x.map((n, i) => Math.round(n + (y[i] - n) * t).toString(16).padStart(2, '0')).join(''); memo.set(k, v); } return v; }
export const lit = (c, t = .45) => mix(c, '#FFF8E8', t);
export const dim = (c, t = .25) => mix(c, INK, t);
export function rng(seed) { let a = seed * 2654435761 >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const parsed = new Map();
function parse(s) { let v = parsed.get(s); if (v) return v; v = []; for (const m of s.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) v.push([m[1], ...(m[2].match(/-?\d*\.?\d+/g) || []).map(Number)]); parsed.set(s, v); return v; }
const f1 = v => { let s = String(Math.round(v * 10) / 10); if (s === '-0') s = '0'; return s.replace(/^(-?)0\./, '$1.'); };
const SH = INK + '42';

let calls = 0;
export class Pen {
  constructor(part = 1, seed = 1) { this.id = 'pa' + (++calls).toString(36) + '_'; this.part = part; [this.c, this.cd, this.ct] = PARTS[part] || PARTS[1]; this.m = [1, 0, 0, 1, 0, 0]; this.out = []; this.defs = []; this.css = []; this.syms = new Map(); this.r = rng(seed + 11); this.moves = 0; this.wob = 1; this.lod = 1; this.edge = 1; this.reuse = 0; }
  // Colours that belong to the part go out as variables, so the page's own tokens stay in charge.
  ink(c) { return c === this.c ? 'var(--c)' : c === this.cd ? 'var(--c-deep)' : c === this.ct ? 'var(--c-tint)' : c; }
  rand(a, b) { return a + (b - a) * this.r(); }
  raw(s) { this.out.push(s); return this; }
  // Draw inside a moved, scaled, turned or flipped frame. The light stays where it is.
  at(x, y, k, fn, { r = 0, f = 1 } = {}) { const o = this.m, [a, b, c, d, e, g] = o, q = r * Math.PI / 180, C1 = Math.cos(q) * k, S = Math.sin(q) * k;
    this.m = [(a * C1 + c * S) * f, (b * C1 + d * S) * f, c * C1 - a * S, d * C1 - b * S, a * x + c * y + e, b * x + d * y + g]; fn(this); this.m = o; return this; }
  pt(x, y) { const [a, b, c, d, e, f] = this.m; return [a * x + c * y + e, b * x + d * y + f]; }
  k() { const [a, b] = this.m; return Math.hypot(a, b); }
  // A shape spec to path pieces: moved into place, edges roughened, rounded to what the eye can see.
  d(spec, w = 1) { const cmd = typeof spec === 'string' ? parse(spec) : spec, R = this.r, abs = []; w *= this.wob; const j = .55 * w * Math.min(1, this.k()); let ex = 0, ey = 0, sx = 0, sy = 0, ox, oy, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const c of cmd) { const t = c[0], L = c.length; if (t === 'Z') { abs.push(['z']); continue; }
      let [x, y] = this.pt(c[L - 2], c[L - 1]);
      if (t !== 'M' && c[L - 2] === ox && c[L - 1] === oy) { x = sx; y = sy; } else { x += (R() - .5) * 2 * j; y += (R() - .5) * 2 * j; }
      if (t === 'M') { ox = c[1]; oy = c[2]; sx = x; sy = y; abs.push(['M', x, y]); }
      else if (t === 'L') { const dx = x - ex, dy = y - ey, l = Math.hypot(dx, dy); if (l > 34 && w) { const cuts = l > 260 ? 3 : l > 120 ? 2 : 1; let px = ex, py = ey; for (let i = 1; i <= cuts; i++) { const q = i === cuts ? 1 : i / cuts + (R() - .5) * .18, off = i === cuts ? 0 : (R() - .5) * 1.7 * w, tx = ex + dx * q - dy / l * off, ty = ey + dy * q + dx / l * off, bow = (R() - .5) * Math.min(3.4, l * .022) * w; abs.push(['q', (px + tx) / 2 - dy / l * bow, (py + ty) / 2 + dx / l * bow, tx, ty]); px = tx; py = ty; } } else abs.push(['l', x, y]); }
      else { const p = [t.toLowerCase()]; for (let i = 1; i < L - 2; i += 2) p.push(...this.pt(c[i], c[i + 1])); p.push(x, y); abs.push(p); }
      ex = x; ey = y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const size = Math.max(x1 - x0, y1 - y0), u = size > 44 ? 1 : size > 15 ? 2 : 10, rd = v => Math.round(v * u) / u, parts = []; let cx = 0, cy = 0, mx = 0, my = 0;
    for (const a of abs) { if (a[0] === 'z') { parts.push('z'); cx = mx; cy = my; continue; } if (a[0] === 'M') { mx = cx = rd(a[1]); my = cy = rd(a[2]); parts.push([cx, cy]); continue; }
      let o = a[0], prev = ''; for (let i = 1; i < a.length; i++) { const t = f1(rd(a[i] - (i & 1 ? cx : cy))); o += (prev && t[0] !== '-' ? ' ' : '') + t; prev = t; } cx += rd(a[a.length - 2] - cx); cy += rd(a[a.length - 1] - cy); parts.push(o); }
    parts.size = size; return parts; }
  str(parts, dx = 0, dy = 0) { return parts.map(p => typeof p === 'string' ? p : `M${f1(p[0] + dx)} ${f1(p[1] + dy)}`).join(''); }
  // One piece of card. s: how far it floats (shadow), e: lit edge width, w: how wobbly the scissors were.
  cut(spec, c, { s = 2.4, e = 1.15, w = 1, a } = {}) { const d = this.d(spec, w); const z = d.size / this.lod; if (z < 9) s = e = 0; else if (z < 17 || !this.edge) e = 0;
    if (s && e) { const q = this.str(d, s * .9, s * 1.35); if (q.length > 72) { // long outlines are written once and reused
      const id = this.id + 'q' + this.reuse++, use = (dx, dy, f) => `<use href="#${id}" x="${f1(dx)}" y="${f1(dy)}" fill="${f}"/>`; this.out.push(`<g fill="${SH}"><path id="${id}" d="${q}"/></g>${use(-e - s * .9, -e * 1.15 - s * 1.35, lit(c, .52))}${use(-s * .9, -s * 1.35, this.ink(c))}`); return this; } }
    if (s) this.out.push(`<path fill="${SH}" d="${this.str(d, s * .9, s * 1.35)}"/>`);
    if (e) this.out.push(`<path fill="${lit(c, .52)}" d="${this.str(d, -e, -e * 1.15)}"/>`);
    this.out.push(`<path fill="${this.ink(c)}"${a ? ` opacity="${a}"` : ''} d="${this.str(d)}"/>`); return this; }
  flat(spec, c, a, w = 1) { return this.cut(spec, c, { s: 0, e: 0, a, w }); }
  line(spec, c, wd = 2, a) { this.out.push(`<path fill="none" stroke="${this.ink(c)}" stroke-width="${f1(wd * this.k())}"${a ? ` opacity="${a}"` : ''} d="${this.str(this.d(spec, .6))}"/>`); return this; }
  // Shapes
  blob(x, y, rx, ry = rx, c, o = {}) { return this.cut(oval(x, y, rx, ry, this.r, o.n, o.j), c, { w: .3, ...o }); }
  dot(x, y, r, c, a) { const q = r * this.k(); if (q < 7) { const [X, Y] = this.pt(x, y); this.out.push(`<circle fill="${this.ink(c)}"${a ? ` opacity="${a}"` : ''} cx="${f1(X)}" cy="${f1(Y)}" r="${f1(q)}"/>`); return this; } return this.flat(oval(x, y, r, r, this.r, 5, .02), c, a, .2); }
  box(x, y, w, h, c, o) { return this.cut(rect(x, y, w, h, o?.r || 0), c, o); }
  poly(pts, c, o) { return this.cut(pts.map((p, i) => [i ? 'L' : 'M', ...p]).concat([['Z']]), c, o); }
  smooth(pts, c, o) { return this.cut(smooth(pts), c, o); }
  limb(pts, ws, c, o) { return this.cut(limb(pts, ws), c, o); }
  leaf(x, y, len, wd, r, c, o) { return this.at(x, y, 1, () => this.cut(`M0 0Q${len * .28} ${-wd} ${len} 0Q${len * .4} ${wd * .9} 0 0Z`, c, { s: 1.2, e: .7, w: .3, ...o }), { r }); }
  ring(x, y, r, c, wd = 2) { const [X, Y] = this.pt(x, y), k = this.k(); return `<circle cx="${f1(X)}" cy="${f1(Y)}" r="${f1(r * k)}" fill="#ffffff33" stroke="${this.ink(c)}" stroke-width="${f1(wd * k)}"/>`; }
  // Groups
  g(attr, fn) { this.out.push(`<g ${attr}>`); fn(this); this.out.push('</g>'); return this; }
  clip(spec, fn) { const id = this.id + 'c' + this.defs.length; this.defs.push(`<clipPath id="${id}"><path d="${this.str(this.d(spec, 0))}"/></clipPath>`); return this.g(`clip-path="url(#${id})"`, fn); }
  // Draw once, stamp many. The light does not turn, so stamps are only moved and scaled.
  sym(key, fn) { const id = this.id + key; if (!this.syms.has(key)) { const o = this.out, m = this.m; this.out = []; this.m = [1, 0, 0, 1, 0, 0]; fn(this); this.defs.push(`<g id="${id}">${this.out.join('')}</g>`); this.out = o; this.m = m; this.syms.set(key, 1); } return id; }
  stamp(id, x, y, k = 1) { const [X, Y] = this.pt(x, y), q = k * this.k(); this.out.push(q === 1 ? `<use href="#${id}" x="${f1(X)}" y="${f1(Y)}"/>` : `<use href="#${id}" transform="translate(${f1(X)} ${f1(Y)}) scale(${Math.round(q * 100) / 100})"/>`); return this; }
  puff(x, y, r, c, o = {}) { const k = this.k(), K = Math.round(r * k / 2) * 2 || 1, id = this.sym('b' + c.slice(1) + K, () => this.blob(0, 0, K, K * .96, c, { s: 1.5, e: 1, n: 7, j: .03, ...o })); const [X, Y] = this.pt(x, y); this.out.push(`<use href="#${id}" x="${f1(X)}" y="${f1(Y)}"/>`); return this; }
  // Two small movements at most in any picture, off for people who ask for less motion.
  sway(x, y, fn, { deg = 2.2, sec = 4.5, kind = 'sway' } = {}) { if (this.moves >= 2 || this.still) return fn(this), this; const n = this.id + 'm' + this.moves++, [X, Y] = this.pt(x, y);
    const to = kind === 'flutter' ? `transform:skewX(${deg}deg) scaleY(.965)` : kind === 'bob' ? `transform:translateY(${-deg}px)` : `transform:rotate(${deg}deg)`, from = kind === 'bob' ? 'transform:translateY(0)' : kind === 'flutter' ? 'transform:none' : `transform:rotate(${-deg * .6}deg)`;
    this.css.push(`@media (prefers-reduced-motion:no-preference){.${n}{transform-origin:${f1(X)}px ${f1(Y)}px;animation:${n} ${sec}s ease-in-out infinite alternate}}@keyframes ${n}{from{${from}}to{${to}}}`); return this.g(`class="${n}"`, fn); }
  markup() { return (this.css.length ? `<style>${this.css.join('')}</style>` : '') + (this.defs.length ? `<defs>${this.defs.join('')}</defs>` : '') + this.out.join(''); }
}

export function oval(x, y, rx, ry, r = Math.random, n, j = .022) { n = n || Math.max(6, Math.min(14, Math.round(Math.sqrt(rx + ry) * 1.25))); const p = [], a0 = r() * 6.28, g = 2 / (1.5 * Math.cos(Math.PI / n) + .5); for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.2832, q = g * (1 + (r() - .5) * 2 * j); p.push([x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q]); } return round(p); }
// The cheap closed curve: through the middle of every side.
export function round(p) { const n = p.length, m = i => [(p[i][0] + p[(i + 1) % n][0]) / 2, (p[i][1] + p[(i + 1) % n][1]) / 2], s = m(n - 1), o = [['M', ...s]]; for (let i = 0; i < n; i++) o.push(['Q', ...p[i], ...(i === n - 1 ? s : m(i))]); o.push(['Z']); return o; }
export function rect(x, y, w, h, r = 0) { if (!r) return [['M', x, y], ['L', x + w, y], ['L', x + w, y + h], ['L', x, y + h], ['Z']]; return [['M', x + r, y], ['L', x + w - r, y], ['Q', x + w, y, x + w, y + r], ['L', x + w, y + h - r], ['Q', x + w, y + h, x + w - r, y + h], ['L', x + r, y + h], ['Q', x, y + h, x, y + h - r], ['L', x, y + r], ['Q', x, y, x + r, y], ['Z']]; }
// A closed curve through every point (Catmull-Rom as cubics, t sets how tight).
export function smooth(p, t = 6) { const n = p.length, o = [['M', ...p[0]]]; for (let i = 0; i < n; i++) { const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n]; o.push(['C', b[0] + (c[0] - a[0]) / t, b[1] + (c[1] - a[1]) / t, c[0] - (d[0] - b[0]) / t, c[1] - (d[1] - b[1]) / t, ...c]); } o.push(['Z']); return o; }
// A ribbon that flows through the points: paths, strings, scarves, roots.
export function ribbon(p, w) { const P = [], N = p.length; for (let i = 0; i < N - 1; i++) { const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c, W0 = w[i] ?? w, W1 = w[i + 1] ?? w; for (let j = 0; j < 4; j++) { const t = j / 4, h = (k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); P.push([h(0), h(1), W0 + (W1 - W0) * t]); } } P.push([...p[N - 1], w[N - 1] ?? w]);
  const L = [], R = []; P.forEach((q, i) => { const a = P[i - 1] || q, b = P[i + 1] || q, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; L.push([q[0] - dy / l * q[2], q[1] + dx / l * q[2]]); R.unshift([q[0] + dy / l * q[2], q[1] - dx / l * q[2]]); }); const o = [['M', ...L[0]]]; const run = A => { for (let i = 1; i < A.length - 1; i++) o.push(['Q', ...A[i], (A[i][0] + A[i + 1][0]) / 2, (A[i][1] + A[i + 1][1]) / 2]); o.push(['L', ...A[A.length - 1]]); }; run(L); o.push(['L', ...R[0]]); run(R); o.push(['Z']); return o; }
// Points along the same flowing line, with their angle in degrees.
export function along(p, n) { const o = []; for (let k = 0; k < n; k++) { const u = k / (n - 1) * (p.length - 1), i = Math.min(p.length - 2, Math.floor(u)), t = u - i, a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c, h = z => .5 * (2 * b[z] + (c[z] - a[z]) * t + (2 * a[z] - 5 * b[z] + 4 * c[z] - d[z]) * t * t + (3 * b[z] - a[z] - 3 * c[z] + d[z]) * t * t * t), g = z => .5 * ((c[z] - a[z]) + 2 * (2 * a[z] - 5 * b[z] + 4 * c[z] - d[z]) * t + 3 * (3 * b[z] - a[z] - 3 * c[z] + d[z]) * t * t); o.push([h(0), h(1), Math.atan2(g(1), g(0)) * 180 / Math.PI]); } return o; }
// An arm, a leg, a branch: a strip that bends at its joints and tapers.
export function limb(p, w) { const N = p.length, n = []; for (let i = 0; i < N - 1; i++) { const dx = p[i + 1][0] - p[i][0], dy = p[i + 1][1] - p[i][1], l = Math.hypot(dx, dy) || 1; n.push([-dy / l, dx / l, dx / l, dy / l]); }
  const side = s => { const o = []; for (let i = 0; i < N; i++) { const W = w[i] * s, A = n[i - 1], B = n[i]; if (!A || !B) { const q = A || B; o.push([[p[i][0] + q[0] * W, p[i][1] + q[1] * W]]); } else { let mx = A[0] + B[0], my = A[1] + B[1]; const ml = Math.hypot(mx, my) || 1; mx /= ml; my /= ml; const co = Math.max(.45, mx * A[0] + my * A[1]), tip = [p[i][0] + mx * W / co, p[i][1] + my * W / co], turn = A[2] * B[3] - A[3] * B[2]; o.push(turn * s > 0 ? [tip] : [[p[i][0] + A[0] * W, p[i][1] + A[1] * W], tip, [p[i][0] + B[0] * W, p[i][1] + B[1] * W]]); } } return o; };
  const L = side(1), R = side(-1).reverse().map(q => q.slice().reverse()), o = [['M', ...L[0][0]]]; const run = q => { for (const s of q) { o.push(['L', ...s[0]]); if (s.length > 1) o.push(['Q', ...s[1], ...s[2]]); } };
  run(L.slice(1)); const e = n[N - 2], we = w[N - 1], P = p[N - 1]; o.push(['Q', P[0] + e[2] * we * 1.3, P[1] + e[3] * we * 1.3, ...R[0][0]]); run(R.slice(1)); const b = n[0], w0 = w[0]; o.push(['Q', p[0][0] - b[2] * w0 * 1.5, p[0][1] - b[3] * w0 * 1.5, ...L[0][0]]); o.push(['Z']); return o; }
// Where an elbow or knee goes when the hand or foot is at b.
export function joint(a, b, l1, l2, bend) { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.max(Math.abs(l1 - l2) + 1, Math.min(l1 + l2 - .5, Math.hypot(dx, dy) || 1)), q = Math.atan2(dy, dx), h = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))); const e = [a[0] + Math.cos(q + h * bend) * l1, a[1] + Math.sin(q + h * bend) * l1]; const s = [a[0] + Math.cos(q) * d, a[1] + Math.sin(q) * d]; return [e, s]; }
