// Everything the learner does, kept in this browser. Safe to merge between devices.
const KEY = 'mp:v1';
const blank = () => ({ v: 1, done: {}, at: {}, cards: {}, plan: {}, picks: {}, answers: {}, days: [], company: '', seen: {}, sure: {}, notes: {} });
let state = load(); const subs = new Set();
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return { ...blank(), ...s }; } catch { /* unreadable or blocked: start clean */ } return blank(); }
let queued = false;
export function save() { if (queued) return; queued = true; queueMicrotask(() => { queued = false; try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: keep going in memory */ } subs.forEach(f => f(state)); }); }
export const get = () => state;
export const onChange = f => { subs.add(f); return () => subs.delete(f); };
export function replace(s) { state = { ...blank(), ...s }; save(); }
export function wipe() { state = blank(); save(); }
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function touchDay() { const t = today(); if (!state.days.includes(t)) { state.days.push(t); save(); } }
// Days in a row. One missed day is forgiven, so a busy Tuesday never costs anyone their run.
export function streak(days = state.days, now = new Date()) {
  const set = new Set(days); let n = 0, miss = 0; const d = new Date(now); d.setHours(12, 0, 0, 0);
  if (!set.has(today(d))) d.setDate(d.getDate() - 1);
  for (let i = 0; i < 4000; i++) { if (set.has(today(d))) { n++; miss = 0; } else if (++miss > 1) break; d.setDate(d.getDate() - 1); }
  return n;
}
export function finishLesson(n, right, asked) { const p = state.done[n]; const best = Math.max(p?.best ?? 0, asked ? Math.round(right / asked * 100) : 100); state.done[n] = { at: p?.at ?? Date.now(), last: Date.now(), best }; delete state.at[n]; save(); }
export function setPlace(n, i, score) { state.at[n] = { i, t: Date.now(), ...score }; save(); }
export function setPlan(id, v) { const p = state.plan[id]; if (p && JSON.stringify(p.v) === JSON.stringify(v)) return; state.plan[id] = { v, t: Date.now() }; save(); }
export const planValue = id => state.plan[id]?.v;
export function setAnswer(id, v) { state.answers[id] = { v, t: Date.now() }; save(); }
export function setPick(id, rec) { state.picks[id] = { ...rec, t: Date.now() }; save(); }

export function setSure(id, lv, ok) { state.sure[id] = { lv, ok, t: Date.now() }; save(); }
// When you say you're certain, how often are you right?
export function calibration() { const out = {}; for (const s of Object.values(state.sure)) { const o = (out[s.lv] ||= { n: 0, ok: 0 }); o.n++; o.ok += s.ok ? 1 : 0; } return out; }

// Spaced recall. Boxes: tomorrow, 3 days, a week, 16 days, 5 weeks, 11 weeks, half a year.
export const GAPS = [1, 3, 7, 16, 35, 80, 180]; const DAY = 864e5;
export function addCards(ids, now = Date.now()) { for (const id of ids) if (!state.cards[id]) state.cards[id] = { b: 0, due: now + DAY * .6, t: now }; save(); }
export function rateCard(id, ok, now = Date.now()) { const c = state.cards[id] || { b: 0 }; const b = ok ? Math.min(GAPS.length - 1, c.b + 1) : 0; state.cards[id] = { b, due: now + DAY * (ok ? GAPS[b] : .6) - DAY * .2, t: now, n: (c.n || 0) + 1 }; save(); }
export function dueCards(now = Date.now()) { return Object.entries(state.cards).filter(([, c]) => c.due <= now).sort((a, b) => a[1].due - b[1].due).map(([id]) => id); }
// Enough to keep old ideas alive when someone does several lessons in a day: the least practised from earlier lessons.
export function warmUp(n, max = 5, now = Date.now()) { const due = dueCards(now).filter(id => +id.slice(0, 2) !== n); if (due.length >= 3) return due.slice(0, max);
  const rest = Object.entries(state.cards).filter(([id]) => +id.slice(0, 2) < n && !due.includes(id)).sort((a, b) => a[1].b - b[1].b || a[1].t - b[1].t).map(([id]) => id); return [...due, ...rest].slice(0, Math.min(max, 3)); }

// Notes on lesson screens. Each note has its own id, so two devices writing on the same screen keep both.
// A deleted note stays as a small marker with a newer time, so a device that still has it can't bring it back.
export const newNoteId = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
export function writeNote(id, at, text, now = Date.now()) { const was = state.notes[id], v = String(text ?? ''); if (!v.trim()) return removeNote(id, now); if (was && !was.del && was.text === v) return;
  state.notes[id] = { n: +at.n, i: +at.i, where: String(at.where || ''), title: String(at.title || ''), text: v, made: was?.made ?? now, t: Math.max(now, (was?.t || 0) + 1) }; save(); }
export function removeNote(id, now = Date.now()) { const was = state.notes[id]; if (!was || was.del) return; state.notes[id] = { n: was.n, i: was.i, made: was.made, t: Math.max(now, (was.t || 0) + 1), del: true }; save(); }
const isNote = x => x && typeof x === 'object' && !x.del && typeof x.text === 'string' && x.text.trim() && Number.isFinite(x.n) && Number.isFinite(x.i);
// In course order: lesson, then screen (the warm-up sits just after the cover), then oldest first.
export const notes = () => Object.entries(state.notes).filter(([, x]) => isNote(x)).map(([id, x]) => ({ ...x, id })).sort((a, b) => a.n - b.n || (a.i < 0 ? .5 : a.i) - (b.i < 0 ? .5 : b.i) || a.made - b.made || (a.id < b.id ? -1 : 1));
export const notesOn = (n, i) => notes().filter(x => x.n === n && x.i === i);

// Two devices into one, never losing work: latest edit wins for each small thing.
const newer = (a, b) => !a ? b : !b ? a : (b.t || 0) > (a.t || 0) ? b : a;
// For notes the same, with ties settled the same way on both devices: a delete first, then by content.
const later = (a, b) => { a = a && typeof a === 'object' ? a : undefined; b = b && typeof b === 'object' ? b : undefined; if (!a || !b) return a || b; const ta = +a.t || 0, tb = +b.t || 0; if (ta !== tb) return tb > ta ? b : a; if (!!a.del !== !!b.del) return a.del ? a : b; return JSON.stringify(b) > JSON.stringify(a) ? b : a; };
const each = (a = {}, b = {}, f) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const v = f(a[k], b[k]); if (v !== undefined) o[k] = v; } return o; };
export function merge(a, b) { a = { ...blank(), ...a }; b = { ...blank(), ...b }; const done = each(a.done, b.done, (x, y) => !x ? y : !y ? x : { at: Math.min(x.at, y.at), last: Math.max(x.last, y.last), best: Math.max(x.best, y.best) });
  return { v: 1, done, at: each(a.at, b.at, newer), cards: each(a.cards, b.cards, newer), plan: each(a.plan, b.plan, newer), picks: each(a.picks, b.picks, newer), answers: each(a.answers, b.answers, newer), days: [...new Set([...a.days, ...b.days])].sort(), company: b.company || a.company, seen: { ...a.seen, ...b.seen }, sure: each(a.sure, b.sure, newer), notes: each(a.notes || {}, b.notes || {}, later) }; }
