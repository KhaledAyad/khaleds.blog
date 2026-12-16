// Little fruit trees, their pots, and the fruit.
import { C, mix, dim, lit } from './paper.js';

export const G = { mid: '#159A58', deep: '#0B6B45', pale: '#4FBE6A', lime: '#9BD14B', bark: '#7A4A2E', soil: '#4A2B2A', dry: '#B98A55' };
export const FRUIT = { apple: C.tomato, lemon: '#FFCF33', pear: '#C3D23F', plum: C.grape, orange: '#FF8A2B' };

// A clump of leaves: the edge is all leaf tips, leaning the same way round.
export function leafy(x, y, rx, ry, n, r, tip = .24, lean = .55) { const o = [], a0 = r() * 6.28; const P = (i, q, off = 0) => { const a = a0 + (i + off) / n * 6.2832; return [x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q]; }; o.push(['M', ...P(0, 1)]);
  for (let i = 0; i < n; i++) { const t = 1 + tip * (.75 + r() * .5); o.push(['Q', ...P(i, 1 + tip * .95, .12), ...P(i, t, lean)], ['Q', ...P(i, 1 + tip * .35, .86), ...P((i + 1) % n, 1 - r() * .04, i + 1 === n ? 0 : 0)]); } o.push(['Z']); return o; }
// A folded leaf: one half catches the light.
export function leaf(p, x, y, len, wd, r, c, o) { p.at(x, y, 1, () => { p.cut(`M0 0Q${len * .3} ${-wd} ${len} 0Q${len * .42} ${wd * .9} 0 0Z`, c, { s: 1.4, e: .7, w: .3, ...o }); p.flat(`M0 0Q${len * .3} ${-wd} ${len} 0Q${len * .45} ${-wd * .1} 0 0Z`, lit(c, .22), undefined, .2); }, { r }); return p; }
export function fruit(p, x, y, k, kind = 'apple', o = {}) { const c = o.c || FRUIT[kind], s = { s: o.s ?? 1.8, e: .9, w: .3 }; p.at(x, y, k, () => {
  if (o.stem !== 0) p.line('M0-8Q1-13 4-15', G.bark, 2);
  if (kind === 'lemon') p.cut('M-13 1Q-11-3-9-5Q-3-11 5-8Q10-6 14-1Q11 2 9 5Q3 11-5 8Q-10 6-13 1Z', c, s);
  else if (kind === 'pear') p.cut('M0-13Q5-13 5-6Q10 0 9 6Q6 12 0 12Q-7 12-9 6Q-10 0-5-6Q-5-13 0-13Z', c, s);
  else p.cut('M0-7.5Q6-12 10-6Q13 1 7 8Q3 11 0 9Q-3 11-7 8Q-13 1-10-6Q-6-12 0-7.5Z', c, s);
  p.flat(kind === 'pear' ? 'M-6 4Q-6-2-2-6Q-3 0-3 6Q-5 7-6 4Z' : 'M-8 0Q-8-6-3-7Q-5-2-5 4Q-8 4-8 0Z', lit(c, .45), undefined, .2);
  if (o.leaf !== 0) leaf(p, 2, -11, 12, 5, -18, G.pale, { s: .8 }); }, { r: o.r || 0 }); return p; }

// The Pocket Orchard pot: a tapered red pot with a cut zigzag band. The one thing that never changes.
export function pot(p, x, y, k = 1, { c = C.tomato, band = C.paper, kind = 'po', soil = 1 } = {}) { p.at(x, y, k, () => {
  if (kind === 'posh') { p.cut('M-20-52L20-52Q17-30 24-14Q22-4 12 0L-12 0Q-22-4-24-14Q-17-30-20-52Z', '#F7F1E6', { s: 2.6 }); p.cut('M-24-58L24-58L22-49L-22-49Z', C.gold, { s: 1.6 }); p.line('M-12-44Q-9-22-13-6M0-44L0-4M12-44Q9-22 13-6', '#DDD0BC', 1.5); return; }
  if (kind === 'plain') { p.cut('M-21-40L21-40L16 0L-16 0Z', c, { s: 2.4 }); p.cut('M-23-45L23-45L22-36L-22-36Z', dim(c, .14), { s: 1.4 }); return; }
  if (soil) p.flat('M-21-46Q0-53 21-46L20-38L-20-38Z', G.soil);
  p.cut('M-22-38L22-38L16 0L-16 0Z', c, { s: 2.6 });
  if (band) p.flat('M-20.5-29L-14-21L-7-29L0-21L7-29L14-21L20.5-29L19.3-19L14-12L7-20L0-12L-7-20L-14-12L-19.3-19Z', band, undefined, .5);
  p.cut('M-26-46L26-46L24-35L-24-35Z', mix(c, '#FFF8E8', .12), { s: 1.8 }); }); return p; }

export function stampFruit(p, x, y, k, kind, leafy = true) { const q = Math.round(k * p.k() * 20) / 20, id = p.sym('f' + kind + (leafy ? 'l' : '') + Math.round(q * 100), () => fruit(p, 0, 0, q, kind, { leaf: leafy ? 1 : 0, stem: leafy ? 1 : 0, s: 1.6 })); const [X, Y] = p.pt(x, y); p.out.push(`<use href="#${id}" x="${Math.round(X * 10) / 10}" y="${Math.round(Y * 10) / 10}"/>`); }
// o: kind, k, pot, fruit (how many), green (palette), tall (trunk), r (spread), bare (dead), dry (droopy)
export function tree(p, x, y, k = 1, o = {}) { const kind = o.kind || 'apple', R = p.r, h = o.tall ?? 46, w = o.r ?? 40, n = o.fruit ?? 5, [sx, sy] = { pear: [.84, 1.2], lemon: [1.06, .92] }[kind] || [1, 1], gs = o.green || (kind === 'lemon' ? ['#0E7F52', '#2FAE5F', '#8FD05A'] : kind === 'pear' ? ['#2C8C4A', '#5FBF58', '#B5DB62'] : [G.deep, G.mid, G.pale]);
  p.at(x, y, k, () => { const top = -44 - h, cy = top - w * .62 * sy;
    if (o.pot !== 0) { p.flat('M-19-45L19-45L17-38L-17-38Z', G.soil); }
    const base = o.pot === 0 ? 0 : -42, body = () => {
      p.cut(`M-4.5 ${base}Q-2.5 ${(base + top) / 2} -4 ${top}Q-8 ${top - 14} -19 ${top - 24}L-15 ${top - 27}Q-5 ${top - 18} -1 ${top - 12}Q3 ${top - 26} 13 ${top - 34}L16.5 ${top - 31}Q6 ${top - 18} 4.5 ${top}Q2.5 ${(base + top) / 2} 5 ${base}Z`, G.bark, { s: 1.8 });
      if (o.bare) { p.line(`M-17 ${top - 25}Q-24 ${top - 36} -20 ${top - 46}M-15 ${top - 25}Q-30 ${top - 28} -36 ${top - 22}M14 ${top - 32}Q16 ${top - 46} 10 ${top - 54}M13 ${top - 31}Q26 ${top - 34} 32 ${top - 44}M1 ${top - 16}Q-2 ${top - 34} -4 ${top - 42}`, G.bark, 3); if (o.bare !== 2) { leaf(p, -36, top - 22, 15, 6, 105, G.dry); leaf(p, 32, top - 44, 14, 6, 70, G.dry); } return; }
      p.cut(leafy(-2, cy, w * .86 * sx, w * .74 * sy, o.lobes || 13, R), gs[0], { s: 3, w: .4 });
      p.cut(leafy(-w * .2 * sx, cy - w * .1, w * .6 * sx, w * .5 * sy, Math.round((o.lobes || 13) * .75), R), gs[1], { s: 1.8, w: .3 });
      if (!o.simple) { p.cut(leafy(w * .3 * sx, cy - w * .26 * sy, w * .4 * sx, w * .34 * sy, 8, R), gs[1], { s: 1.8, w: .3 }); p.cut(leafy(-w * .3 * sx, cy - w * .36 * sy, w * .27 * sx, w * .22 * sy, 7, R), gs[2], { s: 1.4, w: .3 }); leaf(p, w * .34, cy - w * .3, 13, 5, -40, gs[2]); leaf(p, w * .2, cy + w * .34, 13, 5, 25, gs[1]); }
      const sp = [[-.5, .18], [.42, .12], [-.04, -.2], [.05, .42], [-.36, -.46], [.46, -.42], [-.72, -.16], [.72, -.14], [.12, -.66], [-.3, .55], [.5, .5], [-.1, .1]]; for (let i = 0; i < n; i++) stampFruit(p, sp[i % 12][0] * w * sx, cy + sp[i % 12][1] * w * .92 * sy, (o.fk || .92) * (w / 40) ** .5, kind, !o.simple); };
    if (o.sway) p.sway(0, base, body, { deg: 1.6, sec: 4 + R() * 1.5 }); else body();
    if (o.pot !== 0) pot(p, 0, 0, 1, { soil: 0, ...(o.pot || {}) }); }, { r: o.rot || 0, f: o.f || 1 }); return p; }
// Cheap enough to stamp by the dozen.
export const tiny = (p, kind = 'apple', potc = C.tomato, k = .34, fruitN = 4) => p.sym('t' + kind + potc.slice(1) + Math.round(k * 100) + fruitN, () => tree(p, 0, 0, k, { kind, simple: 1, lobes: 10, fruit: fruitN, fk: 1.25, pot: { c: potc, band: k > .3 ? C.paper : 0 } }));
export function sprout(p, x, y, k = 1, o = {}) { p.at(x, y, k, () => { p.line('M0 0Q-2-12 1-24', G.mid, 3.4); leaf(p, 0, -22, 22, 9, -32, G.pale); leaf(p, 0, -20, 18, 8, -150, G.mid); if (o.pot !== 0) { /* pot is drawn by the caller */ } }); return p; }
export function grass(p, x, y, n = 4, c = G.mid) { for (let i = 0; i < n; i++) p.leaf(x + i * 5, y, 12 + p.rand(0, 9), 3, -90 + p.rand(-24, 24), c, { s: .8, e: .5 }); return p; }
export const bush = (p, x, y, rx, ry, c = G.mid, n = 16) => { p.cut(leafy(x, y, rx, ry, n, p.r), c, { s: 2.6, w: .4 }); p.cut(leafy(x - rx * .2, y - ry * .1, rx * .6, ry * .56, Math.round(n * .7), p.r), mix(c, '#9BD14B', .34), { s: 1.4, w: .3 }); return p; };
