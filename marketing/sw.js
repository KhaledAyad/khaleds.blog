// Newest first, saved copy when there's no signal. Keeps old and new files from mixing.
const C = 'marketing-v1';
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !(/^\/(marketing|assets\/save)\//.test(u.pathname))) return;
  e.respondWith((async () => { const c = await caches.open(C); try { const r = await Promise.race([fetch(e.request), new Promise((_, no) => setTimeout(no, 6000))]); if (r.ok) c.put(e.request, r.clone()); return r; } catch { const hit = await c.match(e.request, { ignoreSearch: true }); if (hit) return hit; return fetch(e.request); } })()); });
// The page asks for every lesson to be kept. It's told only once they all are, so a half-finished go is tried again next time.
self.addEventListener('message', e => { if (e.data?.keep) e.waitUntil((async () => { const c = await caches.open(C); for (let i = 0; i < e.data.keep.length; i += 6) await Promise.all(e.data.keep.slice(i, i + 6).map(u => c.add(u))); e.source?.postMessage({ kept: e.data.v }); })().catch(() => {})); });
