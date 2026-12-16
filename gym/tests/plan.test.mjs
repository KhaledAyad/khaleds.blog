// node --test gym/tests/
import test from 'node:test'; import assert from 'node:assert/strict';
import { all, byId, rules } from './data.mjs';
import * as P from '../js/plan.js';
import { PART_IDS, PRESETS, KIT_IDS, STYLES, GOALS } from '../js/words.js';

const GYM = PRESETS[0][3], rand = P.rng(20261216), one = a => a[Math.floor(rand() * a.length)], some = (a, p) => a.filter(() => rand() < p);
const base = { style: 'mix', goal: 'muscle', hard: 2, minutes: 45, kit: GYM, easy: [], parts: ['chest', 'back'], cardio: 'none' };
function anyOptions() {
  const parts = rand() < 0.15 ? ['full'] : some(PART_IDS, 0.2 + rand() * 0.5);
  return { style: one(STYLES)[0], goal: one(GOALS)[0], hard: one([1, 2, 3]), minutes: one([20, 30, 45, 60, 90]), easy: rand() < 0.5 ? [] : some(['back', 'knees', 'shoulders', 'wrists'], 0.35), parts: parts.length ? parts : [one(PART_IDS)], cardio: one(['none', 'first', 'after']),
    kit: rand() < 0.35 ? GYM : rand() < 0.5 ? one(PRESETS)[3] : some(KIT_IDS, rand()) };
}
const anyHistory = () => ({ done: Object.fromEntries(some(all, 0.2).map(x => [x.id, 1 + Math.floor(rand() * 5)])), swaps: Object.fromEntries(some(all, 0.15).map(x => [x.id, 1 + Math.floor(rand() * 9)])) });
const ids = s => s.items.map(i => i.ex), strength = s => s.items.filter(i => i.kind !== 'cardio');
const MOST = { 1: 8, 2: 12, 3: 16 }, setsFor = (s, p) => strength(s).filter(i => i.part === p).reduce((n, i) => n + i.sets, 0);   // written out again here on purpose

test('thousands of random sessions keep every promise', () => {
  let n = 0, clash = 0, short = 0;
  for (let k = 0; k < 6000; k++) {
    const o = anyOptions(), ctx = anyHistory(), s = P.build(all, o, ctx, k), say = JSON.stringify({ k, o: { ...o, kit: o.kit.length > 40 ? 'gym' : o.kit }, ids: ids(s) });
    const xs = s.items.map(i => byId[i.ex]);
    for (const x of xs) {
      assert.ok(x.needs.every(q => P.ALWAYS.includes(q) || o.kit.includes(q)), 'needs something not ticked: ' + x.id + say);
      assert.ok(x.level <= o.hard, 'above the level: ' + x.id + say);
      assert.ok(!x.easy_on.some(a => o.easy.includes(a)), 'marked to go easy on: ' + x.id + say);
      assert.ok((ctx.swaps[x.id] || 0) < P.SWAP_LIMIT, 'swapped away seven times: ' + x.id + say);
    }
    assert.equal(new Set(ids(s)).size, s.items.length, 'a duplicate ' + say);
    assert.ok(s.minutes <= o.minutes + 5, `too long: ${s.minutes} of ${o.minutes} ` + say);
    for (const i of strength(s)) { assert.ok(i.sets >= 1 && i.sets <= 5 && i.lo > 0 && i.hi >= i.lo, say); assert.ok(i.sets <= P.scheme(byId[i.ex], o.goal, o.hard).sets + 1, `${i.sets} sets of ${i.ex}, more than one above the table ` + say); }
    for (const p of PART_IDS) assert.ok(setsFor(s, p) <= MOST[o.hard], `${setsFor(s, p)} sets of ${p} at ${o.hard} ` + say);
    // every chosen part is trained, or the app says why not
    const want = o.parts.includes('full') ? PART_IDS : o.parts, covered = p => strength(s).some(i => byId[i.ex].parts.includes(p) || byId[i.ex].also.includes(p));
    for (const p of want) if (!covered(p) && !o.parts.includes('full')) assert.ok(s.notes.some(t => t.text.toLowerCase().includes(p)), `${p} isn't trained and nothing says so ` + say);
    // cardio sits where it was asked to
    const c = s.items.findIndex(i => i.kind === 'cardio');
    if (o.cardio === 'none') assert.equal(c, -1); else if (c >= 0) assert.equal(c, o.cardio === 'first' ? 0 : s.items.length - 1); else assert.ok(s.notes.some(t => /cardio/.test(t.text)), say);
    // big moves come before small ones
    const ranks = strength(s).map(i => byId[i.ex].big ? 0 : 1), slips = ranks.filter((r, i) => r === 0 && ranks.slice(0, i).includes(1)).length;
    if (slips > 1) short++;
    const st = strength(s).map(i => byId[i.ex]); st.forEach((x, i) => { if (i && x.move === st[i - 1].move && x.load === st[i - 1].load) { const kind = st.filter(y => y.move === x.move && y.load === x.load).length; if (kind <= Math.ceil(st.length / 2)) clash++; } });
    for (const t of s.notes) assert.ok(!/[–—]|undefined|null|  /.test(t.text), t.text);
    n++;
  }
  assert.equal(n, 6000); assert.equal(clash, 0, clash + ' sessions with the same movement twice running that could be avoided'); assert.ok(short < 60, short + ' out of order');
});

test('the same seed gives the same session, another seed a different one', () => {
  const a = P.build(all, base, {}, 7), b = P.build(all, base, {}, 7), many = new Set([...Array(40)].map((_, s) => ids(P.build(all, base, {}, s)).join()));
  assert.deepEqual(ids(a), ids(b)); assert.ok(many.size > 20, many.size + ' different out of 40');
});

test('a full gym always trains every chosen part as the main job, and fills the time', () => {
  for (const hard of [1, 2, 3]) for (const minutes of [45, 60]) for (const goal of ['muscle', 'stronger', 'fat', 'fitness']) for (let seed = 0; seed < 40; seed++) {
    const parts = [PART_IDS[seed % 7], PART_IDS[(seed * 3 + 2) % 7]], s = P.build(all, { ...base, hard, minutes, goal, parts }, {}, seed);
    for (const p of parts) assert.ok(strength(s).some(i => byId[i.ex].parts.includes(p)), p + ids(s));
    assert.ok(s.minutes >= Math.min(minutes - 12, 34) || s.notes.length, `${s.minutes} of ${minutes} ${goal} ${hard} ${parts}`);
  }
});

test('full body has a squat or lunge, a push, a hinge, a pull and core', () => {
  for (const hard of [1, 2, 3]) for (const minutes of [20, 30, 45, 60, 90]) for (const goal of ['muscle', 'stronger', 'fat', 'fitness']) for (let seed = 0; seed < 30; seed++) {
    const s = P.build(all, { ...base, hard, minutes, goal, parts: ['full'] }, {}, seed), f = s.items.map(i => P.family(byId[i.ex]));
    for (const want of ['squat', 'push', 'hinge', 'pull', 'core']) assert.ok(f.includes(want), `${want} missing at ${hard}/${minutes}/${goal}: ${ids(s)}`);
    assert.ok(s.minutes <= minutes + 5);
  }
});

test('going easy on an area swaps in the nearest thing and says so', () => {
  const only = all.filter(x => P.family(x) !== 'squat' || x.easy_on.includes('knees'));
  const s = P.build(only, { ...base, easy: ['knees'], parts: ['full'] }, {}, 3);
  assert.ok(!s.items.some(i => P.family(byId[i.ex]) === 'squat')); assert.ok(s.items.some(i => byId[i.ex].parts.includes('legs') || byId[i.ex].parts.includes('glutes')));
  assert.match(s.notes.map(n => n.text).join(), /go easy on your knees/);
});

test('however much is missing, Full body says so in two lines at most', () => {
  const bare = all.filter(x => P.family(x) !== 'pull' || x.needs.some(k => !P.ALWAYS.includes(k)));
  for (let seed = 1; seed < 60; seed++) for (const easy of [[], ['knees'], ['knees', 'wrists'], ['knees', 'wrists', 'back', 'shoulders']]) {
    const s = P.build(bare, { ...base, kit: [], easy, parts: ['full'] }, {}, seed);
    assert.ok(s.notes.length <= 2, s.notes.map(n => n.text).join(' | ')); for (const n of s.notes) assert.ok(!/undefined|  /.test(n.text), n.text);
  }
});

test('too little kit is said plainly, with the nearest thing that would help', () => {
  const bare = all.filter(x => !x.parts.includes('back') || x.needs.some(k => !P.ALWAYS.includes(k)));
  const s = P.build(bare, { ...base, kit: [], hard: 1, parts: ['back', 'legs'] }, {}, 1), t = s.notes.map(n => n.text).join(' ');
  assert.match(t, /Nothing for back with what you've ticked\. Tick (a|an) .+ and I can add some\./); assert.match(t, /doorway|table|towel|chair/);
  assert.ok(s.items.length > 0, 'legs still trained');
  const none = P.build(all.filter(x => x.needs.some(k => !P.ALWAYS.includes(k))), { ...base, kit: [], parts: ['chest'] }, {}, 1);
  assert.equal(none.items.length, 0); assert.ok(none.notes.length);
});

test('exercises done before come back about two times in three', () => {
  const pool = all.filter(x => P.isMove(x) && x.parts.includes('chest') && x.level <= 2 && x.needs.every(k => GYM.includes(k) || P.ALWAYS.includes(k))), done = Object.fromEntries(pool.slice(0, Math.ceil(pool.length / 3)).map(x => [x.id, 2]));
  let old = 0, n = 0; for (let s = 0; s < 1500; s++) { const i = P.build(all, { ...base, parts: ['chest'], minutes: 20 }, { done }, s).items; for (const r of i.slice(0, 1)) { n++; if (done[r.ex]) old++; } }
  assert.ok(old / n > 0.5 && old / n < 0.85, (old / n).toFixed(2));
});

test('swaps make an exercise rarer, and seven stop it', () => {
  const count = n => { let c = 0; for (let s = 0; s < 800; s++) if (ids(P.build(all, { ...base, parts: ['back'] }, { swaps: { 'lat-pulldown': n } }, s)).includes('lat-pulldown')) c++; return c; };
  const a = count(0), b = count(3), c = count(6); assert.ok(a > b && b > c && c > 0, [a, b, c].join()); assert.equal(count(7), 0); assert.equal(P.swapWeight(3), 0.5);
});

test('a swap trains the same thing, never repeats, and ends plainly', () => {
  for (let k = 0; k < 300; k++) {
    const o = { ...anyOptions(), hard: 2 }, s = P.build(all, o, {}, k); if (!s.items.length) continue;
    const items = [...s.items], at = Math.floor(rand() * items.length), first = items[at], seen = new Set([first.ex]);
    for (let n = 0; n < 200; n++) {
      const x = P.swapFor(all, items[at], items, o, {}, rand); if (!x) break;
      assert.ok(!seen.has(x.id), 'offered twice'); assert.ok(P.can(x, o)); assert.ok(!items.some(i => i.ex === x.id)); seen.add(x.id);
      if (first.kind !== 'cardio') assert.ok(x.parts.includes(first.part), x.id + ' for ' + first.part); else assert.equal(x.kind, 'cardio');
      items[at] = P.swapped(items[at], x, o); assert.equal(items[at].id, first.id); assert.ok(n < 199);
    }
    assert.match(P.nothingLeft(items[at], o), /That's every/);
  }
});

test('a newcomer starts ladders at a sensible rung, never at the top', () => {
  const seen = h => { const n = new Set(); for (let s = 0; s < 400; s++) ids(P.build(all, { ...base, hard: h, style: 'calisthenics', kit: KIT_IDS, parts: [PART_IDS[s % 7]], minutes: 30 }, {}, s)).forEach(i => n.add(i)); return n; };
  const m = {}; for (let s = 0; s < 600; s++) for (const i of ids(P.build(all, { ...base, hard: 3, parts: ['back', 'chest'] }, {}, s))) m[i] = (m[i] || 0) + 1;
  assert.ok((m['muscle-up'] || 0) < 12 && (m['front-lever'] || 0) < 12 && (m['wall-push-up'] || 0) < 6, JSON.stringify(m)); assert.ok(seen(1).has('incline-push-up'));
});
test('never three of the same movement when there is a choice', () => { for (let s = 0; s < 800; s++) { const r = P.build(all, { ...base, parts: [PART_IDS[s % 7]], hard: 1 + s % 3, minutes: 60 }, {}, s), n = {}; for (const i of r.items) { const m = byId[i.ex].move; n[m] = (n[m] || 0) + 1; assert.ok(n[m] < 3, ids(r).join()); } } });
test('one part alone stops at 8, 12 or 16 sets, and the list says how to use the time left', () => {
  for (const hard of [1, 2, 3]) for (const part of PART_IDS) for (const [goal] of GOALS) for (const minutes of [45, 60, 90]) for (let seed = 0; seed < 12; seed++) {
    const s = P.build(all, { ...base, hard, goal, minutes, parts: [part] }, {}, seed), n = setsFor(s, part), say = `${part} ${hard} ${goal} ${minutes}: ${n} sets, ${Math.round(s.minutes)} minutes, ${s.notes.map(t => t.text)}`;
    assert.ok(n <= MOST[hard], say); if (Math.round(s.minutes / 5) * 5 > minutes - 10) { assert.ok(!s.notes.some(t => t.more), say); continue; }
    assert.equal(n, MOST[hard], say); assert.equal(s.notes.length, 1, say); assert.ok(s.notes[0].more, say);
    assert.equal(s.notes[0].text, `${n} sets is plenty for ${part} today. Add another body part or some cardio to use the rest of your ${minutes} minutes.`);
  }
});
test('chest, Medium, 45 minutes is 12 sets and not 16', () => {
  for (let seed = 0; seed < 200; seed++) { const s = P.build(all, { ...base, parts: ['chest'] }, {}, seed); assert.equal(setsFor(s, 'chest'), 12); assert.ok(s.items.length === 4 && s.items.every(i => i.sets === 3), ids(s).join()); assert.match(s.notes[0].text, /^12 sets is plenty for chest today\./); }
});
test('the line about time left fits what was asked for', () => {
  const line = o => P.build(all, { ...base, ...o }, {}, 5).notes.map(t => t.text).join(' | ');
  assert.equal(line({ parts: ['chest'], cardio: 'after', minutes: 60 }), '12 sets is plenty for chest today. Add another body part to use the rest of your 60 minutes.');
  assert.equal(line({ parts: ['back', 'chest'], minutes: 90 }), '12 sets each is plenty for chest and back today. Add another body part or some cardio to use the rest of your 90 minutes.');
  const few = all.filter(x => !x.parts.includes('back') || x.needs.some(k => !P.ALWAYS.includes(k)) || x.id === all.find(y => P.isMove(y) && y.parts[0] === 'back' && y.level === 1 && y.needs.every(k => P.ALWAYS.includes(k))).id);
  assert.match(P.build(few, { ...base, parts: ['back'], kit: [], minutes: 60 }, {}, 5).notes.map(t => t.text).join(' | '), /^That's about all there is for back with what you've ticked\. Tick /);   // short of kit, not short of sets
  assert.equal(line({ parts: ['full'], minutes: 90 }), '');
});
test('a swap keeps within one set of the table too', () => {
  for (let k = 0; k < 400; k++) { const o = { ...anyOptions() }, s = P.build(all, o, {}, k); for (const i of strength(s)) { const x = P.swapFor(all, i, s.items, o, {}, rand); if (x) { const n = P.swapped(i, x, o); assert.ok(n.sets <= P.scheme(x, o.goal, o.hard).sets + 1, `${i.ex} ${i.sets} to ${x.id} ${n.sets}`); } } }
});
test('sets, reps and rest come from the researched table, and a move\'s own range wins', () => {
  const big = byId['bb-bench-press'], small = byId['db-curl'], up = byId['muscle-up'];
  for (const [g] of GOALS) for (const [n, d] of ['easy', 'medium', 'hard'].entries()) { const t = rules[g][d].big, s = P.scheme(big, g, n + 1); assert.deepEqual([s.sets, s.lo, s.hi, s.rest], [t.sets, t.lo, t.hi, t.rest]); assert.equal(P.leftIn(big, g, n + 1), t.left); assert.deepEqual([P.scheme(up, g, n + 1).lo, P.scheme(up, g, n + 1).hi], up.range); }
  assert.equal(P.scheme(small, 'muscle', 2).hi, rules.muscle.medium.small.hi); assert.equal(P.scheme(byId['farmers-carry'], 'muscle', 2).hi, rules.muscle.medium.hold.hi);
});

test('swapping to a ladder step up is explained', () => {
  const lad = all.filter(x => x.ladder).reduce((o, x) => ({ ...o, [x.ladder.id]: [...(o[x.ladder.id] || []), x] }), {}), l = Object.values(lad).map(a => a.sort((p, q) => p.ladder.rung - q.ladder.rung)).find(a => a.length >= 3 && a[0].level === 1 && a[1].level === 1 && a[1].parts[0] === 'chest');
  const perf = { sets: [{ r: 12 }, { r: 12 }], lo: 8, hi: 12, feel: 'right' }, perfs = id => id === l[0].id ? [{ ...perf, at: 2 }, { ...perf, at: 1 }] : [];
  const o = { ...base, style: 'calisthenics', hard: 1, parts: ['chest'], kit: KIT_IDS }; let up = 0;
  for (let s = 0; s < 60; s++) { const r = P.build(all, o, { perfs, done: { [l[0].id]: 2 } }, s); const i = r.items.find(i => i.ex === l[1].id); if (i) { up++; assert.equal(i.why, 'A step up from ' + l[0].name.toLowerCase()); } }
  assert.ok(up > 15, 'offered ' + up + ' of 60');
});

test('bands and pressing your own hands together are rare when the proper kit is there', () => {
  const odd = new Set(['self-resisted-curl', 'wall-triceps-press', 'palm-press', 'band-chest-press', 'band-curl', 'band-row', 'band-shoulder-press']);
  let n = 0; for (let seed = 1; seed <= 400; seed++) for (const i of P.build(all, { ...base, parts: ['chest', 'back', 'arms', 'shoulders'] }, {}, seed).items) if (odd.has(i.ex)) n++;
  assert.ok(n < 100, `${n} in 400 sessions`);
});
