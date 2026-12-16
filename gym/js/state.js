// The shape of what's kept, mending it when it's damaged, and joining two devices. Pure functions.
import { KIT_IDS, PART_IDS, STYLES, GOALS, LENGTHS, CARDIO, EASY, PRESETS } from './words.js';

export const KEY = 'gym:v1', VERSION = 1;
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export const fresh = () => ({
  v: VERSION,
  set: { ready: false, style: 'mix', goal: 'muscle', hard: 2, minutes: 45, kit: [...PRESETS[0][3]], easy: [], cardio: 'none', unit: 'kg', beep: true, video: null, m: 0 },
  draft: null,        // a list that's been built and not started
  live: null,         // the session going on now
  sessions: [],       // finished ones
  body: {},           // {'2026-12-16': {kg, m}}
  sizes: {},          // {'2026-12-16': {waist, chest, arm, thigh, hips, m}}
  swaps: [],          // a log, so two phones can be joined: {id, ex, n: 1 | -1 | 0, at}
  gone: {},           // sessions deleted: {id: when}
  wiped: 0,           // everything from before this moment was deleted
});

const num = n => typeof n === 'number' && isFinite(n), obj = o => !!o && typeof o === 'object' && !Array.isArray(o);
const arr = a => Array.isArray(a) ? a : [], among = (v, list, d) => list.includes(v) ? v : d, ids = rows => rows.map(r => r[0]);
const DAY = /^\d{4}-\d\d-\d\d$/;

function cleanSet(t) {
  if (!obj(t) || typeof t.id !== 'string') return null;
  const o = { id: t.id, at: num(t.at) ? t.at : 0 };
  for (const k of ['w', 'r', 's', 'km', 'm']) if (num(t[k]) && t[k] >= 0) o[k] = t[k];
  if (t.x) o.x = 1;
  return o;
}
function cleanItem(i) {
  if (!obj(i) || typeof i.id !== 'string' || typeof i.ex !== 'string') return null;
  const o = { id: i.id, ex: i.ex, part: typeof i.part === 'string' ? i.part : 'core', kind: among(i.kind, ['reps', 'time', 'cardio'], 'reps'), sets: arr(i.sets).map(cleanSet).filter(Boolean) };
  o.plan = num(i.plan) ? Math.max(0, Math.min(20, Math.round(i.plan))) : 3;
  for (const k of ['lo', 'hi', 'rest', 'mins', 'm']) if (num(i[k])) o[k] = i[k];
  if (['easy', 'right', 'hard'].includes(i.feel)) o.feel = i.feel;
  if (i.out) o.out = 1; if (typeof i.why === 'string') o.why = i.why;
  o.offered = arr(i.offered).filter(e => typeof e === 'string');
  return o;
}
function cleanSession(s) {
  if (!obj(s) || typeof s.id !== 'string' || !num(s.at)) return null;
  const o = { id: s.id, at: s.at, m: num(s.m) ? s.m : s.at, items: arr(s.items).map(cleanItem).filter(Boolean), parts: arr(s.parts).filter(p => typeof p === 'string') };
  if (num(s.end)) o.end = s.end;
  if (obj(s.o)) o.o = s.o;
  return o;
}
function cleanLive(s) {
  const o = cleanSession(s); if (!o || !o.items.length) return null;
  o.cur = o.items.some(i => i.id === s.cur) ? s.cur : o.items[0].id;
  o.ask = !!s.ask;
  for (const [k, f] of [['rest', ['from', 'until']], ['hold', ['from', 'secs']], ['run', ['from']]]) if (obj(s[k]) && f.every(n => num(s[k][n]))) o[k] = { ...s[k] };
  if (obj(s.now)) o.now = { w: num(s.now.w) ? s.now.w : null, r: num(s.now.r) ? s.now.r : null, km: num(s.now.km) ? s.now.km : null, first: !!s.now.first, for: String(s.now.for || '') };
  return o;
}
export function clean(raw) {                // anything in, a working state out
  const f = fresh(); if (!obj(raw)) return f;
  const s = obj(raw.set) ? raw.set : {};
  f.set = {
    ready: !!s.ready, style: among(s.style, ids(STYLES), 'mix'), goal: among(s.goal, ids(GOALS), 'muscle'), hard: among(s.hard, [1, 2, 3], 2),
    minutes: among(s.minutes, ids(LENGTHS), 45), kit: Array.isArray(s.kit) ? s.kit.filter(k => KIT_IDS.includes(k)) : f.set.kit,
    easy: arr(s.easy).filter(k => ids(EASY).includes(k)), cardio: among(s.cardio, ids(CARDIO), 'none'), unit: s.unit === 'lb' ? 'lb' : 'kg', beep: s.beep !== false, video: typeof s.video === 'boolean' ? s.video : null, m: num(s.m) ? s.m : 0,
  };
  if (obj(raw.draft) && Array.isArray(raw.draft.items)) { const d = { ...raw.draft, items: raw.draft.items.filter(i => obj(i) && typeof i.ex === 'string' && typeof i.id === 'string').map(i => ({ ...i, offered: arr(i.offered) })), parts: arr(raw.draft.parts).filter(p => PART_IDS.includes(p) || p === 'full'), notes: arr(raw.draft.notes).filter(obj) }; if (d.items.length) f.draft = d; }
  f.live = cleanLive(raw.live);
  f.sessions = unique(arr(raw.sessions).map(cleanSession).filter(Boolean));
  for (const k of ['body', 'sizes']) if (obj(raw[k])) for (const d in raw[k]) if (DAY.test(d) && obj(raw[k][d])) { const r = { m: num(raw[k][d].m) ? raw[k][d].m : 0 }; for (const n in raw[k][d]) if (num(raw[k][d][n])) r[n] = raw[k][d][n]; f[k][d] = r; }
  f.swaps = arr(raw.swaps).filter(e => obj(e) && typeof e.id === 'string' && typeof e.ex === 'string' && [1, 0, -1].includes(e.n) && num(e.at)).map(({ id, ex, n, at }) => ({ id, ex, n, at }));
  f.wiped = num(raw.wiped) ? raw.wiped : 0;
  if (obj(raw.gone)) for (const id in raw.gone) if (num(raw.gone[id])) f.gone[id] = raw.gone[id];
  return f;
}
const unique = list => { const by = new Map(); list.forEach(s => by.set(s.id, by.has(s.id) ? joinSession(by.get(s.id), s) : s)); return [...by.values()].sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1)); };

// how many times each exercise has been swapped away
export function swapCounts(log) {
  const n = {};
  for (const e of [...log].sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1))) n[e.ex] = e.n === 0 ? 0 : Math.max(0, (n[e.ex] || 0) + e.n);
  for (const k in n) if (!n[k]) delete n[k];
  return n;
}

// ---- joining two copies. Nothing logged on either is ever lost. --------------
const newer = (a, b) => (b.m || 0) > (a.m || 0) || ((b.m || 0) === (a.m || 0) && JSON.stringify(b) > JSON.stringify(a)) ? b : a;
function joinById(a, b, join, sort) {
  const by = new Map(a.map(x => [x.id, x]));
  for (const y of b) by.set(y.id, by.has(y.id) ? join(by.get(y.id), y) : y);
  const out = [...by.values()]; return sort ? out.sort(sort) : out;
}
const joinSets = (a, b) => joinById(a, b, newer, (p, q) => p.at - q.at || (p.id < q.id ? -1 : 1));
function joinItem(a, b) {
  const n = newer(a, b), sets = joinSets(a.sets, b.sets);
  return { ...n, sets, offered: [...new Set([...a.offered, ...b.offered])].sort(), ...(sets.some(t => !t.x) && n.out ? { out: undefined } : {}) };
}
function joinSession(a, b) {
  const n = newer(a, b), o = n === a ? b : a;
  const out = { ...n, at: Math.min(a.at, b.at), items: joinById(n.items, o.items, joinItem) };
  const end = Math.max(a.end || 0, b.end || 0); if (end) out.end = end;
  return out;
}
export const asDone = s => {                // what a session in progress looks like once it's put away
  const items = s.items.filter(i => i.sets.some(t => !t.x));
  const last = Math.max(s.at, ...items.flatMap(i => i.sets.map(t => t.at || 0)));
  return { id: s.id, at: s.at, m: s.m || s.at, end: s.end || last, parts: s.parts, ...(s.o ? { o: s.o } : {}), items };
};
function since(s, t) {                      // what's left after "Delete my data" on either device
  if (!t) return s;
  const days = o => Object.fromEntries(Object.entries(o).filter(([, v]) => (v.m || 0) > t));
  return { ...s, set: (s.set.m || 0) > t ? s.set : fresh().set, draft: s.draft && (s.draft.at || 0) > t ? s.draft : null, live: s.live && s.live.at > t ? s.live : null,
    sessions: s.sessions.filter(x => x.at > t), body: days(s.body), sizes: days(s.sizes), swaps: s.swaps.filter(e => e.at > t) };
}
export function merge(a, b) {
  a = clean(a); b = clean(b);
  const out = fresh();
  out.wiped = Math.max(a.wiped, b.wiped); a = since(a, out.wiped); b = since(b, out.wiped);
  out.gone = { ...a.gone }; for (const id in b.gone) out.gone[id] = Math.max(out.gone[id] || 0, b.gone[id]);
  out.set = newer(a.set, b.set); if (a.set.ready || b.set.ready) { const r = a.set.ready && !b.set.ready ? a.set : b.set.ready && !a.set.ready ? b.set : out.set; out.set = r; }
  out.draft = a.draft && b.draft ? ((b.draft.at || 0) > (a.draft.at || 0) ? b.draft : a.draft) : a.draft || b.draft;
  let done = joinById(a.sessions, b.sessions, joinSession, (p, q) => p.at - q.at || (p.id < q.id ? -1 : 1));
  // a session in progress: finished on one means finished; two different ones keep the later, and the other is put away
  let lives = [a.live, b.live].filter(Boolean);
  if (lives.length === 2 && lives[0].id === lives[1].id) { const n = newer(lives[0], lives[1]); lives = [{ ...n, ...joinSession(lives[0], lives[1]), cur: n.cur }]; }
  lives.sort((p, q) => (q.m - p.m) || (p.id < q.id ? -1 : 1));
  for (const [n, l] of lives.entries()) {
    if (out.gone[l.id]) continue;
    const ended = done.find(s => s.id === l.id);
    if (ended) done = done.map(s => s === ended ? joinSession(ended, { ...asDone(l), m: Math.min(l.m, ended.m - 1) }) : s);
    else if (n === 0 || !out.live) out.live = l;
    else if (asDone(l).items.length) done.push(asDone(l));
  }
  out.sessions = done.filter(s => !out.gone[s.id]).sort((p, q) => p.at - q.at || (p.id < q.id ? -1 : 1));
  for (const k of ['body', 'sizes']) { out[k] = { ...a[k] }; for (const d in b[k]) out[k][d] = out[k][d] ? newer(out[k][d], b[k][d]) : b[k][d]; }
  out.swaps = joinById(a.swaps, b.swaps, x => x, (p, q) => p.at - q.at || (p.id < q.id ? -1 : 1));
  return out;
}
