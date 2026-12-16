// Part 1, How markets really work.
import { C, INK, mix, dim, lit, rect, oval, ribbon } from './paper.js';
import { person } from './people.js';
import { tree, pot, tiny, stampFruit, sprout } from './plants.js';
import * as T from './things.js';
import { stage, floor, land, cloud, inside } from './places.js';

const Z = '#8C2A1E';
export const part1 = {
  // One: the bit people see is small. Choosing and making are the roots.
  1(p, o) { stage(p, mix(p.c, C.sun, .5), () => { p.blob(548, 58, 30, 30, lit(C.sun, .4), { s: 2 }); cloud(p, 92, 54, .7); land(p, [[-20, 124], [180, 116], [330, 108], [480, 118], [660, 126]], Z, { s: 2 }); land(p, [[-20, 136], [180, 128], [330, 122], [480, 132], [660, 138]], mix(Z, INK, .34));
      // roots
      const rt = '#D9925A', r2 = '#B8703F'; [[[[326, 118], [292, 158], [262, 190], [276, 250], [262, 330], [282, 398]], [13, 12, 8, 6, 4, 1]], [[[334, 118], [384, 158], [398, 200], [384, 262], [400, 330], [388, 398]], [13, 11, 8, 6, 4, 1]], [[[322, 120], [240, 150], [150, 152], [70, 176], [22, 168]], [14, 10, 7, 4, 1]], [[[336, 120], [430, 148], [530, 150], [596, 172], [630, 160]], [14, 10, 7, 4, 1]], [[[329, 116], [336, 160], [322, 206], [334, 262]], [17, 14, 9, 2]]].forEach(([q, w], i) => p.cut(ribbon(q, w), i % 2 ? rt : r2, { s: 3 })); [[[[270, 200], [236, 196], [214, 180]], [5, 3, 1]], [[[392, 200], [420, 190], [446, 194]], [5, 3, 1]], [[[180, 150], [170, 168], [176, 182]], [4, 3, 1]], [[[500, 148], [512, 164], [504, 180]], [4, 3, 1]]].forEach(([q, w]) => p.cut(ribbon(q, w), rt, { s: 1.6 }));
      [[40, 190, 5], [286, 178, 6], [384, 210, 4], [616, 330, 7], [34, 372, 6], [318, 300, 4], [360, 378, 5], [606, 236, 4]].forEach(([x, y, r]) => p.blob(x, y, r, r * .8, mix(Z, '#FFFFFF', .12), { s: 0, e: 0 }));
      // three rooms under the ground
      const room = (x, y, rx, ry, fn) => { p.lod = 2.2; p.blob(x, y, rx + 9, ry + 9, mix(Z, INK, .56), { s: 0, e: 0, n: 13, j: .03 }); const id = oval(x, y, rx, ry, () => .5, 12, 0); p.cut(id, p.ct, { s: 0, e: 0 }); p.clip(id, fn); };
      room(142, 276, 122, 92, () => { p.cut('M0 350Q140 336 290 350L290 400L0 400Z', mix(p.c, '#FFFFFF', .5), { s: 0 }); person(p, 'mina', { x: 92, y: 356, k: .52, f: 1, hip: [0, -136], a: [34, -150, 1], b: [52, -158, -1], ha: 'fist', mood: 'smile', mid: () => T.book(p, 50, -166, .9, C.grape, 0, 1) }); person(p, 'walter', { x: 196, y: 356, k: .54, f: -1, mood: 'grin', a: [42, -196, 1], ha: 'open', b: [36, -120, -1] }); T.bubble(p, 150, 212, 62, 40, { tail: [.28, 12, 12], draw: () => { tree(p, 0, 16, .2, { bare: 2, pot: { band: 0 } }); } }); });
      room(502, 274, 112, 92, () => { p.cut('M380 350Q520 338 640 352L640 400L380 400Z', mix(p.c, '#FFFFFF', .5), { s: 0 }); T.table(p, 544, 306, 116, 50); pot(p, 548, 301, .86); T.parcel(p, 596, 301, 30, 24); sprout(p, 548, 262, .9); if (o.done) stampFruit(p, 566, 246, .7, 'apple'); person(p, 'idris', { x: 452, y: 360, k: .51, f: 1, lean: 6, a: [100, -182, 1], b: [112, -206, -1], ha: 'palm', hb: 'palm', mood: 'smile' }); });
      room(330, 318, 60, 52, () => { p.cut('M260 356L400 356L400 400L260 400Z', mix(p.c, '#FFFFFF', .5), { s: 0 }); T.scales(p, 330, 358, .56, -9, { left: (q, u, v) => T.coinStack(p, u, v, 2, .9), right: (q, u, v) => stampFruit(p, u, v - 8, 1, 'apple') }); }); });
    p.lod = 1; // the part everyone calls marketing
    tree(p, 330, 124, .62, { fruit: o.done ? 7 : 3, sway: 1, pot: 0 }); person(p, 'mina', { x: 268, y: 116, k: .3, f: -1, a: [50, -232, 1], b: [60, -220, -1], mood: 'open', over: () => T.megaphone(p, 64, -238, 1.1, -8, C.tomato) }); p.line('M214 48L196 40M210 58L188 58M214 68L196 76', Z, 2.6); },
  // Two: half asleep, hand on the one they know.
  2(p, o) { const k = p.c, mute = mix(p.c, '#FFFFFF', .3); stage(p, dim(p.c, .1), () => { const g = [mix(k, C.sun, .3), mix(k, C.sun, .45), mix(k, '#FFFFFF', .28)], plain = [0, 1, 2].map(i => p.sym('pl' + i, () => { tree(p, 0, 0, .74, { kind: ['apple', 'pear', 'lemon'][i], simple: 1, lobes: 10, fruit: 0, green: [g[i], lit(g[i], .18), lit(g[i], .3)], pot: { kind: 'plain', c: mute } }); }));
      [128, 252, 376].forEach((y, r) => { p.box(-10, y, 660, 14, dim(p.c, .42), { s: 5 }); for (let i = 0; i < 9; i++) if (!(r === 1 && i === 6)) p.stamp(plain[(i * 2 + r) % 3], 34 + i * 72 + (r % 2) * 6, y + 1); });
      tree(p, 476, 253, .92, { fruit: o.done ? 7 : 5, sway: 1 }); });
    person(p, 'lena', { x: 292, y: 408, k: 1.22, f: 1, l: [-36, -6, -1, 12], r: [26, 0], a: [34, -196, 1], b: [152, -160, 1], ha: 'fist', hb: 'mitt', gb: -6, eyes: o.done ? [2, 1] : 'shut', mood: o.done ? 'smile' : 'flat', turn: .2, tilt: 6, lean: 2, wear: { top: C.teal, stripe: 1 }, mid: () => T.phone(p, 50, -214, .74, { r: 14, c: C.sky }) });
    if (o.done) tree(p, 178, 352, .94, { kind: 'lemon', pot: 0, tall: 30, fruit: 7 }); T.bag(p, 176, 376, 1.05, C.sun); },
  // Three: a crowd each with one small tree, and one person under twenty.
  3(p, o) { stage(p, p.c, () => { [[-6, 118, 74], [66, 84, 60], [124, 130, 88], [210, 62, 70], [278, 104, 64], [340, 78, 92], [430, 126, 60], [488, 92, 78], [564, 54, 88]].forEach(([x, y, w], i) => { p.box(x, y, w, 220, i % 2 ? dim(p.c, .14) : dim(p.c, .07), { s: 1.4 }); const dk = [], lt = []; for (let r = 0; r < 4; r++) for (let q = 0; q < Math.floor(w / 24); q++) ((r * 3 + q + i) % 4 ? dk : lt).push(...rect(x + 10 + q * 23, y + 14 + r * 26, 11, 14)); p.flat(dk, dim(p.c, .26)); p.flat(lt, C.sun); });
      land(p, [[-20, 216], [160, 208], [380, 218], [660, 204]], mix(p.c, C.sun, .42)); land(p, [[-20, 318], [200, 308], [430, 320], [660, 306]], p.ct); });
    const t = tiny(p, 'apple', C.tomato, .5, o.done ? 5 : 2), t2 = tiny(p, 'lemon', C.teal, .5, o.done ? 4 : 1);
    const walk = (w, x, y, k, tr, m, up) => { p.lod = k < .6 ? 3.6 : 2.6; p.edge = k > .6; person(p, w, { x, y, k, f: 1, l: [-32, -3, -1, 14], r: [30, 0], a: up ? [62, -296, 1] : [30, -122, 1], hi: up ? 'a' : undefined, b: up ? [40, -120, -1] : [46, -124], ha: 'fist', mood: m || 'smile', turn: .9, mid: up ? () => p.stamp(tr, 64, -298, .62 / p.k()) : undefined, over: up ? undefined : () => p.stamp(tr, 44, -122, .62 / p.k()) }); p.lod = p.edge = 1; };
    [['lena', 46, 254, t2], ['singh', 132, 248, t, '', 1], ['sam', 226, 254, t2, 'grin'], ['yusuf', 318, 248, t]].forEach(([w, x, y, tr, m, up]) => walk(w, x, y, .5, tr, m, up));
    [['ngozi', 66, 384, t, 'grin'], ['noor', 188, 382, t2], ['walter', 306, 386, t]].forEach(([w, x, y, tr, m, up]) => walk(w, x, y, .68, tr, m, up));
    // under the heap: a face, two hands and a pair of shoes
    p.at(500, 380, 1, () => { p.cut('M-40-6L-64-10Q-72-2-66 4L-36 6ZM44-4L70-12Q80-4 74 4L46 6Z', INK, { s: 2 }); });
    const row = (y, xs, k, q) => xs.forEach((x, i) => p.at(x, y, 1, () => p.stamp((i + q) % 3 ? t : t2, 0, 0, k))); row(252, [446, 484, 522, 560], 1.1, 0); row(206, [478, 530], 1.05, 1);
    person(p, 'harb', { x: 504, y: 436, k: .72, mood: 'worry', wide: 1, eyes: [-1.6, 1.2], turn: .1, a: [-104, -228, 1], b: [104, -240, -1], ha: 'open', hb: 'open', bo: 1, nolegs: 1 });
    row(304, [418, 452, 564, 596], 1.15, 1); row(344, [404, 440, 476, 536, 572, 612], 1.2, 0); row(382, [420, 462, 504, 546, 590], 1.25, 2); },
  // Four: nineteen windows asleep, one awake. She shows the tree to all of them.
  4(p, o) { const night = mix(p.cd, INK, .66), wall = mix(p.cd, INK, .22); stage(p, night, () => { p.blob(590, 48, 26, 26, C.paper, { s: 0 }); p.blob(600, 42, 22, 22, night, { s: 0, e: 0 }); [[40, 40], [24, 120], [612, 130], [596, 190], [52, 210]].forEach(([x, y]) => p.dot(x, y, 2.4, C.sun));
      p.box(78, 22, 486, 400, wall, { s: 6 }); p.box(66, 12, 510, 18, dim(wall, .3), { s: 3 });
      const beds = [['#3B1E2C', '#EDB58C', C.sky], ['#C9C3CB', '#F7CDAE', C.teal], ['#1E1622', '#7B4A32', C.coral], ['#D9772B', '#F7CDAE', C.grape]].map(([hr, sk, bl], i) => p.sym('bed' + i, () => { p.box(-34, -24, 68, 48, dim(wall, .34), { s: 2 }); p.box(-30, -20, 60, 40, mix(night, C.grape, .24), { s: 0, e: 0 }); p.cut('M-28 4Q-16-6 2 4L2 12L-28 12Z', C.paper, { s: 1 }); p.blob(-10, -1, 10, 9, hr, { s: 0, e: 0 }); p.blob(-7, 2, 7.6, 7.6, sk, { s: 0, e: 0 }); p.line('M-10 2Q-8 4-6 2M-4 2Q-2 4 0 2', INK, 1.3); p.cut('M-30 20L-30 9Q-8 4 4 7Q20 0 30 9L30 20Z', bl, { s: 1.2 }); }));
      const shut = p.sym('shut', () => { p.box(-34, -24, 68, 48, dim(wall, .34), { s: 2 }); p.box(-30, -20, 29, 40, mix(wall, C.coral, .4), { s: 1 }); p.box(1, -20, 29, 40, mix(wall, C.coral, .4), { s: 1 }); p.line('M-22-18L-22 18M-13-18L-13 18M10-18L10 18M20-18L20 18', wall, 1.6); });
      let i = 0; for (let r = 0; r < 4; r++) for (let q = 0; q < 5; q++) { const x = 134 + q * 93, y = 68 + r * 72; if (r === 1 && q === 3) continue; if (r === 3 && (q === 2)) continue; p.stamp((r * 5 + q) % 7 === 3 ? shut : beds[[0, 1, 3, 2, 1, 2, 0, 3, 1, 3, 2, 0, 3, 0, 1, 2, 3, 1][i++ % 18]], x, y); }
      // awake
      p.box(371, 104, 84, 62, C.paper, { s: 3 }); p.box(376, 109, 74, 52, C.sun, { s: 0, e: 0 }); p.clip(rect(376, 60, 74, 101), () => { p.lod = 1.6; person(p, 'zara', { x: 412, y: 262, k: .56, f: -1, mood: 'grin', nolegs: 1, a: [42, -260, 1], ha: 'open', b: [30, -150, -1] }); p.lod = 1; }); p.box(366, 160, 94, 9, C.paper, { s: 2 });
      if (o.done) [[134, 212], [227, 284], [506, 68]].forEach(([x, y]) => { p.box(x - 30, y - 20, 60, 40, C.sun, { s: 0, e: 0 }); p.stamp(tiny(p, 'apple', C.tomato, .26, 4), x, y + 20); });
      land(p, [[-20, 352], [200, 344], [420, 346], [660, 354]], mix(night, p.c, .2)); });
    // lamp light
    p.flat('M232 204L120 392L424 392L276 204Z', C.sun, .3); p.cut(ribbon([[196, 394], [194, 300], [196, 204], [222, 178], [252, 188]], [5, 4, 4, 4, 4]), INK); p.cut('M232 190L276 190L268 208L240 208Z', INK); p.cut('M240 207L268 207L262 214L246 214Z', C.paper, { s: 0, e: 0 });
    person(p, 'mina', { x: 316, y: 390, k: .62, f: 1, mood: 'grin', eyes: [1.5, -3], tilt: -8, a: [-32, -314, 1], b: [48, -316, -1], ha: 'palm', hb: 'palm', ga: -30, gb: 210, bo: 1, under: () => tree(p, 8, -318, .8, { fruit: 5 }) }); },
  // Five: Mina talks to the mirror while the customers wait, small, behind her.
  5(p, o) { stage(p, p.ct, () => { p.box(-10, -10, 660, 280, mix(p.c, '#FFFFFF', .62), { s: 0, e: 0 }); p.flat(Array.from({ length: 9 }, (_, i) => rect(20 + i * 76, -10, 26, 280)).flat(), mix(p.c, '#FFFFFF', .7)); floor(p, 268, p.c); });
    p.lod = 1.3; person(p, 'walter', { x: 436, y: 318, k: .68, f: -1, mood: o.done ? 'grin' : 'side', eyes: [2, 0], b: [40, -150, -1], a: [-30, -124, 1], mid: () => pot(p, 52, -118, .8) }); person(p, 'ada', { x: 506, y: 326, k: .74, f: -1, mood: o.done ? 'grin' : 'open', eyes: [2, -1], a: [56, -270, 1], ha: 'open', b: [40, -120, -1], hi: 'a' }); person(p, 'zara', { x: 572, y: 322, k: .7, f: -1, mood: o.done ? 'smile' : 'flat', eyes: [2, -1], bo: 1, a: [34, -168, 1], b: [2, -160, 1], ha: 'fist', hb: 'mitt' }); p.lod = 1;
    // the mirror, close enough to fill the side of the picture
    inside(p, () => { p.at(132, 430, 1.3, () => { p.cut('M-84 0L-84-236Q-82-322 0-324Q82-322 84-236L84 0Z', C.gold, { s: 7 }); const g = 'M-70 0L-70-236Q-68-308 0-310Q68-308 70-236L70 0Z'; p.cut(g, mix(C.sky, '#FFFFFF', .62), { s: 0 }); p.clip(g, () => { p.flat('M-80-130L80-280L80-230L-80-80Z', '#FFFFFF', .5); person(p, 'mina', { x: -22, y: 56, k: .98, f: 1, mood: 'grin', eyes: [2, 0], a: [74, -190, 1], b: [66, -236, -1], ha: 'palm', hb: 'open' }); }); p.line('M-56-236Q-54-284-24-296', '#FFFFFF', 4); });
      person(p, 'mina', { x: 338, y: 470, k: 1.36, f: -1, mood: 'grin', turn: .95, lean: 4, a: [78, -214, 1], b: [66, -158, -1], ha: 'open', hb: 'palm', gb: 6, over: () => tree(p, 76, -152, .62, { kind: 'apple', fruit: o.done ? 8 : 4 }) }); }); },
};
