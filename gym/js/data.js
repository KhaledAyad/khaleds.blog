import { useRules } from './plan.js';
export const all = [], byId = {};
export async function loadData() {
  const get = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); };
  const [x, rules] = await Promise.all([get('data/exercises.json'), get('data/rules.json')]);
  all.push(...x); x.forEach(e => { byId[e.id] = e; }); useRules(rules);
}
export const nameOf = id => byId[id]?.name || 'An exercise no longer in the list';
