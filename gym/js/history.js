// After a session, and looking back: weeks, body weight, each exercise, past sessions.
import { h, btn, iconBtn, icon, row, sheet, shut, fill } from './dom.js';
import { go, back } from './route.js';
import { state, change, perfs, now } from './store.js';
import { byId, nameOf } from './data.js';
import { plural, labelOf, FEELS } from './words.js';
import { totals, newBests, setWords, setsWords, weeks, dayWords, dayKey, toUnit, toKg, show, bestSet, hasWeight, helps } from './progress.js';
import { partsWords } from './train.js';
import { fixSheet } from './session.js';
import { stepper } from './stepper.js';
import { chart } from './chart.js';
import { howto } from './howto.js';

const page = (title, nav, kids, more = {}) => ({ title, nav, ...more, el: h('main', { class: 'screen' }, more.up && h('div', { class: 'bar' }, iconBtn('back', 'Back', () => back(more.up))), kids) });
const heading = t => h('h1', { tabindex: '-1' }, t), big = n => Math.round(n).toLocaleString('en-GB'), unit = () => state.set.unit;
const named = x => x.name[0].toLowerCase() + x.name.slice(1);
const sum = list => h('dl', { class: 'sum gap' }, list.filter(Boolean).map(([k, v, u]) => h('div', {}, h('dt', { class: 'soft' }, k), h('dd', {}, v, u && h('small', {}, ' ' + u)))));
function facts(s) { const t = totals(s, byId), m = Math.max(1, Math.round(t.secs / 60)); return [['Time', m, m === 1 ? 'minute' : 'minutes'], ['Sets', t.sets], t.kg > 0 && ['Total lifted', big(toUnit(t.kg, unit())), unit()], t.km > 0 && ['Distance', show(t.km), 'km']]; }
const bests = s => newBests(s, state.sessions.filter(q => q.at < s.at), byId).map(b => h('p', { class: 'best' }, icon('check'), h('span', {}, `Best ever: ${setWords(b.x, b.set, unit())} on ${named(b.x)}`)));

export function finishScreen(id) {
  const s = state.sessions.find(q => q.id === id); if (!s) return null;
  const won = bests(s), code = h('div', {});
  import('./code.js').then(c => c.signedIn()).then(on => { if (!on && state.sessions.length <= 3) fill(code, h('p', { class: 'note' }, 'This is only saved on this phone so far.'), btn('link', 'Choose a code to keep it safe', () => go('code'))); });
  return page('Session done', null, [h('div', { class: 'head' }, heading('Session done'), h('p', { class: 'soft' }, partsWords(s.parts))), sum(facts(s)), won.length > 0 && h('div', { class: 'block' }, won), code], { foot: btn('main', 'Done', () => go('progress', true)) });
}

// ---- Progress -----------------------------------------------------------------
export function progress() {
  const w = weeks(state.sessions, now()), today = (new Date(now()).getDay() + 6) % 7, past = [...state.sessions].reverse(), seen = [...new Set(past.flatMap(s => s.items.filter(i => byId[i.ex] && byId[i.ex].style !== 'warmup' && i.sets.some(t => !t.x)).map(i => i.ex)))];
  const more = (items, n, draw) => { const ul = h('ul', { class: 'rows' }, items.slice(0, n).map(draw)); const box = h('div', {}, ul, items.length > n && btn('link', `Show all ${items.length}`, e => { e.currentTarget.remove(); ul.append(...items.slice(n).map(draw)); })); return box; };
  return page('Progress', 'progress', [
    heading(w.now ? `${plural(w.now, 'session')} this week` : past.length ? 'No sessions yet this week' : 'Your progress'), w.row > 1 && h('p', { class: 'gap soft' }, `${w.row} weeks in a row`),
    h('div', { class: 'week', role: 'img', 'aria-label': w.days.map((d, i) => d ? ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][i] : '').filter(Boolean).join(', ') || 'No days yet this week' }, ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => h('span', { class: (w.days[i] ? 'on ' : '') + (i === today ? 'now' : '') }, h('i', {}), d))),
    !past.length && h('p', { class: 'note' }, 'Your weights, bests and past sessions show here after your first session.'),
    bodyBlock(),
    seen.length > 0 && h('section', { class: 'block' }, h('h2', {}, 'Exercises'), more(seen, 6, id => { const x = byId[id], b = bestSet(x, perfs(id)); return h('li', {}, h('button', { type: 'button', class: 'row', onclick: () => go('ex/' + id) }, h('span', {}, h('b', {}, x.name), h('small', {}, 'Best ' + setWords(x, b, unit()))), icon('go', 'go'))); })),
    past.length > 0 && h('section', { class: 'block' }, h('h2', {}, 'Past sessions'), more(past, 5, s => h('li', {}, h('button', { type: 'button', class: 'row', onclick: () => go('past/' + s.id) }, h('span', {}, h('b', {}, partsWords(s.parts)), h('small', {}, `${dayWords(s.at, now(), true)}, ${plural(totals(s, byId).sets, 'set')}`)), icon('go', 'go'))))),
    h('div', { class: 'rows block' }, row('Measurements', Object.keys(state.sizes).length ? '' : 'Waist, chest, arms', () => go('sizes'))),
  ]);
}
const days = (from, k) => Object.keys(from).filter(d => from[d][k]).sort().map(d => ({ day: d, at: Date.parse(d + 'T12:00:00'), v: from[d][k] }));
function bodyBlock() {
  const all = days(state.body, 'kg'), last = all.at(-1), add = btn('link', last && last.day === dayKey(now()) ? 'Change today\'s' : 'Add today\'s', () => bodySheet(dayKey(now())));
  return h('section', { class: 'block' }, h('div', { class: 'titled' }, h('h2', {}, 'Body weight'), add), last ? h('button', { type: 'button', class: 'figure', 'aria-label': `${show(toUnit(last.v, unit()))} ${unit()}. See every day`, onclick: () => go('body') }, show(toUnit(last.v, unit())), h('small', {}, ' ' + unit())) : h('p', { class: 'soft' }, 'Once a week is plenty.'),
    all.length > 1 && chart(all.map(p => ({ ...p, v: toUnit(p.v, unit()) })), { unit: unit(), label: 'Body weight', now: now(), quiet: true }));
}
function bodySheet(day, then = () => go('progress', true)) {
  const last = days(state.body, 'kg').at(-1), start = state.body[day]?.kg || last?.v || 75; let v = toUnit(start, unit());
  const keep = kg => { change(s => { s.body[day] = { kg, m: now() }; }); shut(); then(); };
  sheet('Body weight', h('div', { class: 'fix' }, h('p', { class: 'soft' }, dayWords(Date.parse(day + 'T12:00:00'), now(), true)), stepper({ value: v, step: unit() === 'lb' ? 0.5 : 0.1, min: 1, max: 999, unit: unit(), name: 'Body weight', changed: n => { v = n; } }).el, state.body[day]?.kg > 0 && btn('link bad', 'Take this one out', () => keep(0))), { foot: btn('main', 'Save', () => v && keep(toKg(v, unit()))) });
}
export function body() {
  const all = days(state.body, 'kg'); if (!all.length) return null;
  return page('Body weight', 'progress', [heading('Body weight'), all.length > 1 && chart(all.map(p => ({ ...p, v: toUnit(p.v, unit()) })), { unit: unit(), label: 'Body weight', now: now() }), h('div', { class: 'rows gap' }, [...all].reverse().map(p => row(dayWords(p.at, now(), true), `${show(toUnit(p.v, unit()))} ${unit()}`, () => bodySheet(p.day, () => go(days(state.body, 'kg').length ? 'body' : 'progress', true)))))], { up: 'progress' });
}

const SIZES = [['waist', 'Waist'], ['chest', 'Chest'], ['arm', 'Arm'], ['thigh', 'Thigh'], ['hips', 'Hips']];
export function sizes() {
  const line = ([k, name]) => { const all = days(state.sizes, k), last = all.at(-1), first = all[0]; return h('button', { type: 'button', class: 'row', onclick: () => sizeSheet(k, name, last) }, h('span', {}, h('b', {}, name), all.length > 1 && h('small', {}, `${show(first.v)} cm, ${dayWords(first.at, now())}`)), h('span', { class: 'val' }, last ? show(last.v) + ' cm' : 'Add'), icon('go', 'go')); };
  return page('Measurements', 'progress', [heading('Measurements'), h('p', { class: 'gap soft' }, 'In centimetres. Measure the same way each time.'), h('div', { class: 'rows gap' }, SIZES.map(line))], { up: 'progress' });
}
function sizeSheet(k, name, last) {
  const day = dayKey(now()); let v = last?.v || { waist: 90, chest: 100, arm: 35, thigh: 55, hips: 100 }[k];
  const keep = n => { change(s => { s.sizes[day] = { ...s.sizes[day], [k]: n, m: now() }; }); shut(); go('sizes', true); };
  sheet(name, h('div', { class: 'fix' }, h('p', { class: 'soft' }, 'Today'), stepper({ value: v, step: 0.5, min: 1, max: 300, unit: 'cm', name, changed: n => { v = n; } }).el, state.sizes[day]?.[k] > 0 && btn('link bad', 'Take today\'s out', () => keep(0))), { foot: btn('main', 'Save', () => v && keep(v)) });
}

// ---- one exercise over time ---------------------------------------------------
export function exercise(id) {
  const x = byId[id], list = perfs(id); if (!x || !list.length) return null;
  const weighted = hasWeight(x) && list.some(p => p.sets.some(t => t.w)), pts = [...list].reverse().map(p => { const b = bestSet(x, [p]); return { at: p.at, v: x.kind === 'cardio' ? Math.round((b.s || 0) / 6) / 10 : weighted ? toUnit(b.w || 0, unit()) : b.s ?? b.r }; }), words = x.kind === 'cardio' ? 'minutes' : weighted ? unit() : x.kind === 'time' ? 'seconds' : 'reps', b = bestSet(x, list);
  return page(x.name, 'progress', [h('div', { class: 'head' }, heading(x.name), h('p', {}, h('b', {}, 'Best: '), setWords(x, b, unit()), h('span', { class: 'soft' }, ', ' + dayWords(b.on, now())))), btn('link', 'How to do it', () => howto(x)),
    pts.length > 1 && h('section', { class: 'gap' }, h('p', { class: 'soft small' }, helps(x) ? 'Least help each time. Lower is stronger.' : weighted ? 'Heaviest set each time' : 'Best set each time'), chart(pts, { unit: words, label: x.name, now: now() })),
    h('section', { class: 'gap' }, list.map(p => h('div', { class: 'day' }, h('b', {}, dayWords(p.at, now(), true)), h('p', { class: 'soft' }, setsWords(x, p.sets, unit()) + (p.feel ? `. ${labelOf(FEELS, p.feel)}.` : '')))))], { up: 'progress' });
}

// ---- one past session ----------------------------------------------------------
export function past(id) {
  const s = state.sessions.find(q => q.id === id); if (!s) return null; let sure = false;
  const again = () => go('past/' + id, true), bin = btn('link bad', 'Delete this session', () => { if (!sure) { sure = true; bin.textContent = 'Tap again to delete it'; return; } change(q => { q.gone[id] = now(); q.sessions = q.sessions.filter(k => k.id !== id); }); go('progress', true); });
  return page('Past session', 'progress', [h('div', { class: 'head' }, heading(partsWords(s.parts)), h('p', { class: 'soft' }, `${new Date(s.at).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}, ${new Date(s.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`)), sum(facts(s)), h('div', { class: 'gap' }, bests(s)),
    s.items.map(i => { const x = byId[i.ex], sets = i.sets.filter(t => !t.x); return sets.length > 0 && h('section', { class: 'block' }, h('h2', {}, nameOf(i.ex)), h('div', { class: 'rows sets' }, sets.map((t, n) => row('Set ' + (n + 1), x ? setWords(x, t, unit()) : '', () => x && fixSheet(i, t, x, unit(), again))))); }), h('div', { class: 'block' }, bin)], { up: 'progress' });
}
