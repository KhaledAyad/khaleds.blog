// Pocket Orchard: the made-up company. Its state is always worked out again from the choices, so nothing can drift.
import { clamp } from './dom.js';
export const START = { cash: 40000, customers: 600, awareness: 2, trust: 50, team: 60 };
export const METERS = [['cash', 'Cash'], ['customers', 'Customers'], ['awareness', 'Awareness'], ['trust', 'Trust'], ['team', 'Team']];
const L = k => parseInt(k);
export function apply(s, fx = {}) { const o = { ...s }; for (const k in fx) if (k in o) o[k] += fx[k];
  o.customers = Math.max(0, Math.round(o.customers)); for (const k of ['awareness', 'trust', 'team']) o[k] = clamp(Math.round(o[k] * 10) / 10, 0, 100); o.cash = Math.round(o.cash); return o; }
// One lesson is one month. Being known and trusted brings people in; a bigger company costs more to run.
export function month(s, n) { const part = Math.ceil(n / 5), draw = s.awareness * (.4 + s.trust / 125) * (.7 + s.team / 200); const fresh = Math.round(14 + draw * 4.2), leave = Math.round(s.customers * .012 * (1.6 - s.trust / 100)); const bills = Math.round(900 * Math.pow(1.38, part - 1)), sales = Math.round(fresh * 21 + s.customers * .55);
  return { fresh, leave, bills, sales, state: apply(s, { customers: fresh - leave, cash: sales - bills }) }; }
// Plays every month that has a decision, in order. Skipped lessons cost nothing. Returns the state as lesson n opens.
export function opening(picks, n = 41) { let s = { ...START }, last = null; const saved = [], waiting = []; let due = [], came = [];
  const keys = Object.keys(picks).filter(k => L(k) < n).sort((a, b) => L(a) - L(b) || a.localeCompare(b, 'en', { numeric: true })); const months = [...new Set(keys.map(L))];
  const arrive = m => { const now = due.filter(d => d.n <= m); due = due.filter(d => d.n > m); for (const d of now) s = apply(s, d.fx); return now; };
  for (const m of months) { arrive(m); for (const k of keys.filter(k => L(k) === m)) { const p = picks[k]; s = apply(s, p.fx); if (p.later) due.push({ n: m + p.later.after, text: p.later.text, fx: p.later.effects || {}, from: m }); } last = { n: m, ...month(s, m) }; s = last.state; if (s.cash < 0) { saved.push(m); last.saved = true; s = apply(s, { cash: 4000 - s.cash, team: -6, trust: -3 }); } }
  if (n <= 40) came = arrive(n); waiting.push(...due); return { state: s, arrivals: came, last, saved, waiting }; }
export const fmt = (k, v) => k === 'cash' ? (v < 0 ? '-£' : '£') + Math.abs(Math.round(v)).toLocaleString('en-GB') : Math.round(v).toLocaleString('en-GB');
export const delta = (k, v) => (v > 0 ? '+' : v < 0 ? '-' : '') + (k === 'cash' ? '£' : '') + Math.abs(v).toLocaleString('en-GB');
