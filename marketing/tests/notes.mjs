// Notes on every lesson screen, checked in a real browser: the button on every screen of all 40 lessons, writing on a question, a lab and the warm-up,
// coming back after a reload, writing with no connection, the Your notes page (order, jump, edit, delete, copy all), and the fit at 360 wide.
// Run: node tests/notes.mjs [--shots folder] [--quick]   Needs the site served at http://127.0.0.1:8791/marketing/ (or SITE=...)
import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url'; import fs from 'node:fs';
const here = new URL('.', import.meta.url), tools = createRequire(process.env.PUPPETEER_FROM || new URL('../../../plans/marketing-properly-dec26/tools/package.json', here));
const puppeteer = (await import(pathToFileURL(tools.resolve('puppeteer')))).default;
const arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null; }, shots = arg('shots'), quick = process.argv.includes('--quick'), BASE = process.env.SITE || 'http://127.0.0.1:8791/marketing/';
if (shots) fs.mkdirSync(shots, { recursive: true });
const dir = new URL('../lessons/', here), lessons = fs.readdirSync(dir).filter(f => /^\d\d\.json$/.test(f)).sort().map(f => JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8')));
const L12 = lessons.find(l => l.n === 12), WARM = lessons.find(l => l.n === 1).cards.slice(0, 4).map(c => c.id);
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] }), nap = ms => new Promise(r => setTimeout(r, ms)), faults = [], notes = [];
const fault = t => { faults.push(t); console.log('FAULT ' + t); }, ok = (c, t) => { if (!c) fault(t); return !!c; }, say = t => console.log('  . ' + t);
async function newPage(ctx, width = 360, height = 780) { const page = await ctx.newPage(), errs = []; await page.setViewport({ width, height, deviceScaleFactor: 2 }); page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/favicon|404|ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(m.text())) errs.push(m.text()); }); page.errs = errs; return page; }
// Same page, new screen: change the address, wait for the player to draw a different slide.
async function screen(page, hash, type) { const old = await page.evaluateHandle(() => document.querySelector('.stage .slide')); await page.evaluate(h => { location.hash = h; }, hash); await page.waitForFunction((o, t) => { const s = document.querySelector('.stage .slide'); return s && s !== o && (!t || s.classList.contains('t-' + t)); }, { timeout: 10000 }, old, type); await nap(120); }
// A file the local test server dropped is fetched again (the app shows its own Try again page), so a busy server is never reported as a fault.
let tries = 0; const again = async (f, reset) => { for (let k = 0; ; k++) try { return await f(); } catch (e) { if (k === 2) throw e; tries++; await reset(); await nap(700 * (k + 1)); } };
const saved = page => page.evaluate(() => Object.entries(JSON.parse(localStorage.getItem('mp:v1') || '{}').notes || {}).map(([id, x]) => ({ id, ...x })));
const look = page => page.evaluate(() => { const b = document.querySelector('.top .noteb'); if (!b) return { missing: true }; const r = b.getBoundingClientRect(), p = document.querySelector('.player>.notes'), s = document.querySelector('.player>.stage').getBoundingClientRect(), pr = p.hidden ? null : p.getBoundingClientRect();
  return { label: b.getAttribute('aria-label'), dot: !b.querySelector('.dot').hidden, open: b.getAttribute('aria-expanded') === 'true' && !p.hidden, inView: r.top >= 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && r.width >= 44, wide: document.documentElement.scrollWidth > innerWidth, panelRight: pr ? pr.right : 0, overlaps: pr ? pr.bottom > s.top + 1 : false, value: [...p.querySelectorAll('textarea')].map(t => t.value), focus: document.activeElement?.className || document.activeElement?.tagName, labelText: p.querySelector('label')?.textContent }; });
const shot = (page, name) => shots && page.screenshot({ path: `${shots}/${name}.png` });

// 1. The button is on every screen of every lesson, each screen opens straight from its link, and nothing throws.
async function everyScreen() { const ctx = await browser.createBrowserContext(), jobs = lessons.flatMap(l => l.slides.map((s, i) => ({ n: l.n, i, type: s.type }))).filter((j, k) => !quick || k % 9 === 0); let done = 0, bad = 0;
  await Promise.all([0, 1, 2, 3].map(async w => { const page = await newPage(ctx); await page.goto(BASE + '#/', { waitUntil: 'load' }); await page.waitForSelector('.home');
    for (let k = w; k < jobs.length; k += 4) { const j = jobs[k]; try { await again(() => screen(page, `#/lesson/${j.n}/${j.i}`, j.type), () => page.evaluate(() => { location.hash = '#/about'; })); const v = await look(page); if (v.missing) { bad++; fault(`lesson ${j.n} screen ${j.i} (${j.type}): no note button`); } else if (!v.inView || v.wide || !/note/i.test(v.label || '')) { bad++; fault(`lesson ${j.n} screen ${j.i} (${j.type}): button ${v.inView ? '' : 'not fully on screen, '}${v.wide ? 'page wider than 360, ' : ''}label "${v.label}"`); } } catch (e) { bad++; fault(`lesson ${j.n} screen ${j.i} (${j.type}) did not open from its link: ${e.message.split('\n')[0]}`); } done++; }
    if (page.errs.length) fault(`errors while opening screens: ${[...new Set(page.errs)].slice(0, 3).join(' | ')}`); }));
  say(`${done} screens opened from their links, ${done - bad} with the note button in reach (${new Set(jobs.map(j => j.type)).size} kinds of screen${tries ? `; ${tries} had to be loaded twice` : ''})`); await ctx.close(); }

// 2. Write, come back, go offline, then the Your notes page.
async function flow() {
  const ctx = await browser.createBrowserContext(), page = await newPage(ctx), origin = new URL(BASE).origin; await ctx.overridePermissions(origin, ['clipboard-read', 'clipboard-write', 'clipboard-sanitized-write']);
  await page.evaluateOnNewDocument(ids => { if (!localStorage.getItem('mp:v1')) localStorage.setItem('mp:v1', JSON.stringify({ v: 1, cards: Object.fromEntries(ids.map(id => [id, { b: 0, due: 1, t: 1 }])) })); }, WARM);
  await page.goto(BASE + '#/', { waitUntil: 'load' }); await page.waitForSelector('.home');
  const q = 3, lab = L12.slides.findIndex(s => s.type === 'lab'), dec = L12.slides.findIndex(s => s.type === 'decision'), plain = L12.slides.findIndex(s => s.type === 'say');
  const T = { q: 'The second option reads oddly on a phone.', lab: 'Map labels crowd each other here.', warm: 'Good warm-up, keep it.', off: 'Written with no signal.' };

  // A question: open the box with the keyboard, type, and the mark appears.
  await screen(page, `#/lesson/12/${q}`, 'pick'); let v = await look(page); if (!ok(!v.missing, 'the lesson screen has a note button')) throw new Error('no note button, so nothing else can be checked'); ok(!v.dot && !v.open, 'a screen with no note shows no mark and no box');
  await page.focus('.top .noteb'); await page.keyboard.press('Enter'); await nap(150); v = await look(page); ok(v.open, 'Enter on the button opens the box'); ok(v.focus === 'TEXTAREA' || /textarea/i.test(v.focus), `the cursor goes straight into the box (it is on ${v.focus})`);
  ok(v.labelText === 'Note on lesson 12, question 2', `the box says which screen: "${v.labelText}"`); ok(!v.overlaps, 'the open box sits above the slide and covers none of it'); ok(!v.wide && v.panelRight <= 360, 'the open box fits at 360 wide');
  await page.keyboard.type(T.q); await nap(250); let all = await saved(page); ok(all.length === 1 && all[0].text === T.q && all[0].n === 12 && all[0].i === q && all[0].where === 'Question 2', `typing saved the note with no save button: ${JSON.stringify(all)}`);
  v = await look(page); ok(v.dot && /saved/.test(v.label), `the button now shows the mark and says so: "${v.label}"`); await shot(page, 'phone-1-question-note');
  await page.keyboard.press('Escape'); await nap(100); v = await look(page); ok(!v.open && /noteb/.test(v.focus), 'Escape closes the box and puts the cursor back on the button'); await shot(page, 'phone-1b-mark-when-closed');

  // The warm-up and a lab. Once open, the box follows from screen to screen.
  await page.click('.top .noteb'); await screen(page, '#/lesson/12/warm', 'recall'); v = await look(page); ok(v.open && v.value.join('') === '' && v.labelText === 'Note on lesson 12, warm-up', `the open box moves to the warm-up, empty: ${JSON.stringify(v)}`);
  await page.click('.player>.notes textarea'); await page.keyboard.type(T.warm); await nap(200);
  await screen(page, `#/lesson/12/${lab}`, 'lab'); await page.waitForSelector('.labstage .lab'); v = await look(page); ok(v.open && v.labelText === 'Note on lesson 12, lab', `the box is ready on the lab: "${v.labelText}"`);
  await page.click('.player>.notes textarea'); await page.keyboard.type(T.lab); await nap(200); ok(await page.$('.labstage .lab svg, .labstage .lab input'), 'the lab still works with the box open'); await shot(page, 'phone-2-lab-note');
  v = await look(page); ok(!v.overlaps && !v.wide, 'on the lab too, the box covers nothing and fits');

  // Reload: notes come back on their screens, and a screen without one stays clean.
  await page.reload({ waitUntil: 'load' }); await page.waitForSelector('.top .noteb'); await nap(200); v = await look(page); ok(v.dot && v.open && v.value[0] === T.lab, `after a reload the lab note is back: ${JSON.stringify(v.value)}`);
  await screen(page, `#/lesson/12/${q}`, 'pick'); v = await look(page); ok(v.dot && v.value[0] === T.q, `the question note is back on its own screen: ${JSON.stringify(v.value)}`);
  await screen(page, `#/lesson/12/${plain}`, 'say'); v = await look(page); ok(!v.dot && v.value.join('') === '', 'a screen with no note stays empty');

  // No connection: a note still saves, and the Your notes page still opens.
  await page.setOfflineMode(true); await screen(page, `#/lesson/12/${dec}`, 'decision'); await page.click('.player>.notes textarea'); await page.keyboard.type(T.off); await nap(250);
  all = await saved(page); ok(all.some(x => x.text === T.off && x.i === dec), 'with no connection the note is still kept on the device');
  await page.evaluate(() => { location.hash = '#/notes'; }); await page.waitForSelector('.nles', { timeout: 8000 }).catch(() => {}); const offList = await page.$$eval('.nitem', e => e.length); ok(offList === 4, `with no connection, Your notes lists all 4 (it shows ${offList})`); await page.setOfflineMode(false);

  // Your notes: course order, words for each screen, copy all, edit, jump, delete with undo.
  await page.reload({ waitUntil: 'load' }); await page.waitForSelector('.nles'); const rows = await page.$$eval('.nitem', e => e.map(li => ({ where: li.querySelector('b').textContent, text: li.querySelector('textarea').value, go: li.querySelector('a').getAttribute('href') })));
  ok(JSON.stringify(rows.map(r => r.where)) === JSON.stringify(['Warm-up', 'Question 2', 'Lab', 'Decision']), `listed in course order with their screens: ${rows.map(r => r.where).join(', ')}`);
  ok(rows[2]?.go === `#/lesson/12/${lab}` && rows[0]?.go === '#/lesson/12/warm', `each has a link to its screen: ${rows.map(r => r.go).join(' ')}`);
  ok(await page.$eval('.nles h2', e => e.textContent) === `Lesson 12. ${L12.title}`, 'grouped under the lesson number and title'); ok(await page.$eval('nav[aria-label=Main]', n => [...n.querySelectorAll('a')].some(a => a.textContent === 'Your notes' && a.getAttribute('href') === '#/notes')), 'Your notes is in the menu');
  v = await page.evaluate(() => ({ wide: document.documentElement.scrollWidth > innerWidth })); ok(!v.wide, 'Your notes fits at 360 wide'); await shot(page, 'phone-3-your-notes');
  await page.click('.row .btn.main'); await nap(300); const clip = await page.evaluate(() => navigator.clipboard.readText()), msg = await page.$eval('[role=status].formmsg', e => e.textContent);
  ok(clip.includes(`Lesson 12. ${L12.title}`) && Object.values(T).every(t => clip.includes(t)) && clip.indexOf(T.warm) < clip.indexOf(T.q) && clip.indexOf(T.q) < clip.indexOf(T.lab), `Copy all puts every note on the clipboard, in order:\n${clip}`); ok(/Copied 4 notes/.test(msg), `and says so: "${msg}"`);
  const labBox = (await page.$$('.nitem textarea'))[2]; await labBox.click(); await page.keyboard.press('End'); await page.keyboard.type(' Edited.'); await nap(200); all = await saved(page); ok(all.some(x => x.text === T.lab + ' Edited.'), 'editing on Your notes saves the change');
  await (await page.$$('.nitem a.btn'))[2].click(); await page.waitForSelector('.labstage .lab'); v = await look(page); ok(v.value[0] === T.lab + ' Edited.', 'Go to this screen opens the lab, with the edited note');
  await page.evaluate(() => { location.hash = '#/notes'; }); await page.waitForSelector('.nles'); await (await page.$$('.nitem .btn.quiet'))[3].click(); await nap(150);
  ok(await page.$$eval('.nitem', e => e[3].classList.contains('gone') && e[3].querySelector('.btn.quiet').textContent === 'Undo'), 'Delete greys the note and offers Undo'); await (await page.$$('.nitem .btn.quiet'))[3].click(); await nap(150); all = await saved(page); ok(all.some(x => x.text === T.off && !x.del), 'Undo puts it back');
  await (await page.$$('.nitem .btn.quiet'))[3].click(); await nap(150); await page.reload({ waitUntil: 'load' }); await page.waitForSelector('.nles'); ok(await page.$$eval('.nitem', e => e.length) === 3, 'after a delete and a reload, 3 notes are left');
  all = await saved(page); const dead = all.find(x => x.del); ok(dead && dead.text === undefined && dead.i === dec, 'the delete is remembered as a marker, with the words gone');

  // Desktop look.
  await page.setViewport({ width: 1280, height: 820, deviceScaleFactor: 1 }); await shot(page, 'desktop-2-your-notes'); await screen(page, `#/lesson/12/${q}`, 'pick'); v = await look(page); if (!v.open) await page.click('.top .noteb'); await nap(150); v = await look(page); ok(v.open && !v.overlaps && !v.wide, 'on a desktop the box sits above the slide too'); await shot(page, 'desktop-1-question-note');
  await page.setViewport({ width: 360, height: 780, deviceScaleFactor: 2 }); await page.evaluate(() => { location.hash = '#/'; }); await page.waitForSelector('.home'); ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the menu with Your notes fits at 360 wide'); await shot(page, 'phone-4-home-menu');
  await page.evaluate(() => { localStorage.setItem('mp:v1', JSON.stringify({ v: 1 })); location.hash = '#/notes'; }); await page.reload({ waitUntil: 'load' }); await page.waitForSelector('.page h1'); ok(/Pick a lesson/.test(await page.$eval('.page', e => e.textContent)), 'with no notes, the page says how to write one'); await shot(page, 'phone-5-no-notes');
  if (page.errs.length) fault(`errors on the page: ${[...new Set(page.errs)].join(' | ')}`); await ctx.close();
}

try { if (!process.argv.includes('--flow-only')) await everyScreen(); await flow(); } catch (e) { fault('the check stopped: ' + e.message.split('\n')[0]); }
await browser.close(); console.log(`\n${faults.length ? faults.length + ' faults' : 'All notes checks pass'}.`); process.exit(faults.length ? 1 : 0);
