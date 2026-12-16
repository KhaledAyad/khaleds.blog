// One exercise at a time. The bottom half changes; nothing above it moves.
import { h, btn, iconBtn, icon, bars, toast, toastBox, sheet, shut, fill } from './dom.js';
import { go } from './route.js';
import { state, save as store, change, options, context, perfs, noteSwap, now, finish, dropLive } from './store.js';
import { all, byId } from './data.js';
import { swapFor, swapped, nothingLeft, describe, makeItem, can } from './plan.js';
import { hasWeight, helps, twoHands, stepIn, toUnit, toKg, show, setWords, warmups, hasHarder, holdNow, left, clock } from './progress.js';
import * as L from './live.js';
import { FEELS, plural } from './words.js';
import { media, stopMedia } from './media.js';
import { howto } from './howto.js';
import { stepper } from './stepper.js';
import { beep, awake, unlock } from './alerts.js';
import { addButton } from './list.js';

// Every change made on this screen marks the session as changed now. Without it, Start, Finish or a timed hold
// could be lost when this copy meets another one (a second tab, or the phone): the merge keeps the newer copy.
const save = () => { const s = state.live; if (s) s.m = Math.max(s.m || 0, now()); store(); };

const TALK = { 1: 'Keep it easy. You should be able to chat.', 2: 'You should be able to talk, but not sing.', 3: 'Work hard. Only a few words at a time.' };

export function session() {
  const s = () => state.live; if (!s()) return null;
  const unit = state.set.unit, beeps = () => state.set.beep, o = () => ({ ...options(), ...s().o, parts: s().parts });
  let i, x, view = '', since = 0, beat = 0, told = '';
  const m = media({ big: () => how() });
  const name = h('h1', { tabindex: '-1' }), mid = h('div', { class: 'mid' }), say = toastBox(), panel = h('div', { class: 'panel' }), side = h('aside', { class: 'side', 'aria-label': 'Today\'s exercises' }), where = btn('where', '', () => sheet('Today', listing())), live = h('p', { class: 'sr', role: 'status' });
  const el = h('main', { class: 'set' }, side, h('div', { class: 'top' }, iconBtn('close', 'Stop the session', leave), m.button, where), m.el,
    h('div', { class: 'low' }, h('div', { class: 'title' }, name, btn('', 'How to', () => how()), btn('', 'Swap', swap)), mid, panel), live);

  // ---- what to show ---------------------------------------------------------
  const aimed = () => L.target(i, x, perfs(x.id), unit, hasHarder(x, all, y => can(y, o())), now()), plain = () => x.kind === 'cardio' || x.style === 'warmup', key = () => i.id + ':' + L.logged(i).length;
  const state_ = () => s().ask ? 'ask' : s().rest ? 'rest' : s().hold ? 'hold' : s().run ? (s().run.stop ? 'ran' : 'run') : 'set';
  function draw() {
    i = L.current(s()); x = byId[i.ex];
    if (!x) { L.skipSet(s(), now()); if (L.ended(s())) return done(); save(); return draw(); }
    const before = view; view = state_(); since = performance.now();
    const list = L.shown(s()), n = list.findIndex(k => k.id === i.id) + 1;
    fill(where, h('span', {}, h('span', { class: 'word' }, 'Exercise '), `${n} of ${list.length}`), icon('list')); name.textContent = x.name; m.show(x); fill(side, listing(true));
    el.className = 'set ' + advice().kind; ({ ask, rest, hold, run, ran, set })[view](); if (before && document.activeElement === document.body) name.focus({ preventScroll: true });
    paint();
  }
  const count = (text, now_ = L.logged(i).length) => h('button', { type: 'button', class: 'count', 'aria-label': text + '. See or change the sets', onclick: setsSheet }, h('span', {}, text), bars(i.plan, L.logged(i).length, now_), icon('go'));
  const top = (...k) => fill(mid, ...k, say), tell = t => { if (t !== told) live.textContent = told = t; };

  function set() {
    const k = key(), t = aimed(), kept = s().now && s().now.for === k ? s().now : null, v = s().now = kept || { w: t.w, r: t.r, km: null, first: t.first, for: k }, n = L.logged(i).length, last = perfs(x.id)[0], lastSet = last && (last.sets[Math.min(n, last.sets.length - 1)]), weighted = hasWeight(x);
    tell(`${x.name}. Set ${n + 1} of ${i.plan}`);
    if (x.kind === 'cardio') { top(h('p', { class: 'soft' }, TALK[s().o?.hard || 2])); fill(panel, h('div', { class: 'clock' }, h('b', {}, clock(i.mins * 60)), h('span', {}, 'to aim for')), btn('main', 'Start', () => { unlock(); s().run = { from: now() }; save(); draw(); })); return; }
    top(count(`Set ${n + 1} of ${i.plan}`));
    const main = btn('main', '', () => press()), parts = [], label = () => { main.textContent = weighted && v.w == null ? 'Set the weight' : x.kind === 'time' ? 'Start' : 'Done'; };
    let wt = null;
    if (weighted) {
      const step = stepIn(unit, x.step), begin = x.load === 'barbell' ? (unit === 'lb' ? 45 : 20) : step * 4, two = twoHands(x);
      wt = stepper({ value: toUnit(v.w, unit), step, unit: unit + (two ? ' each' : ''), start: begin, name: `Weight in ${unit === 'lb' ? 'pounds' : 'kilograms'}${two ? ', each hand' : ''}`, changed: w => { v.w = toKg(w, unit); label(); save(); },
        caption: lastSet && lastSet.w != null ? `Last time ${show(toUnit(lastSet.w, unit))}` : helps(x) ? 'Help from the machine' : x.load === 'body-plus' ? 'Extra weight, if any' : x.load === 'barbell' ? 'Count the bar too' : '' }); parts.push(wt.el);
    }
    const range = t.aim.lo === t.aim.hi ? t.aim.lo : `${t.aim.lo} to ${t.aim.hi}`;
    parts.push(stepper({ value: v.r, step: x.kind === 'time' ? 5 : 1, min: 1, max: x.kind === 'time' ? 600 : 200, whole: true, unit: x.kind === 'time' ? 'seconds' : 'reps', name: x.kind === 'time' ? 'Seconds' : 'Reps', changed: r => { v.r = r; save(); }, caption: t.first && !n ? '' : x.each ? `${range} each side` : `Aim for ${range}` }).el);
    fill(panel, !n && advice().text && h('p', { class: 'hint' }, advice().text), h('div', {}, parts), main); label();
    function press() {
      if (performance.now() - since < 350) return;      // the second half of a double tap
      unlock(); awake(true);
      if (weighted && v.w == null) { wt.focus(); return; }
      if (!v.r) return;
      if (x.kind === 'time') { s().hold = { from: now(), secs: v.r, w: v.w }; save(); draw(); return; }
      log({ w: weighted ? v.w : null, r: v.r });
    }
  }
  const first = () => { const big = L.shown(s()).find(k => byId[k.ex]?.big && hasWeight(byId[k.ex]) && byId[k.ex].kind === 'reps'); return big && big.id === i.id; };
  // What the first set is told. The kind is kept for the whole exercise, so the space it needs is always there and nothing moves after set one.
  function advice() {
    if (plain()) return { kind: '', text: '' };
    const t = L.target({ ...i, sets: [] }, x, perfs(x.id), unit, false, now()); if (t.first) return { kind: 'new', text: firstWords() };
    const easy = first() ? warmups(x, toUnit(t.w, unit), unit) : []; return easy.length ? { kind: 'warm', text: `Warm up first: ${easy.map(w => `${show(w)} ${unit} for 6`.replaceAll(' ', '\u00a0')).join(', then ')}.` } : { kind: '', text: '' };
  }
  const firstWords = () => helps(x) ? 'Pick enough help that you could do about 15, and stop at 10.' : x.kind === 'time' ? 'Pick a weight you could hold for twice this long.' : i.hi < 8 ? `Pick a light weight you're sure of, and stop at ${i.hi}.` : 'Pick a weight you could lift about 15 times, and stop at 10.';
  function log(v) { L.log(s(), v, now(), plain()); if (L.ended(s()) && !s().ask) return done(); save(); draw(); }

  function rest() {
    const t = L.target(i, x, perfs(x.id), unit, false, now()), n = L.logged(i).length, w = hasWeight(x) && (t.w || x.load !== 'body-plus') ? `${show(toUnit(t.w || 0, unit))} ${unit} for ` : '';
    top(count('Rest')); tell(`Rest for ${left(s().rest.until, now())} seconds`);
    fill(panel, h('div', { class: 'clock', role: 'timer' }, h('b', { 'data-clock': '' }), h('span', {}, `Next: set ${n + 1} of ${i.plan}, ${w}${t.r}${x.kind === 'time' ? ' seconds' : w ? '' : ' reps'}`)),
      h('div', { class: 'two' }, btn('plain', '+30 seconds', () => { L.more(s(), 30, now()); save(); paint(); }), btn('plain', 'Skip', () => { if (performance.now() - since < 700) return; L.endRest(s(), now()); save(); draw(); })));
  }
  function ask() {
    top(h('h2', { tabindex: '-1' }, 'How was that?')); tell('How was that?');
    fill(panel, h('div', { class: 'feel' }, FEELS.map(([id, text]) => btn('plain', text, () => { if (performance.now() - since < 400) return; const more = L.answer(s(), id, now()); if (!more) return done(); save(); draw(); }))));
  }
  function hold() {
    top(count(`Set ${L.logged(i).length + 1} of ${i.plan}`)); fill(panel, h('div', { class: 'clock', role: 'timer' }, h('b', { 'data-clock': '' }), h('span', { 'data-word': '' })), btn('main', 'Stop', () => {
      const q = s().hold, t = holdNow(q.from, q.secs, x.each, now()), held = t.name === 'hold' ? Math.floor(t.done) : t.name === 'ready' ? 0 : q.secs; // a second side cut short still counts the first
      if (performance.now() - since < 350) return; if (held < 1) { delete s().hold; save(); draw(); } else log({ w: hasWeight(x) ? q.w : null, s: held });
    }));
  }
  function run() { top(h('p', { class: 'soft' }, TALK[s().o?.hard || 2])); fill(panel, h('div', { class: 'clock', role: 'timer' }, h('b', { 'data-clock': '' }), h('span', {}, `Aim for ${i.mins} minutes`)), btn('main', 'Finish', () => { if (performance.now() - since < 350) return; s().run.stop = now(); save(); draw(); })); }
  function ran() {
    const secs = Math.max(1, Math.round((s().run.stop - s().run.from) / 1000)), v = s().now && s().now.for === key() + 'ran' ? s().now : s().now = { w: null, r: Math.max(1, Math.round(secs / 60)), km: 0, for: key() + 'ran' }, was = v.r;
    top(h('p', {}, 'Check the time, and add the distance if you know it.'));
    fill(panel, h('div', {}, stepper({ value: v.r, step: 1, min: 1, max: 600, whole: true, unit: v.r === 1 ? 'minute' : 'minutes', name: 'Minutes', changed: n => { v.r = n; save(); } }).el, stepper({ value: v.km || 0, step: 0.1, unit: 'km', name: 'Distance in kilometres', changed: n => { v.km = n; save(); } }).el),
      btn('main', 'Done', () => { if (performance.now() - since < 350) return; log({ s: v.r === was && Math.round(secs / 60) === v.r ? secs : (v.r || 1) * 60, ...(v.km ? { km: v.km } : {}) }); }));
  }

  // ---- time -----------------------------------------------------------------
  function paint() {
    const c = panel.querySelector('[data-clock]'), t = now(); if (!c) return;
    if (view === 'rest') { const r = s().rest, n = left(r.until, t); c.textContent = n >= 60 ? clock(n) : n; mid.querySelector('.now')?.style.setProperty('--part', Math.min(1, Math.max(0, (t - r.from) / (r.until - r.from)))); }
    else if (view === 'hold') { const q = holdNow(s().hold.from, s().hold.secs, x.each, t), word = { ready: 'Get ready', hold: x.each ? 'First side' : 'Hold', switch: 'Other side next', hold2: 'Other side', done: '' }[q.name]; c.textContent = q.left; const w = panel.querySelector('[data-word]'); if (w.textContent !== word) { if (w.textContent && beeps()) beep(); w.textContent = word; tell(word); } }
    else if (view === 'run') c.textContent = clock((t - s().run.from) / 1000);
  }
  function tick() {
    if (!s()) return; if (!i || !x) return;
    const r = s().run; if (r && !r.stop && !r.rung && now() - r.from >= i.mins * 6e4) { r.rung = 1; save(); if (beeps() && now() - r.from - i.mins * 6e4 < 3000) beep(); }
    const e = L.tick(s(), x, now()); if (!e) return paint();
    if (beeps() && e.late < 3000) beep(); if (L.ended(s()) && !s().ask) return done(); save(); draw();
  }

  // ---- the quieter things ----------------------------------------------------
  function how() { stopMedia(); howto(x, { closed: () => m.resume() }); }
  function swap() {
    const to = swapFor(all, i, L.shown(s()), o(), context()); if (!to) { toast(say, nothingLeft(i, o())); return; }
    const old = x, u = change(() => { noteSwap(old.id, 1); return L.swap(s(), i.id, swapped({ ...i, sets: i.plan }, to, o()), now()); }); draw();
    toast(say, `Swapped out ${old.name}.`, () => { if (change(() => { const ok = L.unswap(s(), u, now()); if (ok) noteSwap(old.id, -1); return ok; })) draw(); });
  }
  function listing(aside) {
    return h('div', {}, aside && h('h2', {}, 'Today'), h('ol', { class: 'rows' }, L.shown(s()).map((k, n) => { const y = byId[k.ex], d = L.logged(k).length; return h('li', { class: 'ex', 'aria-current': k.id === i.id ? 'step' : null }, h('button', { type: 'button', class: 'open', onclick: () => { shut(); L.jump(s(), k.id, now()); save(); draw(); } },
      L.isDone(k) ? icon('check', 'tick') : h('span', { class: 'no' }, n + 1), h('span', {}, h('b', {}, y ? y.name : k.ex), h('small', {}, L.isDone(k) ? plural(d, 'set') + ' done' : d ? `${d} of ${k.plan} sets done` : describe({ ...k, sets: k.plan }, y))))); })),
      h('div', { class: 'rows' }, addButton(y => { const k = L.add(s(), makeItem(y, y.kind === 'cardio' ? 'cardio' : y.parts[0], o()), now()); save(); draw(); toast(say, `Added ${byId[k.ex].name}.`); }, () => L.shown(s()), o)));
  }
  function setsSheet() {
    const list = h('ol', { class: 'rows' }, i.sets.filter(t => !t.x).map((t, n) => h('li', {}, h('button', { type: 'button', class: 'row', onclick: () => fixSheet(i, t, x, unit, draw) }, h('span', {}, `Set ${n + 1}`), h('b', {}, setWords(x, t, unit)), icon('go', 'go')))));
    sheet('Sets', h('div', {}, list, h('div', { class: 'two gap' }, btn('plain', 'Add a set', () => { L.addSet(s(), now()); save(); shut(); draw(); }), btn('plain', 'Skip a set', () => { L.skipSet(s(), now(), plain()); shut(); if (L.ended(s()) && !s().ask) return done(); save(); draw(); }))));
  }
  function leave() {
    const n = L.shown(s()).reduce((k, q) => k + L.logged(q).length, 0);
    let sure = false; const bin = btn('link bad', n ? 'Throw this session away' : 'Leave without starting', () => { if (n && !sure) { sure = true; bin.textContent = 'Tap again to throw it away'; return; } shut(); dropLive(); go('train', true); });
    sheet('Stop here?', h('div', {}, h('p', { class: 'soft' }, n ? `You've done ${plural(n, 'set')}.` : 'You haven\'t logged a set yet.'), h('div', { class: 'stack block' }, n > 0 && btn('main', 'Finish and save', () => { shut(); done(); }), btn(n ? 'plain' : 'main', 'Keep going', shut), bin)));
  }
  function done() { const d = finish(); awake(false); go(d ? 'finish/' + d.id : 'train', true); }

  return { title: 'Session', el, bare: true, start() { draw(); awake(true); beat = setInterval(tick, 200); document.addEventListener('visibilitychange', tick); }, merged() { if (s()) draw(); else go('train', true); }, end() { clearInterval(beat); document.removeEventListener('visibilitychange', tick); stopMedia(); awake(false); } };
}

// Change a set that's already logged. Also used when looking back.
export function fixSheet(item, t, x, unit, then) {
  const v = {}, two = twoHands(x), rows = [];
  if (hasWeight(x)) rows.push(stepper({ value: toUnit(t.w || 0, unit), step: stepIn(unit, x.step), unit: unit + (two ? ' each' : ''), name: 'Weight', changed: w => { v.w = toKg(w, unit); } }).el);
  if (x.kind === 'cardio') rows.push(stepper({ value: Math.round(t.s / 60), step: 1, min: 1, whole: true, unit: 'minutes', name: 'Minutes', changed: n => { v.s = n * 60; } }).el, stepper({ value: t.km || 0, step: 0.1, unit: 'km', name: 'Distance in kilometres', changed: n => { v.km = n; } }).el);
  else if (t.s != null) rows.push(stepper({ value: t.s, step: 5, min: 1, whole: true, unit: 'seconds', name: 'Seconds', changed: n => { v.s = n; } }).el);
  else rows.push(stepper({ value: t.r, step: 1, min: 1, whole: true, unit: 'reps', name: 'Reps', changed: n => { v.r = n; } }).el);
  const keep = q => { for (const k in q) if (q[k] == null) delete q[k]; L.fixSet(item, t.id, q, now()); if (state.live && state.live.items.includes(item)) state.live.m = now(); else { const s = state.sessions.find(k => k.items.includes(item)); if (s) s.m = now(); } save(); shut(); then(); };
  sheet('Change this set', h('div', { class: 'fix' }, rows, btn('link bad', 'Take this set out', () => keep({ x: 1 }))), { foot: btn('main', 'Save', () => keep(v)) });
}
