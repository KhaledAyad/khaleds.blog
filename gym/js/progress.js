// What to do next time, bests, weeks and totals. Pure functions. Weights are kept in kilograms.

const LB = 2.2046226218;
export const toUnit = (kg, unit) => kg == null ? null : round(unit === 'lb' ? kg * LB : kg, unit === 'lb' ? 1 : 2);
export const toKg = (w, unit) => w == null ? null : round(unit === 'lb' ? w / LB : w, 4);
export const round = (n, d = 2) => Math.round((n + Number.EPSILON) * 10 ** d) / 10 ** d;
export const show = n => n == null ? '' : String(round(n, 2));
export function stepIn(unit, step) {        // sensible jumps in pounds, not 5.51
  const s = Math.abs(step) || 2.5;
  return unit !== 'lb' ? s : s <= 0.6 ? 1 : s <= 1.25 ? 2.5 : s <= 3 ? 5 : s <= 5 ? 10 : Math.round(s * LB / 5) * 5;
}
const snap = (w, step, how = 'round') => round(Math[how](round(w / step, 4)) * step);

export const hasWeight = x => ['barbell', 'dumbbell', 'machine', 'cable', 'kettlebell', 'body-plus'].includes(x.load) && x.kind !== 'cardio';
export const helps = x => !!x.assist;       // on these machines more weight makes it easier
const ONE = new Set(['db-pullover', 'db-row', 'db-kickback', 'db-overhead-triceps', 'goblet-squat', 'db-glute-bridge', 'single-leg-rdl', 'russian-twist']);
export const twoHands = x => x.load === 'dumbbell' && !ONE.has(x.id); // one in each hand, so the weight is per hand

const live = s => s.sets.filter(t => !t.x);
export function perfsOf(sessions) {         // {exerciseId: [newest first]}
  const out = {};
  for (const s of [...sessions].sort((a, b) => b.at - a.at)) for (const i of s.items) {
    const sets = live(i);
    if (sets.length) (out[i.ex] = out[i.ex] || []).push({ at: s.at, session: s.id, sets, feel: i.feel, lo: i.lo, hi: i.hi, kind: i.kind });
  }
  return out;
}
const amount = t => t.s != null ? t.s : t.r;
const allTop = p => p.hi != null && p.sets.every(t => amount(t) >= p.hi);
const missed = p => p.lo != null && p.sets.some(t => amount(t) < p.lo);
const working = p => {                      // the weight most sets used, the heavier one if it's a tie
  const n = {}; p.sets.forEach(t => { const w = t.w || 0; n[w] = (n[w] || 0) + 1; });
  return +Object.keys(n).sort((a, b) => n[b] - n[a] || b - a)[0];
};
const oneMax = (w, r) => w * (1 + Math.min(r, 20) / 30);
const repsAt = (max, w) => w > 0 ? Math.floor(30 * (max / w - 1)) : 0;
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

// x exercise, perfs newest first, aim {lo, hi}, unit. Gives {w (in unit), r, first, way}
const AWAY = 14 * 864e5;
export function suggest(x, perfs, aim, unit = 'kg', now = 0) {
  const weighted = hasWeight(x), step = stepIn(unit, x.step), p = perfs && perfs[0], help = helps(x);
  if (!p) return { w: x.load === 'body-plus' ? 0 : null, r: x.kind === 'time' ? aim.lo : weighted && x.load !== 'body-plus' ? 10 : aim.lo, first: weighted && x.load !== 'body-plus', way: 'first' };
  const away = now && now - p.at >= AWAY;     // two weeks off: about a tenth lighter to start again
  const last = Math.min(...p.sets.map(amount));
  const next = p.feel === 'hard' ? clamp(last, aim.lo, aim.hi) : clamp(last + (p.kind === 'time' ? 5 : 1), aim.lo, aim.hi);
  if (!weighted) return { w: null, r: next, way: last < aim.hi && p.feel !== 'hard' ? 'up' : 'same' };
  const W = toUnit(working(p), unit);
  // a different goal means a different rep range, so work the weight out again from what was lifted
  if (x.kind !== 'time' && p.hi != null && Math.abs(p.hi - aim.hi) >= 3 && W > 0 && !help) {
    const max = Math.max(...p.sets.map(t => oneMax(toUnit(t.w || 0, unit), t.r)));
    return { w: Math.max(step, snap(max / (1 + (aim.hi + 2) / 30), step, 'floor')), r: aim.lo, way: 'goal' };
  }
  let go = 0, w;
  const bad = q => q && (q.feel === 'hard' || (missed(q) && q.feel !== 'easy'));
  if (bad(p)) { if (bad(perfs[1]) && Math.abs(working(perfs[1]) - working(p)) < 0.01) go = -1; }
  else if (p.feel === 'easy' && !missed(p)) go = help || 2 * step <= W * 0.1 + 1e-6 ? 2 : 1; // never a jump of over a tenth for the second step
  else if (allTop(p)) go = 1;
  if (away) go = -1;
  if (!go) return { w: W, r: next, way: 'same' };
  const up = help ? -1 : 1;
  w = go > 0 ? W + up * go * step : snap(W * (help ? 1.1 : 0.9), step, help ? 'ceil' : 'floor');
  if (go < 0 && w === W) w = W - up * step;
  w = Math.max(help || x.load === 'body-plus' ? 0 : step, round(w));
  if (x.kind === 'time' || x.load === 'body-plus' || help) return { w, r: aim.lo, way: away ? 'back' : go > 0 ? 'up' : 'down' };
  return { w, r: clamp(repsAt(oneMax(W, last), w), aim.lo, aim.hi), way: away ? 'back' : go > 0 ? 'up' : 'down' };
}

// Two lighter sets before the first big lift, at about 40% and 80%. w is in the unit shown.
export function warmups(x, w, unit) {
  if (!x.big || x.kind !== 'reps' || x.load === 'body-plus' || !hasWeight(x) || helps(x) || !w) return [];
  const step = stepIn(unit, x.step), bar = x.load === 'barbell' ? (unit === 'lb' ? 45 : 20) : 0;
  return [...new Set([0.4, 0.8].map(k => Math.max(bar, snap(w * k, step))))].filter(v => v > 0 && v < w);
}

// Moves with no weight and nowhere harder to go: the target itself grows.
export function growAim(x, perfs, aim, harder) {
  const p = perfs && perfs[0];
  if (!p || hasWeight(x) || harder || x.kind === 'cardio' || p.hi == null) return aim;
  const by = x.kind === 'time' ? 10 : 3, cap = x.kind === 'time' ? 90 : 30;
  let hi = Math.max(aim.hi, Math.min(p.hi, cap));
  if (allTop(p) && p.feel !== 'hard') hi = Math.min(cap, hi + by);
  else if (missed(p) || p.feel === 'hard') hi = Math.max(aim.hi, hi - by);
  return { ...aim, lo: aim.lo + (hi - aim.hi), hi };
}

// Ladders: top of the range twice without "Too hard" moves up a rung, "Too hard" twice moves down one.
export function rungNow(ladder, perfs, allowed) {
  let cur = null, at = 0;
  for (const x of ladder) { const p = perfs(x.id)[0]; if (p && p.at > at) { cur = x; at = p.at; } }
  if (!cur) return null;
  const [a, b] = perfs(cur.id), k = ladder.indexOf(cur);
  const step = (dir) => { for (let n = k + dir; ladder[n]; n += dir) if (allowed(ladder[n])) return ladder[n]; return null; };
  if (a && b) {
    const top = p => allTop(p) && p.feel !== 'hard';
    if (top(a) && top(b)) { const up = step(1); if (up) return { x: up, from: cur, dir: 1 }; }
    if (a.feel === 'hard' && b.feel === 'hard') { const down = step(-1); if (down) return { x: down, from: cur, dir: -1 }; }
  }
  return allowed(cur) ? { x: cur } : null;
}
export const hasHarder = (x, all, allowed) => !!x.ladder && all.some(y => y.ladder && y.ladder.id === x.ladder.id && y.ladder.rung > x.ladder.rung && allowed(y));

// ---- bests -----------------------------------------------------------------
export function better(x, a, b) {           // is set a better than set b?
  if (!b) return true;
  if (x.kind === 'cardio') return (a.km || 0) !== (b.km || 0) ? (a.km || 0) > (b.km || 0) : (a.s || 0) > (b.s || 0);
  const w = (a.w || 0) - (b.w || 0);
  if (hasWeight(x) && Math.abs(w) > 0.01) return helps(x) ? w < 0 : w > 0;
  return amount(a) > amount(b);
}
export function bestSet(x, perfs) {
  let best = null;
  for (const p of [...(perfs || [])].reverse()) for (const t of p.sets) if (better(x, t, best)) best = { ...t, on: p.at };
  return best;
}
export function newBests(session, before, byId) { // bests beaten today; a first time isn't a best
  const old = perfsOf(before), out = [];
  for (const id of [...new Set(session.items.map(i => i.ex))]) {
    const x = byId[id]; if (!x || x.style === 'warmup' || !old[id]) continue;
    const was = bestSet(x, old[id]), now = bestSet(x, perfsOf([session])[id]);
    if (now && better(x, now, was)) out.push({ x, set: now, was });
  }
  return out;
}

// ---- words for a set -------------------------------------------------------
export function setWords(x, t, unit) {
  if (x.kind === 'cardio') return clock(t.s || 0) + (t.km ? ` and ${show(t.km)} km` : '');
  const n = t.s != null ? t.s + ' seconds' : null, w = hasWeight(x) && (t.w || x.load !== 'body-plus') ? `${show(toUnit(t.w || 0, unit))} ${unit}` : '';
  if (!w) return n || `${t.r} ${t.r === 1 ? 'rep' : 'reps'}`;
  return `${w}${x.load === 'body-plus' ? ' added' : helps(x) ? ' of help' : ''} for ${n || t.r}`;
}
export function setsWords(x, sets, unit) {   // "35 kg for 11, 12 and 12" when only the count changes
  const words = sets.map(t => setWords(x, t, unit)); if (words.length < 2 || x.kind === 'cardio') return words.join(', ');
  const cut = words.map(w => w.match(/^(.*?)(\d+)( reps?| seconds?)?$/)); if (cut.some(c => !c || c[1] !== cut[0][1])) return words.join(', ');
  return cut[0][1] + cut.slice(0, -1).map(c => c[2]).join(', ') + ' and ' + cut.at(-1)[2] + (cut[0][3] ? cut[0][3].replace(/s?$/, 's') : '');
}
export const clock = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };

// ---- totals and weeks ------------------------------------------------------
export function totals(session, byId) {
  let sets = 0, kg = 0, km = 0;
  for (const i of session.items) for (const t of live(i)) {
    const x = byId[i.ex]; sets++; km += t.km || 0;
    if (x && hasWeight(x) && !helps(x) && t.r) kg += (t.w || 0) * t.r * (twoHands(x) ? 2 : 1) * (x.each ? 2 : 1);
  }
  return { sets, kg: round(kg, 1), km: round(km, 2), secs: Math.max(0, Math.round(((session.end || session.at) - session.at) / 1000)) };
}
export const dayStart = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const weekStart = t => { const d = new Date(dayStart(t)); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); };
export const dayKey = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
export function weeks(sessions, now) {
  const have = new Set(sessions.map(s => weekStart(s.at))), back = t => { const d = new Date(t); d.setDate(d.getDate() - 7); return d.getTime(); };
  let w = weekStart(now), row = 0;
  const this_ = sessions.filter(s => weekStart(s.at) === w);
  if (!have.has(w)) w = back(w);            // this week isn't over, so it can't break the row
  while (have.has(w)) { row++; w = back(w); }
  const days = Array(7).fill(false); this_.forEach(s => { days[(new Date(s.at).getDay() + 6) % 7] = true; });
  return { now: this_.length, row, days };
}

// ---- when was each part last trained ---------------------------------------
export function lastTrained(sessions, byId) {
  const out = {};
  for (const s of sessions) for (const i of s.items) { if (!live(i).length || !byId[i.ex] || !/weights|calis/.test(byId[i.ex].style)) continue; for (const p of byId[i.ex].parts) out[p] = Math.max(out[p] || 0, s.at); }
  return out;
}
export function longest(sessions, byId, now, many = 2) { // the parts left longest, at least five days ago
  const t = lastTrained(sessions, byId), old = dayStart(now) - 4 * 864e5;
  return Object.keys(t).filter(p => p !== 'full' && t[p] < old).sort((a, b) => t[a] - t[b]).slice(0, many).reduce((o, p) => ({ ...o, [p]: t[p] }), {});
}
export function dayWords(at, now, long = false) {
  const days = Math.round((dayStart(now) - dayStart(at)) / 864e5), d = new Date(at);
  if (days === 0) return long ? 'Today' : 'today'; if (days === 1) return long ? 'Yesterday' : 'yesterday';
  if (days < 7) return d.toLocaleDateString('en-GB', { weekday: 'long' });
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', ...(d.getFullYear() !== new Date(now).getFullYear() ? { year: 'numeric' } : {}) });
}

// ---- timers, from clock times ----------------------------------------------
// A hold: five seconds to get ready, the hold, and the other side if there is one.
export const READY = 5;
export function holdNow(from, secs, each, now) {
  let t = (now - from) / 1000;
  const part = [['ready', READY], ['hold', secs], ...(each ? [['switch', READY], ['hold2', secs]] : [])];
  for (const [name, n] of part) { if (t < n) return { name, left: Math.ceil(n - t), done: t }; t -= n; }
  return { name: 'done', left: 0, done: secs };
}
export const left = (until, now) => Math.max(0, Math.ceil((until - now) / 1000));

// ---- my data ---------------------------------------------------------------
export function toCsv(state, byId) {
  const q = v => { let s = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(s) && isNaN(s)) s = "'" + s; return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const rows = [['date', 'time', 'what', 'set', 'weight (kg)', 'reps', 'seconds', 'distance (km)', 'how it felt']];
  const feel = { easy: 'Too easy', right: 'About right', hard: 'Too hard' };
  const tm = t => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  for (const s of [...state.sessions].sort((a, b) => a.at - b.at)) for (const i of s.items) live(i).forEach((t, n) => rows.push([dayKey(s.at), tm(t.at || s.at), byId[i.ex]?.name || i.ex, n + 1, t.w == null ? '' : round(t.w), t.r, t.s, t.km, feel[i.feel] || '']));
  for (const d of Object.keys(state.body).sort()) if (state.body[d].kg) rows.push([d, '', 'Body weight', '', round(state.body[d].kg)]);
  for (const d of Object.keys(state.sizes).sort()) for (const k of Object.keys(state.sizes[d])) if (k !== 'm' && state.sizes[d][k]) rows.push([d, '', k[0].toUpperCase() + k.slice(1) + ' (cm): ' + state.sizes[d][k]]);
  return rows.map(r => r.map(q).join(',')).join('\r\n') + '\r\n';
}
