// How a session is picked. Pure functions: same inputs and seed, same answer.
import { PART_IDS, partName, kitArticle, listWords, KIT_IDS } from './words.js';
import { rungNow } from './progress.js';

export const ALWAYS = ['mat', 'wall'];      // a floor and a wall are never asked for
export const SWAP_LIMIT = 7;                // after this many swaps it stops being suggested
export const CHANGE = 90;                   // seconds to move between exercises
const BIGGEST = ['legs', 'back', 'chest', 'glutes', 'shoulders', 'arms', 'core'];
const MAX_PER_PART = 4;
export const MOST = { 1: 8, 2: 12, 3: 16 };   // sets for one part in one day, by how hard. Past this, more adds little
const HOUSE = new Set(['doorway', 'table', 'chair', 'towel']), HANDY = ['doorway', 'table', 'chair', 'towel', 'bands', 'pullup-bar', 'dumbbells', 'rings', 'kettlebell'];

export function rng(seed) {                 // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---- what is allowed -------------------------------------------------------
export const isMove = x => x.style === 'weights' || x.style === 'calisthenics';
export function can(x, o) {
  return x.level <= o.hard && x.needs.every(k => ALWAYS.includes(k) || o.kit.includes(k)) && !x.easy_on.some(a => o.easy.includes(a));
}
const styleFits = (x, style) => style === 'mix' || x.style === style;
const gone = (x, swaps) => (swaps[x.id] || 0) >= SWAP_LIMIT;

// The movement family, used to balance a full body day.
export function family(x) {
  const m = x.move;
  if (/^(squat|lunge)/.test(m)) return 'squat';
  if (/^hinge/.test(m)) return 'hinge';
  if (/^(core|carry)/.test(m) && x.parts.includes('core')) return 'core';
  if (/^push/.test(m) && x.big) return 'push';
  if (/^pull-(row|down)/.test(m) && x.big) return 'pull';
  return 'other';
}
const NATURAL = { legs: 'squat', glutes: 'hinge', back: 'pull', chest: 'push', shoulders: 'push' };
const FULL = [
  ['squat', 'legs', ['legs', 'glutes'], 'a squat or lunge'], ['push', 'chest', ['chest', 'shoulders'], 'a push'],
  ['hinge', 'glutes', ['glutes', 'legs', 'back'], 'a hinge'], ['pull', 'back', ['back', 'arms'], 'a pull'], ['core', 'core', ['core'], 'core'],
];

// ---- sets, reps and rest ---------------------------------------------------
// The table is data/rules.json, and its sources are in the plan's research folder.
let RULES = null;
export const useRules = r => { RULES = r; };
export function scheme(x, goal, hard) {
  const t = RULES[goal][['easy', 'medium', 'hard'][hard - 1]][x.kind === 'time' ? 'hold' : x.big ? 'big' : 'small'], s = { sets: t.sets, lo: t.lo, hi: t.hi, rest: t.rest, kind: x.kind };
  if (x.range) [s.lo, s.hi] = x.range;       // some moves have their own safe range, whatever the goal
  return s;
}
export const leftIn = (x, goal, hard) => x.kind !== 'reps' ? 0 : RULES[goal][['easy', 'medium', 'hard'][hard - 1]][x.big ? 'big' : 'small'].left;

export function workOf(i, x) {              // seconds for one set
  const sides = x.each ? 2 : 1;
  return (i.kind === 'time' ? (i.lo + i.hi) / 2 + 5 : ((i.lo + i.hi) / 2) * 4) * sides;
}
export const costOf = (i, x) => i.kind === 'cardio' ? i.mins * 60 : i.sets * (workOf(i, x) + i.rest) + CHANGE;
export const seconds = (items, byId) => items.reduce((n, i) => n + (byId[i.ex] ? costOf(i, byId[i.ex]) : 0), 0);
export const minutesOf = (items, byId) => seconds(items, byId) / 60;
export const cardioMins = minutes => (minutes <= 30 ? 5 : 10);

let count = 0;
export function makeItem(x, part, o, cut = 0) {
  const id = 'i' + (Date.now() % 1e9).toString(36) + (count++).toString(36);
  if (x.kind === 'cardio') return { id, ex: x.id, part: 'cardio', kind: 'cardio', mins: cardioMins(o.minutes), sets: 1, rest: 0, offered: [x.id] };
  if (x.style === 'warmup') return { id, ex: x.id, part, kind: x.kind, sets: 1, lo: 30, hi: 30, rest: 0, offered: [x.id] };
  const s = scheme(x, o.goal, o.hard);
  if (cut > 0) s.sets = Math.max(1, s.sets - cut);
  if (cut > 1) s.rest = Math.min(s.rest, o.goal === 'stronger' && x.big ? 90 : 60);
  return { id, ex: x.id, part, ...s, offered: [x.id] };
}

// ---- choosing one ----------------------------------------------------------
function pickOne(list, rand, weight) {
  const w = list.map(weight), sum = w.reduce((a, b) => a + b, 0);
  let r = rand() * sum;
  for (let i = 0; i < list.length; i++) { r -= w[i]; if (r <= 0) return list[i]; }
  return list[list.length - 1];
}
const UPPER = ['chest', 'back', 'shoulders', 'arms'], LOADS = ['barbell', 'dumbbell', 'machine', 'cable', 'kettlebell'];
export const swapWeight = n => 1 / (1 + (n || 0) / 3);

function chooser(all, o, ctx, rand) {
  const { done, swaps, rungs } = ctx, used = [];
  const open = all.filter(x => isMove(x) && can(x, o) && !gone(x, swaps));
  const left = () => open.filter(x => !used.some(u => u.id === x.id)), entry = entryRungs(open, o.hard);
  // bands, and pressing your own hands together, stand in for proper kit: they're rarely picked when the proper kit is there
  const standIn = x => !x.ladder && UPPER.includes(x.parts[0]) && (x.needs.includes('bands') || (x.level === 1 && x.style === 'calisthenics' && x.needs.every(k => ALWAYS.includes(k))));
  const loaded = new Set(open.filter(y => LOADS.includes(y.load) && styleFits(y, o.style)).map(y => y.parts[0]));
  const weight = x => {
    let w = swapWeight(swaps[x.id]);
    const below = o.hard - x.level;
    // a wall push-up is no use to someone on Hard; an easy machine still is
    w *= x.style === 'weights' ? [1, 0.85, 0.6][below] : x.big ? [1.5, 0.2, 0.02][below] : [1.2, 0.7, 0.3][below];
    if (loaded.has(x.parts[0]) && standIn(x)) w *= 0.15;
    else if (loaded.has(x.parts[0]) && x.level === 1 && x.style === 'calisthenics' && x.needs.includes('wall')) w *= 0.2;   // wall drills are for when there's no kit
    if (used.some(u => u.move === x.move)) w *= 0.06;
    if (used.some(u => u.move === x.move && u.load === x.load)) w *= 0.2;
    if (x.ladder) {
      if (used.some(u => u.ladder && u.ladder.id === x.ladder.id)) w *= 0.1;
      const at = rungs[x.ladder.id] || entry[x.ladder.id];
      if (at && at !== x.id) w *= 0.02;
      else if (!at) w /= open.filter(y => y.ladder && y.ladder.id === x.ladder.id).length;
    }
    return w;
  };
  const take = (list, part) => {
    if (!list.length) return null;
    const fits = list.filter(x => styleFits(x, o.style)), pool = fits.length ? fits : list;
    const before = pool.filter(x => done[x.id] || (x.ladder && rungs[x.ladder.id] === x.id)), fresh = pool.filter(x => !before.includes(x));
    const from = before.length && fresh.length ? (rand() < 0.67 ? before : fresh) : pool;
    const x = pickOne(from, rand, y => weight(y) * (y.parts[0] === part ? 1 : 0.5) * (y.big && family(y) === NATURAL[part] && !used.some(u => u.move === y.move) ? 3 : 1));
    used.push(x);
    return x;
  };
  return {
    used,
    forPart(part, big, extra) {               // an extra is never a third go at the same movement
      const c = left().filter(x => x.parts.includes(part) && !(extra && used.filter(u => u.move === x.move).length > 1)), b = c.filter(x => x.big === big);
      const real = l => loaded.has(part) ? l.filter(x => !standIn(x) && styleFits(x, o.style)) : [];   // proper kit of either size comes before a stand-in
      return take([real(b), real(c), b, c].find(l => l.length) || c, part);
    },
    forFamily(fam, part, near) {
      const c = left(), f = c.filter(x => family(x) === fam);
      if (f.length) return { x: take(f.some(x => x.big) && fam !== 'core' ? f.filter(x => x.big) : f, part), exact: true };
      for (const p of near) { const n = c.filter(x => x.parts.includes(p)); if (n.length) return { x: take(n.some(x => x.big) ? n.filter(x => x.big) : n, p), exact: false, part: p }; }
      return { x: null, exact: false };
    },
  };
}

// Where a newcomer joins a ladder: the first Medium rung on Medium, the last one on Hard. Nobody meets a muscle-up on day one.
function entryRungs(open, hard) {
  const out = {}; if (hard === 1) return out;
  for (const x of open) if (x.ladder && x.level === 2) { const now = out[x.ladder.id]; if (!now || (hard === 2 ? x.ladder.rung < now.ladder.rung : x.ladder.rung > now.ladder.rung)) out[x.ladder.id] = x; }
  for (const k in out) out[k] = out[k].id;
  return out;
}

// The list of things to fill, most important first.
function slotsFor(parts) {
  const order = BIGGEST.filter(p => parts.includes(p)), out = [];
  for (let round = 0; round < MAX_PER_PART; round++) for (const p of order) out.push({ part: p, big: round < 2 && p !== 'core' && p !== 'arms' });
  return out;
}

// ---- putting them in order -------------------------------------------------
const same = (a, b) => a && b && a.move === b.move && a.load === b.load;
export function order(items, byId) {
  const X = i => byId[i.ex], rank = i => (family(X(i)) === 'core' ? 2 : X(i).big ? 0 : 1);
  const rows = [0, 1, 2].flatMap(r => spread(items.filter(i => rank(i) === r)));
  for (let n = 0; n < rows.length; n++) {
    if (!same(X(rows[n]), n ? X(rows[n - 1]) : null)) continue;
    let to = rows.findIndex((r, k) => k > n && !same(X(r), X(rows[n - 1])));
    if (to > 0) { rows.splice(n, 0, rows.splice(to, 1)[0]); continue; }
    for (to = n - 1; to >= 0; to--) {      // nothing later helps, so slot it in earlier
      if (!same(X(rows[n]), X(rows[to])) && !same(X(rows[n]), to ? X(rows[to - 1]) : null)) { rows.splice(to, 0, rows.splice(n, 1)[0]); break; }
    }
  }
  return rows;
}
function spread(list) {                     // take turns between parts
  const by = {}; list.forEach(i => (by[i.part] = by[i.part] || []).push(i));
  const out = []; while (out.length < list.length) for (const k in by) if (by[k].length) out.push(by[k].shift());
  return out;
}

const setsOf = (items, part) => items.reduce((n, i) => n + (i.part === part ? i.sets : 0), 0);

// ---- the whole session -----------------------------------------------------
// o: {style, goal, hard, minutes, kit[], easy[], parts[], cardio}   ctx: {done:{id:n}, swaps:{id:n}, perfs:id=>[...]}
export function build(all, o, ctx = {}, seed = 1) {
  const byId = Object.fromEntries(all.map(x => [x.id, x]));
  const c = { done: {}, swaps: {}, perfs: () => [], ...ctx };
  c.rungs = ladderRungs(all, o, c);
  const notes = [], full = o.parts.includes('full'), parts = full ? [...PART_IDS] : PART_IDS.filter(p => o.parts.includes(p));
  const cardio = o.cardio === 'none' ? null : pickCardio(all, o, c, rng(seed ^ 0x9e37));
  if (o.cardio !== 'none' && !cardio) notes.push({ text: 'Nothing for cardio with what you\'ve ticked. ' + tickText(all, { ...o }, 'cardio', 'cardio'), kit: true });
  const budget = o.minutes * 60 - (cardio ? cardio.mins * 60 : 0);

  const open = all.filter(x => isMove(x) && can(x, o) && !gone(x, c.swaps));
  const missing = parts.filter(p => !open.some(x => x.parts.includes(p)));
  const real = parts.filter(p => !missing.includes(p));
  if (!full) for (const p of missing) notes.push({ text: `Nothing for ${partName(p).toLowerCase()} with what you've ticked. ${tickText(all, o, p)}`, kit: true });

  let best = null;
  for (let cut = 0; cut <= 4 && !best; cut++) {
    const got = fill(cut);
    if (got.items.length && (got.enough || cut === 4)) best = got;
  }
  function fill(cut) {
    const choose = chooser(all, o, c, rng(seed)), items = [], said = [];
    let spent = 0;
    const put = (x, part, limit) => {
      const i = makeItem(x, part, o, cut), cost = costOf(i, x);
      if (spent + cost > limit) return false;
      items.push(i); spent += cost; return true;
    };
    const must = full ? FULL.map(f => ({ fam: f })) : real.map(part => ({ part, big: part !== 'core' && part !== 'arms' }));
    if (!full) must.sort((a, b) => BIGGEST.indexOf(a.part) - BIGGEST.indexOf(b.part));
    let enough = true;
    for (const m of must) {
      let x, part = m.part;
      if (m.fam) {
        const [fam, home, near, words] = m.fam, r = choose.forFamily(fam, home, near);
        x = r.x; part = r.exact || !x ? home : r.part;
        if (!r.exact) said.push({ fam, x, words });
      } else x = choose.forPart(part, m.big);
      if (x && !put(x, part, budget + 240)) { enough = false; said.push({ time: true, part, x }); }
    }
    if (enough) {
      const had = {};
      items.forEach(i => { had[i.part] = (had[i.part] || 0) + 1; });
      if (!cut) for (const s of slotsFor(real)) {
        if (had[s.part] > 0) { had[s.part]--; continue; }
        if (spent > budget - 150) break;
        const x = choose.forPart(s.part, s.big, true);
        if (x && setsOf(items, s.part) + makeItem(x, s.part, o).sets <= MOST[o.hard]) put(x, s.part, budget + 120);
      }
      // time left over: one more set each at most, big moves first
      for (const big of [true, false]) for (let more = true; more;) {
        more = false;
        for (const i of items) {
          const x = byId[i.ex], one = workOf(i, x) + i.rest;
          if (x.big === big && i.sets < Math.min(4, scheme(x, o.goal, o.hard).sets + 1) && setsOf(items, i.part) < MOST[o.hard] && spent + one <= budget + 30) { i.sets++; spent += one; more = true; }
        }
      }
    }
    return { items, spent, enough, said };
  }
  if (!best) return { items: cardio ? [cardio] : [], minutes: cardio ? cardio.mins : 0, notes, parts, seed };

  const short = best.said.filter(s => s.time).map(s => s.part), other = p => best.items.some(i => byId[i.ex].parts.includes(p) || byId[i.ex].also.includes(p));
  const by = short.filter(other).map(p => partName(p).toLowerCase()), none = short.filter(p => !other(p)).map(p => partName(p).toLowerCase());
  if (by.length) notes.push({ text: `${o.minutes} minutes is short for all that, so ${listWords(by)} ${by.length > 1 ? 'get their' : 'gets its'} work from the other exercises.` });
  if (none.length) notes.push({ text: `There wasn't room for ${listWords(none, 'or')} in ${o.minutes} minutes.` });
  notes.push(...famNotes(best.said.filter(s => !s.time), all, o));
  const items = order(best.items, byId);
  for (const i of items) { const r = c.rungs[byId[i.ex].ladder?.id + ':why']; if (r && r.to === i.ex) i.why = r.text; }
  if (!missing.length && !full && best.enough && budget - best.spent > 450) { // the heading will say about ten minutes less than was asked for
    const words = list => listWords(list.map(p => partName(p).toLowerCase())), short = real.filter(p => setsOf(items, p) < MOST[o.hard]);
    notes.push(short.length ? { text: `That's about all there is for ${words(short)} with what you've ticked. ${tickText(all, o, short[0])}`.trim(), kit: true }
      : { text: `${MOST[o.hard]} sets${real.length > 1 ? ' each' : ''} is plenty for ${words(real)} today. Add another body part${cardio ? '' : ' or some cardio'} to use the rest of your ${o.minutes} minutes.`, more: true });
  }
  const list = !cardio ? items : o.cardio === 'first' ? [cardio, ...items] : [...items, cardio];
  return { items: list, minutes: minutesOf(list, byId), notes: notes.filter(n => n && n.text), parts, seed };
}

function famNotes(said, all, o) { // at most two lines, however much is missing
  const WHY = { squat: ['knees', 'back'], hinge: ['back'], push: ['shoulders', 'wrists'], pull: ['shoulders', 'back'], core: ['back', 'wrists'] }, AREA = { back: 'lower back', knees: 'knees', shoulders: 'shoulders', wrists: 'wrists' };
  const bare = s => s.words.replace(/^a /, ''), byEasy = s => o.easy.length && all.some(y => isMove(y) && family(y) === s.fam && can(y, { ...o, easy: [] }));
  const place = list => { const got = [...new Set(list.filter(s => s.x).map(s => s.x.name))]; return got.length ? ` ${listWords(got)} ${got.length > 1 ? 'take their' : 'takes ' + (list.length > 1 ? 'their' : 'its')} place.` : ''; };
  const easy = said.filter(byEasy), kit = said.filter(s => !byEasy(s)), no = list => list.map((s, n) => (n ? 'no ' : 'No ') + bare(s)).join(list.length > 2 ? ', ' : ' and '), out = [];
  if (easy.length) { const kept = o.easy.filter(a => easy.some(s => WHY[s.fam].includes(a))); out.push({ text: `${no(easy)} today, to go easy on your ${listWords((kept.length ? kept : o.easy).map(a => AREA[a]))}.${place(easy)}` }); }
  if (kit.length) out.push({ text: `${no(kit)} with what you've ticked.${place(kit)} ${tickText(all, o, null, kit[0].fam)}`.trim(), kit: true });
  return out;
}

// "Tick a doorway or a table and I can add some."
export function helpers(all, o, part, fam) {
  const fits = x => fam === 'cardio' ? x.kind === 'cardio' : isMove(x) && (fam ? family(x) === fam : x.parts.includes(part));
  const little = !o.kit.some(k => !HOUSE.has(k)), handy = k => HANDY.includes(k) ? HANDY.indexOf(k) : 99;
  return KIT_IDS.filter(k => !o.kit.includes(k)).map(k => ({ k, n: all.filter(x => fits(x) && !can(x, o) && can(x, { ...o, kit: [...o.kit, k] })).length }))
    .filter(r => r.n).sort((a, b) => (little ? handy(a.k) - handy(b.k) : 0) || b.n - a.n).slice(0, 2).map(r => r.k);
}
function tickText(all, o, part, fam) {
  const h = helpers(all, o, part, fam);
  return h.length ? `Tick ${listWords(h.map(kitArticle), 'or')} and I can add some.` : '';
}

export function ladderRungs(all, o, c) {
  const by = {}, out = {};
  all.forEach(x => { if (x.ladder) (by[x.ladder.id] = by[x.ladder.id] || []).push(x); });
  for (const id in by) {
    const r = rungNow(by[id].sort((a, b) => a.ladder.rung - b.ladder.rung), c.perfs, x => can(x, o) && !gone(x, c.swaps));
    if (!r) continue;
    out[id] = r.x.id;
    if (r.from) out[id + ':why'] = { to: r.x.id, text: (r.dir > 0 ? 'A step up from ' : 'A step down from ') + r.from.name.toLowerCase() };
  }
  return out;
}

export function pickCardio(all, o, c, rand) {
  const pool = all.filter(x => x.kind === 'cardio' && can(x, o) && !gone(x, c.swaps));
  if (!pool.length) return null;
  const machine = pool.filter(x => x.needs.some(k => !ALWAYS.includes(k))), from = machine.length ? machine : pool;
  const before = from.filter(x => c.done[x.id]);
  return makeItem(pickOne(before.length && rand() < 0.67 ? before : from, rand, x => swapWeight(c.swaps[x.id])), 'cardio', o);
}

// ---- swapping and adding ---------------------------------------------------
// Another that trains the same thing. Never one already offered for this row, never one already in the list.
export function swapFor(all, item, items, o, ctx, rand = Math.random) {
  const byId = Object.fromEntries(all.map(x => [x.id, x])), now = byId[item.ex], swaps = ctx.swaps || {};
  const taken = new Set([...items.map(i => i.ex), ...item.offered]);
  const open = all.filter(x => can(x, o) && !gone(x, swaps) && !taken.has(x.id));
  let pool;
  if (item.kind === 'cardio') pool = open.filter(x => x.kind === 'cardio');
  else if (now && now.style === 'warmup') pool = open.filter(x => x.style === 'warmup');
  else {
    pool = open.filter(x => isMove(x) && x.parts.includes(item.part));
    const fits = pool.filter(x => styleFits(x, o.style)); if (fits.length) pool = fits;
    if (now && o.parts.includes('full') && family(now) !== 'other') { const f = pool.filter(x => family(x) === family(now)); if (f.length) pool = f; }
  }
  if (!pool.length) return null;
  const close = x => (now && x.move === now.move ? 4 : 1) * (now && x.big === now.big ? 2 : 1) * ((ctx.done || {})[x.id] ? 1.5 : 1) * swapWeight(swaps[x.id]) * [1, 0.7, 0.3][Math.max(0, o.hard - x.level)];
  return pickOne(pool, rand, close);
}
export function swapped(item, x, o) {       // the row after the swap keeps its place, its sets and its memory
  const n = makeItem(x, item.part, o);
  return { ...n, id: item.id, sets: x.kind === 'cardio' ? 1 : item.sets, mins: item.mins || n.mins, rest: item.kind === n.kind ? item.rest : n.rest, offered: [...item.offered, x.id] };
}
export const nothingLeft = (item, o) => item.kind === 'cardio' ? 'That\'s every cardio choice with what you\'ve ticked.' : `That's every ${o.hard < 3 ? 'one at this level' : 'choice'} for ${partName(item.part).toLowerCase()} with what you've ticked.`;

export function choices(all, part, items, o, swaps = {}) { // for "Add one"
  const taken = new Set(items.map(i => i.ex));
  return all.filter(x => can(x, o) && !taken.has(x.id) && !gone(x, swaps) && (part === 'cardio' ? x.kind === 'cardio' : part === 'warmup' ? x.style === 'warmup' : isMove(x) && x.parts[0] === part))
    .sort((a, b) => (b.big - a.big) || a.name.localeCompare(b.name));
}

export function describe(i, x) {
  if (i.kind === 'cardio') return i.mins + ' minutes';
  const range = i.lo === i.hi ? String(i.lo) : i.lo + ' to ' + i.hi, side = x && x.each ? ' each side' : '';
  return `${i.sets === 1 ? '1 set' : i.sets + ' sets'} of ${range}${i.kind === 'time' ? ' seconds' : ''}${side}`;
}
