// Works with no signal after the first visit. Code and data: the network first, the kept copy if that fails or is slow.
// The font: the kept copy first. Clips: all of them (about 1.6 MB) are kept as soon as the app is installed, so the whole app,
// clips included, works with no signal once the page has loaded (Khaled, 16 Dec 2026). A clip that plays is also kept, as a fallback.
const KEEP = 'this-set-2', CLIPS = 'this-set-clips-2';
const SHELL = ['./', 'manifest.webmanifest', 'css/base.css', 'css/session.css', 'fonts/figtree.woff2', 'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'data/exercises.json', 'data/rules.json', 'data/poses.json',
  ...['alerts', 'app', 'chart', 'code', 'data', 'dom', 'exercise', 'figure', 'history', 'howto', 'kit', 'list', 'live', 'media', 'plan', 'progress', 'route', 'session', 'settings', 'start', 'state', 'stepper', 'store', 'train', 'video', 'words', 'you'].map(n => `js/${n}.js`), '/assets/save/save.js', '/assets/save/words.js'];

self.addEventListener('install', e => e.waitUntil(caches.open(KEEP).then(c => Promise.all(SHELL.map(u => fetch(u, { cache: 'no-cache' }).then(r => r.ok && c.put(u, r)).catch(() => {})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('this-set-') && n !== KEEP && n !== CLIPS).map(n => caches.delete(n)))).then(() => self.clients.claim())));

async function networkFirst(req, key) {
  const c = await caches.open(KEEP), kept = await c.match(key, { ignoreSearch: true });
  const net = fetch(req, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(key, r.clone()); return r; });
  if (!kept) return net;
  net.catch(() => {});
  return Promise.race([net.then(r => r.ok ? r : kept, () => kept), new Promise(ok => setTimeout(ok, 2500, kept))]);
}
async function keptFirst(req) {
  const c = await caches.open(KEEP), kept = await c.match(req); if (kept) return kept;
  const r = await fetch(req); if (r.ok) c.put(req, r.clone()); return r;
}
// iPhones ask for a video a piece at a time, and won't play it unless a piece is what they get.
async function clip(req) {
  const kept = await (await caches.open(CLIPS)).match(req.url); if (!kept) return fetch(req);
  const all = await kept.blob(), size = all.size, ask = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || ''), head = { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes' };
  if (!ask || !ask[1] && !ask[2]) return new Response(all, { headers: { ...head, 'Content-Length': String(size) } });
  const from = ask[1] ? +ask[1] : Math.max(0, size - +ask[2]), to = ask[1] && ask[2] ? Math.min(+ask[2], size - 1) : size - 1;
  if (from > to) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(all.slice(from, to + 1, 'video/mp4'), { status: 206, headers: { ...head, 'Content-Range': `bytes ${from}-${to}/${size}`, 'Content-Length': String(to - from + 1) } });
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const base = new URL('./', location).pathname;
  if (e.request.mode === 'navigate') { if (u.pathname === base || u.pathname === base + 'index.html') e.respondWith(networkFirst(e.request, './')); return; }
  if (u.pathname.startsWith(base + 'clips/')) e.respondWith(clip(e.request));
  else if (u.pathname.startsWith(base + 'fonts/')) e.respondWith(keptFirst(e.request));
  else if (u.pathname.startsWith(base) || u.pathname.startsWith('/assets/save/')) e.respondWith(networkFirst(e.request, e.request));
});
// Every clip named in the exercise list, fetched one at a time when the page asks, after it has loaded (so nothing it needs waits). One that fails is tried again next time it plays.
async function keepClips() {
  const c = await caches.open(CLIPS), home = new URL('clips/', location).href;
  const list = await (await caches.open(KEEP)).match('data/exercises.json').then(r => r ? r.json() : []).catch(() => []);
  for (const x of Array.isArray(list) ? list : []) {
    const at = x && x.clip && x.clip.src ? new URL(x.clip.src, location).href : ''; if (!at.startsWith(home) || await c.match(at)) continue;
    await fetch(at).then(r => r.ok && c.put(at, r)).catch(() => {});
  }
}
// A clip that has just played is kept.
self.addEventListener('message', e => { if (e.data && e.data.keepAll) e.waitUntil(keepClips()); if (e.data && Array.isArray(e.data.keep)) e.waitUntil(caches.open(CLIPS).then(async c => { for (const u of e.data.keep.slice(0, 5)) { const at = new URL(u, location); if (at.href.startsWith(new URL('clips/', location).href) && !(await c.match(at.href))) await fetch(at.href).then(r => r.ok && c.put(at.href, r)).catch(() => {}); } })); });
