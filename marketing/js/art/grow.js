// The learner's own tree, from a seed to a tree heavy with fruit. Thirteen pictures, one at a time.
import { C, INK, Pen, mix, lit } from './paper.js';
import { G, leafy, leaf, pot, stampFruit } from './plants.js';
import { bird, can, drops } from './things.js';

// trunk height, crown size, clumps, flowers, green fruit, ripe fruit, pot size
const STAGE = [
  { seed: 1 }, { crack: 1 }, { sprout: 1 }, { sprout: 2 }, { sprout: 3, stake: 1 },
  { h: 34, r: 27, n: 1, stake: 1 }, { h: 42, r: 35, n: 2, stake: 1 }, { h: 46, r: 42, n: 3 }, { h: 48, r: 48, n: 4, bloom: 9 }, { h: 48, r: 52, n: 4, green: 8, bloom: 2 },
  { h: 48, r: 55, n: 5, ripe: 6, green: 4 }, { h: 46, r: 58, n: 5, ripe: 12, bird: 1 }, { h: 43, r: 62, n: 6, ripe: 19, bird: 1, heap: 1 }];
export const stageOf = t => Math.max(0, Math.min(12, t >= 1 ? 12 : t > 0 ? Math.max(1, Math.floor(t * 12 + 1e-9)) : 0));
export function grow(progress) { const n = stageOf(+progress || 0), s = STAGE[n], p = new Pen(4, 31), X = 100, PY = 208, k = 1 + n * .022, top = PY - 46 * k; p.c = p.cd = p.ct = '-';
  p.flat(`M${X - 46} ${PY + 2}Q${X} ${PY - 5} ${X + 50} ${PY + 3}Q${X + 30} ${PY + 9} ${X} ${PY + 8}Q${X - 40} ${PY + 8} ${X - 46} ${PY + 2}Z`, INK, .16);
  if (s.stake) { p.box(X + 11, top - (s.h ? s.h + 12 : 50), 5, 80, '#C98A4B', { s: 1.8 }); p.line(`M${X + 1} ${top - 22}Q${X + 8} ${top - 28} ${X + 15} ${top - 22}`, C.sky, 3); }
  if (s.h) { const h = s.h, r = s.r, y = top - h - r * .56, w = 3 + r * .065; p.cut(`M${X - w * 1.5} ${top + 8}Q${X - w} ${top - h * .5} ${X - w} ${top - h}L${X - r * .4} ${y + r * .1}L${X - r * .3} ${y}L${X} ${top - h - 6}L${X + r * .34} ${y - r * .1}L${X + r * .44} ${y}L${X + w} ${top - h + 2}Q${X + w} ${top - h * .5} ${X + w * 1.5} ${top + 8}Z`, G.bark, { s: 2 });
    p.sway(X, top, () => { p.cut(leafy(X, y, r * .94, r * .82, 11 + s.n, p.r), G.deep, { s: 3.4 }); const cl = [[-.3, -.12, .56], [.4, -.2, .48], [-.02, -.46, .46], [-.46, .26, .4], [.44, .3, .42], [.02, .2, .5]]; for (let i = 0; i < s.n; i++) { const [a, b, q] = cl[i]; p.cut(leafy(X + a * r, y + b * r, r * q, r * q * .82, 9, p.r), i % 2 ? mix(G.mid, G.pale, .3) : G.mid, { s: 2 }); } if (s.n > 1) p.cut(leafy(X - r * .34, y - r * .42, r * .28, r * .22, 7, p.r), G.pale, { s: 1.4 }); if (s.n > 3) p.cut(leafy(X + r * .4, y - r * .34, r * .2, r * .16, 7, p.r), '#9BD14B', { s: 1.2 });
      const N = (s.ripe || 0) + (s.green || 0) + (s.bloom || 0), sp = Array.from({ length: N }, (_, i) => { const a = i * 2.4 + .7, q = N < 4 ? .5 : .14 + .72 * Math.sqrt((i + .4) / N); return [X + Math.cos(a) * r * q * .92, y + Math.sin(a) * r * q * .8 + 2]; }); let i = 0; const next = () => sp[i++ * 7 % N]; // 7 shares no factor with any N used above
      for (let j = 0; j < (s.ripe || 0); j++) { const [a, b] = next(); stampFruit(p, a, b, n === 12 ? 1.02 : .96, 'apple'); } for (let j = 0; j < (s.green || 0); j++) { const [a, b] = next(); p.blob(a, b, 4.6, 4.8, '#B5DB62', { s: 1.4 }); p.dot(a - 1.4, b - 1.4, 1.2, '#E6F5B8'); }
      for (let j = 0; j < (s.bloom || 0); j++) { const [a, b] = next(); for (let z = 0; z < 5; z++) p.dot(a + Math.cos(z * 1.257) * 4.2, b + Math.sin(z * 1.257) * 4.2, 3, z % 2 ? '#FFFFFF' : '#FFD9E1'); p.dot(a, b, 2.2, C.sun); } }, { deg: .9, sec: 5 });
    if (s.bird) bird(p, X + (n === 12 ? 52 : 46), y - r * .86, .46, C.sky, -1); }
  if (s.sprout) { const h = [0, 16, 30, 46][s.sprout]; p.sway(X, top, () => { p.cut(`M${X - 2.6} ${top + 6}Q${X - 4} ${top - h * .5} ${X - 1} ${top - h}L${X + 2.4} ${top - h}Q${X + 1} ${top - h * .5} ${X + 3} ${top + 6}Z`, G.mid, { s: 1.6 }); leaf(p, X, top - h + 2, 24 + s.sprout * 3, 10, -34, G.pale); leaf(p, X, top - h + 2, 22 + s.sprout * 3, 10, -146, G.mid); if (s.sprout > 1) { leaf(p, X, top - h * .5, 20, 8, -14, G.mid); leaf(p, X, top - h * .42, 18, 8, -168, G.pale); } if (s.sprout > 2) { leaf(p, X, top - h, 20, 7, -82, '#9BD14B'); leaf(p, X, top - h * .24, 17, 7, -20, G.pale); } }, { deg: 2, sec: 4 }); }
  pot(p, X, PY, k, { soil: 1 });
  if (s.seed || s.crack) p.cut(`M${X - 20 * k} ${top + 2}Q${X} ${top - 11} ${X + 20 * k} ${top + 2}Q${X} ${top + 6} ${X - 20 * k} ${top + 2}Z`, G.soil, { s: 0, e: 0 });
  if (s.seed) { p.at(X, top - 7, 1, () => { p.cut('M0-13Q9-4 7 4Q4 10 0 10Q-5 10-7 4Q-9-4 0-13Z', '#8A4B2C', { s: 1.8 }); p.line('M-2-5Q-4 0-3 4', lit('#8A4B2C', .4), 1.8); }, { r: 24 }); p.cut(`M${X - 12} ${top + 1}Q${X} ${top - 5} ${X + 12} ${top + 1}L${X + 10} ${top + 4}L${X - 10} ${top + 4}Z`, G.soil, { s: 0, e: 0 }); }
  if (s.crack) { p.line(`M${X - 1} ${top - 3}Q${X - 3} ${top - 14} ${X + 4} ${top - 17}Q${X + 9} ${top - 17} ${X + 8} ${top - 11}`, G.pale, 4.6); p.line(`M${X - 10} ${top - 1}L${X - 5} ${top - 4}M${X + 8} ${top - 2}L${X + 12} ${top}`, lit(G.soil, .34), 2); }
  if (n < 4) { can(p, X + 62, PY + 2, .62, { f: -1 }); if (!n) drops(p, [[X + 26, top - 14], [X + 19, top - 3]], C.sky, .7); }
  if (s.heap) [[-64, -6], [-50, -7], [-57, -18], [60, -6]].forEach(([a, b]) => stampFruit(p, X + a, PY + b, .96, 'apple'));
  return p; }
