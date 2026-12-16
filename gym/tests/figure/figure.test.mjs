// The moving figure: node --test gym/tests/figure/figure.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { POSES, problems, stretched, spelling } from './check.mjs';
import { resolvePose, stateAt, solve, draw, timeline, figureText, farMoment, BONES } from '../../js/figure.js';
import { KIT_NAMES } from '../../js/kit.js';
const read = f => fs.readFileSync(new URL('../../' + f, import.meta.url), 'utf8'), LIST = JSON.parse(read('data/exercises.json'));
const copy = id => structuredClone(POSES[id]), has = (pose, words) => assert.match(problems(pose).join(' | ') || 'no problems found', words);
const JOINTS = ['hip', 'kneeR', 'kneeL', 'ankleR', 'ankleL', 'shR', 'shL', 'elbowR', 'elbowL', 'wristR', 'wristL', 'top'];

// ---- every exercise
test('every exercise has a pose, and every pose has an exercise', () => {
  const ids = LIST.map(x => x.id); assert.ok(ids.length >= 180);
  assert.deepEqual(ids.filter(id => !POSES[id]), [], 'exercises with no pose'); assert.deepEqual(Object.keys(POSES).filter(id => !ids.includes(id)), [], 'poses with no exercise');
});
test('timed holds hold, and the rest move', () => {
  for (const x of LIST) { const p = POSES[x.id], R = resolvePose(p), far = Math.max(...[0.25, 0.5, 1].flatMap(t => { const a = solve(stateAt(R, 0), R.palm), b = solve(stateAt(R, t), R.palm); return JOINTS.filter(j => a[j]).map(j => Math.hypot(...a[j].map((v, i) => v - b[j][i]))); }));
    if (R.tempo === 'hold') assert.equal(far, 0, x.id); else assert.ok(far > 4, `${x.id} moves only ${far.toFixed(1)} cm`); }
});
for (const id of Object.keys(POSES)) test('a body could do it: ' + id, () => {
  assert.deepEqual(problems(POSES[id]), []);
  // no joint ever leaps: 120 small steps, none of them further than a hand could travel
  const R = resolvePose(POSES[id]), loop = R.tempo === 'cycle'; let was = null;
  for (let i = 0; i <= 120; i++) { const J = solve(stateAt(R, loop ? i / 120 % 1 : i / 120), R.palm); if (was) for (const j of JOINTS) if (J[j]) { const d = Math.hypot(...J[j].map((v, n) => v - was[j][n])); assert.ok(d < 9, `${j} leaps ${d.toFixed(1)} cm at ${(i / 120).toFixed(2)}`); } was = J; }
});

// ---- the checks themselves: a fault put in on purpose has to be found
test('a stretched bone is found', () => {
  const R = resolvePose(POSES['bodyweight-squat']), J = solve(stateAt(R, 0.5), R.palm); assert.deepEqual(stretched(J), []);
  J.kneeR = [J.kneeR[0] + 1, J.kneeR[1], J.kneeR[2]]; assert.deepEqual(stretched(J), ['thigh R changed length', 'shank R changed length']); assert.equal(BONES.thigh, 43.5);
});
test('a hand that can\'t reach is found', () => { const p = copy('push-up'); p.keys[0].hands = [190, 0, 24]; has(p, /can't reach its place/); });
test('a hand that slips is found', () => { const p = copy('push-up'); p.keys[0].hands = [186, 0, 24]; has(p, /handR slides/); });
test('a knee bending the wrong way is found', () => { const p = copy('hanging-leg-raise'); p.keys[1].legs = [60, -30]; has(p, /knee R bends the wrong way/); });
test('an elbow bending the wrong way is found', () => { const p = copy('db-curl'); p.keys[1].arms = [10, -40]; has(p, /elbow R bends the wrong way/); });
test('a joint past its limit is found', () => { const p = copy('hanging-leg-raise'); p.keys[1].legs = [170, 8]; has(p, /hip R past its limit/); });
test('sinking through the floor is found', () => { const p = copy('crunch'); for (const k of p.keys) if (k.hip) k.hip = [0, 1]; p.keys[0].hip = [0, 1]; has(p, /floor/); });
test('a slip of the keyboard is found', () => {
  const p = copy('push-up'); p.keys[0].hnads = [1, 2]; has(p, /"hnads" isn't a word/); const q = copy('push-up'); q.kit = [{ k: 'dumbell' }]; has(q, /no kit called "dumbell"/);
  const b = copy('exercise-bike'); delete b.orbit; has(b, /needs "orbit"/); const r = copy('push-up'); r.keys[1].t = 0.5; has(r, /t 0 to t 1/); const s = copy('push-up'); s.view = 'left'; assert.deepEqual(spelling(s), ['view can\'t be "left"']); assert.throws(() => resolvePose({ base: 'sofa', keys: [{ t: 0 }] }), /No such base/);
});

// ---- time
const run = (p, secs, step = 1 / 60) => Array.from({ length: Math.ceil(secs / step) }, (_, i) => timeline(p, i * step));
test('it lifts a little quicker than it lowers, and rests at each end', () => {
  for (const first of [undefined, 'lower']) { const v = run({ first }, 3.85), up = v.findIndex(k => k === 1), down = v.length - v.lastIndexOf(1), out = up - v.lastIndexOf(0, up);
    assert.equal(v[0], 0); assert.ok(v.filter(k => k === 0).length >= 22 && v.filter(k => k === 1).length >= 22, 'a short pause at each end'); if (first) assert.ok(out > down * 1.3, 'lowers first, slowly'); else assert.ok(down > out * 1.3, 'lifts first, quicker'); }
});
test('it never jumps, even from one rep to the next', () => {
  for (const p of [{}, { first: 'lower' }, { secs: 9 }]) { const v = run(p, 20); for (let i = 1; i < v.length; i++) assert.ok(Math.abs(v[i] - v[i - 1]) < 0.035 && v[i] >= 0 && v[i] <= 1); }
  assert.equal(timeline({ tempo: 'hold' }, 5), 0); const c = run({ tempo: 'cycle', secs: 2 }, 6); assert.ok(c.every(k => k >= 0 && k < 1)); assert.ok(Math.abs(c[119] - c[0]) > 0.9 && c[120] < 0.01);
});
test('with motion turned off, the two pictures of a cycle look different', () => {
  for (const id in POSES) { const R = resolvePose(POSES[id]); if (R.tempo === 'cycle') assert.ok(farMoment(R)[1] > 8, `${id} ${farMoment(R)}`); }
  const still = { tempo: 'cycle', keys: [{ t: 0, arms: [2, 8, 4] }, { t: 0.5, arms: [2, 8, 4] }] }; assert.ok(farMoment(resolvePose(still))[1] < 1, 'and a man who never moves is caught');
});
test('a cycle joins its own end', () => {
  for (const id in POSES) { const R = resolvePose(POSES[id]); if (R.tempo !== 'cycle') continue; const a = solve(stateAt(R, 0.9999), R.palm), b = solve(stateAt(R, 0), R.palm); for (const j of JOINTS) if (a[j]) assert.ok(Math.hypot(...a[j].map((v, i) => v - b[j][i])) < 0.2, `${id} ${j}`); }
});

// ---- the drawing
const classes = (pose, opts, t = 0) => draw(resolvePose(pose), t, opts).shapes.map(s => s[1]);
test('working muscles light up, helpers more softly, and nothing else does', () => {
  const p = POSES['push-up']; assert.ok(!classes(p, {}).some(c => /f-on|f-also/.test(c))); const c = classes(p, { parts: ['chest'], also: ['arms'] }); assert.ok(c.some(k => /f-on/.test(k)) && c.some(k => /f-also/.test(k)));
  for (const x of LIST) { const l = [0, 0.5, 1].flatMap(t => classes(POSES[x.id], { parts: x.parts, also: x.also }, t)); if (x.parts.some(q => q !== 'full') || x.also.length) assert.ok(l.some(k => /f-on|f-also/.test(k)), x.id + ' lights nothing'); }
});
test('only shapes come out: no words from the data reach the page', () => {
  const p = copy('db-curl'); p.kit[0].note = '<img src=x>'; p.note = '"><script>'; const s = figureText(p, 0.5, { parts: ['"><b>'], also: ['<i>'] }); assert.doesNotMatch(s, /script|img|<b>|<i>/);
  for (const id in POSES) assert.match(figureText(POSES[id], 0.3).replace(/<svg [^>]+>|<\/svg>/g, ''), /^(<path class="[a-z -]+" d="[MLCAZHVQz\d\s.,-]+"\/>)+$/, id);
});
test('every kind of kit draws, from in front as well as from the side', () => {
  const used = {}; for (const id in POSES) for (const q of POSES[id].kit || []) used[q.k] ??= q;
  for (const k of KIT_NAMES) for (const view of ['side', 'front']) assert.match(figureText({ view, orbit: [12, 31, 17, 17], keys: [{ t: 0 }], kit: [used[k] || { k }] }, 0), /class="k-/, k);
});
test('files stay small, with no long dashes', () => {
  for (const f of ['js/figure.js', 'js/kit.js', 'tests/figure/check.mjs', 'tests/figure/figure.test.mjs', 'tests/figure/browser.mjs', 'tests/figure/gallery.html', 'tests/figure/gallery.js', 'tests/figure/HOW.md', 'data/poses.json']) { const s = read(f); assert.ok(s.split('\n').length < 500, f); assert.ok(![8211, 8212].some(c => s.includes(String.fromCharCode(c))), f + ' has a long dash'); }
});
test('the ten worked examples in HOW.md are real', () => {
  const found = [...read('tests/figure/HOW.md').matchAll(/```json\n([\s\S]+?)```/g)].map(m => JSON.parse(m[1])); assert.equal(found.length, 10); for (const p of found) assert.deepEqual(problems(p), []);
});
