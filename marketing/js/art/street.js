// The home page: a street market at the foot of some flats. Forty balconies, one for each lesson, in columns above the stall they belong to.
import { C, INK, Pen, mix, dim, rect } from './paper.js';
import { tiny, leafy, G } from './plants.js';
import { person } from './people.js';
import { cloud, sun } from './places.js';
import { bird, cat } from './things.js';
import { stall, shoppers } from './stalls.js';

// Where things are, for the wide picture and the phone one.
export const WIDE = { w: 1200, h: 620, k: 1, at: i => [78 + i * 149.2, 588], ground: 534, rows: [66, 129, 192, 255, 318], bh: 46, tk: .42, lod: 3, bunt: 366, spot: j => [5 - j, 0, 66] };
const PHONE = { w: 390, h: 390, k: .6, at: i => [51 + i % 4 * 96, i < 4 ? 246 : 376], ground: 216, rows: [32, 63, 94], bh: 24, tk: .21, lod: 4, bunt: 122, spot: j => [[2, -11.5, 19], [2, 11.5, 19], [1, -11.5, 19], [1, 11.5, 19], [0, 0, 32]][j - 1] }; // three floors: two balconies, two, then one on top
export function stallBoxes(narrow) { const L = narrow ? PHONE : WIDE, q = L.k; return Array.from({ length: 8 }, (_, i) => { const [x, y] = L.at(i); return { x: Math.round(x - 70 * q), y: Math.round(y - 208 * q), w: Math.round(140 * q), h: Math.round(214 * q) }; }); }

const BLOCKS = [[0, 2, '#F4B79C', -8], [2, 5, '#BBD8EC', 0], [5, 6, '#F3D489', -14], [6, 8, '#C9B8EA', -4]]; // first column, last, card, roof lift
// layout is only for the cover pictures, which need the same street in other shapes.
export function drawStreet(state = {}, layout) { const nar = !layout && !!state.narrow, L = layout || (nar ? PHONE : WIDE), p = new Pen(1, 7), done = state.done || {}, cur = Math.max(1, Math.min(40, state.current || 1)), here = Math.ceil(cur / 5); p.c = p.cd = p.ct = '-'; // stalls sit in groups with their own part, so colours go out plain
  const { w, h } = L, all = Array.from({ length: 40 }, (_, i) => i + 1).every(n => done[n]), col = nar ? i => 27 + i * 48 : i => L.at(i)[0], half = nar ? 24 : 74.6, R0 = L.rows[0], step = L.rows[1] - R0;
  p.flat(rect(0, 0, w, h), mix(C.sky, '#FFFFFF', .5), undefined, 0); sun(p, w * .41, nar ? 16 : 34, nar ? 13 : 26); cloud(p, w * .12, nar ? 12 : 22, nar ? .3 : .6); cloud(p, w * .72, nar ? 14 : 26, nar ? .34 : .7); cloud(p, w * .9, nar ? 10 : 18, nar ? .22 : .44);
  // the flats
  const rail = nar ? 10 : 15; BLOCKS.forEach(([a, b, c, up], B) => { const x0 = B ? col(a) - half : -6, x1 = B < 3 ? col(b - 1) + half : w + 6, y0 = R0 - (nar ? 14 : 26) + up * (nar ? .5 : 1); p.box(x0, y0, x1 - x0, h, c, { s: nar ? 2 : 4 }); p.box(x0 - 3, y0 - (nar ? 3 : 6), x1 - x0 + 6, nar ? 6 : 11, dim(c, .16), { s: nar ? 1.4 : 2.6 });
    const win = (on, lamp, W) => p.sym((on ? 'wo' : lamp ? 'wl' : 'wn') + B + 'w' + W, () => { const H = L.bh; p.box(-W / 2 + 3, -H, W - 6, H, C.paper, { s: 1.2, e: 0 }); p.box(-W / 2 + 6, -H + 3, W - 12, H - 3, on || lamp ? '#FFD86B' : mix(c, '#4A5A86', .62), { s: 0, e: 0 }); p.box(-1.2, -H + 2, 2.6, H, C.paper, { s: 0, e: 0 }); });
    const bal = W => p.sym('ba' + B + 'w' + W, () => { p.box(-W / 2 - 2, -rail, W + 4, rail + 2, mix(c, '#FFFFFF', .62), { s: nar ? 1.4 : 2.4 }); if (!nar) for (let i = 1; i < 7; i++) p.line(`M${-W / 2 + i * W / 7} ${-rail + 4}L${-W / 2 + i * W / 7} -2`, dim(c, .1), 2); });
    for (let i = a; i < b; i++) for (let j = 5; j > 0; j--) { const n = i * 5 + j, [r, dx, W] = L.spot(j), x = col(i) + dx, y = L.rows[r] + up * (nar ? .5 : 1) * .5 + step * .62, on = !!done[n]; p.stamp(win(on, n === cur, W), x, y - 2); // lessons climb the building from the bottom up
      if (on) p.stamp(tiny(p, ['apple', 'lemon', 'pear'][n % 3], C.tomato, L.tk, 4), x + (n % 2 ? -1 : 1) * (nar ? (r ? 1 : 6) : 13.2), y - 1); else if (n === cur) { p.lod = nar ? 4 : 2.4; person(p, 'mina', { x, y: y + (nar ? 11 : 26), k: nar ? .11 : .21, nolegs: 1, noa: nar ? 1 : 0, mood: 'grin', f: 1, a: [44, -270, 1], ha: 'open', hi: 'a', b: [40, -140, -1] }); p.lod = 1; } p.stamp(bal(W), x, y); } });
  // life on the roofs
  if (!nar) { const t = col(5), y = R0 - 46; p.line(`M${col(2) - 40} ${R0 - 30}L${col(2) - 40} ${R0 - 54}M${col(3) + 20} ${R0 - 30}L${col(3) + 20} ${R0 - 54}M${col(2) - 40} ${R0 - 52}Q${col(2) + 60} ${R0 - 44} ${col(3) + 20} ${R0 - 52}`, INK, 2); [[-14, C.tomato, 20], [14, C.paper, 24], [44, C.sun, 18], [72, C.teal, 22], [102, C.coral, 18], [130, C.paper, 24]].forEach(([x, c, q]) => p.box(col(2) + x, R0 - 49, 18, q * .72, c, { s: 1.4 })); p.box(t - 26, y - 14, 46, 24, dim('#F3D489', .24), { s: 2.4 }); p.box(t - 30, y - 18, 54, 6, dim('#F3D489', .4), { s: 1.6 }); cat(p, col(7) - 20, R0 - 33, .42, '#E58A3A', -1); bird(p, col(0) + 40, R0 - 44, .42, C.grape, 1); }
  if (all) { const pal = [C.tomato, C.sun, C.sky, C.leaf, C.coral, C.grape, C.paper]; for (let q = 0; q < (nar ? 1 : 2); q++) { const n = nar ? 18 : 34, y = L.bunt + q * 8; p.line(`M-4 ${y - 6}Q${w / 2} ${y + (nar ? 14 : 22)} ${w + 4} ${y - 6}`, INK, 1.6); for (let i = 0; i < n; i++) { const u = (i + .5) / n, x = u * w, Y = y - 6 + 2 * u * (1 - u) * (nar ? 20 : 28), z = nar ? 6 : 10; p.poly([[x - z, Y], [x + z, Y], [x, Y + z * 1.7]], pal[(i + q * 3) % 7], { s: 1.2, e: 0 }); } } }
  // the ground
  const gy = L.ground, pave = '#F7E6CB'; p.cut([['M', -10, gy], ['L', w + 10, gy], ['L', w + 10, h + 10], ['L', -10, h + 10], ['Z']], pave, { s: 3 }); const q = []; for (let i = 0; i < (nar ? 9 : 16); i++) for (let r = 0; r < (nar ? 4 : 2); r++) if ((i * 3 + r * 5) % 4 < 2) q.push(...rect((i + r % 2 * .5) * (nar ? 46 : 78), gy + 10 + r * (nar ? 48 : 42), nar ? 36 : 62, nar ? 14 : 22)); p.flat(q, dim(pave, .06));
  const bush = p.sym('bu', () => { const z = L.k; p.cut(leafy(0, -14 * z, 26 * z, 18 * z, 11, p.r), G.mid, { s: 2 }); p.cut(leafy(-6 * z, -18 * z, 14 * z, 10 * z, 8, p.r), G.pale, { s: 1 }); }); for (let i = 0; i < (nar ? 5 : 9); i++) p.stamp(bush, nar ? 3 + i * 96 : 3 + i * 149.2, gy + (nar ? 8 : 12));
  // the stalls, back row first on a phone
  const st = Array.from({ length: 8 }, (_, i) => { const n = [1, 2, 3, 4, 5].filter(j => done[i * 5 + j]).length; return { n, full: n === 5, open: n > 0 || i + 1 <= here, cur: i + 1 === here && n < 5, lod: L.lod }; });
  for (let i = 0; i < 8; i++) { const [x, y] = L.at(i); p.g(`data-part="${i + 1}"`, () => p.at(x, y, L.k, () => { stall(p, i + 1, st[i]); if (st[i].full) shoppers(p, i + 1, st[i]); if (st[i].cur && i) p.sway(0, -216, () => p.at(0, -218, 1, () => p.cut('M-19-18L19-18L19 0L0 19L-19 0Z', C.paper, { s: 3 }).cut('M-12-12L12-12L12-2L0 11L-12-2Z', C.tomato, { s: 0, e: 0 })), { kind: 'bob', deg: 5, sec: .9 }); })); }
  return { p, w, h }; }
