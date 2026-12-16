// Part 7, Prove it.
import { C, mix, dim, lit } from './paper.js';
import { person } from './people.js';
import { tree, sprout, pot, leaf, G } from './plants.js';
import * as T from './things.js';
import { stage, floor } from './places.js';

export const part7 = {
  // Thirty-two: Jun lifts the cloth too early. Bola has the clock.
  32(p, o) { stage(p, p.ct, () => { p.box(-10, -10, 660, 296, mix(p.c, '#FFFFFF', .56), { s: 0, e: 0 }); floor(p, 286, p.c); p.box(52, 34, 150, 92, p.cd, { s: 2.4 }); for (let i = 0; i < 5; i++) p.box(66 + i * 26, 108 - [20, 34, 26, 48, 58][i], 16, [20, 34, 26, 48, 58][i], i === 4 ? C.sun : lit(p.c, .4), { s: 0, e: 0 }); });
    // table
    const top = 262; p.box(196, top + 8, 14, 118, dim(T.WOOD, .28)); p.box(440, top + 8, 14, 118, dim(T.WOOD, .28)); p.box(170, top, 310, 16, T.WOOD, { s: 4 });
    if (!o.done) pot(p, 240, top + 2, 1.35); if (o.done) tree(p, 240, top + 2, 1.28, { tall: 10, r: 34, fruit: 7 }); else p.at(240, top - 58, 1.35, () => { sprout(p, 0, 0, .9); });
    // the far tree is still under its cloth
    const b = C.coral, e = dim(C.coral, .18); p.line('M402 78Q400 60 410 48', G.bark, 5); leaf(p, 408, 54, 30, 13, -20, G.mid); leaf(p, 404, 62, 24, 10, -150, G.pale);
    p.cut('M402 74Q424 78 434 104L452 134Q446 148 454 164Q464 220 476 282Q462 296 448 283Q432 298 416 284Q400 298 384 284Q368 297 352 283Q340 294 326 282Q338 210 348 166Q356 150 350 136L370 104Q380 76 402 74Z', b, { s: 5 }); p.line('M378 112Q372 160 366 190Q358 240 358 276M402 92Q398 180 400 276M426 112Q430 160 436 196Q444 236 446 274M356 168Q364 172 370 164M448 166Q440 172 434 164', e, 3);
    [[386, 128], [414, 150], [384, 196], [420, 214], [378, 246], [424, 256], [404, 108]].forEach(([x, y]) => p.dot(x, y, 5, C.paper));
    // the near one has been lifted
    const c = C.sun, d = dim(C.sun, .16); p.cut('M186 110Q214 92 252 92Q290 88 304 116Q316 130 312 150Q330 210 340 282Q328 294 318 282Q308 292 298 280Q296 190 250 152Q214 130 186 110Z', c, { s: 5 }); p.cut('M186 110Q214 130 250 152Q296 190 298 280Q286 270 280 262Q268 196 234 166Q204 142 186 110Z', d, { s: 2 }); p.line('M214 108Q262 112 290 160Q312 210 318 270M262 100Q298 122 306 160', d, 3); [[250, 118], [282, 138], [300, 176], [312, 222], [286, 110]].forEach(([x, y], i) => leaf(p, x - 8, y, 16, 6, i % 2 ? -30 : 30, C.paper, { s: 0, e: 0 }));
    person(p, 'jun', { x: 108, y: 380, k: 1.02, f: 1, lean: 12, mood: 'side', eyes: [3, 0], turn: .9, l: [-34, 0], r: [22, 2], a: [78, -262, 1], b: [60, -268, -1], ha: 'fist', hb: 'fist' });
    person(p, 'bola', { x: 538, y: 382, k: .96, f: -1, lean: -3, mood: o.done ? 'smile' : 'open', eyes: [3, 0], a: [-66, -286, -1], b: [72, -206, -1], hb: 'open', gb: -70, ha: 'fist', mid: () => T.clock(p, -62, -316, 38, [12, 2], C.tomato) }); },
};
