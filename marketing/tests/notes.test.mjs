// Notes: kept per screen, merged between devices note by note, never lost, deletes remembered. Run: node --test marketing/tests/notes.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
const mem = {}; globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
const S = await import('../js/store.js'); const N = await import('../js/notes.js');
const note = (text, t, o = {}) => ({ n: 12, i: 3, where: 'Question 2', title: 'A customer says', text, made: 1, t, ...o });
const gone = (t, o = {}) => ({ n: 12, i: 3, made: 1, t, del: true, ...o });
const both = (a, b) => { const m = S.merge(a, b); assert.deepEqual(S.merge(b, a), m, 'same answer whichever device merges'); assert.deepEqual(S.merge(m, m), m, 'merging again changes nothing'); return m; };

test('two devices writing on the same screen keep both notes', () => {
  const m = both({ notes: { a1: note('from the phone', 5) } }, { notes: { b1: note('from the laptop', 6) } });
  assert.deepEqual(Object.keys(m.notes).sort(), ['a1', 'b1']); assert.equal(m.notes.a1.text, 'from the phone'); assert.equal(m.notes.b1.text, 'from the laptop');
});
test('the newest edit of a note wins, whichever device merges', () => {
  const m = both({ notes: { x: note('first go', 5) } }, { notes: { x: note('second go', 9) } }); assert.equal(m.notes.x.text, 'second go');
});
test('a delete is remembered, so an older copy cannot bring the note back', () => {
  const m = both({ notes: { x: gone(10) } }, { notes: { x: note('still here on the old phone', 5) } }); assert.equal(m.notes.x.del, true); assert.equal(m.notes.x.text, undefined);
  S.replace(m); assert.equal(S.notes().length, 0); assert.equal(S.notesOn(12, 3).length, 0);
});
test('a note edited after another device deleted it comes back, because it is newer', () => {
  const m = both({ notes: { x: gone(10) } }, { notes: { x: note('changed my mind', 12) } }); assert.equal(m.notes.x.text, 'changed my mind'); assert.ok(!m.notes.x.del);
});
test('ties settle the same way on both devices', () => {
  assert.equal(both({ notes: { x: gone(7) } }, { notes: { x: note('same moment', 7) } }).notes.x.del, true);
  const m = both({ notes: { x: note('aaa', 7) } }, { notes: { x: note('bbb', 7) } }); assert.equal(m.notes.x.text, 'bbb');
});
test('old saves with no notes still merge, and other progress is untouched', () => {
  const m = both({ done: { 1: { at: 1, last: 2, best: 50 } } }, { notes: { x: note('new', 3) } }); assert.equal(m.notes.x.text, 'new'); assert.equal(m.done[1].best, 50);
  assert.deepEqual(S.merge({}, {}).notes, {}); assert.deepEqual(S.merge({ notes: null }, {}).notes, {});
});
test('junk in a saved copy is dropped, not passed on', () => {
  const m = both({ notes: { a: null, b: 'junk', c: note('fine', 2) } }, { notes: { a: 4 } }); assert.deepEqual(Object.keys(m.notes), ['c']);
  S.replace({ notes: { a: { n: 'x', i: 1, text: 'no lesson', t: 1 }, b: { n: 3, i: 1, text: 7, t: 1 }, c: note('fine', 2) } }); assert.deepEqual(S.notes().map(x => x.id), ['c']);
});
test('typing saves, clearing deletes, and typing again brings the same note back', () => {
  S.wipe(); const id = S.newNoteId(), at = { n: 12, i: 3, where: 'Question 2', title: 'A customer says' };
  S.writeNote(id, at, 'hello', 100); assert.equal(S.notesOn(12, 3)[0].text, 'hello'); assert.equal(S.get().notes[id].t, 100);
  S.writeNote(id, at, 'hello', 150); assert.equal(S.get().notes[id].t, 100, 'no change, no new time');
  S.writeNote(id, at, 'hello again', 100); assert.ok(S.get().notes[id].t > 100, 'a later edit is always newer, even with a slow clock');
  S.writeNote(id, at, '   ', 200); assert.equal(S.get().notes[id].del, true); assert.equal(S.get().notes[id].text, undefined, 'a deleted note keeps no text'); assert.equal(S.notes().length, 0);
  S.writeNote(id, at, 'back', 300); const x = S.get().notes[id]; assert.equal(x.text, 'back'); assert.ok(!x.del); assert.equal(x.made, 100);
  S.removeNote(id, 400); assert.equal(S.get().notes[id].del, true); S.removeNote(id, 500); assert.equal(S.get().notes[id].t, 400, 'deleting twice changes nothing');
  S.writeNote(S.newNoteId(), at, '', 600); assert.equal(Object.keys(S.get().notes).length, 1, 'an empty box saves nothing');
  assert.notEqual(S.newNoteId(), S.newNoteId());
});
test('notes come in course order, with the warm-up just after the cover', () => {
  S.wipe(); const w = (n, i, t) => S.writeNote(`${n}/${i}`, { n, i, where: 'x' }, 'note', t);
  w(12, 5, 1); w(3, 0, 2); w(12, -1, 3); w(12, 0, 4); w(3, 0.5, 5); S.writeNote('later', { n: 12, i: 5, where: 'x' }, 'second on the same screen', 9);
  assert.deepEqual(S.notes().map(x => x.id), ['3/0', '3/0.5', '12/0', '12/-1', '12/5', 'later']); assert.equal(S.notesOn(12, 5).length, 2);
});
test('screens are named by kind and counted within it', () => {
  const sl = ['cover', 'pick', 'say', 'bet', 'lab', 'evidence', 'sort', 'recap', 'decision', 'do'].map(type => ({ type }));
  assert.deepEqual(sl.map((s, i) => N.screenName(sl, i)), ['Cover', 'Question 1', 'Reading 1', 'Question 2', 'Lab', 'Reading 2', 'Question 3', 'Recap', 'Decision', 'Your plan']);
  assert.equal(N.screenName(sl, -1), 'Warm-up'); assert.equal(N.place(12, 'Question 3'), 'lesson 12, question 3'); assert.equal(N.screenLink({ n: 12, i: -1 }), '#/lesson/12/warm'); assert.equal(N.screenLink({ n: 4, i: 15 }), '#/lesson/4/15');
  assert.equal(N.shortTitle('**Bold** words  here'), 'Bold words here'); assert.ok(N.shortTitle('word '.repeat(60)).length <= 120);
});
test('copy all is plain text, lesson by lesson', () => {
  S.wipe(); S.writeNote('a', { n: 12, i: 15, where: 'Lab', title: 'Where will you stand?' }, 'Map felt crowded at 360.', 2); S.writeNote('b', { n: 3, i: 4, where: 'Question 2', title: '' }, 'Typo in option B.\nSecond line.', 1);
  const text = N.plainText([{ n: 3, title: 'Who buys' }, { n: 12, title: 'Own a place in their head' }], S.notes(), new Date(2026, 11, 16));
  assert.equal(text, 'Your notes from Marketing, Properly, 16 December 2026\n\n\nLesson 3. Who buys\n\nQuestion 2\nTypo in option B.\nSecond line.\n\n\nLesson 12. Own a place in their head\n\nLab: Where will you stand?\nMap felt crowded at 360.\n');
  assert.ok(!/[\u2013\u2014]/.test(text), 'no long dashes');
});
