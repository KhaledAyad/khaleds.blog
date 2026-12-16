// The figure in a real browser. Run it from a folder that has puppeteer:
//   node /path/to/gym/tests/figure/browser.mjs [folder for pictures]
import { createRequire } from 'node:module'; import path from 'node:path'; import assert from 'node:assert/strict'; import { serve } from '../server.mjs';
const puppeteer = createRequire(path.join(process.cwd(), 'x.js'))('puppeteer'), srv = await serve(), base = `http://127.0.0.1:${srv.address().port}/gym/`, shots = process.argv[2];
const browser = await puppeteer.launch({ headless: true }), wait = ms => new Promise(r => setTimeout(r, ms)); let ok = 0, bad = 0;
const step = async (name, f) => { try { const note = await f(); ok++; console.log('  ok  ' + name + (note ? ': ' + note : '')); } catch (e) { bad++; console.log('FAIL  ' + name + '\n      ' + String(e.message).split('\n').slice(0, 6).join('\n      ')); } };
// The app's own page, so its security rules apply, with one figure put in by hand.
async function open({ calm = false, dark = false, w = 390, h = 844, url = base } = {}) {
  const p = await browser.newPage(), errs = []; p.errs = errs; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.setViewport({ width: w, height: h, deviceScaleFactor: 2 }); await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: calm ? 'reduce' : 'no-preference' }, { name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' }]);
  await p.evaluateOnNewDocument(() => { window.frames0 = 0; const r = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => r(t => { window.frames0++; f(t); }); });
  await p.goto(url, { waitUntil: 'networkidle0' }); return p;
}
const put = (p, id, o = {}) => p.evaluate(async (id, o) => {
  const f = await import(location.origin + '/gym/js/figure.js'), P = await (await fetch('/gym/data/poses.json')).json(); document.body.replaceChildren(); window.box = document.body.appendChild(document.createElement('div')); window.box.className = 'pic'; window.box.style.width = '390px'; window.box.style.height = '292px';
  window.fig = f.mountFigure(window.box, P[id], { parts: ['chest'], also: ['arms'], ...o }); window.look = () => [...document.querySelectorAll('.tsf path')].map(e => e.getAttribute('d')).join(); }, id, o);
const look = p => p.evaluate(() => window.look()), moves = async (p, ms = 900) => { const a = await look(p); await wait(ms); return a !== await look(p); }, frames = async (p, ms = 500) => { const a = await p.evaluate(() => window.frames0); await wait(ms); return await p.evaluate(() => window.frames0) - a; };

await step('it plays, pauses, goes to a moment, plays again and clears up', async () => {
  const p = await open(); await put(p, 'push-up'); assert.ok(await moves(p), 'plays'); await p.evaluate(() => window.fig.pause()); assert.ok(!await moves(p), 'pauses'); assert.equal(await frames(p), 0, 'no work while paused');
  const [a, b, c] = await p.evaluate(() => { const at = t => { window.fig.frame(t); return window.look(); }; return [at(0), at(1), at(0)]; }); assert.ok(a === c && a !== b, 'frame(t)'); await wait(200); assert.equal(await look(p), a, 'and stays there');
  await p.evaluate(() => window.fig.play()); assert.ok(await moves(p), 'plays again'); await p.evaluate(() => window.fig.destroy()); assert.equal(await p.evaluate(() => document.querySelectorAll('.tsf').length), 0); assert.equal(await frames(p), 0, 'nothing left running'); assert.deepEqual(p.errs, []); await p.close();
});
await step('it can start paused', async () => { const p = await open(); await put(p, 'push-up', { playing: false }); assert.ok(!await moves(p)); assert.ok((await look(p)).length > 500); await p.close(); });
await step('it stops off the screen and starts again when it\'s back', async () => {
  const p = await open(); await put(p, 'db-curl'); await p.evaluate(() => { const gap = document.createElement('div'); gap.style.height = '3000px'; document.body.append(gap); scrollTo(0, 2500); }); await wait(250); assert.equal(await frames(p), 0); await p.evaluate(() => scrollTo(0, 0)); await wait(250); assert.ok(await frames(p) > 5); await p.close();
});
await step('it stops while the page is hidden', async () => {
  const p = await open(); await put(p, 'db-curl'); const hide = v => p.evaluate(v => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); }, v); await hide(true); await wait(60); assert.equal(await frames(p), 0); await hide(false); assert.ok(await frames(p) > 5); await p.close();
});
await step('with motion turned off it shows start and finish, still and labelled', async () => {
  const p = await open({ calm: true }); for (const id of ['bodyweight-squat', 'push-up']) { await put(p, id); assert.equal(await frames(p), 0); const t = await p.evaluate(() => [...document.querySelectorAll('.tsf text')].map(e => [e.textContent, Math.round(e.getBoundingClientRect().height)])); assert.deepEqual(t.map(q => q[0]), ['Start', 'Finish']); assert.ok(t.every(q => q[1] >= 9 && q[1] <= 26), JSON.stringify(t)); if (shots) await p.screenshot({ path: `${shots}/calm-${id}.png`, clip: { x: 0, y: 0, width: 390, height: 292 } }); }
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]); await wait(120); assert.ok(await moves(p), 'and moves once motion is back on'); assert.deepEqual(p.errs, []); await p.close();
});
await step('a hold only breathes, and a cycle goes round', async () => {
  const p = await open(); await put(p, 'plank'); const nums = () => p.evaluate(() => [...document.querySelectorAll('.tsf .f-shirt')].flatMap(e => e.getAttribute('d').match(/-?[\d.]+/g).map(Number))), a = await nums(); let most = 0; for (let i = 0; i < 24; i++) { await wait(80); most = Math.max(most, ...(await nums()).map((v, j) => Math.abs(v - a[j]))); } assert.ok(most > 0.8 && most < 4, 'breath ' + most); await put(p, 'treadmill-run'); assert.ok(await moves(p, 300)); await p.close();
});
await step('it is quick, even on a phone four times slower', async () => {
  const p = await open(), c = await p.createCDPSession(); await c.send('Emulation.setCPUThrottlingRate', { rate: 4 }); const worst = []; for (const id of ['push-up', 'cable-woodchop', 'turkish-get-up', 'exercise-bike']) { await put(p, id, { playing: false }); worst.push(await p.evaluate(() => { for (let i = 0; i < 60; i++) window.fig.frame(i / 60); const a = performance.now(); for (let i = 0; i < 200; i++) window.fig.frame(i % 100 / 100); return (performance.now() - a) / 200; })); }
  const most = Math.max(...worst); assert.ok(most < 8, most + ' ms'); await p.close(); return most.toFixed(1) + ' ms a frame at most, of the 16.7 there are';
});
for (const dark of [false, true]) await step('every exercise draws in the gallery, ' + (dark ? 'on black' : 'on white'), async () => {
  const p = await open({ dark, w: 1280, h: 1000, url: base + 'tests/figure/gallery.html' }); await p.waitForFunction(() => document.documentElement.dataset.ready === '1'); const n = await p.evaluate(() => [document.querySelectorAll('.card').length, [...document.querySelectorAll('.art')].filter(a => a.querySelectorAll('path').length > 15).length]); assert.ok(n[0] >= 180); assert.equal(n[0], n[1]);
  const on = await frames(p, 1000); assert.ok(on > 0); if (shots) await p.screenshot({ path: `${shots}/gallery-${dark ? 'dark' : 'light'}.png` }); await p.click('#small'); await wait(300); assert.equal(await frames(p), 0, 'list pictures stand still'); if (shots) await p.screenshot({ path: `${shots}/small-${dark ? 'dark' : 'light'}.png` }); assert.deepEqual(p.errs, []); await p.close();
});
await browser.close(); srv.close(); console.log(`${ok} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
