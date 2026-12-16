// Where things happen: the backing card, walls, floors, windows, doors, flats and stalls.
import { C, INK, mix, dim, lit, rect } from './paper.js';

// The backing card, cut a little unevenly. fn draws inside it; anything drawn afterwards may stick out past the edge.
export function stage(p, c, fn, o = {}) { const { x = 8, y = 8, w = 622, h = 382, r = 14 } = o; const q = rect(x, y, w, h, r); p.cut(q, c, { s: 3 }); p.clip(q, fn); return p; }
export const inside = (p, fn) => p.clip(rect(8, 8, 622, 382, 14), fn);
export const floor = (p, y, c, o) => p.cut([['M', -10, y], ['L', 650, y + (o?.tilt || 0)], ['L', 650, 410], ['L', -10, 410], ['Z']], c, { s: 3, ...o });
// A rolling edge of card through the points, filled down to the bottom.
export function land(p, pts, c, o) { const q = [['M', ...pts[0]]]; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i - 1] || pts[i], b = pts[i], d = pts[i + 1], e = pts[i + 2] || d; q.push(['C', b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, ...d]); } q.push(['L', 660, 420], ['L', -20, 420], ['Z']); p.cut(q, c, { s: 3, w: .4, ...o }); return p; }
export function cloud(p, x, y, k = 1, c = C.paper) { p.at(x, y, k, () => p.cut('M-50 14Q-62 2-46-6Q-40-24-20-18Q-8-36 12-24Q30-30 34-12Q54-12 52 4Q52 14 40 14Z', c, { s: 2.4 })); return p; }
export function sun(p, x, y, r, c = C.sun, n = 14) { const q = []; for (let i = 0; i < n * 2; i++) { const a = i / n * 3.1416, k = i % 2 ? 1 : 1.34; q.push([x + Math.cos(a) * r * k, y + Math.sin(a) * r * k]); } p.poly(q, c, { s: 2 }); p.blob(x, y, r * .86, r * .86, lit(c, .3), { s: 1.4, n: 10 }); return p; }
export function win(p, x, y, w, h, o = {}) { p.box(x, y, w, h, o.frame || C.paper, { s: 2 }); const g = 4; p.box(x + g, y + g, w - 2 * g, h - 2 * g, o.c || mix(C.sky, INK, .2), { s: 0, e: 0 }); o.draw && p.clip(rect(x + g, y + g, w - 2 * g, h - 2 * g), o.draw); if (o.bars !== 0) { p.box(x + w / 2 - 1.8, y + g, 3.6, h - 2 * g, o.frame || C.paper, { s: 1, e: 0 }); if (o.bars === 2) p.box(x + g, y + h / 2 - 1.8, w - 2 * g, 3.6, o.frame || C.paper, { s: 1, e: 0 }); } return p; }
export function door(p, x, y, w, h, c, o = {}) { p.box(x - 6, y - h - 6, w + 12, h + 6, o.frame || C.paper, { s: 2.4 }); p.box(x, y - h, w, h, c, { s: 1.6 }); p.box(x + w * .16, y - h * .9, w * .68, h * .34, dim(c, .16), { s: 0, e: .8 }); p.box(x + w * .16, y - h * .34, w * .68, h * .24, dim(c, .16), { s: 0, e: .8 }); p.box(x + w * .3, y - h * .47, w * .4, 5, C.sun, { s: 1, e: .5 }); p.blob(x + w * .86, y - h * .44, 3, 3, C.sun, { s: .8, e: 0 }); return p; }
// Striped shop awning with scalloped edge. The flap can flutter.
export function awning(p, x, y, w, h, c, c2 = C.paper, o = {}) { const n = o.n || Math.max(4, Math.round(w / 22)), q = w / n, i0 = o.in ?? h * .22; const flap = () => { for (let i = 0; i < n; i++) p.cut([['M', x + i * q, y + h], ['L', x + (i + 1) * q, y + h], ['L', x + (i + 1) * q, y + h + q * .34], ['Q', x + (i + .5) * q, y + h + q * 1.02, x + i * q, y + h + q * .34], ['Z']], i % 2 ? c2 : c, { s: 1.6, e: .8, w: .4 }); };
  if (o.flutter) p.sway(x + w / 2, y + h, flap, { kind: 'flutter', deg: 2.4, sec: 2.8 }); else flap();
  p.cut([['M', x + i0, y], ['L', x + w - i0, y], ['L', x + w + 2, y + h], ['L', x - 2, y + h], ['Z']], c, { s: 2.6 });
  for (let i = 1; i < n; i += 2) { const t = (v) => x + i0 + (w - 2 * i0) * v; p.flat([['M', t(i / n), y], ['L', t((i + 1) / n), y], ['L', x + (i + 1) * q, y + h], ['L', x + i * q, y + h], ['Z']], c2, undefined, .4); } return p; }
// Paper scraps thrown in the air, for a happy ending. pts are where they fall.
export function scraps(p, pts, cols = [C.sun, C.coral, C.sky, C.paper, C.leaf]) { pts.forEach(([x, y], i) => p.at(x, y, 1, () => p.box(-6, -3.5, 12, 7, cols[i % cols.length], { s: 1.6, e: 0 }), { r: i * 53 })); return p; }
