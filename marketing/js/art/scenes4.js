// Part 4, Make the offer.
import { C, INK, mix, dim, lit } from './paper.js';
import { person, hand } from './people.js';
import { tree, fruit, leafy, G } from './plants.js';
import * as T from './things.js';
import { stage, land, door, awning, cloud, inside } from './places.js';

export const part4 = {
  // Sixteen: what they would miss, cut clean out of the picture.
  16(p, o) { const wall = mix(p.c, '#FFFFFF', .5); stage(p, wall, () => { for (let r = 0; r < 8; r++) for (let i = 0; i < 9; i++) p.line(`M${14 + i * 78 + r % 2 * 38} ${26 + r * 40}L${58 + i * 78 + r % 2 * 38} ${26 + r * 40}`, lit(wall, .34), 2.4); p.box(-10, 322, 660, 90, p.cd, { s: 3 }); p.box(330, 308, 260, 22, mix(p.ct, '#FFFFFF', .4), { s: 3 }); });
    door(p, 512, 308, 76, 168, C.coral);
    const cv = leafy(390, 142, 66, 58, 15, () => .5, .2);
    if (o.done) tree(p, 384, 330, 1.5, { fruit: 8, sway: 1 }); else { const inner = mix(p.cd, INK, .8), low = C.paper, pt = 'M334 246L434 246L430 264L422 264L408 330L360 330L346 264L338 264Z', tk = 'M378 180L392 180L393 250L376 250Z'; for (const q of [pt, tk, cv]) p.cut(q, inner, { s: 0, e: 0, w: 0 }); for (const q of [pt, cv]) p.clip(q, () => p.at(10, 13, 1, () => { p.flat(q, low, undefined, 0); })); p.line('M338 264L346 264L360 330L408 330L422 264', lit(wall, .6), 1.6); }
    p.line('M310 352Q384 366 462 352', dim(p.cd, .4), 3);
    p.lod = 1.4; person(p, 'emeka', { x: 72, y: 378, k: .94, f: 1, mood: 'worry', a: [-34, -124, 1], b: [60, -134, -1], tilt: 5, eyes: [3, 1] }); person(p, 'ngozi', { x: 170, y: 382, k: .92, f: 1, mood: 'worry', eyes: [3, 1], a: [6, -236, 1], hi: '', b: [40, -130, -1], ha: 'mitt' });
    person(p, 'obi', { x: 250, y: 384, k: .98, f: 1, mood: 'flat', eyes: [3, -1], a: [-30, -120, 1], b: [92, -196, -1], hb: 'open', l: [-26, 0] }); person(p, 'ada', { x: 474, y: 386, k: 1, f: -1, mood: 'worry', eyes: [3, -1], a: [-30, -130, 1], b: [40, -140, -1], tilt: -6 }); person(p, 'tobe', { x: 312, y: 388, k: 1, f: 1, mood: 'open', eyes: [3, -3], a: [70, -240, 1], ha: 'point', b: [34, -120, -1] }); p.lod = 1; },
  // Seventeen: the middle one looks fair because of its neighbours.
  17(p, o) { stage(p, p.cd, () => { p.box(34, 66, 572, 306, mix(p.ct, '#FFFFFF', .35), { s: 0, e: 0 }); p.flat('M34 66L606 66L606 104L34 104Z', mix(p.c, '#FFFFFF', .5)); for (const [x, y, w, h, c] of [[196, 312, 104, 70, C.coral], [320, 284, 124, 100, C.sun], [466, 250, 126, 130, C.grape]]) { p.box(x, y, w, h, c, { s: 4 }); p.box(x - 7, y - 11, w + 14, 15, lit(c, .3), { s: 3 }); } p.flat('M470 66L540 66L390 372L320 372Z', '#FFFFFF', .22); p.flat('M570 66L596 66L446 372L420 372Z', '#FFFFFF', .22); });
    // a twig, a tree, a monument
    tree(p, 234, 302, .84, { bare: 2, pot: { kind: 'plain', c: '#A9A2B0' } }); p.leaf(214, 220, 12, 5, 160, G.pale); T.coinStack(p, 278, 302, 1, .85); tree(p, 366, 274, 1.02, { fruit: o.done ? 9 : 5, sway: 1 }); T.coinStack(p, 420, 274, 4, .9);
    tree(p, 530, 240, .84, { fruit: 2, r: 34, tall: 16, pot: { kind: 'posh' } }); p.cut('M484 242L484 150Q486 106 530 104Q574 106 576 150L576 242Z', '#FFFFFF', { s: 0, e: 0, a: .3 }); p.line('M484 242L484 150Q486 106 530 104Q574 106 576 150L576 242M496 152Q498 128 514 120', '#FFFFFF', 3); p.blob(530, 100, 6, 6, C.gold); p.box(474, 236, 112, 8, C.gold, { s: 3 }); [[-36, 11], [-2, 14], [32, 9]].forEach(([dx, n]) => T.coinStack(p, 530 + dx, 378, n, .85));
    awning(p, 20, 12, 600, 40, p.c, C.paper, { flutter: 1, n: 18, in: 10 });
    inside(p, () => { person(p, 'zara', { x: 108, y: 440, k: 1.22, f: 1, turn: .95, tilt: 7, mood: 'side', eyes: [3, -1], a: [34, -206, 1], ha: 'fist', b: [10, -170, 1], bo: 1, hb: 'mitt', ga: -50 }); }); },
  // Eighteen: one small slice out of the pot, and the fruit all rolls away.
  18(p, o) { stage(p, p.ct, () => { land(p, [[-20, 250], [200, 246], [380, 290], [520, 352], [660, 396]], p.c); land(p, [[-20, 330], [150, 322], [330, 360], [480, 404], [660, 430]], dim(p.c, .2)); });
    // the big tree
    p.at(300, 290, 1.75, () => { tree(p, 0, 0, 1, { fruit: o.done ? 9 : 2, r: 44, tall: 40, sway: 1, pot: 0 });
      p.cut('M4-38L18-40Q20-20 14-1L2 0Q-4-20 4-38Z', G.soil, { s: 2 }); p.line('M17-38Q19-20 13.5-3', mix(G.soil, '#FFFFFF', .3), 1.4); [[11, -30], [10, -20], [13, -14], [9, -8], [14, -25]].forEach(([x, y]) => p.dot(x, y, 1.3, mix(G.soil, '#FFFFFF', .34)));
      p.cut('M-22-38L3-38Q-1-28 5-19Q0-9 3 0L-16 0Z', C.tomato, { s: 3 }); p.flat('M-20.5-29L-14-21L-7-29L0-21L1.2-22.4Q1.6-18 3.4-15.4L0-12L-7-20L-14-12L-19.3-19Z', C.paper);
      p.cut('M-26-46L6-46Q1-41 4-35L-24-35Z', mix(C.tomato, '#FFF8E8', .12), { s: 1.8 }); });
    // the slice, like cake
    p.at(404, 302, 1.75, () => { p.cut('M-9-24L14-22L10 7Q-1 4-7-3Z', C.tomato, { s: 3 }); p.flat('M-9-24L-4-24L-3 1L-7-3Z', G.soil); p.cut('M-11-31L17-28L15-17L-10-20Z', lit(C.tomato, .12), { s: 1.6 }); p.flat('M-4-13L1-5L7-12L12-5L11.6 0L7-5L2 2L-3-6Z', C.paper); }, { r: 14 });
    [[438, 300, 1.35, 40], [488, 330, 1.35, 100], [540, 352, 1.35, 160], [590, 378, 1.35, 220]].forEach(([x, y, k, r]) => { fruit(p, x, y - 8, k, 'apple', { r, leaf: 0 }); p.line(`M${x - 24} ${y - 26}Q${x - 18} ${y - 22} ${x - 16} ${y - 18}M${x - 34} ${y - 18}Q${x - 28} ${y - 14} ${x - 25} ${y - 9}`, p.cd, 2.4); }); fruit(p, 634, 376, 1.2, 'apple', { r: 260, leaf: 0 });
    person(p, 'idris', { x: 118, y: 372, k: 1.06, f: 1, lean: 8, mood: o.done ? 'smile' : 'open', eyes: [3, 2], l: [-30, 0], r: [30, 4], a: [86, -150, 1], b: [104, -212, -1], ha: 'open', hb: 'open' });
    T.scissors(p, 246, 352, .78, -12, 14); },
  // Nineteen: four set off, two keep going, then one. Mina is still looking for the rest.
  19(p, o) { stage(p, p.ct, () => { p.blob(566, 112, 130, 120, lit(C.sun, .3), { s: 0, e: 0, n: 13 }); cloud(p, 70, 60, .8); cloud(p, 250, 40, .55); for (const [x, y, c] of [[466, 172, p.c], [340, 246, dim(p.c, .12)], [214, 318, p.c]]) { p.box(x, y, 660 - x, 240, c, { s: 4 }); p.box(x - 7, y - 12, 668 - x, 18, lit(c, .42), { s: 3 }); p.line(`M${x + 14} ${y + 24}L${x + 70} ${y + 24}M${x + 24} ${y + 42}L${x + 52} ${y + 42}`, dim(c, .14), 3); } p.box(-10, 378, 660, 30, p.cd, { s: 2 }); });
    p.lod = 3.2; person(p, 'harb', { x: 44, y: 384, k: .58, f: -1, mood: 'flat', l: [-30, -3, -1, 12], r: [30, 0] }); person(p, 'yusuf', { x: 90, y: 384, k: .6, f: -1, mood: 'side', l: [-28, 0], r: [26, 0], a: [34, -196, 1], mid: () => T.phone(p, 38, -206, .6, { r: 10 }) }); person(p, 'sam', { x: 136, y: 384, k: .6, f: 1, mood: 'worry', a: [14, -250, 1], b: [36, -124, -1], eyes: [2, -3] }); person(p, 'emeka', { x: 178, y: 384, k: .62, f: 1, mood: 'open', l: [-24, 0], r: [38, -58, -1], a: [30, -120, 1], b: [44, -130, -1], lean: 6 });
    person(p, 'singh', { x: 252, y: 306, k: .62, f: 1, hip: [0, -52], l: [44, 10, -1], r: [60, 8, -1], a: [42, -112, 1], b: [54, -92, -1], lean: 14, tilt: 14, mood: 'worry', eyes: 'shut' }); person(p, 'walter', { x: 316, y: 308, k: .62, f: 1, lean: 26, tilt: -14, a: [14, -88, -1], b: [42, -90, -1], l: [-20, 0], r: [24, 0], mood: 'open' }); if (o.done) person(p, 'noor', { x: 388, y: 235, k: .6, f: 1, mood: 'grin' });
    person(p, 'lena', { x: 438, y: 234, k: .64, f: 1, mood: 'grin', l: [-28, 0], r: [44, -96, -1], a: [-40, -170, 1], b: [64, -230, -1], hb: 'open', lean: 10 }); p.lod = 1;
    // the prize, and the shopkeeper counting who is left
    tree(p, 590, 162, .74, { fruit: o.done ? 8 : 5, sway: 1 }); person(p, 'mina', { x: 524, y: 161, k: .46, f: -1, mood: o.done ? 'grin' : 'side', eyes: [2, 2.4], lean: 8, a: [46, -262, 1], b: [42, -120, -1], ga: 20 }); },
  // Twenty: the swap on the doorstep, so close you only see the hands. The street sees it too.
  20(p, o) { const br = mix(p.c, '#FFFFFF', .56); stage(p, lit(C.sky, .5), () => { cloud(p, 320, 48, .8); p.lod = 1.7; [['mei', 180, .62, 1], ['ngozi', 392, .66, -1], ['lena', 466, .6, -1]].forEach(([w, x, k, f], i) => person(p, w, { x, y: 322 - i % 2 * 12, k, f, nolegs: 1, mood: ['grin', 'open', 'grin'][i], eyes: [2, 2], noa: 1, nob: 1 })); p.lod = 1; for (let i = 0; i < 14; i++) p.cut(`M${-8 + i * 48} 400L${-8 + i * 48} 196L${14 + i * 48} 178L${36 + i * 48} 196L${36 + i * 48} 400Z`, i % 2 ? br : lit(br, .3), { s: 2 }); p.box(-10, 226, 660, 13, br, { s: 2 }); });
    T.bubble(p, 116, 74, 76, 56, { tail: [.34, 20, 22], draw: () => tree(p, 0, 24, .32, { simple: 1, fruit: 4, fk: 1.3, pot: { band: 0 } }) }); T.bubble(p, 520, 70, 76, 56, { tail: [-.3, 24, -22], draw: () => tree(p, 0, 24, .32, { simple: 1, fruit: 4, fk: 1.3, pot: { band: 0 } }) }); if (o.done) T.bubble(p, 420, 52, 70, 50, { tail: [0, 18, -4], draw: () => tree(p, 0, 22, .29, { simple: 1, fruit: 4, fk: 1.3, pot: { band: 0 } }) });
    inside(p, () => { // two people, too close to fit
      const tw = (x, f, fn) => p.at(x, 426, 1, fn, { f });
      tw(30, 1, () => { p.cut('M-60 20L-60-300Q10-330 64-300Q92-280 88-220L96 20Z', '#E9DCC6', { s: 6 }); p.cut('M-60 20L-60-230L40-244L54-190L92-178L104 20Z', C.leaf, { s: 5 }); p.limb([[22, -240], [12, -306]], [8, 8], dim(C.leaf, .2), { s: 2 }); p.cut('M-30-80L66-84L64 20L-30 20Z', dim(C.leaf, .16), { s: 3 }); p.cut('M26-112L42-114L44-60L22-60Z', C.tomato, { s: 2 }); });
      tw(612, -1, () => { p.cut('M-60 20L-60-290Q10-320 62-290Q88-272 84-210L88 20Z', C.paper, { s: 6 }); p.cut('M-60 20L-60-290Q10-320 62-290Q88-272 84-210L88 20L30 20L34-190Z', '#C98B2B', { s: 5 }); [-150, -100, -50].forEach(y => p.blob(44, y, 7, 7, dim('#C98B2B', .45), { s: 2 })); }); });
    tree(p, 278, 346, 1.4, { fruit: o.done ? 9 : 7, sway: 1 }); tree(p, 424, 372, 1.12, { bare: 1, pot: { c: '#9FB0BF', kind: 'plain' } });
    inside(p, () => { const arm = (q, w, c, sk, kind, deg, f, k = 2) => { p.limb(q, w, c, { s: 5 }); const b = q[q.length - 1], a = q[q.length - 2], d = Math.atan2(b[1] - a[1], b[0] - a[0]) * 57.3; p.at(b[0], b[1], 1, () => p.cut('M-12-20L7-19L7 19L-12 20Z', dim(c, .16), { s: 1.6 }), { r: d }); p.at(b[0], b[1], 1, () => hand(p, 0, 0, deg, sk, kind, k), { f }); };
      arm([[20, 190], [110, 344], [196, 330]], [32, 26, 20], '#E9DCC6', '#7B4A32', 'mitt', -8, 1); arm([[640, 250], [560, 320], [488, 350]], [30, 25, 20], '#C98B2B', '#F7CDAE', 'mitt', 14, -1); arm([[620, 190], [500, 236], [350, 300]], [30, 24, 18], dim('#C98B2B', .08), '#F7CDAE', 'palm', 14, -1, 1.8); }); },
};
