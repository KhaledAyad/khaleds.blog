// Can every lab, as the lessons use it, be won? Opens each lab slide in the real player on a 360 wide phone.
// Run: node tests/labs/lessons.mjs [--only 3,18] [--shots folder]   Needs the site served at http://127.0.0.1:8791/marketing/
import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url';
import fs from 'node:fs'; import path from 'node:path';
import { rules } from './rules.mjs'; import { CLAIMS } from './claims.mjs';
const here = new URL('.', import.meta.url), tools = createRequire(process.env.PUPPETEER_FROM || new URL('../../../../plans/marketing-properly-dec26/tools/package.json', here));
const puppeteer = (await import(pathToFileURL(tools.resolve('puppeteer')))).default;
const arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null; }, only = arg('only')?.split(',').map(Number), shots = arg('shots'), BASE = process.env.SITE || 'http://127.0.0.1:8791/marketing/';
if (shots) fs.mkdirSync(shots, { recursive: true });
const dir = new URL('../../lessons/', here), files = fs.readdirSync(dir).filter(f => /^\d+\.json$/.test(f)).sort(), jobs = [], broken = [];
for (const f of files) { const n = +f.slice(0, 2); if (only && !only.includes(n)) continue; let L; try { L = JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8')); } catch (e) { broken.push(`Lesson ${n}: the file does not read as JSON (${e.message})`); continue; } L.slides.forEach((s, i) => { if (s.type === 'lab') jobs.push({ n, i, s, part: L.part }); }); }
const index = JSON.parse(fs.readFileSync(new URL('index.json', dir), 'utf8')), listed = new Set(index.map(l => l.n));

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] }), nap = ms => new Promise(r => setTimeout(r, ms)), SETTLE = 800; // long enough for a goal that waits for the hand to stop
// Opens the lesson at its lab slide, the way someone coming back to it would.
async function open(job) { for (let k = 0; ; k++) try { return await visit(job); } catch (e) { if (k === 3) throw e; await nap(600 * (k + 1)); } } // a page the server dropped is tried again, so it is never reported as a fault
async function visit(job, width = 360) {
  const ctx = await browser.createBrowserContext(), page = await ctx.newPage(), errs = []; await page.setViewport({ width, height: 780, deviceScaleFactor: 2 }); page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errs.push(m.text()); });
  if (!listed.has(job.n)) { await page.setRequestInterception(true); page.on('request', r => (/lessons\/index\.json/.test(r.url()) ? r.respond({ contentType: 'application/json', body: JSON.stringify([...index, { ...index[0], n: job.n, part: job.part }].sort((a, b) => a.n - b.n)) }) : r.continue())); }
  await page.evaluateOnNewDocument((n, i) => { if (!localStorage.getItem('mp:v1')) localStorage.setItem('mp:v1', JSON.stringify({ v: 1, at: { [n]: { i, t: 1, right: 0, asked: 0, scored: [] } } })); }, job.n, job.i);
  try { await page.goto(`${BASE}?test#/lesson/${job.n}`, { waitUntil: 'load' }); await page.waitForSelector('.slide.t-cover', { timeout: 10000 }); await page.click('.dock .go'); await page.waitForSelector('.labstage .lab', { timeout: 8000 }); await page.waitForFunction(() => window.__solveLab && window.__lab?.reports > 0); await nap(260); } catch (e) { await ctx.close(); throw e; }
  return { page, errs, close: () => ctx.close() };
}
const state = page => page.evaluate(() => ({ on: document.querySelector('.labgoal').classList.contains('on'), m: window.__lab.metrics, say: document.querySelector('.lab-say').textContent }));
const met = (page, g) => page.evaluate(g => { const v = window.__lab.metrics[g.metric]; return Number.isFinite(v) && (g.op === '>=' ? v >= g.value : g.op === '<=' ? v <= g.value : v >= g.value && v <= g.value2); }, g);
const inView = (page, q, i = 0) => page.evaluateHandle((q, i) => { const e = document.querySelectorAll('.lab ' + q)[i]; e?.scrollIntoView({ block: 'center' }); return e; }, q, i);

// Real fingers: mouse and keyboard events from the browser itself, not calls into the page.
async function act(page, s) {
  if (s.kind === 'slide') { const el = await inView(page, s.q, s.i); await el.focus(); const { now, step } = await el.evaluate(e => ({ now: +e.value, step: +e.step || 1 })), d = Math.round((s.to - now) / step); for (let k = 0; k < Math.abs(d); k++) await page.keyboard.press(d > 0 ? 'ArrowRight' : 'ArrowLeft'); return; }
  if (s.kind === 'press') { for (let k = 0; k < (s.until || s.times); k++) { await (await inView(page, s.q, s.i)).click(); await nap(s.until ? 120 : 10); if (s.until && await met(page, s.goal)) break; } return; }
  if (s.kind === 'pick') { const el = await inView(page, s.q, s.i); await (await el.evaluateHandle(e => e.closest('label'))).click(); return; }
  if (s.kind === 'type') { const el = await inView(page, s.q, s.i); await el.click({ clickCount: 3 }); await page.keyboard.type(s.text); return; }
  if (s.kind === 'tap') { await inView(page, '.lab-map'); const p = await page.evaluate(s => window.__labSpot(s), s); await page.mouse.click(p.x, p.y); return; }
  if (s.kind === 'swipe') { await inView(page, '.lab-drag'); const b = await page.evaluate(() => { const r = document.querySelector('.lab .lab-drag').getBoundingClientRect(); return { x: r.left, y: r.bottom - 40, w: r.width }; }), X = k => b.x + (k + 0.5) / s.weeks * b.w; await page.mouse.move(X(s.from), b.y); await page.mouse.down(); for (let k = s.from; k <= s.to; k++) await page.mouse.move(X(k), b.y); await page.mouse.up(); return; }
  if (s.kind === 'weeks') { await (await inView(page, '.lab-drag')).evaluate(e => e.focus()); for (let k = 0; k < s.spend.length; k++) { if (k) await page.keyboard.press('ArrowRight'); for (let i = 0; i < s.spend[k]; i++) await page.keyboard.press('ArrowUp'); } }
}
// One thing a person might do without thinking, for every control on the screen.
const touches = page => page.evaluate(() => {
  const lab = document.querySelector('.lab'), out = [], id = lab.dataset.lab, vis = e => e.offsetParent && !e.disabled && e.getAttribute('aria-disabled') !== 'true';
  lab.querySelectorAll('input[type=range]').forEach((e, i) => { const t = e.closest('.range')?.querySelector('label')?.textContent || e.getAttribute('aria-label') || 'slider'; for (const [k, w] of [['End', 'all the way right'], ['Home', 'all the way left'], ['ArrowRight', 'one notch right'], ['ArrowLeft', 'one notch left']]) out.push({ what: `"${t}" ${w}`, kind: 'keyOn', i, key: k }); });
  lab.querySelectorAll('button').forEach((e, i) => vis(e) && out.push({ what: `one press of "${(e.getAttribute('aria-label') || e.textContent).trim()}"`, kind: 'press', q: 'button', i, times: 1 }));
  lab.querySelectorAll('input[type=radio]').forEach((e, i) => !e.checked && out.push({ what: `choosing "${e.closest('label').textContent.trim()}"`, kind: 'pick', q: 'input[type=radio]', i }));
  if (id === 'map') for (const [x, y] of [[50, 50], [25, 25], [75, 25], [25, 75], [75, 75], [50, 80], [50, 20], [20, 50], [80, 50]]) out.push({ what: `a tap at ${x} across, ${y} up`, kind: 'tap', x, y });
  if (id === 'memory') { const w = window.__lab.params.weeks; out.push({ what: 'one swipe across every week', kind: 'swipe', from: 0, to: w - 1, weeks: w }, { what: 'one tap on week 1', kind: 'swipe', from: 0, to: 0, weeks: w }); }
  return out;
});
async function sweep(page, i, dir) { const el = await inView(page, 'input[type=range]', i), b = await el.evaluate(e => { const r = e.getBoundingClientRect(), f = (e.value - e.min) / (e.max - e.min); return { x: r.left + 14 + f * (r.width - 28), y: r.top + r.height / 2, l: r.left + 2, r: r.right - 2 }; }), to = dir > 0 ? b.r : b.l; await page.mouse.move(b.x, b.y); await page.mouse.down(); for (let k = 1; k <= 24; k++) { await page.mouse.move(b.x + (to - b.x) * k / 24, b.y); await nap(12); } await page.mouse.up(); await nap(SETTLE); }

// Anything that sticks out, is cut off, or is drawn over something else at this width.
const fits = page => page.evaluate(() => {
  const out = [], W = innerWidth, lab = document.querySelector('.labstage'), name = e => (e.textContent || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 40), st = document.querySelector('.stage');
  if (document.documentElement.scrollWidth > W || st.scrollWidth > st.clientWidth + 1) out.push(`the page scrolls sideways (${Math.max(document.documentElement.scrollWidth, st.scrollWidth)} wide)`);
  document.querySelectorAll('.slide *').forEach(e => { if (e.closest('.sr,defs') || !e.getClientRects().length) return; const r = e.getBoundingClientRect(); if (r.width && (r.right > W + 1 || r.left < -1)) out.push(`sticks out: ${name(e)}`); if (!e.closest('svg') && e.children.length === 0 && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX !== 'visible' && e.tagName !== 'INPUT') out.push(`cut off: ${name(e)}`); });
  lab.querySelectorAll('svg.lab-svg').forEach(g => { const b = g.getBoundingClientRect(), t = [...g.querySelectorAll('text')].filter(e => e.textContent.trim()).map(e => ({ e, r: e.getBoundingClientRect() })); t.forEach(({ e, r }) => { if (r.left < b.left - 2 || r.right > b.right + 2 || r.top < b.top - 4 || r.bottom > b.bottom + 4) out.push(`leaves the drawing: ${name(e)}`); }); t.forEach((a, i) => t.slice(i + 1).forEach(c => { const x = Math.min(a.r.right, c.r.right) - Math.max(a.r.left, c.r.left), y = Math.min(a.r.bottom, c.r.bottom) - Math.max(a.r.top, c.r.top); if (x > 3 && y > 5) out.push(`words overlap: "${name(a.e)}" and "${name(c.e)}"`); })); });
  return [...new Set(out)];
});
const close = (a, b) => Math.abs(a - b) <= Math.max(0.02, Math.abs(b) * 0.002), show = m => Object.entries(m || {}).map(([k, v]) => `${k} ${Math.round(v * 100) / 100}`).join(', ');
const snap = (page, job, t) => (shots ? page.screenshot({ path: path.join(shots, `${String(job.n).padStart(2, '0')}-${job.s.lab}-${t}.png`) }) : null);

let faults = 0, notes = [...broken];
async function check(job) {
  const { n, s } = job, bad = [], note = [], tag = `Lesson ${n}, slide ${job.i + 1}, ${s.lab}`; rules(s).forEach(x => bad.push(x));
  try {
    let o = await open(job); const first = await state(o.page), plan = await o.page.evaluate(() => window.__labPlan().then(p => JSON.parse(JSON.stringify(p)), e => ({ steps: null, why: e.message }))), list = await touches(o.page);
    const at0 = await met(o.page, s.goal); if (at0 || first.on) bad.push(`already won before anyone touches it (${show(first.m)})`);
    (await fits(o.page)).forEach(x => bad.push('at 360: ' + x)); await (await inView(o.page, '.lab-say')).evaluate(e => document.querySelector('.labgoal').scrollIntoView()); await snap(o.page, job, '1-start');
    if (!plan.steps) bad.push(`cannot be won with any setting${plan.why ? ' (' + plan.why + ')' : ''}`); else {
      for (const x of plan.steps) await act(o.page, { ...x, goal: s.goal }); await nap(SETTLE); const end = await state(o.page); if (!end.on) bad.push(`the winning settings were entered by hand and the goal did not tick (${show(end.m)})`);
      for (const k in plan.expect || {}) if (Number.isFinite(plan.expect[k]) && Number.isFinite(end.m[k]) && !(plan.loose ? Math.abs(plan.expect[k] - end.m[k]) <= plan.loose : close(end.m[k], plan.expect[k]))) bad.push(`${k} should be ${plan.expect[k]}, the lab shows ${end.m[k]}`);
      (await fits(o.page)).forEach(x => bad.push('at 360, once won: ' + x)); await o.page.evaluate(() => document.querySelector('.labgoal').scrollIntoView()); await nap(200); await snap(o.page, job, '2-won'); note.push(`won in ${plan.actions} ${plan.actions === 1 ? 'action' : 'actions'}: ${plan.steps.map(x => (x.kind === 'slide' ? `slider ${x.i + 1} to ${x.to}` : x.kind === 'press' ? `press ${x.until ? 'until it lands' : 'x' + x.times} (${x.q} ${x.i + 1})` : x.kind === 'swipe' ? `swipe weeks ${x.from + 1} to ${x.to + 1}` : x.kind === 'tap' ? `tap ${x.x},${x.y}` : x.kind === 'pick' ? `choose option ${x.i + 1}` : x.kind === 'weeks' ? `week by week ${x.spend.join(' ')}` : `type ${x.text}`)).join(', ')}. Shows ${show(end.m)}`);
      if (plan.share !== undefined) note.push(`${(plan.share * 100).toFixed(1)}% of settings win`); plan.routes?.forEach(r => note.push(`alone, ${r.name}: ${r.wins.length ? `${r.wins.map(w => w.join(' to ')).join(' or ')} wins (${(r.share * 100).toFixed(0)}% of it)` : 'never wins'}`)); if (plan.table) note.push(plan.table.join(', ')); if (plan.lazy) { note.push(`locking in every guess unmoved gives ${show(plan.lazy)}`); if (plan.lazy.wins) bad.push('pressing Lock in each time without moving a slider wins'); }
      await o.page.click('.dock .go'); await nap(500); (await fits(o.page)).forEach(x => bad.push('at 360, with the insight: ' + x)); await snap(o.page, job, '3-insight');
    } o.errs.forEach(e => bad.push('page error: ' + e)); await o.close();
    for (const t of list) { o = await open(job); if (t.kind === 'keyOn') { const el = await inView(o.page, 'input[type=range]', t.i); await el.focus(); await o.page.keyboard.press(t.key); } else await act(o.page, t); await nap(s.lab === 'abtest' ? 2300 + SETTLE : SETTLE); const r = await state(o.page); if (r.on) bad.push(`won by one careless touch: ${t.what} (${show(r.m)})`); await o.close(); }
    const ranges = s.lab === 'fermi' ? 0 : list.filter(t => t.key === 'End').length; for (let i = 0; i < ranges; i++) for (const d of [1, -1]) { o = await open(job); await sweep(o.page, i, d); const r = await state(o.page); if (r.on) note.push(`dragging slider ${i + 1} straight to the ${d > 0 ? 'right' : 'left'} end ticks the goal on the way`); await o.close(); }
    o = await open(job); const won = await o.page.evaluate(() => window.__solveLab()); await nap(SETTLE); if (!won.ok || !(await state(o.page)).on) bad.push(`__solveLab() did not win (${JSON.stringify(won)})`); await o.close();
  } catch (e) { bad.push('the check itself stopped: ' + e.message.split('\n')[0]); }
  // Numbers in the words. Every figure must sit inside a sentence somebody has checked against the model (claims.mjs).
  const words = [s.title, s.intro, s.goal?.text, s.insight, s.note].filter(Boolean).join('\n'), mine = CLAIMS.filter(c => c.n === n && c.lab === s.lab); let rest = words;
  for (const c of mine) { if (!words.includes(c.says)) { note.push(`words changed, check again: "${c.says}"`); continue; } rest = rest.split(c.says).join(' '); let r; try { r = c.is(s.params, s); } catch (e) { r = e.message; } if (r !== true) bad.push(`says "${c.says}" but ${r === false ? 'the model disagrees' : r}`); }
  const loose = rest.match(/[£]?\d[\d,.]*%?/g)?.map(x => x.replace(/[.,]$/, '')); if (loose?.length) note.push(`numbers nobody has checked yet: ${loose.join(' ')}`);
  faults += bad.length; job.said = [`\n${bad.length ? 'FAULT' : 'ok   '} ${tag}`, ...bad.map(x => '   x ' + x), ...note.map(x => '   . ' + x)].join('\n');
}
const queue = [...jobs]; await Promise.all([1, 2, 3, 4].map(async () => { for (let j; (j = queue.shift());) await check(j); })); jobs.forEach(j => console.log(j.said));
notes.forEach(x => console.log(x)); console.log(`\n${files.length} lessons on disk, ${jobs.length} labs checked, ${faults + broken.length} faults.`); await browser.close(); process.exitCode = faults || broken.length ? 1 : 0;
