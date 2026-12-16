// Heads, hair and faces. Everything faces right; person() flips the whole figure.
import { C, INK, mix, dim, lit } from './paper.js';

export const shade = skin => mix(skin, '#6B1430', .26);
const arc = (p, list, c) => list.forEach(([x, y, r]) => p.puff(x, y, r, c));

// Hair comes in two layers: behind the face, and over the forehead.
const HAIR = {
  curls: { back(p, w) { arc(p, [[-19, 10, 9], [-25, 0, 10], [-25, -13, 11], [-16, -25, 12], [0, -31, 13], [15, -26, 11], [23, -14, 9]], w.hair); }, front(p, w) { arc(p, [[-21, -8, 8], [-15, -19, 9.5], [-3, -23, 10], [10, -22, 9], [19, -15, 6.5]], w.hair); } },
  cap: { back(p, w) { p.cut('M-24 8Q-29-6-25-18L-8-20L-12 14Q-19 18-24 8Z', w.hair, { s: 1 }); }, front(p, w) { const c = w.cap || '#6C5A55'; p.cut('M12-13Q30-16 41-9Q43-5 38-5Q24-9 8-7Z', dim(c, .3), { s: 1.6 }); p.cut('M-27-8Q-33-30-8-36Q18-40 29-19Q32-12 24-11Q0-13-27-8Z', c, { s: 1.6 }); p.line('M-18-31Q-4-25 26-16', dim(c, .3), 1.4); p.line('M-8-36Q-10-22-14-10', dim(c, .3), 1.2); p.blob(-2, -36, 3.4, 2.4, dim(c, .2), { s: .8, e: .5 }); } },
  bun: { back(p, w) { p.blob(-28, 13, 12, 11, w.hair, { s: 1.6 }); p.line('M-36 10Q-28 4-20 12', lit(w.hair, .25), 1.2); p.cut('M-26 12Q-34-14-18-28Q2-38 20-26Q27-16 24-4L-12 14Z', w.hair, { s: 1.2 }); }, front(p, w) { p.cut('M-25 6Q-30-16-14-27Q0-35 14-29Q25-23 25-7Q17-17 8-24Q-4-12-19-8Q-20 2-25 6Z', w.hair, { s: 1.2 }); p.line('M6-27Q-8-18-22-12', lit(w.hair, .22), 1); } },
  mop: { back(p, w) { p.cut('M-27 14L-30-8Q-30-34 0-37Q28-36 28-6L26 4L-10 12Z', w.hair, { s: 1.2 }); }, front(p, w) { p.cut('M-27 9Q-31-18-18-30Q0-42 19-31Q29-22 27-5L21-13L17-4L10-15L3-4L-4-14L-11-3L-15-10L-19 8Z', w.hair, { s: 1.3 }); } },
  wrap: { back(p, w) { const c = w.wrap || C.teal; p.cut('M-25 4Q-44-14-38-38Q-30-60-4-60Q22-58 27-36L25-10Z', dim(c, .18), { s: 2 }); p.cut('M-30-40Q-26-64-6-66Q2-72 12-64Q24-58 22-42Z', C.sun, { s: 1.6 }); }, front(p, w) { const c = w.wrap || C.teal; p.cut('M-28 6Q-46-12-40-34Q-30-56-6-54Q-28-34-21-8Z', c, { s: 1.6 }); p.cut('M-26-4Q-34-40 0-55Q30-50 27-16Q12-27-4-24Q-18-20-26-4Z', c, { s: 1.8 }); p.cut('M-27-6Q-10-34 27-26L27-14Q4-27-24 2Z', C.sun, { s: 1.2 }); [[-18, -34], [-6, -44], [8, -42], [17, -34], [-31, -24], [-34, -12], [1, -33]].forEach(([x, y]) => p.leaf(x - 3, y, 7, 2.6, -30, C.paper, { s: 0, e: 0 })); p.cut('M-4-56Q-14-74-2-76Q4-70 4-60Q12-74 20-66Q18-56 4-53Z', c, { s: 1.6 }); } },
  hijab: { back(p, w) { p.cut('M-30 20Q-38-30 0-39Q34-34 31 4Q32 26 42 46Q14 60-36 48Q-32 34-30 20Z', dim(w.wrap, .14), { s: 2 }); }, front(p, w) { const c = w.wrap; p.cut('M-30 24Q-38-32 2-39Q34-34 30 8Q28 26 20 35Q26 40 34 50Q6 62-34 50Q-29 36-30 24M-15 16Q-12 27 2 30Q17 26 20 10Q24-10 14-19Q0-27-13-17Q-20-4-15 16Z', c, { s: 1.6 }); p.line('M-12 22Q4 44 30 47', dim(c, .28), 1.4); p.line('M-18 18Q-12 40 4 52', dim(c, .28), 1.2); } },
  tufts: { back(p, w) { arc(p, [[-24, 5, 8], [-25, -5, 7], [23, 0, 5]], w.hair); }, front(p, w) { p.cut('M-24-4Q-26-14-18-18Q-19-9-17-1Z', w.hair, { s: .8 }); p.cut('M-7 10Q2 4 8 8Q16 5 24 12Q17 18 8 14Q0 19-7 10Z', w.hair, { s: 1 }); } },
  afro: { back(p, w) { p.blob(-3, -13, 38, 35, w.hair, { s: 1.8, n: 15, j: .05 }); }, front(p, w) { p.cut('M-24 2Q-28-20-8-27Q12-32 24-14Q25-9 24-4Q18-16 6-18Q-10-19-18-7Z', w.hair, { s: 1 }); } },
  bob: { back(p, w) { p.cut('M-30 24Q-38-30-2-38Q32-36 30-2L29 22L12 26Z', w.hair, { s: 1.6 }); }, front(p, w) { p.cut('M-29 20Q-35-24-8-34Q24-38 28-4L26 8Q20-12 4-22Q-10-12-17-8L-17 20Z', w.hair, { s: 1.3 }); } },
  long: { back(p, w) { p.cut('M-34 52Q-40-28-2-38Q32-36 30 4L32 46Q4 60-34 52Z', w.hair, { s: 1.6 }); }, front(p, w) { p.cut('M-28 30Q-35-24-8-34Q24-38 28-4L26 6Q18-14 2-22Q-12-12-18-4L-18 28Z', w.hair, { s: 1.3 }); } },
  short: { back(p, w) { p.cut('M-26 8Q-31-22-12-32Q12-40 25-22L24-8L-14 12Z', w.hair, { s: 1.2 }); }, front(p, w) { p.cut('M-25 4Q-31-20-12-32Q14-42 27-18Q28-12 24-8Q14-20-2-18Q-14-16-18-6L-19 4Z', w.hair, { s: 1.3 }); } },
  puffs: { back(p, w) { p.blob(-22, -28, 14, 13, w.hair, { s: 1.4, j: .05, n: 9 }); p.blob(20, -29, 12, 12, w.hair, { s: 1.4, j: .05, n: 9 }); p.cut('M-26 6Q-30-20-8-30Q18-34 25-12L-12 10Z', w.hair, { s: 1 }); }, front(p, w) { p.cut('M-25 0Q-28-18-8-29Q16-32 25-10Q12-22 2-23Q-12-20-19-6Z', w.hair, { s: 1 }); } },
  pony: { back(p, w) { p.cut('M-18-24Q-48-30-46 2Q-46 22-36 30Q-38 8-24-6Z', w.hair, { s: 1.4 }); p.cut('M-26 6Q-32-22-8-33Q18-38 26-14L-12 12Z', w.hair, { s: 1 }); }, front(p, w) { p.cut('M-25 4Q-30-18-12-30Q14-38 26-12Q14-22 6-25Q-10-14-19-8Z', w.hair, { s: 1.2 }); } },
  turban: { back(p, w) { p.cut('M-26 2Q-40-24-18-42Q6-52 26-34Q34-20 25-8Z', dim(w.wrap, .2), { s: 1.6 }); }, front(p, w) { const c = w.wrap; p.cut('M-27 0Q-42-26-16-43Q-2-30 25-9Q4-20-27 0Z', c, { s: 1.4 }); p.cut('M26-10Q36-26 20-40Q2-50-16-43Q10-34 2-23Q14-20 26-10Z', lit(c, .12), { s: 1.4 }); p.line('M-30-18Q-14-32 0-27M-22-36Q-4-38 8-28', dim(c, .25), 1.3); } },
  beanie: { back(p, w) { p.cut('M-26 10L-27-10L24-10L-10 12Z', w.hair, { s: 1 }); }, front(p, w) { const c = w.wrap; p.blob(0, -42, 7, 7, lit(c, .3), { s: 1 }); p.cut('M-27-10Q-27-40 0-40Q27-40 27-10Z', c, { s: 1.2 }); p.cut('M-29-8Q-30-17-27-19Q0-25 28-18Q31-14 29-7Q0-14-29-8Z', dim(c, .16), { s: 1.4 }); } },
};

const MOUTH = {
  smile: p => p.flat('M-8-2Q0 9 9-3Q1 3-8-2Z', '#7A1730'),
  grin: p => { p.cut('M-9-4Q1-1 10-5Q9 8 0 9Q-8 7-9-4Z', '#7A1730', { s: 0, e: 0 }); p.flat('M-7-3Q1-.5 8-4Q7 0 0 1Q-6 0-7-3Z', C.white); },
  open: p => { p.blob(1, 2, 5.4, 6.6, '#7A1730', { s: 0, e: 0 }); p.blob(1, 5, 3.4, 2.6, C.coral, { s: 0, e: 0 }); },
  flat: p => p.flat('M-7 1Q0-1 8 0Q1 3-7 1Z', '#7A1730'),
  worry: p => p.flat('M-7 4Q1-5 9 3Q1-1-7 4Z', '#7A1730'),
  side: p => p.flat('M-5 2Q3 3 9-4Q6 5-5 2Z', '#7A1730'),
};
const BROW = { smile: [0, -2, 0, -2], grin: [0, -4, 0, -4], open: [-5, -6, -5, -6], flat: [0, 1, 0, 1], worry: [-4, 0, 4, -1], side: [0, 1, -2, -5] };

// o: mood, turn (-1 to 1, how far the face looks round), eyes 'shut' | [dx, dy], blush
export function head(p, w, o = {}) {
  const t = o.turn ?? .7, q = t * 7, skin = w.skin, sk = shade(skin), mood = o.mood || 'smile', H = HAIR[w.style] || HAIR.short, brow = w.brow || dim(w.hair, .2);
  if (o.away) { p.cut('M-23-6Q-24-28 0-29Q24-28 23-6Q23 12 12 24L-12 24Q-23 10-23-6Z', skin, { s: 1.4 }); p.blob(-24, 1, 5, 7, skin, { s: .8 }); p.blob(24, 1, 5, 7, skin, { s: .8 }); away(p, w); return; }
  H.back(p, w);
  if (!['hijab'].includes(w.style)) { p.blob(-22 + q * .2, 3, 5.6, 7.6, skin, { s: .8 }); p.dot(-21 + q * .2, 3, 2.6, sk); }
  p.cut(w.jaw === 'long' ? 'M-23-8Q-24-29 0-30Q24-29 23-8Q23 14 15 25Q8 32 1 32Q-9 31-17 21Q-23 10-23-8Z' : 'M-23-6Q-24-28 0-29Q24-28 23-6Q24 11 16 21Q8 29 1 29Q-9 29-17 19Q-23 9-23-6Z', skin, { s: 1.6 });
  if (!w.beard) { p.dot(-12 + q * .6, 11, 5, mix(skin, C.tomato, .34)); p.dot(14 + q * .5, 11, 4.4, mix(skin, C.tomato, .34)); }
  if (w.beard) { p.cut('M-23 0Q-18 8-13 7Q-6 4 1 7Q10 4 17 7Q21 6 23-2Q27 22 14 34Q4 42-6 36Q-24 26-23 0Z', w.beard, { s: 1.4 }); p.line('M-8 27Q-5 32-6 36M5 27Q6 33 4 38M13 22Q15 27 13 33', dim(w.beard, .18), 1.1); }
  const [dx, dy] = Array.isArray(o.eyes) ? o.eyes : [t * 1.4, 0], ex = [-9 + q, 9 + q * .86], b = BROW[mood] || BROW.smile;
  if (o.eyes === 'shut') ex.forEach(x => p.line(`M${x - 4} 0Q${x} 4 ${x + 4} 0`, INK, 1.8));
  else ex.forEach((x, i) => { if (o.wide || mood === 'open') { p.dot(x, 0, 5.2, C.white); p.dot(x + dx * 1.2, dy * 1.2, 2.9, INK); } else { p.flat(`M${x - 3 + dx * .5} ${dy}Q${x - 3 + dx * .5} ${dy - 4.4} ${x + dx * .5} ${dy - 4.4}Q${x + 3 + dx * .5} ${dy - 4.4} ${x + 3 + dx * .5} ${dy}Q${x + 3 + dx * .5} ${dy + 4} ${x + dx * .5} ${dy + 4}Q${x - 3 + dx * .5} ${dy + 4} ${x - 3 + dx * .5} ${dy}Z`, INK, undefined, .3); p.dot(x + dx * .5 + 1, dy - 1.8, .9, C.white); } if (w.lash && !o.wide && mood !== 'open') p.line(i ? `M${x + 3} -2L${x + 6} -4.5` : `M${x - 3} -2L${x - 6} -4.5`, INK, 1.4); });
  ex.forEach((x, i) => { const y0 = -9 + b[i * 2], y1 = -9 + b[i * 2 + 1]; p.line(i ? `M${x - 4.5} ${Math.min(y0, y1) + (mood === 'worry' ? -2 : .5)}Q${x} ${y1 - 2} ${x + 5} ${Math.max(y0, y1) + .5}` : `M${x - 5} ${(mood === 'worry' ? y1 + 2 : y0) + .5}Q${x} ${y1 - 2} ${x + 4.5} ${mood === 'worry' ? y0 - 1 : y1 + 1}`, brow, w.style === 'tufts' || w.style === 'cap' ? 3.4 : 2.4); });
  p.at(q * 1.1 + 1, 13.5, w.beard ? .8 : 1, () => MOUTH[mood](p)); // mouth
  if (w.beard) p.cut(`M${q - 11} 12Q${q - 4} 4 ${q + 2} 8Q${q + 9} 4 ${q + 15} 12Q${q + 8} 13 ${q + 2} 10.5Q${q - 4} 14 ${q - 11} 12Z`, lit(w.beard, .2), { s: .8, e: .6 });
  p.cut(`M${q * 1.2} -3Q${q * 1.2 + 8 * t} 1 ${q * 1.2 + 6.5 * (t || .3)} 6Q${q * 1.2 + 1} 9.5 ${q * 1.2 - 3} 6.5Z`, sk, { s: .8, e: .5, w: .3 }); // a nose with its own shadow
  if (w.glasses) { ex.forEach(x => p.out.push(p.ring(x, 0, 8.2, w.glasses, 2))); p.line(`M${ex[0] + 8} -1Q${(ex[0] + ex[1]) / 2} -4 ${ex[1] - 8} -1M${ex[0] - 8} -1L-21 -1`, w.glasses, 2); }
  H.front(p, w);
  if (w.pencil) { p.poly([[-46, 3], [-12, -13], [-10, -8], [-44, 8]], C.sun, { s: 1.4 }); p.poly([[-12, -13], [-3, -14], [-10, -8]], lit('#D98A55', .4), { s: 0, e: 0 }); p.poly([[-46, 3], [-53, 6], [-51, 11], [-44, 8]], '#F49AA6', { s: 1, e: 0 }); }
  if (w.ring) { p.blob(-21, 15, 4.4, 5.4, C.sun, { s: 1 }); }
}
// The back of a head, for pictures seen from behind.
function away(p, w) { const c = w.wrap || w.hair; const s = { s: 1.6 };
  if (w.style === 'cap') { p.cut('M-24 14Q-28-4-24-14L24-14Q28-2 24 14Q10 24 0 22Q-12 24-24 14Z', w.hair, s); p.cut('M-30-10Q-30-38 0-39Q30-38 30-10Q0-2-30-10Z', w.cap, s); p.line('M0-38L0-7', dim(w.cap, .3), 1.4); }
  else if (w.style === 'wrap') { p.cut('M-27 8Q-46-20-30-44Q0-70 30-44Q46-20 27 8Q0 20-27 8Z', c, s); p.cut('M-30-6Q0 14 30-6L29 6Q0 24-29 6Z', C.sun, { s: 1.2 }); [[-20, -34], [0, -46], [20, -34], [-10, -22], [12, -22], [0, -10]].forEach(([x, y]) => p.leaf(x - 3, y, 8, 3, -40, C.paper, { s: 0, e: 0 })); }
  else if (w.style === 'hijab') { p.cut('M-30 22Q-38-36 0-40Q38-36 30 22Q34 40 42 50Q0 66-42 50Q-34 40-30 22Z', c, s); p.line('M-22 30Q0 46 24 28', dim(c, .28), 1.4); }
  else if (w.style === 'tufts') { p.cut('M-27 2Q-26 18-14 22Q0 27 14 22Q26 18 27 2Q14 12 0 11Q-14 12-27 2Z', w.hair, s); }
  else if (w.style === 'curls') arc(p, [[-18, -16, 12], [0, -24, 13], [18, -16, 12], [-22, 0, 11], [22, 0, 11], [-6, -6, 14], [10, -4, 13], [-13, 12, 10], [2, 14, 11], [15, 12, 9]], w.hair);
  else if (w.style === 'afro') p.blob(0, -8, 37, 35, w.hair, { s: 1.6, n: 15, j: .05 });
  else if (w.style === 'short') { p.cut('M-27-2Q-31-36 0-38Q31-36 27-2Q24 12 16 10Q0 16-16 10Q-24 12-27-2Z', c, s); p.line('M-8-30Q-2-20 8-24M-16-18Q-8-10 2-12', lit(c, .2), 1.4); }
  else { p.cut('M-27 10Q-32-34 0-37Q32-34 27 10Q16 26 0 25Q-16 26-27 10Z', c, s); if (w.style === 'puffs') { p.blob(-22, -28, 14, 13, c, { s: 1.4, j: .05, n: 9 }); p.blob(22, -29, 13, 13, c, { s: 1.4, j: .05, n: 9 }); } if (w.style === 'beanie') p.blob(0, -42, 7, 7, lit(c, .3), { s: 1 }); if (w.style === 'bun') { p.blob(0, 15, 13, 12, w.hair, { s: 1.6 }); p.line('M-8 12Q0 6 9 14', lit(w.hair, .25), 1.2); } if (w.style === 'pony') p.cut('M-8-14Q0-20 8-14Q16 20 4 46Q-12 24-8-14Z', w.hair, { s: 1.6 }); }
}
