// Loads lessons, the list of lessons and the sources. Each file is fetched once.
const memo = new Map();
const json = p => { if (!memo.has(p)) memo.set(p, fetch(new URL('../' + p, import.meta.url)).then(r => { if (!r.ok) throw new Error(p); return r.json(); }).catch(e => { memo.delete(p); throw e; })); return memo.get(p); };
export const pad = n => String(n).padStart(2, '0');
export const index = () => json('lessons/index.json');
export const lesson = n => json(`lessons/${pad(n)}.json`);
export const refsFor = part => json(`refs/part${part}.json`);
export const allRefs = async () => (await Promise.all([1, 2, 3, 4, 5, 6, 7, 8].map(p => refsFor(p).catch(() => []))));
export async function findRefs(ids, part) { const out = new Map(); const look = list => list.forEach(r => { if (ids.includes(r.id)) out.set(r.id, r); }); look(await refsFor(part).catch(() => [])); if (out.size < new Set(ids).size) (await allRefs()).forEach(look); return ids.map(i => out.get(i)).filter(Boolean); }
export async function cards(ids) { const by = {}; ids.forEach(id => { (by[id.slice(0, 2)] ||= []).push(id); }); const out = new Map(); await Promise.all(Object.keys(by).map(async k => { try { const L = await lesson(+k); L.cards.forEach(c => out.set(c.id, { ...c, n: L.n, part: L.part, lesson: L.title })); } catch { /* offline and not seen yet */ } })); return ids.map(i => out.get(i)).filter(Boolean); }
