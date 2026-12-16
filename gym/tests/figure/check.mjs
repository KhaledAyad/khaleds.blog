// Looks for anything a body can't do in a pose. Used by the tests, and on its own while writing poses:
//   node gym/tests/figure/check.mjs            every pose
//   node gym/tests/figure/check.mjs push-up    one pose, with its joint angles
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { resolvePose, stateAt, solve, draw, frameOf, viewBox, box, BONES } from '../../js/figure.js';
import { KIT_NAMES } from '../../js/kit.js';
const here = path.dirname(fileURLToPath(import.meta.url));
export const POSES = JSON.parse(fs.readFileSync(path.join(here, '../../data/poses.json')));
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), deg = 180 / Math.PI;
const bend = (a, b, c) => { const u = a.map((v, i) => b[i] - v), w = b.map((v, i) => c[i] - v), d = u[0] * w[0] + u[1] * w[1] + u[2] * w[2]; return Math.acos(Math.max(-1, Math.min(1, d / (Math.hypot(...u) * Math.hypot(...w))))) * deg; };
const way = (a, b) => Math.atan2(b[0] - a[0], a[1] - b[1]) * deg; // direction of a limb: 0 down, 90 forward, 180 up
const turn = v => ((v + 180) % 360 + 360) % 360 - 180;

export function angles(J, s, S) {
  const th = way(J['hip' + S], J['knee' + S]), sh = way(J['knee' + S], J['ankle' + S]);
  return { hip: turn(th + s.lean), knee: bend(J['hip' + S], J['knee' + S], J['ankle' + S]), kneeWay: turn(th - sh), ankle: turn(90 + sh - J['foot' + S].pitch), elbow: bend(J['sh' + S], J['elbow' + S], J['wrist' + S]) };
}
// Bones that aren't the length they should be, at one moment.
export function stretched(J) {
  const out = []; for (const S of ['R', 'L']) for (const [a, b, n] of [['hip', 'knee', 'thigh'], ['knee', 'ankle', 'shank'], ['sh', 'elbow', 'upper'], ['elbow', 'wrist', 'fore']]) if (Math.abs(dist(J[a + S], J[b + S]) - BONES[n]) > 0.01) out.push(`${n} ${S} changed length`);
  return out;
}
// Words that don't mean anything, so a slip of the keyboard is caught rather than quietly ignored.
const POSE_WORDS = 'base view kit keys tempo first secs palm focus only inside depth floor mirror orbit still'.split(' '), KEY_WORDS = 't hip shoulders lean spine roll yaw side twist head tilt straight'.split(' ');
const LIMB_WORDS = 'feet:foot legs:leg stand:stand kneel:kneel hands:hand arms:arm flare:flare splay:splay sole:sole heel:heel ankle:ankle shrug:shrug reach:reach'.split(' ').flatMap(w => { const [both, one] = w.split(':'); return [both, one + 'R', one + 'L']; });
const ONE_OF = { view: ['side', 'front', 'back', 'top'], tempo: ['reps', 'hold', 'cycle'], first: ['lift', 'lower'], only: ['R', 'L'] };
export function spelling(pose) {
  const out = []; for (const k in pose) if (!POSE_WORDS.includes(k)) out.push(`"${k}" isn't a word a pose knows`);
  if (pose.still !== undefined && !(pose.still >= 0 && pose.still <= 1)) out.push('still is a moment from 0 to 1');
  for (const k in ONE_OF) if (pose[k] !== undefined && !ONE_OF[k].includes(pose[k])) out.push(`${k} can't be "${pose[k]}"`);
  for (const q of pose.keys) for (const k in q) if (!KEY_WORDS.includes(k) && !LIMB_WORDS.includes(k)) out.push(`"${k}" isn't a word a key knows`);
  for (const q of pose.kit || []) if (!KIT_NAMES.includes(q.k)) out.push(`there is no kit called "${q.k}"`);
  if ((pose.kit || []).some(q => q.k === 'bike') && !pose.orbit) out.push('a bike needs "orbit", for the pedals');
  if (pose.keys.some((q, i) => typeof q.t !== 'number' || (i && q.t <= pose.keys[i - 1].t)) || pose.keys[0].t !== 0 || ((pose.tempo || 'reps') === 'reps' && pose.keys.at(-1).t !== 1)) out.push('the keys should run from t 0 to t 1, in order');
  return out;
}
export function problems(pose, steps = 24) {
  const wrong = spelling(pose); if (wrong.length) return wrong;
  const out = new Set(), R = resolvePose(pose), say = m => out.add(m), flatView = Math.abs(R.keys[0].s.roll) < 1 && Math.abs(R.keys[0].s.yaw) < 1;
  const first = draw(R, 0, { parts: ['full'] }).shapes, v = viewBox(frameOf(R)); if (Math.abs(v[2] / v[3] - 4 / 3) > 0.01) say('frame is not 4 by 3');
  const still = {}; // feet and hands that should never move: pinned at the same place in every key
  for (const S of ['R', 'L']) { if (!pose.mirror && !pose.orbit && R.keys.every(k => ['pin', 'stand'].includes(k.s['lm' + S]) && ['0', '1', '2'].every(i => k.s['foot' + S][i] === R.keys[0].s['foot' + S][i]))) still['foot' + S] = J => J['foot' + S].flex ? null : J['foot' + S].ref;
    if (!pose.mirror && R.keys.every(k => k.s['am' + S] === 'pin' && ['0', '1', '2'].every(i => k.s['hand' + S][i] === R.keys[0].s['hand' + S][i]))) still['hand' + S] = J => J['pin' + S]; }
  const at0 = {};
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, s = stateAt(R, t), J = solve(s, R.palm), at = ' at ' + t.toFixed(2);
    if (J.miss > 0.6) say(`a hand or foot can't reach its place by ${J.miss.toFixed(1)} cm` + at); for (const m of stretched(J)) say(m + at);
    for (const S of ['R', 'L']) {
      const a = angles(J, s, S);
      if (a.knee > 158) say(`knee ${S} bent too far (${a.knee.toFixed(0)})` + at); if (a.elbow > 156) say(`elbow ${S} bent too far (${a.elbow.toFixed(0)})` + at);
      if (flatView && R.view === 'side' && Math.abs(J['hip' + S][2] - J['knee' + S][2]) < 20) {
        if (a.kneeWay < -4) say(`knee ${S} bends the wrong way (${a.kneeWay.toFixed(0)})` + at);
        if (a.hip > 146 || a.hip < -42) say(`hip ${S} past its limit (${a.hip.toFixed(0)})` + at); if (a.ankle < 50 || a.ankle > 182) say(`ankle ${S} past its limit (${a.ankle.toFixed(0)})` + at);
      }
      if (s['am' + S] === 'free' && (s['arm' + S][1] < -1 || s['arm' + S][1] > 155)) say(`elbow ${S} bends the wrong way` + at);
      if (R.fit.floor === 0 && R.view === 'side') for (const j of ['knee', 'ankle', 'elbow', 'wrist', 'sh', 'hip']) if (J[j + S][1] < 2.2) say(`${j} ${S} is under the floor` + at);
    }
    for (const k in still) { const q = still[k](J); if (q) { at0[k] ??= q; if (dist(q, at0[k]) > 0.6) say(`${k} slides by ${dist(q, at0[k]).toFixed(1)} cm` + at); } }
    const d = draw(R, t, { parts: ['full'] }).shapes; if (d.length !== first.length) say('the number of shapes changes' + at);
    if (d.some(q => /NaN|undefined|Infinity/.test(q[2]))) say('a shape is broken' + at);
    const b = box(d); if (b[0] < v[0] || b[1] < v[1] || b[2] > v[0] + v[2] || b[3] > v[1] + v[3]) say('goes outside the picture' + at);
    if (R.fit.floor === 0 && R.view === 'side' && box(d.filter(q => q[1].startsWith('f-')))[3] > 3.4) say(`goes ${(box(d.filter(q => q[1].startsWith('f-')))[3]).toFixed(1)} cm through the floor` + at);
  }
  return [...out];
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const pick = process.argv.slice(2), file = pick[0]?.endsWith('.json') ? JSON.parse(fs.readFileSync(pick.shift())) : POSES; let bad = 0;
  for (const id of pick.length ? pick : Object.keys(file)) { let p; try { p = problems(file[id]); } catch (e) { p = [e.message]; } if (p.length) { bad++; const seen = {}; console.log(id + ': ' + p.filter(m => { const k = m.replace(/[\d.]+/g, ''); return (seen[k] = (seen[k] || 0) + 1) === 1; }).join(' | ')); }
    if (pick.length) { const R = resolvePose(file[id]); for (const t of [0, 0.5, 1]) { const s = stateAt(R, t), J = solve(s, R.palm); console.log(t, ['R', 'L'].map(S => S + ' ' + Object.entries(angles(J, s, S)).map(([k, v]) => k + ' ' + v.toFixed(0)).join(', ')).join(' | '), 'hip', J.hip.map(v => v.toFixed(0)).join(), 'shoulder', J.shR.map(v => v.toFixed(0)).join(), 'hand', J.pinR.map(v => v.toFixed(0)).join()); } } }
  console.log(`${pick.length || Object.keys(file).length} poses, ${bad} with problems`); process.exit(bad ? 1 : 0);
}
