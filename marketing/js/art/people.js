// The people of Pocket Orchard. One paper skeleton, posed by saying where hands and feet go.
// Units: feet at 0,0, up is negative, an adult is about 300 tall. Figures face right; f: -1 turns them.
import { C, INK, mix, dim, lit, joint } from './paper.js';
import { head, shade } from './heads.js';

const DENIM = '#3A6EA8', NAVY = '#26305E', SKIN = ['#F7CDAE', '#EDB58C', '#D4935F', '#A9683F', '#7B4A32', '#5C3527'];
export const CAST = {
  mina: { skin: SKIN[1], hair: '#3B1E2C', style: 'curls', fit: 'dungarees', top: C.sun, low: DENIM, shoe: C.tomato, h: .95, lash: 1 },
  idris: { skin: SKIN[4], hair: '#B4ADB6', beard: '#C9C3CB', brow: '#B4ADB6', style: 'cap', cap: '#8A5A3C', fit: 'apron', top: '#E9DCC6', low: '#4A3340', apron: C.leaf, shoe: '#5A3523', h: 1.07, w: 1.12, jaw: 'long' },
  priya: { skin: SKIN[3], hair: '#2A1826', style: 'bun', glasses: C.sun, fit: 'coat', top: C.coral, coat: NAVY, low: '#1C2148', shoe: C.ink, h: 1 },
  jun: { skin: SKIN[0], hair: '#1E1622', style: 'mop', pencil: 1, fit: 'hoodie', top: C.coral, low: '#4B3A6B', shoe: C.paper, h: .97 },
  bola: { skin: SKIN[5], hair: '#1E1622', style: 'wrap', wrap: C.teal, ring: 1, fit: 'dress', top: C.teal, shoe: C.sun, h: 1, lash: 1 },
  zara: { skin: SKIN[2], hair: '#2A1826', style: 'hijab', wrap: '#F49AA6', fit: 'dress', top: C.grape, plain: 1, shoe: C.ink, h: .92, lash: 1 },
  walter: { skin: SKIN[0], hair: '#F4EFEA', brow: '#E8E0DA', style: 'tufts', fit: 'cardigan', top: '#C98B2B', shirt: C.paper, low: '#6B5A66', shoe: '#5A3523', h: .93 },
  ngozi: { skin: SKIN[5], hair: '#24141C', style: 'afro', fit: 'skirt', top: C.tomato, low: C.sun, shoe: C.ink, h: .97, lash: 1 },
  emeka: { skin: SKIN[4], hair: '#1E1622', style: 'short', beard: '#1E1622', fit: 'plain', top: '#2F8FD0', low: '#3B2A44', shoe: C.paper, h: 1.03, w: 1.06 },
  ada: { skin: SKIN[4], hair: '#24141C', style: 'puffs', fit: 'dress', top: C.sun, plain: 1, shoe: C.tomato, h: .56, kid: 1 },
  obi: { skin: SKIN[5], hair: '#1E1622', style: 'short', fit: 'plain', top: C.leaf, stripe: 1, low: DENIM, shoe: C.tomato, h: .68, kid: 1 },
  tobe: { skin: SKIN[4], hair: '#1E1622', style: 'beanie', wrap: C.coral, fit: 'plain', top: C.sky, low: '#4A3340', shoe: C.sun, h: .46, kid: 1 },
  harb: { skin: SKIN[1], hair: '#6B3A22', style: 'bob', fit: 'suit', top: '#59617A', shirt: C.paper, low: '#59617A', shoe: C.ink, h: 1 },
  rep: { skin: SKIN[1], hair: '#C77B2E', style: 'short', fit: 'suit', top: '#2C9C8B', shirt: C.paper, low: '#23786C', shoe: C.ink, h: 1.02 },
  singh: { skin: SKIN[2], hair: '#2A1826', beard: '#2A1826', style: 'turban', wrap: C.tomato, fit: 'cardigan', top: '#2E5FA3', shirt: C.paper, low: '#3B2A44', shoe: '#5A3523', h: 1.02 },
  mei: { skin: SKIN[0], hair: '#D9D3DA', style: 'bob', fit: 'cardigan', top: C.leaf, shirt: C.paper, low: '#4B3A6B', skirt: 1, shoe: C.ink, h: .88, glasses: C.ink },
  lena: { skin: SKIN[0], hair: '#D9772B', style: 'pony', fit: 'plain', top: C.sky, stripe: 1, low: '#3B2A44', shoe: C.sun, h: .95, lash: 1 },
  sam: { skin: SKIN[2], hair: '#3B1E2C', style: 'long', fit: 'skirt', top: C.paper, low: C.teal, shoe: C.tomato, h: .96, lash: 1 },
  yusuf: { skin: SKIN[3], hair: '#1E1622', style: 'short', fit: 'plain', top: C.gold, low: '#3B2A44', shoe: C.paper, h: 1.04, beard: '#1E1622' },
  noor: { skin: SKIN[1], hair: '#1E1622', style: 'hijab', wrap: C.sky, fit: 'dress', top: '#31558F', plain: 1, shoe: C.ink, h: .95, lash: 1 },
};
export const CROWD = ['ngozi', 'singh', 'lena', 'noor', 'walter', 'yusuf', 'sam', 'mei', 'emeka', 'zara', 'harb'];

// Hands are paper mittens with a thumb, drawn from the wrist pointing along +x.
export function hand(p, x, y, deg, skin, kind = 'mitt', k = 1) { const sk = shade(skin); p.at(x, y, k, () => {
  if (kind === 'point') { p.cut('M-5-6Q4-9 11-8L30-8Q34-6 33-3Q32-1 29-1L17 0Q18 9 8 10Q-1 10-5 7Z', skin, { s: 1.2, e: .8, w: .3 }); p.line('M15 0L8 1M15 5L9 5', sk, 1.3); }
  else if (kind === 'fist') { p.cut('M-5-7Q4-12 14-9Q20-5 19 3Q17 11 8 11Q-1 11-5 7Z', skin, { s: 1.2, e: .8, w: .3 }); p.line('M18-3L11-2M18 3L11 3', sk, 1.3); p.cut('M0-6Q9-5 12 1Q9 6 3 2Z', skin, { s: .6, e: .6, w: .3 }); }
  else if (kind === 'open') { p.cut('M-5-6Q4-9 9-9Q13-18 18-19Q22-17 18-9L29-11Q33-9 30-6L20-3L31-2Q34 1 30 3L19 3L27 7Q28 11 24 11Q14 12 8 10Q0 10-5 7Z', skin, { s: 1.2, e: .8, w: .3 }); }
  else if (kind === 'palm') { p.cut('M-5-5Q6-8 18-5L31-4Q35-1 31 2Q16 9 6 8L-5 6Z', skin, { s: 1.2, e: .8, w: .3 }); p.cut('M4-5Q10-13 17-11Q18-7 13-4Z', skin, { s: .6, e: .6, w: .3 }); }
  else { p.cut('M-5-7Q8-11 20-8Q27-4 25 2Q21 10 9 10Q1 10-5 7Z', skin, { s: 1.2, e: .8, w: .3 }); p.cut('M1-6Q4-16 11-16Q15-13 11-5Z', skin, { s: .6, e: .6, w: .3 }); }
}, { r: deg }); }

function shoe(p, x, y, c, deg = 0) { p.at(x, y, 1, () => { p.cut('M-9-15L7-16Q9-8 20-6Q28-3 27 2Q10 4-10 2Q-12-6-9-15Z', c, { s: 1.6 }); p.cut('M-10 0L27 0Q28 5 25 5L-10 5Z', c === C.paper ? C.tomato : dim(c, .4), { s: 0, e: 0 }); }, { r: deg }); }

// o: x, y, k (size), f (1 faces right, -1 left), lean, hip [x,y], a / b = near and far hand targets [x, y, elbow bend],
// l / r = near and far feet [x, y, knee bend], ha / hb hand shapes, ga / gb hand angles, mood, turn, tilt, eyes,
// hi 'a' 'b' or 'ab': raised arms go behind the head; under / mid / over = things to draw behind the body, between body and near arm, and on top.
export function person(p, who, o = {}) { const w = { ...(typeof who === 'string' ? CAST[who] : who), ...o.wear }; const sw = 30 * (w.w || 1), away = o.away;
  p.at(o.x || 0, o.y || 0, (o.k || 1) * (w.h || 1), () => {
    const hip = o.hip || [0, -136], ln = (o.lean || 0) * Math.PI / 180, R = (x, y) => [hip[0] + x * Math.cos(ln) - y * Math.sin(ln), hip[1] + x * Math.sin(ln) + y * Math.cos(ln)];
    const sa = R(-sw + 5, -82), sb = R(sw - 5, -82), sleeve = w.coat || w.top;
    const arm = (s, t, kind, ang, bend, c) => { const [e, h] = joint(s, t, 47, 46, t[2] ?? bend); p.limb([s, e, h], [12 * (w.w || 1), 10.5, 8.6], c, { s: 1.8 }); const q = ang ?? Math.atan2(h[1] - e[1], h[0] - e[0]) * 180 / Math.PI; const u = q * Math.PI / 180, ux = Math.atan2(h[1] - e[1], h[0] - e[0]); hand(p, h[0] + Math.cos(u) * 3, h[1] + Math.sin(u) * 3, q, w.skin, kind); p.at(h[0], h[1], 1, () => p.cut('M-7-9.5Q-5-10 3-9.5L3 9.5Q-4 10-7 9.5Z', w.cuff || dim(c, .16), { s: .8, e: .8, w: .3 }), { r: ux * 180 / Math.PI }); };
    const A = o.a || [hip[0] - 40, hip[1] + 12, 1], B = o.b || [hip[0] + 36, hip[1] + 12, -1];
    const armB = () => o.nob || arm(sb, B, o.hb, o.gb, -1, o.bo ? sleeve : dim(sleeve, .1)), armA = () => o.noa || arm(sa, A, o.ha, o.ga, 1, sleeve);
    if (o.only) { if (!o.nob) armB(); if (!o.noa) armA(); o.over?.(p); return; } // just the arms, to lay over something
    o.under?.(p);
    const hi = o.hi || ''; if (!o.bo && !hi.includes('b')) armB();
    const lf = o.l || [-20, 0], rf = o.r || [19, 0], low = w.low || dim(w.top, .3);
    const leg = (hx, f, c) => { const [kn, ft] = joint([hip[0] + hx, hip[1]], [f[0], f[1] - 12], 63, 61, f[2] ?? -1); if (w.fit === 'dress' || w.skirt) p.limb([kn, ft], [7, 6], dim(w.skin, .12), { s: 1 }); else p.limb([[hip[0] + hx, hip[1] - 4], kn, ft], [16, 13.5, 11.5], c, { s: 1.8 }); shoe(p, ft[0], ft[1] + 9, w.shoe, f[3] || 0); };
    if (!o.nolegs) { leg(13, rf, dim(low, .14)); leg(-13, lf, low); }
    p.at(hip[0], hip[1], 1, () => { (away ? back : FIT[w.fit])(p, w, sw, { sit: o.sit, away, hem: o.hem || 0, lift: o.lift || 0, feet: [lf[0] - hip[0], rf[0] - hip[0]], drop: -hip[1] }); }, { r: o.lean || 0 });
    if (hi.includes('b')) armB(); if (hi.includes('a')) armA();
    const n = R(1, -98), hd = R((o.poke || 0) + 2, -133);
    p.at(n[0], n[1], 1, () => p.cut(away ? 'M-10-18L11-18L14 2Q2 8-13 2Z' : 'M-10-16L11-16L12 6Q2 16-11 6Z', shade(w.skin), { s: 0, e: 0 }), { r: (o.lean || 0) });
    if (!away && COLLAR[w.fit]) p.at(hip[0], hip[1], 1, () => COLLAR[w.fit](p, w, sw), { r: o.lean || 0 });
    p.at(hd[0], hd[1], w.kid ? 1.42 : 1.14, () => p.at(0, w.kid ? -7 : -3, 1, () => head(p, w, { mood: o.mood, turn: o.turn, eyes: o.eyes, wide: o.wide, away })), { r: (o.lean || 0) * .5 + (o.tilt || 0) });
    o.mid?.(p);
    if (o.bo && !hi.includes('b')) armB();
    if (!hi.includes('a')) armA(); o.over?.(p);
  }, { f: o.f || 1 });
}

const TORSO = s => `M-11-99Q${-s + 2}-97 ${-s - 1}-84L${-s + 4}-40L${-s + 5} 6Q0 12 ${s - 5} 6L${s - 4}-40L${s + 1}-84Q${s - 2}-97 11-99Q0-90-11-99Z`;
const stripes = (p, s, c, ys) => ys.forEach(y => p.flat(`M${-s + 3.5} ${y}Q0 ${y + 5} ${s - 3.5} ${y}L${s - 3.5} ${y + 8}Q0 ${y + 13} ${-s + 3.5} ${y + 8}Z`, c));
const FIT = {
  plain(p, w, s) { p.cut(TORSO(s), w.top); if (w.stripe) stripes(p, s, C.paper, [-76, -56, -36, -16]); p.cut(`M${-s + 4}-2Q0 4 ${s - 4}-2L${s - 4} 7Q0 13 ${-s + 4} 7Z`, dim(w.top, .16), { s: 1, e: .6 }); },
  hoodie(p, w, s) { p.cut(`M${-s - 4}-82Q${-s}-112 0-108Q${s}-112 ${s + 4}-82Q0-70 ${-s - 4}-82Z`, dim(w.top, .2), { s: 1.6 }); p.cut(TORSO(s + 2), w.top); p.cut('M-17-12L-13-36Q2-33 15-36L19-12Q0-6-17-12Z', dim(w.top, .12), { s: 1.2 }); p.cut(`M${-s + 2}-1Q0 5 ${s - 2}-1L${s - 3} 8Q0 14 ${-s + 3} 8Z`, dim(w.top, .2), { s: 1, e: .6 }); },
  dungarees(p, w, s) { p.cut(TORSO(s), w.top); p.cut(`M-17-66Q0-62 18-66L21-32L${s - 2}-28L${s - 4} 8Q0 14 ${-s + 4} 8L${-s + 2}-28L-21-32Z`, w.low, { s: 1.6 }); p.limb([[-16, -62], [-19, -82], [-15, -97]], [4, 4, 4], w.low, { s: 1 }); p.limb([[17, -62], [20, -82], [16, -97]], [4, 4, 4], w.low, { s: 1 }); p.blob(-15.5, -61, 3.4, 3.4, C.sun, { s: .8, e: .5 }); p.blob(16.5, -61, 3.4, 3.4, C.sun, { s: .8, e: .5 }); p.cut('M-10-55L11-55L10-39Q0-34-9-39Z', lit(w.low, .16), { s: .8, e: .6 }); p.line(`M${-s + 3}-25Q0-20 ${s - 3}-25`, lit(w.low, .4), 1.1); },
  apron(p, w, s) { p.cut(TORSO(s), w.top); p.line(`M${-s + 6}-60L${s - 6}-60M${-s + 6}-30L${s - 6}-30M-16-94L-18 4M18-94L19 4`, mix(w.top, C.tomato, .4), 2); p.limb([[-14, -70], [-13, -98]], [3, 3], dim(w.apron, .2), { s: .8 }); p.limb([[15, -70], [13, -98]], [3, 3], dim(w.apron, .2), { s: .8 }); p.cut(`M-18-72Q0-67 19-72L23-40L${s - 1}-34L${s + 3} 46Q0 56 ${-s - 3} 46L${-s + 1}-34L-23-40Z`, w.apron, { s: 2.4 }); p.cut('M-20-12Q0-7 21-12L20 16Q0 22-19 16Z', dim(w.apron, .16), { s: 1.4 }); p.line('M0-9L0 18', lit(w.apron, .3), 1.1); p.cut('M8-24L13-25L14-4L7-4Z', C.tomato, { s: .8, e: .5 }); },
  coat(p, w, s, o) { const b = o.sit ? 30 : 84; p.cut(`M-11-99Q${-s + 2}-97 ${-s - 2}-84L${-s + 3}-38L${-s - 8} ${b}Q0 ${b + 10} ${s + 8} ${b}L${s - 3}-38L${s + 2}-84Q${s - 2}-97 11-99Q0-90-11-99Z`, w.coat, { s: 2.4 }); if (o.away) { p.line(`M0-30L0 ${b}`, lit(w.coat, .2), 1.6); return; } p.line(`M3-60Q5 0 4 ${b + 2}`, lit(w.coat, .25), 1.5); p.cut('M-12-100L3-60L-18-72L-23-90Z', lit(w.coat, .12), { s: 1.2 }); p.cut('M13-100L3-60L20-72L24-90Z', lit(w.coat, .12), { s: 1.2 }); p.cut('M-10-100Q1-92 11-100L3-64Z', w.top, { s: 0, e: 0 }); [-44, -24, -4].forEach(y => p.blob(10, y, 3, 3, C.sun, { s: .8, e: .5 })); p.cut('M-26-10L-11-8L-12-1L-27-3Z', lit(w.coat, .14), { s: .8, e: .5 }); },
  dress(p, w, s, o) { const b = o.sit ? 40 : o.drop - 16; p.cut(`M-11-99Q${-s + 2}-97 ${-s}-84L${-s + 7}-44Q${-s - 4} 10 ${-s - 16} ${b}Q0 ${b + 12} ${s + 16} ${b}Q${s + 4} 10 ${s - 7}-44L${s}-84Q${s - 2}-97 11-99Q0-90-11-99Z`, w.top, { s: 2.4 }); if (w.plain) { p.line(`M-12-40Q-16 20-24 ${b - 4}M12-40Q15 20 20 ${b - 2}`, dim(w.top, .2), 1.5); p.cut(`M${-s + 6}-46Q0-40 ${s - 6}-46L${s - 6}-38Q0-32 ${-s + 6}-38Z`, dim(w.top, .22), { s: .8, e: .5 }); return; }
    const e = b - 8; p.cut(`M${-s - 13} ${e - 18}Q0 ${e - 6} ${s + 13} ${e - 18}L${s + 15} ${e}Q0 ${e + 12} ${-s - 15} ${e}Z`, C.sun, { s: 1 }); for (let i = -2; i <= 2; i++) p.flat(`M${i * 17 - 7} ${e + 3 - Math.abs(i) * 2}L${i * 17} ${e - 11 - Math.abs(i) * 2}L${i * 17 + 7} ${e + 3 - Math.abs(i) * 2}Z`, w.top); [[-14, -70], [8, -78], [16, -58], [-4, -56], [-16, -24], [4, -28], [20, -8], [-24, 6], [-4, 2], [14, 22], [-14, 32], [-34, 44], [30, 48], [6, 52], [-22, 62]].filter(q => q[1] < b - 34).forEach(([x, y], i) => p.leaf(x - 5, y, 11, 4.4, i % 2 ? 40 : -40, i % 3 ? C.paper : C.sun, { s: 0, e: 0 })); },
  skirt(p, w, s, o) { const b = o.sit ? 40 : o.drop - 34; p.cut(`M${-s + 6}-14L${s - 6}-14L${s + 18} ${b}Q0 ${b + 14} ${-s - 18} ${b}Z`, w.low, { s: 2 }); p.line(`M-9-8L-18 ${b}M9-8L18 ${b}`, dim(w.low, .2), 1.6); p.cut(TORSO(s).replace(/ 6Q0 12/, '-6Q0 0').replace(/ 6L/, '-6L'), w.top); },
  cardigan(p, w, s, o) { if (w.skirt) FIT.skirt(p, w, s, o); p.cut(TORSO(s), w.shirt); p.cut(`M-11-99Q${-s + 2}-97 ${-s - 1}-84L${-s + 3}-40L${-s + 2} 12Q-12 16-3 13L-2-46Z`, w.top, { s: 1.4 }); p.cut(`M11-99Q${s - 2}-97 ${s + 1}-84L${s - 3}-40L${s - 2} 12Q12 16 4 13L-1-46Z`, w.top, { s: 1.4 }); [-34, -18, -2].forEach(y => p.dot(1, y, 2.8, dim(w.top, .45))); p.cut('M9-20L24-19L23-3L10-4Z', dim(w.top, .12), { s: .8, e: .5 }); },
  suit(p, w, s) { p.cut(TORSO(s + 1), w.shirt); p.cut('M-3-92L5-92L7-58L1-48L-5-58Z', C.tomato, { s: 1 }); p.cut(`M-11-99Q${-s + 2}-98 ${-s - 2}-85L${-s + 3}-40L${-s} 20Q-10 24 2 20L1-40Z`, w.top, { s: 1.4 }); p.cut(`M11-99Q${s - 2}-98 ${s + 2}-85L${s - 3}-40L${s} 20Q12 24 5 18L1-40Z`, w.top, { s: 1.4 }); p.cut('M-11-99L-1-46L-19-72L-15-78L-22-86Z', lit(w.top, .16), { s: 1 }); p.cut('M11-99L2-46L20-72L16-78L23-86Z', lit(w.top, .16), { s: 1 }); p.dot(3, -26, 2.8, dim(w.top, .4)); },
};
// The same clothes from behind.
function back(p, w, s, o) { const f = w.fit; if (f === 'coat') return FIT.coat(p, w, s, o); if (f === 'dress' || f === 'skirt') FIT[f](p, w, s, o); else { if (w.skirt) FIT.skirt(p, w, s, o); p.cut(TORSO(s), w.top); }
  if (f === 'dungarees' || f === 'apron') { const c = f === 'apron' ? w.apron : w.low; p.limb([[-17, -97], [2, -60], [16, -26]], [4, 4, 4], c, { s: 1 }); p.limb([[17, -97], [-2, -60], [-16, -26]], [4, 4, 4], c, { s: 1 }); p.cut(`M${-s + 3}-30Q0-24 ${s - 3}-30L${s - 4} 8Q0 14 ${-s + 4} 8Z`, f === 'apron' ? w.top : c, { s: 1.4 }); if (f === 'apron') p.cut('M-2-28L-26-36L-24-18ZM2-28L26-36L24-18Z', c, { s: 1 }); else { p.box(-20, -18, 15, 17, lit(c, .14), { s: .8 }); p.box(6, -18, 15, 17, lit(c, .14), { s: .8 }); } }
  else if (f === 'hoodie') p.cut('M-24-100Q0-92 24-100Q26-60 0-52Q-26-60-24-100Z', dim(w.top, .16), { s: 2 });
  else if (f !== 'dress') p.line('M0-88L0 4', dim(w.top, .18), 1.4); }
const COLLAR = {
  hoodie(p, w) { p.cut('M-18-100Q0-84 19-100Q20-90 10-84Q0-78-10-84Q-19-90-18-100Z', dim(w.top, .14), { s: 1.4 }); p.line('M-6-83L-8-60M7-83L9-63', C.paper, 2.2); },
  dungarees(p, w) { p.cut('M-13-104Q0-92 14-104L14-97Q0-86-13-97Z', dim(w.top, .14), { s: .8, e: .6 }); },
  apron(p, w) { p.cut('M-14-102L1-90L-10-80Z', lit(w.top, .3), { s: 1 }); p.cut('M15-102L1-90L12-80Z', lit(w.top, .3), { s: 1 }); },
  cardigan(p, w) { p.cut('M-13-102L0-91L-8-82Z', w.shirt, { s: .8 }); p.cut('M14-102L0-91L9-82Z', w.shirt, { s: .8 }); },
  suit(p, w) { p.cut('M-12-102L1-92L-7-84Z', w.shirt, { s: .6 }); p.cut('M13-102L1-92L8-84Z', w.shirt, { s: .6 }); },
  plain(p, w) { p.cut('M-13-103Q0-92 14-103L15-97Q0-85-14-97Z', dim(w.top, .16), { s: .8, e: .6 }); },
  skirt(p, w) { p.cut('M-13-103Q0-92 14-103L15-97Q0-85-14-97Z', dim(w.top, .12), { s: .8, e: .6 }); },
};
