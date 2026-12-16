// This Set: a person doing an exercise, drawn in SVG and moving smoothly.
// Units are centimetres. x is forward (the way he faces), y is up, z is to his right.
// How to write a pose: gym/tests/figure/HOW.md
import { drawKit, LAYERS, spline, open, disc, add, sub, mul, len, unit } from './kit.js';

const RAD = Math.PI / 180, sin = a => Math.sin(a * RAD), cos = a => Math.cos(a * RAD);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
const smooth = k => (k = clamp(k, 0, 1), k * k * (3 - 2 * k));
export const BONES = { thigh: 43.5, shank: 43, upper: 32, fore: 26, grip: 6.5, ankle: 8, ball: 13, shoulder: 18, hip: 9.5 };
const SH = 48.5, NECK = 55, YAW = 0.15, PITCH = 0.2;
const SIDES = ['R', 'L'], SG = { R: 1, L: -1 };

// Starting positions. A key changes only what differs from these.
const PRESETS = {
  stand: {},
  hinge: { stand: [8, 18], lean: 62, arms: [0, 0] },
  squat: { stand: [98, 118], lean: 38 },
  seat: { hip: [0, 56], feet: [40, 0, 12], arms: [10, 10] },
  bench: { hip: [0, 56], lean: -90, feet: [44, 0, 20], hands: [-46, 118, 20] },
  incline: { hip: [0, 55], lean: -55, feet: [42, 0, 18], hands: [-34, 145, 20] },
  decline: { hip: [0, 52], lean: -108, feet: [56, 30, 12], sole: 35, hands: [-50, 98, 20] },
  floor: { hip: [0, 11], lean: -90, feet: [42, 0], arms: [-88, 4, 12] },
  prone: { hip: [0, 11], lean: 88, legs: [-90, 0, 4], ankle: 160, arms: [100, 10] },
  plank: { stand: [-70, 0], feet: [0, 0], heel: 70, lean: 70, hands: [142, 0, 22], palm: 'flat', flare: 35 },
  forearms: { stand: [-79, 0], feet: [0, 0], heel: 79, lean: 79, arms: [0, 90], palm: 'flat' },
  hang: { hip: [0, 90], legs: [4, 10, 1], ankle: 120, hands: [0, 203, 24], flare: 60 },
  support: { hip: [0, 90], legs: [-4, 12, 1], ankle: 115, hands: [0, 80, 26] },
  kneel: { kneel: [0, 0] },
  fours: { kneel: [0, 0], lean: 88, hands: [47, 0, 18], palm: 'flat' },
  sidelie: { view: 'front', hip: [0, 17], roll: -90, legs: [4, 4], arms: [10, 20] },
};
const START = { hip: [0, 94.5, 0], lean: 0, roll: 0, yaw: 0, spine: 0, side: 0, twist: 0, head: 0, tilt: 0,
  feet: [0, 0, 10], stand: [0, 0, 0], arms: [2, 12, 5, 0], flare: 20, splay: 8, sole: 0, heel: 0, ankle: 90, shrug: 0, reach: 0, straight: 0 };
const BODY = ['lean', 'roll', 'yaw', 'spine', 'side', 'twist', 'head', 'tilt'];
const PER_SIDE = ['flare', 'splay', 'sole', 'heel', 'ankle', 'shrug', 'reach'];
const fill = (v, d) => d.map((x, i) => v[i] ?? x);

// Puts one key's fields onto a full state. Anything set replaces the way that limb was held before.
function put(s, key) {
  for (const k of BODY) if (key[k] !== undefined) s[k] = key[k];
  for (const S of SIDES) {
    const get = (both, one) => key[one + S] ?? key[both];
    for (const k of PER_SIDE) if (get(k, k) !== undefined) s[k + S] = get(k, k);
    const foot = get('feet', 'foot'), leg = get('legs', 'leg'), st = get('stand', 'stand'), kn = get('kneel', 'kneel');
    const hand = get('hands', 'hand'), arm = get('arms', 'arm');
    if (foot) { s['foot' + S] = fill(foot, [0, 0, s['foot' + S]?.[2] ?? 10]); if (s['lm' + S] !== 'stand') s['lm' + S] = 'pin'; }
    if ((key.hip || key.shoulders) && s['lm' + S] === 'stand') s['lm' + S] = 'pin';
    if (leg) { s['leg' + S] = fill(leg, [0, 0, 0]); s['lm' + S] = 'free'; }
    if (st) { s['leg' + S] = fill(st, [0, 0, 0]); s['lm' + S] = 'stand'; }
    if (kn) { s['leg' + S] = fill(kn, [0, 0, 6]); s['lm' + S] = 'kneel'; }
    if (typeof hand === 'string') s['am' + S] = hand;
    else if (hand) { s['hand' + S] = fill(hand, [0, 0, s['hand' + S]?.[2] ?? 20]); s['am' + S] = 'pin'; }
    if (arm) { s['arm' + S] = fill(arm, [0, 0, 0, 0]); s['am' + S] = 'free'; }
  }
  if (key.hip) { s.hip = fill(key.hip, [0, 0, 0]); s.root = 'hip'; }
  if (key.shoulders) { s.hip = fill(key.shoulders, [0, 0, 0]); s.root = 'shoulders'; }
  if (key.straight !== undefined) s.straight = +key.straight;
  return s;
}

const cache = new WeakMap();
// Turns a short pose into complete keys, ready to blend.
export function resolvePose(pose) {
  if (cache.has(pose)) return cache.get(pose);
  const base = PRESETS[pose.base || 'stand'];
  if (!base) throw new Error('No such base: ' + pose.base);
  let last = put(put({ handR: [0, 0, 20], handL: [0, 0, 20], legR: [0, 0, 0], legL: [0, 0, 0], armR: [0, 0, 0, 0], armL: [0, 0, 0, 0] }, START), base);
  const round = pose.tempo === 'cycle' && pose.keys.length > 1 ? pose.keys.filter(k => k.t < 1) : pose.keys; // a cycle joins its own end
  const keys = round.map(k => (last = put(structuredClone(last), k), { t: k.t, s: last }));
  const pm = pose.palm || base.palm || 'fist', palm = Array.isArray(pm) ? pm : [pm, pm], out = { pose, keys, palm, view: pose.view || base.view || 'side', tempo: pose.tempo || 'reps' };
  // A limb held two different ways in two keys is pinned at the places it would have been.
  for (const S of SIDES) {
    if (new Set(keys.map(k => k.s['am' + S])).size > 1) for (const k of keys) {
      const J = solve(k.s, palm); k.s['hand' + S] = mulz(J['pin' + S], SG[S]); k.s['am' + S] = 'pin';
    }
    if (new Set(keys.map(k => k.s['lm' + S])).size > 1) {
      const all = keys.map(k => solve(k.s, palm));
      keys.forEach((k, i) => { const J = all[i], f = J['foot' + S]; k.s.hip = J.hip; k.s['foot' + S] = mulz(f.ref, SG[S]);
        k.s['sole' + S] = f.pitch; k.s['heel' + S] = 0; k.s['lm' + S] = 'pin'; });
    }
  }
  out.names = Object.keys(keys[0].s).filter(n => typeof keys[0].s[n] !== 'string');
  cache.set(pose, out);
  return out;
}
const mulz = (p, z) => [p[0], p[1], p[2] * z];

// Smooth blending that never overshoots, so anything that should stay still stays exactly still.
function curve(ts, vs, t, loop) {
  const n = ts.length; if (n === 1) return vs[0];
  const T = i => loop ? ts[((i % n) + n) % n] + Math.floor(i / n) : ts[i], Y = i => loop ? vs[((i % n) + n) % n] : vs[i];
  let i = loop ? -1 : 0; while (i < (loop ? n : n - 2) && t >= T(i + 1)) i++;
  const slope = j => (Y(j + 1) - Y(j)) / (T(j + 1) - T(j));
  const tan = j => { if (!loop && (j === 0 || j === n - 1)) return n === 2 ? slope(0) : 0; const a = slope(j - 1), b = slope(j); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
  const h = T(i + 1) - T(i), k = clamp((t - T(i)) / h, 0, 1), k2 = k * k, k3 = k2 * k;
  return (2 * k3 - 3 * k2 + 1) * Y(i) + (k3 - 2 * k2 + k) * h * tan(i) + (3 * k2 - 2 * k3) * Y(i + 1) + (k3 - k2) * h * tan(i + 1);
}
export function stateAt(R, t) {
  const loop = R.tempo === 'cycle', ts = R.keys.map(k => k.t), s = {};
  const at = (n, tt) => { const v = R.keys[0].s[n]; if (typeof v === 'string') return v;
    return Array.isArray(v) ? v.map((_, j) => curve(ts, R.keys.map(k => k.s[n][j]), tt, loop)) : curve(ts, R.keys.map(k => k.s[n]), tt, loop); };
  if (loop) t = ((t % 1) + 1) % 1;
  for (const n of Object.keys(R.keys[0].s)) {
    const other = R.pose.mirror && n.endsWith('L');
    s[n] = other ? at(n.slice(0, -1) + 'R', (t + 0.5) % 1) : at(n, t);
  }
  for (const S of SIDES) if (R.pose.orbit) { const [x, y, rx, ry] = R.pose.orbit, a = 360 * (t + (S === 'L' ? 0.5 : 0));
    s['foot' + S] = [x + rx * sin(a), y + ry * cos(a), s['foot' + S][2]]; s['lm' + S] = 'pin'; }
  return s;
}

const rot = (v, k, a) => { const c = cos(a), s = sin(a), d = (v[0] * k[0] + v[1] * k[1] + v[2] * k[2]) * (1 - c);
  return [v[0] * c + (k[1] * v[2] - k[2] * v[1]) * s + k[0] * d, v[1] * c + (k[2] * v[0] - k[0] * v[2]) * s + k[1] * d, v[2] * c + (k[0] * v[1] - k[1] * v[0]) * s + k[2] * d]; };
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], NY = [0, -1, 0], NZ = [0, 0, -1];
const dir = (a, out = 0, sg = 1) => [sin(a) * cos(out), -cos(a) * cos(out), sin(out) * sg];
const STATIONS = [-9, -4, 0, 6, 12, 18, 24, 30, 36, 42, SH, 52, NECK];

// Two bones, one bend. `way` -1 bends like an elbow, +1 like a knee; `turn` swings the bend out to the side.
function reachTo(A, B, a, b, way, turn, sg) {
  const v = sub(B, A), full = len(v), d = clamp(full, Math.abs(a - b) + 0.5, a + b - 0.02), e = unit(v), h2 = Math.hypot(e[0], e[1]);
  const p0 = h2 > 0.12 ? [-way * e[1] / h2, way * e[0] / h2, 0] : [-0.3, -1, 0];
  let p = [p0[0] * cos(turn), p0[1] * cos(turn), sin(turn) * sg]; const k = p[0] * e[0] + p[1] * e[1] + p[2] * e[2];
  p = unit(sub(p, mul(e, k)));
  const x = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x));
  return { mid: add(A, add(mul(e, x), mul(p, h))), end: add(A, mul(e, d)), miss: Math.abs(full - d) };
}

// Where a hand goes when it's named by a place on the body: [up the spine, forward, sideways, bend turned out].
const PLACES = { back: [51, -12, 27, 150], front: [58.5, 9.5, 22, 10], goblet: [41, 18, 5, 25], chest: [40, 14, -9, 40],
  hips: [5, 2, 19, 60], head: [66, -3, 11, 75], belly: [16, 14, 5, 50], shoulders: [47, 11, 14, 10], lap: [0, 16, 9, 40] };

// Every joint, in three dimensions, for one state.
export function solve(s, palm = ['fist', 'fist'], breath = 0) {
  const B = BONES, J = { miss: 0 };
  const W = v => rot(rot(v, X, s.roll), NY, s.yaw), N = v => rot(rot(v, NY, -s.yaw), X, -s.roll);
  const pel = v => rot(rot(rot(v, X, s.roll), NZ, s.lean), NY, s.yaw), R = pel(Z);
  const frame = (h, tw = s.twist) => { const k = smooth((h - 2) / 34), f = v => pel(rot(rot(rot(v, NY, tw * k), X, s.side * k), NZ, s.spine * k)); return { U: f(Y), F: f(X), R: f(Z) }; };
  let hip = s.hip;
  const foot = (S) => { // shoe on the floor, tipped by `sole` about its middle and by `heel` about the ball of the foot
    const p = s['foot' + S], z = p[2] * SG[S], a = s['sole' + S], h = a - s['heel' + S], ref = [p[0], p[1], z];
    const ax = k => [W([cos(k), sin(k), 0]), W([-sin(k), cos(k), 0])], [f0] = ax(a), [f, u] = ax(h), ball = add(ref, mul(f0, B.ball));
    return { ref, pitch: h, ankle: add(ball, add(mul(f, -B.ball), mul(u, B.ankle))), f, u, flex: s['heel' + S] }; };
  const lead = ['stand', 'kneel'].includes(s.lmR) ? 'R' : ['stand', 'kneel'].includes(s.lmL) ? 'L' : null;
  if (lead) { // build the hips up from a planted foot or knee
    let [a, b, c] = s['leg' + lead], knee, th; const side = mul(R, B.hip * SG[lead]);
    if (!c && s.lmR === 'stand' && s.lmL === 'stand' && s.footR[2] === s.footL[2]) c = Math.asin(clamp((s.footR[2] - B.hip) / (B.thigh + B.shank), -0.5, 0.5)) / RAD;
    if (s['lm' + lead] === 'stand') { th = W(dir(a, c, SG[lead])); knee = sub(foot(lead).ankle, mul(W(dir(a - b, c, SG[lead])), B.shank)); }
    else { th = W(dir(b)); knee = [a, c, B.hip * SG[lead]]; }
    hip = sub(sub(knee, mul(th, B.thigh)), side);
  }
  const toTop = () => { const n = 16; let c = [0, 0, 0]; for (let i = 0; i < n; i++) c = add(c, mul(frame(SH * (i + 0.5) / n).U, SH / n)); return c; };
  if (s.root === 'shoulders' && !lead) hip = sub(hip, toTop()); // shoulders stay put and the hips move
  if (s.straight && !lead) { // hips rise or sink until the arms are just straight, so a bar keeps its line
    const c = add(hip, toTop()), f = frame(SH), sh = add(add(c, mul(f.R, B.shoulder)), add(mul(f.U, s.shrugR), mul(f.F, s.reachR))), h = s.handR, D = B.upper + (palm[0] === 'fist' ? B.fore + B.grip : B.fore) - 0.25;
    const dy = Math.sqrt(Math.max(0, D * D - (sh[0] - h[0]) ** 2 - (sh[2] - h[2]) ** 2)); hip = add(hip, [0, (h[1] + (sh[1] > h[1] ? dy : -dy) - sh[1]) * s.straight, 0]);
  }
  J.hip = hip; J.pel = { U: pel(Y), F: pel(X), R };
  // the spine, a little at a time, so it bends as a curve
  let p = hip, at = 0; const line = h => { const n = Math.max(1, Math.ceil(Math.abs(h - at) / 3)), d = (h - at) / n; for (let i = 0; i < n; i++) { p = add(p, mul(frame(at + d / 2).U, d)); at += d; } return p; };
  J.spine = STATIONS.map(h => { if (h <= 0) return { h, c: add(hip, mul(J.pel.U, h)), ...J.pel }; return { h, c: line(h), ...frame(h) }; });
  J.breath = breath;
  const top = J.spine[J.spine.length - 1], ch = J.spine.find(q => q.h === SH);
  const nod = s.head + (s.root === 'shoulders' ? Math.min(0, s.lean + s.spine + 90) : 0), hc = frame(SH, s.twist / Math.hypot(1, s.twist / 30)), hf = v => rot(rot(v, hc.R, nod), hc.F, s.tilt); // looking up is positive; the head turns less than the chest
  J.neck = top.c; J.headU = hf(hc.U); J.headF = hf(hc.F); J.headR = hf(hc.R);
  J.head = add(add(top.c, mul(hc.F, 0.8)), mul(unit(add(ch.U, J.headU)), 7.5));
  for (const S of SIDES) {
    const g = SG[S], grips = palm[S === 'R' ? 0 : 1], hipJ = add(hip, mul(R, B.hip * g)), mode = s['lm' + S]; let kn, an, ft;
    if (mode === 'pin' || (mode === 'stand' && S !== lead)) {
      ft = foot(S); const r = reachTo(N(hipJ), N(ft.ankle), B.thigh, B.shank, 1, s['splay' + S], g); kn = W(r.mid); an = W(r.end); J.miss = Math.max(J.miss, r.miss);
    } else {
      const kneeling = mode === 'kneel'; let [a, b, c] = s['leg' + S], bend = s['ankle' + S]; if (kneeling) { a = b; b = a + 90; c = 0; bend = 172; }
      kn = add(hipJ, mul(W(dir(a, c, g)), B.thigh)); an = add(kn, mul(W(dir(a - b, c, g)), B.shank));
      if (mode === 'stand') ft = foot(S);
      else { const pt = a - b - bend + 90, u = W([-sin(pt), cos(pt), 0]); ft = { f: W([cos(pt), sin(pt), 0]), u, pitch: pt, ref: sub(an, mul(u, B.ankle)), flex: 0 }; }
    }
    J['hip' + S] = hipJ; J['knee' + S] = kn; J['ankle' + S] = an; J['foot' + S] = { ...ft, ankle: an };
    // arms
    const sh = add(add(ch.c, mul(ch.R, B.shoulder * g)), add(mul(ch.U, s['shrug' + S] + breath * 0.5), mul(ch.F, s['reach' + S]))), am = s['am' + S], off = { turned: [1, 5, 0], flat: [-1, 5, 0], wall: [-5, -1, 0] }[grips]; let el, wr, pin, gr;
    if (am === 'free') {
      const [a, f, o, t] = s['arm' + S], u = dir(a, o, g), fwd = [cos(a), sin(a), 0], up = [u[1] * fwd[2] - u[2] * fwd[1], u[2] * fwd[0] - u[0] * fwd[2], u[0] * fwd[1] - u[1] * fwd[0]];
      const bend = add(mul(fwd, cos(t)), mul(up, sin(t) * g)), fd = add(mul(u, cos(f)), mul(bend, sin(f)));
      el = add(sh, mul(W(u), B.upper)); gr = W(fd); wr = add(el, mul(gr, B.fore)); pin = off ? sub(wr, off) : add(wr, mul(gr, B.grip));
    } else {
      let turn = s['flare' + S];
      if (am === 'pin') pin = mulz(s['hand' + S], g);
      else if (am === 'other') { pin = add(J.pinR, [-2, 5, -2]); }
      else { const q = PLACES[am]; if (!q) throw new Error('No such place for a hand: ' + am); let o = hip, fr = J.pel, h = q[0];
        if (h > 60) { o = J.head; fr = { U: J.headU, F: J.headF, R: J.headR }; h -= 62; } else if (h > 8) { o = ch.c; fr = ch; h -= SH; }
        pin = add(add(o, mul(fr.U, h)), add(mul(fr.F, q[1]), mul(fr.R, q[2] * g))); turn = q[3]; }
      const r = reachTo(N(sh), N(off ? add(pin, off) : pin), B.upper, off ? B.fore : B.fore + B.grip, -1, turn, g); J.miss = Math.max(J.miss, r.miss);
      el = W(r.mid); const end = W(r.end); gr = unit(sub(end, el)); wr = add(el, mul(gr, B.fore)); pin = off ? sub(wr, off) : end;
    }
    J['sh' + S] = sh; J['elbow' + S] = el; J['wrist' + S] = wr; J['pin' + S] = pin; J['gr' + S] = gr;
  }
  return J;
}

// ---- drawing ----
const PROJ = { top: p => [p[0], -p[2]], side: p => [p[0] - p[2] * YAW, p[1]], front: p => [-p[2], p[1] - p[0] * PITCH], back: p => [p[2], p[1] + p[0] * PITCH] };
// Outlines. Limbs: [how far along, front, back] from the side and [along, outer, inner] from the front.
const SHAPE = {
  side: {
    thigh: [[-0.13, 5.4, -6], [-0.05, 8.6, -9], [0.1, 9.8, -10], [0.3, 9.7, -9.4], [0.55, 8.6, -8.2], [0.8, 7, -6.8], [0.95, 6.4, -6.2], [1.07, 4.6, -4.4]],
    shank: [[-0.12, 4.4, -4.2], [0, 6.3, -6], [0.14, 5.9, -7], [0.3, 5.3, -7.8], [0.48, 4.8, -7.2], [0.72, 4.3, -5.3], [0.9, 4.4, -4.8], [0.97, 4.5, -4.8]],
    upper: [[-0.1, 5, -5], [0.1, 6, -6], [0.4, 5.3, -5.9], [0.7, 4.8, -5.1], [0.95, 4.3, -4.4], [1.08, 3, -3]],
    sleeve: [[-0.2, 2.6, -3.4], [-0.12, 5.8, -6.4], [0.04, 7.7, -7.7], [0.28, 7.3, -7.3], [0.52, 6.9, -7.1]],
    fore: [[-0.12, 3, -3], [0.02, 4.6, -4.5], [0.22, 5.1, -4.8], [0.5, 4.3, -4], [0.85, 3, -2.9], [1.05, 2.8, -2.8]],
  },
  front: {
    thigh: [[-0.16, 3.6, -5], [-0.04, 7.2, -7], [0.12, 9, -8.4], [0.35, 8.9, -8.2], [0.6, 7.8, -7.2], [0.85, 6.5, -6.2], [1.05, 4.6, -4.6]],
    shank: [[-0.1, 4.2, -4.2], [0.03, 6, -5.8], [0.25, 6.9, -6.4], [0.45, 6.3, -5.9], [0.72, 4.8, -4.6], [0.9, 4.8, -4.8], [0.97, 4.8, -4.8]],
    upper: [[-0.1, 4.8, -4.8], [0.1, 5.8, -5.6], [0.4, 5.2, -5.2], [0.7, 4.7, -4.7], [0.95, 4.2, -4.4], [1.08, 3, -3]],
    sleeve: [[-0.17, 1.5, -5], [-0.1, 4.8, -7], [0.04, 7.4, -7], [0.28, 7.3, -6.6], [0.52, 6.9, -6.8]],
    fore: [[-0.12, 3, -3], [0.02, 4.3, -4.4], [0.22, 5, -4.7], [0.5, 4.2, -3.9], [0.85, 3, -2.8], [1.05, 2.7, -2.7]],
  },
};
// Torso: [up the spine from the hip, chest side, back side, half width]
const TRUNK = { '-9': [3.5, 5.5, 9], '-4': [7.6, 10.8, 16], 0: [9.4, 12.6, 18.4], 6: [10.2, 11.8, 17.2], 12: [10.5, 10.2, 15.8], 18: [10.8, 9.2, 15.4], 24: [11.2, 9.8, 16.2],
  30: [12.2, 11.2, 17.6], 36: [13.2, 12.4, 19.6], 42: [13, 12.8, 20.4], [SH]: [10.6, 12, 17.6], 52: [7.4, 10, 13], [NECK]: [4.6, 7.2, 8] };
const PART = { chest: ['chest'], back: ['lats', 'traps'], shoulders: ['delts'], arms: ['biceps', 'triceps'], legs: ['quads', 'hams'], glutes: ['glutes'], core: ['abs'],
  full: ['chest', 'lats', 'delts', 'biceps', 'triceps', 'quads', 'hams', 'glutes', 'abs'] };
// Muscles on a limb: [along, across], where across runs from 1 (front or outer edge) to -1 (back or inner edge).
const ON_LIMB = {
  quads: ['thigh', [[-0.02, 0.2], [0.1, 1], [0.3, 1], [0.55, 1], [0.8, 1], [0.92, 0.6], [0.86, 0.1], [0.6, -0.12], [0.3, -0.15], [0.08, -0.1]]],
  hams: ['thigh', [[0.12, -1], [0.3, -1], [0.55, -1], [0.8, -1], [0.96, -0.85], [0.88, -0.45], [0.6, -0.3], [0.3, -0.3], [0.12, -0.5]]],
  thigh: ['thigh', [[-0.06, 0.3], [0.1, 1], [0.3, 1], [0.55, 1], [0.8, 1], [0.95, 0.6], [0.97, -0.6], [0.8, -1], [0.55, -1], [0.3, -1], [0.14, -1], [0, -0.5]]],
  thighFront: ['thigh', [[0.2, 0], [0.25, 0.75], [0.36, 1], [0.55, 1], [0.8, 1], [0.93, 0.6], [0.95, 0], [0.93, -0.6], [0.8, -1], [0.55, -1], [0.36, -1], [0.25, -0.75]]],
  hipside: ['thigh', [[-0.02, 0.5], [0.02, 0.98], [0.12, 1], [0.35, 1], [0.5, 0.96], [0.46, 0.3], [0.12, 0.1]]],
  inner: ['thigh', [[0.1, -0.2], [0.12, -1], [0.35, -1], [0.6, -1], [0.85, -1], [0.9, -0.4], [0.6, 0], [0.3, 0.1]]],
  calves: ['shank', [[0.02, -0.9], [0.14, -1], [0.3, -1], [0.48, -1], [0.72, -0.95], [0.7, -0.2], [0.5, 0.3], [0.28, 0.4], [0.08, 0.2]]],
  delts: ['sleeve', [[-0.19, 0], [-0.12, 1], [0.04, 1], [0.28, 0.95], [0.44, 0.1], [0.28, -0.95], [0.04, -1], [-0.12, -1]]],
  biceps: ['sleeve', [[0.2, 0.3], [0.26, 0.96], [0.42, 1], [0.62, 0.78], [0.86, 0.66], [0.95, 0.2], [0.8, -0.2], [0.5, -0.25], [0.28, -0.1]]],
  triceps: ['sleeve', [[0.16, -0.3], [0.2, -0.96], [0.42, -1], [0.62, -0.78], [0.86, -0.66], [0.94, -0.2], [0.78, 0.2], [0.5, 0.25], [0.26, 0.1]]],
  arm: ['sleeve', [[0.18, 0], [0.24, 0.8], [0.4, 1], [0.6, 0.78], [0.84, 0.64], [0.95, 0], [0.84, -0.64], [0.6, -0.78], [0.4, -1], [0.24, -0.8]]],
  forearms: ['fore', [[0.02, 0.6], [0.2, 1], [0.5, 1], [0.8, 0.8], [0.8, -0.8], [0.5, -1], [0.2, -1], [0.02, -0.6]]],
};
// Muscles on the trunk: pairs of [up the spine, degrees round from the breastbone], drawn on each side.
const ON_TRUNK = {
  chest: [[46, 3], [46.5, 30], [44, 62], [39, 72], [34.5, 55], [33, 28], [34, 3], [40, 3]],
  abs: [[31, 2], [30.5, 34], [25, 55], [15, 58], [7, 46], [5, 2], [13, 2], [22, 2]],
  lats: [[44, 92], [38, 84], [28, 92], [18, 122], [12, 177], [22, 177], [34, 177], [48.5, 177], [50.5, 122]],
  traps: [[54, 100], [51, 120], [47, 128], [45, 177], [50, 177], [54.5, 177]],
};
const HEAD = {
  side: {
    skin: [[-8, 2], [-9.2, 7], [-6, 14.5], [0, 16.8], [6, 14.6], [8.9, 10], [9, 6.6], [10.1, 4.2], [11.7, 2], [10.2, 0.5], [9.9, -1.6], [9.3, -5], [6, -7], [0, -5], [-4, -2]],
    hair: [[8.6, 12.4], [6.4, 11.6], [4.6, 10.6], [4, 7.4], [2.7, 4.6], [0.8, 5.2], [-0.4, 7], [-3.4, 6.8], [-5, 3.4], [-5.4, -0.6], [-8.2, -0.8], [-10, 5], [-9.4, 12], [-4.6, 17.4], [2, 18.6], [7.2, 16.4]],
    beard: [[2.7, 5], [3.4, 1.6], [6, 0.8], [8.2, 1.2], [10.3, 0.3], [10.1, -2], [9.7, -5.6], [6.4, -7.8], [0.6, -5.6], [-0.8, -1], [0.6, 4]],
    ear: [[-2.4, 5], [-0.8, 5.6], [0.4, 4.4], [-0.2, 2], [-1.6, 0.6], [-2.8, 2.6]], lip: [[10.3, -1.5], [7.6, -1.8]], eye: [[7.2, 7], [8.2, 7]],
  },
  front: {
    skin: [[0, 16.8], [5.4, 15], [7.6, 9], [7.5, 3], [6.4, -2.6], [3.6, -6.4], [0, -7.4], [-3.6, -6.4], [-6.4, -2.6], [-7.5, 3], [-7.6, 9], [-5.4, 15]],
    hair: [[7.7, 5.4], [8.4, 9], [7.8, 14], [4.4, 17.8], [0, 18.6], [-4.4, 17.8], [-7.8, 14], [-8.4, 9], [-7.7, 5.4], [-6.7, 8], [-6.1, 11.4], [-3, 12.8], [0, 13], [3, 12.8], [6.1, 11.4], [6.7, 8]],
    beard: [[7.6, 5], [7.2, -1], [5.4, -5.6], [0, -8.4], [-5.4, -5.6], [-7.2, -1], [-7.6, 5], [-6.4, 1.6], [-3.4, 0.4], [0, 1], [3.4, 0.4], [6.4, 1.6]],
    ear: [[8, 6.4], [9, 4.6], [8.4, 1.8], [7.4, 2], [7.2, 5.6]], lip: [[2, -1.8], [0, -2.1], [-2, -1.8]], eye: [[3.2, 7], [3.2, 6.2]],
  },
};

const SHOE = [[-6, 1.5], [-7.2, -4], [-6.4, -8], [4, -8], [13, -8], [19, -8], [20.6, -6], [18, -3.4], [12, -1.6], [7.6, 0.6], [4.8, 3]];
const SOLE = [[-7.1, -6.2], [-6.6, -8.2], [4, -8.2], [13, -8.2], [19.2, -8.2], [20.4, -6.6], [13, -6.5], [4, -6.2]];
const FIST = [[-1, 2.7], [2.6, 4], [6.6, 4.5], [9.8, 3], [10.6, -0.6], [9.2, -3.8], [5, -4.4], [1.6, -3.6], [-1, -2.7]];
const OPEN = [[-1, 2.7], [3, 4], [8, 3.6], [13, 2.6], [17.4, 1], [17.4, -1], [13, -2.6], [7, -3.6], [2.6, -3.4], [-1, -2.7]];
const PALM = [[-4.2, 5.6], [-1, 7.4], [2.4, 6.4], [6, 4], [11, 2.6], [15, 1.5], [15, 0], [6, 0], [-3.4, 0], [-4.6, 2.4]];

// Every shape for one moment: [layer, look, path, loose]. The list is the same length for every moment of a pose.
export function draw(R, t, { parts = [], also = [], breath = 0 } = {}) {
  const J = solve(stateAt(R, t), R.palm, breath), isSide = R.view === 'side', tilt = R.pose.depth, p = tilt ? q => [q[0] - q[2] * tilt[0], q[1] - q[2] * tilt[1]] : PROJ[R.view], view = R.view === 'top' ? (R.keys[0].s.lean > 0 ? 'back' : 'front') : R.view, out = [], set = SHAPE[isSide ? 'side' : 'front'];
  const put = (layer, look, d, loose) => out.push([layer, look, d, loose]);
  const J0 = R.J0 || (R.J0 = solve(stateAt(R, 0), R.palm)), J1 = R.J1 || (R.J1 = solve(stateAt(R, R.tempo === 'cycle' ? 0.5 : 1), R.palm));
  const sat = view === 'front' && J0.kneeR[0] - J0.hipR[0] > 18;
  drawKit(R.pose.kit, { J, J0, J1, view, side: isSide, top: R.view === 'top', p, t, pose: R.pose }, put);
  const lit = new Map(); // muscle -> 'on' or 'also'
  for (const [list, look] of [[also, 'also'], [parts, 'on']]) for (const x of list || []) for (const m of R.pose.focus?.[x] || PART[x] || []) lit.set(m, x === 'full' ? 'also' : look);
  for (const [a, b, whole] of [['biceps', 'triceps', 'arm'], ['quads', 'hams', 'thigh']]) if (lit.has(a) && lit.get(a) === lit.get(b)) { lit.set(whole, lit.get(a)); lit.delete(a); lit.delete(b); }
  const limb = (seg, A, B, S) => {
    const a = p(A), b = p(B), L = len(sub(B, A)), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), soft = Math.max(0, 4 - l) * 0.5, m = Math.hypot(dx, dy - soft) || 1;
    const ux = dx / m, uy = (dy - soft) / m, k = isSide ? 1 : view === 'front' ? -SG[S] : SG[S], nx = -uy * k, ny = ux * k, prof = set[seg];
    const at = (t2, w) => { const s = t2 < 0 ? t2 * L : t2 > 1 ? l + (t2 - 1) * L : t2 * l; return [a[0] + ux * s + nx * w, a[1] + uy * s + ny * w]; };
    const wide = (t2, u) => { let i = 0; while (i < prof.length - 2 && t2 > prof[i + 1][0]) i++; const q = prof[i], r = prof[i + 1], f = clamp((t2 - q[0]) / (r[0] - q[0]), 0, 1); return u >= 0 ? u * mix(q[1], r[1], f) : -u * mix(q[2], r[2], f); };
    return { at, pt: (t2, u) => at(t2, wide(t2, u)), round: () => spline([...prof.map(q => at(q[0], q[1])), ...prof.slice().reverse().map(q => at(q[0], q[2]))]),
      cut: () => open([...prof.slice().reverse().map(q => at(q[0], q[1])), ...prof.map(q => at(q[0], q[2]))], true) };
  };
  const glowOn = (names, limbs, layer, far) => { for (const n of names) if (lit.has(n)) { const [seg, q] = !isSide && ON_LIMB[n + 'Front'] || ON_LIMB[n]; put(layer, 'f-' + lit.get(n) + far, spline(q.map(v => limbs[seg].pt(v[0], v[1])))); } };
  const tr = J.spine.map(q => { const [f, b, w] = TRUNK[q.h]; return { ...q, f: f * (1 + breath * (q.h > 20 && q.h < 50 ? 0.12 : 0)), b, w: w * (1 + breath * (q.h > 20 && q.h < 50 ? 0.04 : 0)), c2: p(q.c), F2: p(q.F), R2: p(q.R) }; });
  const edge = tr.map((q, i) => { const a = tr[Math.max(0, i - 1)].c2, b = tr[Math.min(tr.length - 1, i + 1)].c2, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
    const fn = q.F2[0] * n[0] + q.F2[1] * n[1], rn = q.R2[0] * n[0] + q.R2[1] * n[1], e = g => Math.hypot((fn * g > 0 ? q.f : q.b) * fn, q.w * rn) * g; return { h: q.h, a: add(q.c2, mul(n, e(1))), b: add(q.c2, mul(n, e(-1))) }; });
  const onTrunk = (h, deg, g) => { let i = 0; while (i < tr.length - 2 && h > tr[i + 1].h) i++; const q = tr[i], r = tr[i + 1], k = (h - q.h) / (r.h - q.h), c = cos(deg), s = sin(deg);
    const at = v => add(v.c2, add(mul(v.F2, (c > 0 ? v.f : v.b) * c), mul(v.R2, v.w * s * g))); return add(mul(at(q), 1 - k), mul(at(r), k)); };
  // hips, then T-shirt
  const tuck = { 0: 0.1, 6: 0.35 }, low = edge.filter(e => e.h <= 6).map(e => { const k = tuck[e.h] || 0; return { a: add(mul(e.a, 1 - k), mul(e.b, k)), b: add(mul(e.a, k), mul(e.b, 1 - k)) }; }), shirt = edge.filter(e => e.h >= 0);
  put('torso', 'f-legs', spline([...low.map(e => e.a), ...low.slice().reverse().map(e => e.b)]));
  put('torso', 'f-shirt', open([...shirt.map(e => e.a), ...shirt.slice().reverse().map(e => e.b)], true));
  const trunkGlow = (names, layer, from = -20) => { for (const n of names) if (lit.has(n)) for (const S of isSide ? ['R'] : SIDES) {
    const lim = view === 'front' ? [0, 89] : view === 'back' ? [91, 180] : [0, 180], q = ON_TRUNK[n].map(v => [Math.max(from, v[0]), clamp(v[1], ...lim)]);
    if (Math.max(...q.map(v => v[1])) - Math.min(...q.map(v => v[1])) > 4) put(layer, 'f-' + lit.get(n), spline(q.map(v => onTrunk(v[0], v[1], SG[S]))));
  } };
  trunkGlow(isSide ? ['chest', 'lats', 'traps'] : ['chest', 'lats', 'traps', 'abs'], 'torso');
  const nk = add(J.neck, mul(J.spine[12].U, -5)), hd = J.head, a2 = p(nk), b2 = p(add(hd, mul(J.headU, 3))), w = 5.6, nl = Math.hypot(b2[0] - a2[0], b2[1] - a2[1]) || 1, nn = [(b2[1] - a2[1]) / nl * w, -(b2[0] - a2[0]) / nl * w];
  put('neck', 'f-skin', spline([add(a2, nn), add(mul(add(a2, b2), 0.5), mul(nn, 0.9)), add(b2, nn), sub(b2, nn), sub(mul(add(a2, b2), 0.5), mul(nn, 0.95)), sub(a2, nn)]));
  const hp = v => p(add(hd, add(mul(isSide ? J.headF : mul(J.headR, -1), v[0]), mul(J.headU, v[1])))), H = HEAD[isSide ? 'side' : 'front'];
  put('head', 'f-skin', spline(H.skin.map(hp)));
  if (view === 'back') { put('head', 'f-skin', spline(H.ear.map(hp))); put('head', 'f-skin', spline(H.ear.map(v => hp([-v[0], v[1]])))); put('head', 'f-hair', spline([[0, 18.6], [5.4, 17.2], [8.2, 11], [7.8, 4], [5.6, -1], [0, -2], [-5.6, -1], [-7.8, 4], [-8.2, 11], [-5.4, 17.2]].map(hp))); }
  else { put('head', 'f-hair', spline(H.beard.map(hp))); put('head', 'f-hair', spline(H.hair.map(hp))); put('head', 'f-skin', spline(H.ear.map(hp))); put('head', 'f-lip', open(H.lip.map(hp))); put('head', 'f-eye', open(H.eye.map(hp)));
    if (!isSide) { put('head', 'f-skin', spline(H.ear.map(v => hp([-v[0], v[1]])))); put('head', 'f-eye', open(H.eye.map(v => hp([-v[0], v[1]])))); } }
  for (const S of SIDES) {
    const glow = R.pose.only && R.pose.only !== S ? () => {} : glowOn, near = S === 'R', far = isSide && !near ? ' far' : '', side = isSide ? (near ? 'near' : 'far') : (near ? 'near' : 'far'), leg = side + 'Leg', arm = side + 'Arm';
    const th = limb('thigh', J['hip' + S], J['knee' + S], S), sk = limb('shank', J['knee' + S], J['ankle' + S], S), ft = J['foot' + S], an = J['ankle' + S];
    const side3 = [ft.f[1] * ft.u[2] - ft.f[2] * ft.u[1], ft.f[2] * ft.u[0] - ft.f[0] * ft.u[2], ft.f[0] * ft.u[1] - ft.f[1] * ft.u[0]];
    const sp = (x, y, z = 0) => p(add(an, add(mul(ft.f, x), add(mul(ft.u, y), mul(side3, z))))), bend = Math.min(ft.flex, 88), toe = ([x, y]) => x <= 13 ? sp(x, y) : sp(13 + (x - 13) * cos(bend) - (y + 8) * sin(bend), -8 + (x - 13) * sin(bend) + (y + 8) * cos(bend));
    put(leg, 'f-skin' + far, spline([sk.pt(0.88, 1), sk.at(1, 3.6), sp(4.6, 0), sp(-5, -1), sk.at(1, -3.6), sk.pt(0.88, -1)]));
    if (isSide) { put(leg, 'f-shoe' + far, spline(SHOE.map(toe))); put(leg, 'f-sole' + far, spline(SOLE.map(toe))); }
    else { put(leg, 'f-shoe', spline([sp(0, 3, 3), sp(1, 0, 4.8), sp(8, -4, 5.4), sp(17, -7, 5.2), sp(20, -8, 0), sp(17, -7, -5.2), sp(8, -4, -5.4), sp(1, 0, -4.8), sp(0, 3, -3)])); }
    put(leg, 'f-legs' + far, sk.cut()); put(leg, 'f-legs' + far, th.round());
    glow(['thigh', 'quads', 'hams', 'inner', 'calves'], { thigh: th, shank: sk }, leg, far);
    if (view === 'front' && lit.has('glutes')) { lit.set('hipside', lit.get('glutes')); glow(['hipside'], { thigh: th }, sat ? leg : 'head', ''); }
    if (isSide && near) { // the seat of the joggers and the hem of the shirt follow the hip however far it bends
      const h = p(J.hipR), F2 = p(J.pel.F), U2 = p(J.pel.U), n = sub(th.at(0.5, 1), th.at(0.5, 0)), c2 = th.at(0.1, 0), a0 = Math.atan2(-F2[1], -F2[0]), turn = Math.atan2(F2[0] * n[1] - F2[1] * n[0], F2[0] * n[0] + F2[1] * n[1]);
      const seat = [0, 0.25, 0.5, 0.75, 1].map(k => { const r = 12.5 - 2.4 * k + 1.2 * Math.sin(Math.PI * k) * Math.min(1, Math.abs(turn)), q = a0 + turn * k; return [mix(h[0], c2[0], k) + r * Math.cos(q), mix(h[1], c2[1], k) + r * Math.sin(q)]; });
      const edgeAt = v => { let i = 0; while (i < edge.length - 2 && v > edge[i + 1].h) i++; const a = edge[i], b = edge[i + 1], k = (v - a.h) / (b.h - a.h); return { a: add(mul(a.a, 1 - k), mul(b.a, k)), b: add(mul(a.b, 1 - k), mul(b.b, k)) }; };
      const low3 = edgeAt(3), bun = spline([add(mul(low3.b, 0.9), mul(low3.a, 0.1)), ...seat, th.pt(0.24, -1), th.at(0.2, -3), th.at(0.02, 1), onTrunk(3, 112, 1)]);
      // the crease where belly meets thigh lies halfway between them, so the hem runs to it
      const half = clamp(turn / 2, -0.3, 1.15), fr = Math.atan2(F2[1], F2[0]) + half, fold = [Math.cos(fr), Math.sin(fr)], rise = 10 * Math.tan(half), drop = 5 * Math.max(0, Math.cos(turn)), s2 = smooth(half / 0.9), off = (x, y) => add(h, add(mul(F2, x), mul(U2, y)));
      const hem = [add(add(h, mul(fold, 10 / Math.cos(half))), mul(U2, -drop)), add(mul(off(3, 4 - drop * 1.9), 1 - s2), mul(add(h, mul(fold, 8)), s2)), off(-13, 1 - drop * 0.7)];
      put('nearTop', 'f-' + (glow === glowOn && lit.get('thigh') || 'legs'), bun);
      put('nearTop', 'f-shirt', open(hem) + 'L' + open([edgeAt(11).b, off(0, Math.max(13, rise * 0.6 + 9)), edgeAt(Math.max(11, rise + 6)).a]).slice(1) + 'Z'); if (lit.has('glutes')) put('nearTop', 'f-' + lit.get('glutes'), bun); trunkGlow(['abs'], 'nearGlow', Math.max(5, rise + 1)); }
    if (!isSide && near) {
      const tl = limb('thigh', J.hipL, J.kneeL, 'L'), a = th.at(0.04, 0), b = tl.at(0.04, 0), d = mul(p(J.pel.U), 1);
      if (view === 'back' && lit.has('glutes')) for (const l of [th, tl]) { const c = l.at(0, 0), w = mul(p(J.pel.R), l === th ? 1 : -1); put('nearTop', 'f-' + lit.get('glutes'), spline([[-6.5, 5], [1, 7], [7, 3], [7.6, -4], [2, -8.5], [-5, -7.5], [-8, -2]].map(([x, y]) => add(c, add(mul(w, x), mul(d, y)))))); }
      put(sat ? 'nearTop' : 'torso0', 'f-legs', spline([add(a, mul(d, sat ? 5.5 : 2)), add(b, mul(d, sat ? 5.5 : 2)), add(b, mul(d, -8)), add(mul(add(a, b), 0.5), mul(d, -8)), add(a, mul(d, -8))])); }
    const ua = limb('upper', J['sh' + S], J['elbow' + S], S), sl = limb('sleeve', J['sh' + S], J['elbow' + S], S), fo = limb('fore', J['elbow' + S], J['wrist' + S], S), pin = J['pin' + S];
    put(arm, 'f-skin' + far, ua.round()); put(arm, 'f-skin' + far, fo.round()); glow(['forearms'], { fore: fo }, arm, far);
    put(arm, 'f-shirt' + far, sl.cut()); glow(['biceps', 'triceps', 'arm', 'delts'], { sleeve: sl }, arm, far);
    if (!far) put(arm, 'f-fold', open([sl.pt(0.16, 1), sl.pt(0.36, 1), sl.pt(0.52, 1)]) + 'L' + open([sl.pt(0.52, -1), sl.pt(0.36, -1), sl.pt(0.16, -1)]).slice(1));
    const held = R.palm[near ? 0 : 1], fw = held === 'turned' ? -1 : 1, hand = held === 'flat' || held === 'turned' ? (isSide ? PALM.map(v => { const q = p(pin); return [q[0] + v[0] * fw, q[1] + v[1]]; }) : [[-5, 1], [-3.6, 5], [0, 6.6], [3.6, 5], [5, 1], [4, -2], [0, -3], [-4, -2]].map(v => add(p(pin), v)))
      : held === 'wall' && isSide ? PALM.map(v => { const q = p(pin); return [q[0] - v[1], q[1] + v[0]]; }) : (held === 'open' ? OPEN : FIST).map(v => { const q = fo.at(1, v[1]), g = p(J['gr' + S]); return [q[0] + g[0] * v[0], q[1] + g[1] * v[0]]; });
    put(side + 'Hand', 'f-skin' + far, spline(hand));
  }
  const order = isSide ? (R.pose.inside ? LAYERS_INSIDE : LAYERS) : sat ? LAYERS_SAT : LAYERS_FACING;
  return { J, shapes: out.map((s, i) => [s, i]).sort((a, b) => order.indexOf(a[0][0]) - order.indexOf(b[0][0]) || a[1] - b[1]).map(s => s[0]) };
}
const LAYERS_INSIDE = ['back', 'farArm', 'farHeld', 'farHand', 'farLeg', 'mid', 'neck', 'torso', 'head', 'nearGlow', 'nearArm', 'nearHeld', 'nearHand', 'nearLeg', 'nearTop', 'front'];
const LAYERS_FACING = ['back', 'torso0', 'farLeg', 'nearLeg', 'nearTop', 'mid', 'neck', 'torso', 'head', 'farArm', 'nearArm', 'farHeld', 'nearHeld', 'farHand', 'nearHand', 'front'];
const LAYERS_SAT = ['back', 'mid', 'neck', 'torso', 'head', 'farLeg', 'nearLeg', 'nearTop', 'farArm', 'nearArm', 'farHeld', 'nearHeld', 'farHand', 'nearHand', 'front'];

// The picture's frame: everything the exercise reaches, with a little air, made 4 by 3.
export function box(shapes, b = [1e9, 1e9, -1e9, -1e9]) {
  for (const s of shapes) if (!s[3]) { const n = s[2].match(/-?[\d.]+/g); for (let i = 0; i < n.length; i += 2) { const x = +n[i], y = +n[i + 1]; if (x < b[0]) b[0] = x; if (x > b[2]) b[2] = x; if (y < b[1]) b[1] = y; if (y > b[3]) b[3] = y; } }
  return b;
}
const FIT = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1];
export function frameOf(R, only) {
  if (!only && R.fit) return R.fit;
  let b; for (const t of only || (R.tempo === 'hold' ? [0] : FIT)) b = box(draw(R, t).shapes, b);
  const want = R.pose.floor ?? (R.view !== 'top' && b[3] > -14 && (R.pose.depth || R.view === 'back' ? 7 : true)), floor = want === false ? null : want === true ? 0 : -want; if (floor !== null) b[3] = Math.max(b[3], floor + 1.5);
  const f = { b, floor }; if (!only) R.fit = f; return f;
}
export function viewBox({ b, floor }, ratio = 4 / 3) {
  let w = b[2] - b[0], h = b[3] - b[1]; const pad = Math.max(w / ratio, h) * 0.045; w += pad * 2; h += pad * 2;
  const W2 = Math.max(w, h * ratio), H2 = W2 / ratio, y = floor !== null ? b[3] + pad - H2 : (b[1] + b[3]) / 2 - H2 / 2;
  return [(b[0] + b[2]) / 2 - W2 / 2, floor !== null ? y + (H2 - h) * 0.35 : y, W2, H2];
}

// ---- on the page ----
const CSS = `.tsf{display:block;width:100%;height:100%;--_l:var(--fig-line,#232A38);--_s:var(--fig-shirt,#CBD3DF);--_t:var(--fig-legs,#566076);--_k:var(--fig-skin,#C58D67);--_g:var(--kit,#A7B0BE);--_a:var(--accent,#1F4BFF);--_d:#0F1420;--_b:#7C8798}
.tsf path{stroke:none}.f-shirt,.f-sole{fill:var(--_s)}.f-legs{fill:var(--_t)}.f-skin{fill:var(--_k)}.f-hair,.f-shoe{fill:var(--_l)}.f-on{fill:var(--_a)}.f-also{fill:#93A8FF}
.tsf .f-fold,.tsf .f-lip,.tsf .f-eye,.tsf .f-floor,.tsf .k-c{fill:none;stroke:var(--_l);stroke-linecap:round;stroke-linejoin:round}.tsf .f-fold{stroke-width:.6;stroke-opacity:.28}.tsf .f-eye{stroke-width:1.1}.tsf .f-lip{stroke:var(--_k);stroke-width:1}
.tsf .f-floor{stroke:var(--_g);stroke-width:1.2}.tsf .k-c{stroke:var(--_g);stroke-width:1.1}.tsf .k-b{fill:none;stroke:var(--_b);stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}.k-f{fill:var(--_g)}.k-p{fill:#7C8798}.k-w{fill:#6B7688}.k-l{fill:#D3D9E2}.tsf text{font-family:Figtree,system-ui,sans-serif;font-weight:600;fill:currentColor;opacity:.65}
@supports(color:color-mix(in srgb,red,blue)){.k-p{fill:color-mix(in srgb,var(--_g) 74%,var(--_d))}.k-w{fill:color-mix(in srgb,var(--_g) 62%,var(--_d))}.k-l{fill:color-mix(in srgb,var(--_g) 55%,#fff)}.f-also{fill:color-mix(in srgb,var(--_a) 46%,var(--_s))}.f-also.far{fill:color-mix(in srgb,var(--_a) 46%,var(--_t))}
.f-shirt.far,.f-sole.far{fill:color-mix(in srgb,var(--_s) 80%,var(--_d))}.f-legs.far{fill:color-mix(in srgb,var(--_t) 76%,var(--_d))}.f-skin.far{fill:color-mix(in srgb,var(--_k) 78%,var(--_d))}.f-on.far{fill:color-mix(in srgb,var(--_a) 78%,var(--_d))}}
@media(prefers-color-scheme:dark){.tsf{--_l:var(--fig-line,#3A4254);--_s:var(--fig-shirt,#D3DAE5);--_t:var(--fig-legs,#66718A);--_g:var(--kit,#7A8496);--_a:var(--accent,#7C97FF)}}`;
export const figureCss = CSS;
const NS = 'http://www.w3.org/2000/svg', r1 = v => Math.round(v * 10) / 10;
const el = (n, a = {}, up) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); up?.append(e); return e; };
function style() { if (!document.getElementById('tsf-css')) { const s = document.createElement('style'); s.id = 'tsf-css'; s.textContent = CSS; document.head.append(s); } }
const floorPath = (v, f) => `M${r1(v[0])} ${f}L${r1(v[0] + v[2])} ${f}`;
const paths = (shapes, up) => shapes.map(s => el('path', { class: s[1], d: s[2] }, up));

// In a list picture the man comes first: the frame is his, with a little room for the kit, and a tall machine runs off the edge.
function closeUp(R, shapes) {
  const { floor } = frameOf(R), m = box(shapes.filter(s => s[1].startsWith('f-'))), a = box(shapes), room = Math.max(m[2] - m[0], m[3] - m[1]) * 0.16, b = m.map((v, i) => i < 2 ? Math.max(a[i], v - room) : Math.min(a[i], v + room));
  if (floor !== null && floor - b[3] < room * 2) b[3] = Math.max(b[3], floor + 1.5); const pad = Math.max(b[2] - b[0], b[3] - b[1]) * 0.05; return [b[0] - pad, b[1] - pad, b[2] - b[0] + pad * 2, b[3] - b[1] + pad * 2];
}
// A still picture at time t (0 start, 1 finish), for lists. A pose can name a better moment of its own with `still`.
export function stillFigure(pose, t = 0, { parts, also } = {}) {
  style(); const R = resolvePose(pose), shapes = draw(R, pose.still ?? t, { parts, also }).shapes, v = closeUp(R, shapes), svg = el('svg', { class: 'tsf', viewBox: v.map(r1).join(' '), 'aria-hidden': 'true' });
  if (R.fit.floor !== null) el('path', { class: 'f-floor', d: floorPath([v[0] - v[3] * 2, 0, v[2] + v[3] * 4], R.fit.floor) }, svg);
  paths(shapes, svg); return svg;
}
// The same as text, for tests and contact sheets.
export function figureText(pose, t = 0, opts = {}) {
  const R = resolvePose(pose), v = viewBox(frameOf(R));
  return `<svg xmlns="${NS}" class="tsf" viewBox="${v.map(r1).join(' ')}">${R.fit.floor !== null ? `<path class="f-floor" d="${floorPath(v, R.fit.floor)}"/>` : ''}${draw(R, t, opts).shapes.map(s => `<path class="${s[1]}" d="${s[2]}"/>`).join('')}</svg>`;
}

const ease = k => k * k * k * (k * (6 * k - 15) + 10);
// Seconds for each stretch: lift a little quicker, lower slowly, rest a moment at each end.
const LIFT = 1.15, LOWER = 1.9, REST = 0.4;
export function timeline(pose, s) {
  const k = pose.secs ? pose.secs / (LIFT + LOWER + 2 * REST) : 1, go = (pose.first === 'lower' ? LOWER : LIFT) * k, back = (pose.first === 'lower' ? LIFT : LOWER) * k, rest = REST * k;
  if (pose.tempo === 'hold') return 0; if (pose.tempo === 'cycle') return (s / (pose.secs || 1.6)) % 1;
  s %= go + back + 2 * rest; if (s < rest) return 0; s -= rest; if (s < go) return ease(s / go); s -= go; if (s < rest) return 1; return 1 - ease((s - rest) / back);
}

// Puts a moving figure in `el0`. Returns { play, pause, destroy, frame(t) }.
export function mountFigure(el0, pose, { parts = [], also = [], playing = true } = {}) {
  style(); const R = resolvePose(pose), calm = matchMedia('(prefers-reduced-motion: reduce)'), opts = { parts, also };
  let nodes = [], want = playing, seen = true, raf = 0, clock = 0, last = 0, still = false;
  const svg = el('svg', { class: 'tsf', 'aria-hidden': 'true' }); el0.replaceChildren(svg);
  const show = (t, breath = 0) => { const s = draw(R, t, { ...opts, breath }).shapes; for (let i = 0; i < s.length; i++) if (nodes[i].d !== s[i][2]) nodes[i].e.setAttribute('d', nodes[i].d = s[i][2]); };
  const build = () => { svg.replaceChildren(); still = calm.matches && R.tempo !== 'hold';
    if (still) return pair(svg, R, opts); const v = viewBox(frameOf(R)); svg.setAttribute('viewBox', v.map(r1).join(' '));
    if (R.fit.floor !== null) el('path', { class: 'f-floor', d: floorPath(v, R.fit.floor) }, svg); const s = draw(R, 0, opts).shapes; nodes = paths(s, svg).map((e, i) => ({ e, d: s[i][2] })); };
  const tick = now => { raf = requestAnimationFrame(tick); clock += Math.min(0.1, (now - last) / 1000); last = now; show(timeline(pose, clock), R.tempo === 'hold' ? Math.sin(clock * 1.7) * 0.5 + 0.5 : 0); };
  const sync = () => { const run = want && seen && !document.hidden && !calm.matches; if (run && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } else if (!run && raf) { cancelAnimationFrame(raf); raf = 0; } };
  const turn = () => { build(); sync(); };
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; sync(); }) : null;
  build(); io?.observe(svg); document.addEventListener('visibilitychange', sync); calm.addEventListener?.('change', turn); sync();
  return { play() { want = true; sync(); }, pause() { want = false; sync(); }, frame(t) { want = false; sync(); if (!still) show(t); },
    destroy() { want = false; sync(); io?.disconnect(); document.removeEventListener('visibilitychange', sync); calm.removeEventListener?.('change', turn); svg.remove(); } };
}
// The moment of a cycle that looks least like its start. Left and right swapped over counts as looking the same.
export function farMoment(R) {
  if (R.tempo !== 'cycle') return [1, 0]; const at = t => solve(stateAt(R, t), R.palm), a = at(0), ends = ['pin', 'elbow', 'knee', 'ankle'], gap = (b, swap) => Math.max(...ends.flatMap(j => ['R', 'L'].map(S => { const u = a[j + S], v = b[j + (swap ? (S === 'R' ? 'L' : 'R') : S)]; return len(sub(u, swap ? [v[0], v[1], -v[2]] : v)); })));
  return [0.25, 0.5, 0.75].map(t => { const b = at(t); return [t, Math.min(gap(b), gap(b, true))]; }).reduce((m, q) => q[1] > m[1] + 1 ? q : m);
}
// Start and finish together, for people who have motion turned off: side by side if he's upright, one above the other if he's lying down.
function pair(svg, R, opts) {
  const f = frameOf(R), far = farMoment(R)[0], [x0, y0, x1, y1] = f.b, w = x1 - x0, h = y1 - y0, wide = w > h * 1.15, v = viewBox({ b: [x0, y0 - h * 0.1, x1, y1], floor: f.floor }, wide ? 8 / 3 : 2 / 3), W = wide ? v[2] : v[2] * 2;
  svg.setAttribute('viewBox', `0 0 ${r1(W)} ${r1(wide ? v[3] * 2 : v[3])}`);
  ['Start', 'Finish'].forEach((name, i) => { const g = el('g', { transform: `translate(${r1(-v[0] + (wide ? 0 : i * v[2]))} ${r1(-v[1] + (wide ? i * v[3] : 0))})` }, svg);
    if (f.floor !== null) el('path', { class: 'f-floor', d: floorPath([v[0] + W * 0.02, 0, v[2] - W * 0.04], f.floor) }, g); paths(draw(R, i ? far : 0, opts).shapes, g);
    if (R.tempo !== 'cycle') el('text', { x: r1(v[0] + W * 0.025), y: r1(v[1] + W * 0.05), 'font-size': r1(W * 0.036) }, g).textContent = name; });
}
