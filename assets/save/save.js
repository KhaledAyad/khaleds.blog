/* Save with a code, shared by /marketing/ and /gym/ (same site, so one code opens both).
   The code is turned into two keys here in the browser: one finds the record, one locks it. The code itself is never kept and never sent.
   A lost code can't be recovered by anybody.

     checkCode(code)            {ok:true} or {ok:false, why}
     await suggestCode()        "maple tram velvet 42"
     await createCode(code)     {ok:true, kept} or {ok:false, why}      kept is false if this browser won't remember it next time
     await openCode(code)       the same
     await current()            null, or {since, kept, apps:{gym:{status, why}}}
     await forget()             this device stops saving to the code. What the app keeps on the device itself is not touched
     await deleteEverything()   {ok:true} or {ok:false, why}            removes both apps' saved copies from the server, then forgets
     sync(app, getLocal, merge, setLocal)   promise of "saved", "waiting", "offline" or "off"

   Call sync once when the app starts and again after every change. It runs at once the first time, then about 4 seconds after a change,
   with at least 20 seconds between saves. If the page is closing it goes straight away. It tries again by itself.
   getLocal, merge and setLocal must be plain functions, not async, so that no tap can slip in between them and be lost.
   getLocal returns null if this device has nothing yet, and the saved copy then comes back whole. merge(mine, theirs) returns one object.
   Treat theirs as you would treat anything from the internet: check it, and show it only as text.
   Every change of status is also an event: addEventListener('save:status', e => e.detail) gives {app, status, why}. */
const SERVICE = 'https://khaleds-save.vercel.app/api/save';
const ROUNDS = 1000000, SALT = 'khaleds.blog save v1';   // never change these two: every code made before would stop opening
const MAX_BLOB = 400 * 1024, WAIT = 4000, GAP = 20000, LOOK = 60000;

const COMMON = new Set(`password passcode mypassword mycode savecode letmein welcome iloveyou monkey dragon football baseball basketball cricket
 sunshine princess superman batman spiderman pokemon minecraft fortnite roblox starwars liverpool arsenal chelsea manchester england birmingham london
 computer internet whatever michael jennifer jordan charlie ashley daniel jessica mohammed muhammad master shadow freedom hello hellothere secret
 admin administrator login changeme default trustno1 test testing guest user abc google facebook samsung iphone chocolate butterfly flower summer winter
 bismillah alhamdulillah mashallah marketing pocketorchard gym workout fitness muscle thisset khaled khaledsblog`.split(/\s+/));
const RUNS = ['abcdefghijklmnopqrstuvwxyz', '01234567890123456789', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm', '1qaz2wsx3edc4rfv5tgb', '1q2w3e4r5t6y7u8i9o0p', 'q1w2e3r4t5y6u7i8o9p0', 'a1b2c3d4e5f6g7h8'];
const LEET = { '@': 'a', 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', $: 's', 7: 't', '!': 'i' };
const back = s => [...s].reverse().join('');
const no = why => ({ ok: false, why });

/* Spaces and capitals don't count, and nor do the curly quotes and long dashes that phones put in by themselves. */
const tidy = code => String(code ?? '').normalize('NFKC').toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"')
  .replace(/\u2014/g, '--').replace(/[\u2010-\u2013]/g, '-').replace(/[\s\u200b-\u200f\u2060\ufe0f\ufeff]/g, '');

export function checkCode(code) {
  const c = tidy(code), chars = [...c];
  if (chars.length < 8) return no('Use at least 8 letters or numbers. Spaces are not counted.');
  if (chars.length > 200) return no('That is too long. Keep it under 200 letters.');
  for (let n = 1; n <= chars.length / 2; n++) if (chars.every((x, i) => x === chars[i % n])) return no('That repeats itself, so it is easy to guess. Mix it up.');
  if (new Set(chars).size < 4) return no('That uses the same few letters again and again. Mix it up.');
  const run = s => s.length > 2 && (new Set(s).size === 1 || RUNS.some(r => r.includes(s) || back(r).includes(s)));
  if (run(c) || c.match(/\d+|\D+/g).filter(p => !run(p)).join('').length < 4) return no('That follows the keyboard or the alphabet, so it is easy to guess.');
  if (/^[\p{Nd}\p{P}\p{S}]+$/u.test(c)) return no('Numbers on their own are easy to guess. Add a word or two.');
  const core = c.replace(/^[^a-z@$]+|[^a-z]+$/g, ''), plain = [...core].map(x => LEET[x] ?? x).join('');
  if ([c, core, plain].some(x => COMMON.has(x))) return no('Lots of people would think of that one. Pick something only you would choose.');
  return { ok: true };
}

export async function suggestCode() {
  const { WORDS } = await import('./words.js');
  const pick = n => { const top = 2 ** 32 - (2 ** 32 % n), x = new Uint32Array(1); do crypto.getRandomValues(x); while (x[0] >= top); return x[0] % n; };
  const three = new Set();
  while (three.size < 3) three.add(WORDS[pick(WORDS.length)]);
  return [...three, 10 + pick(90)].join(' ');
}

/* ---- keys and locking ---- */
const bytes = s => new TextEncoder().encode(s);
async function derive(code) {
  const S = crypto.subtle, hkdf = info => ({ name: 'HKDF', hash: 'SHA-256', salt: bytes(SALT), info: bytes(info) });
  const raw = await S.importKey('raw', bytes(tidy(code)), 'PBKDF2', false, ['deriveBits']);
  const slow = await S.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(SALT), iterations: ROUNDS }, raw, 256);
  const root = await S.importKey('raw', slow, 'HKDF', false, ['deriveBits', 'deriveKey']);
  const id = new Uint8Array(await S.deriveBits(hkdf('find'), root, 256));
  const key = await S.deriveKey(hkdf('lock'), root, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  return { id: [...id].map(b => b.toString(16).padStart(2, '0')).join(''), key, since: Date.now() };
}
const through = async (data, stream) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(stream)).arrayBuffer());
/* Sealed as base64 of: 12 random bytes, then the locked part. Inside the lock the first byte says 1 for gzipped or 0 for plain. */
async function seal(key, app, text) {
  let data = bytes(text), zip = 0;
  if (globalThis.CompressionStream) { data = await through(data, new CompressionStream('gzip')); zip = 1; }
  const inside = new Uint8Array(data.length + 1), iv = crypto.getRandomValues(new Uint8Array(12));
  inside[0] = zip; inside.set(data, 1);
  const locked = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: bytes(app) }, key, inside));
  let s = '';
  for (const part of [iv, locked]) for (let i = 0; i < part.length; i += 8192) s += String.fromCharCode(...part.subarray(i, i + 8192));
  return btoa(s);
}
async function unseal(key, app, blob) {
  const all = Uint8Array.from(atob(blob), x => x.charCodeAt(0));
  const inside = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.subarray(0, 12), additionalData: bytes(app) }, key, all.subarray(12)));
  const data = inside[0] ? await through(inside.subarray(1), new DecompressionStream('gzip')) : inside.subarray(1);
  return JSON.parse(new TextDecoder().decode(data), (k, v) => (k === '__proto__' ? undefined : v));
}

/* ---- what this device remembers: the id and a key that can be used but not read out ---- */
let mine = null, kept = true, era = 0;   // era goes up at every sign in and sign out, so an answer that comes back late is dropped
const apps = new Map();
const idb = (mode, work) => new Promise((ok, bad) => {
  setTimeout(bad, 5000);   // iPhones sometimes never answer
  const open = indexedDB.open('save-with-a-code', 1);
  open.onupgradeneeded = () => open.result.createObjectStore('keep');
  open.onerror = open.onblocked = () => bad(open.error);
  open.onsuccess = () => {
    const db = open.result, t = db.transaction('keep', mode), r = work(t.objectStore('keep'));
    t.oncomplete = () => { db.close(); ok(r.result); };
    t.onerror = t.onabort = () => { db.close(); bad(t.error); };
  };
});
/* Read afresh every time, because the other app or another tab may have signed in or out. */
async function session() {
  const at = era;
  try { const s = await idb('readonly', k => k.get('me')); if (at === era && (s?.key || kept)) mine = s?.key ? s : null; } catch { /* go on with what this page has */ }
  return mine;
}
async function enter(code, action) {
  let s;
  try { s = await derive(code); } catch { return no("This browser can't lock your progress. Update it and try again."); }
  const r = await post({ action, id: s.id });
  if (r.status === 409) return no('That code is taken. If it is yours, open it instead. If not, choose another.');
  if (r.status === 404) return no('Nothing is saved under that code. Check the spelling, or start a new code.');
  if (r.status !== 200 && r.status !== 201) return no(trouble(r));
  era++; mine = s;
  try { await idb('readwrite', k => k.put(s, 'me')); kept = true; } catch { kept = false; }
  for (const a of apps.values()) { a.id = null; a.hold = 0; show(a, 'waiting'); plan(a, 0); }
  return { ok: true, kept };
}
export async function createCode(code) { const c = checkCode(code); return c.ok ? enter(code, 'create') : c; }
export async function openCode(code) { return [...tidy(code)].length < 8 ? no('Codes have at least 8 letters or numbers.') : enter(code, 'open'); }
export async function current() {
  const s = await session();
  return s && { since: s.since, kept, apps: Object.fromEntries([...apps].map(([n, a]) => [n, { status: a.status, why: a.why }])) };
}
export async function forget(why = '') {
  era++; mine = null; kept = true;
  for (const a of apps.values()) { a.id = null; a.ready = null; show(a, 'off', why); }
  try { await idb('readwrite', k => k.delete('me')); } catch { /* nothing was kept */ }
}
export async function deleteEverything() {
  const s = await session();
  if (!s) return no('No code is open on this device.');
  const r = await post({ action: 'delete', id: s.id });
  if (r.status !== 200 && r.status !== 404) return no(trouble(r));
  await forget();
  return { ok: true };
}

/* ---- talking to the service ---- */
/* text/plain on purpose: the browser then sends it in one go, which is what lets a last save leave while the page is closing. */
async function post(body, closing) {
  const at = globalThis.location?.hostname, url = ((at === 'localhost' || at === '127.0.0.1') && globalThis.__SAVE_URL__) || SERVICE, text = JSON.stringify(body);
  if (globalThis.navigator?.onLine === false) return { status: 0 };
  try {
    const r = await fetch(url, { method: 'POST', body: text, headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, credentials: 'omit',
      cache: 'no-store', keepalive: !!closing && text.length < 60000, signal: AbortSignal.timeout(20000) });
    const out = await r.json();
    return { ...out, status: r.status === 404 && out.reason !== 'none' ? 0 : r.status };   // only the service itself may say that a code is gone
  } catch { return { status: 0 }; }
}
function trouble(r) {
  const m = Math.ceil((r.retry || 60) / 60);
  if (r.status === 0) return 'No answer from the save service. Check your connection and try again.';
  if (r.status === 429) return m > 90 ? 'No more codes can be made today. Try again tomorrow.' : `Too many tries. Wait ${m === 1 ? 'a minute' : m + ' minutes'} and try again.`;
  return 'The save service is not answering. Try again in a little while.';
}

/* ---- keeping the two copies the same ---- */
const stable = v => JSON.stringify(v ?? null, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(n => [n, x[n]])) : x));
function show(a, status, why = '') {
  if (a.status === status && a.why === why) return;
  a.status = status; a.why = why;
  globalThis.dispatchEvent?.(new CustomEvent('save:status', { detail: { app: a.app, status, why } }));
}
/* Sets the next go, or brings it forward. It never pushes one back, so someone tapping all the time still gets saved. */
function plan(a, ms) {
  const due = Math.max(Date.now() + ms, a.hold);
  if (a.timer && a.due <= due) return;
  clearTimeout(a.timer);
  a.due = due; a.timer = setTimeout(() => run(a), Math.max(0, due - Date.now()));
}
export function sync(app, getLocal, merge, setLocal) {
  if (!apps.has(app)) apps.set(app, { app, status: 'off', why: '', id: null, rev: 0, saved: null, ready: null, look: false, begun: false, sent: 0, seen: 0, hold: 0, fails: 0, timer: 0, due: 0 });
  const a = Object.assign(apps.get(app), { getLocal, merge, setLocal });
  a.promise ??= new Promise(ok => { a.tell = ok; });
  const promise = a.promise;
  if (a.id && mine) prepare(a, mine);
  plan(a, !a.begun || globalThis.document?.visibilityState === 'hidden' ? 0 : Math.max(WAIT, a.sent + GAP - Date.now()));
  return promise;
}
/* Locks the newest copy ahead of time, so that there is nothing left to wait for if the page closes. */
async function prepare(a, s) {
  try {
    const text = stable(a.getLocal()); if (text === a.saved) return;
    show(a, a.status === 'offline' ? 'offline' : 'waiting', a.why);
    const blob = await seal(s.key, a.app, text); a.ready = { id: s.id, text, blob };
  } catch { /* run will do it */ }
}
async function run(a, closing) {
  clearTimeout(a.timer); a.timer = 0;
  if (a.busy) { a.again = true; return; }
  const tell = a.tell; a.busy = true; a.promise = a.tell = null;
  let [status, why] = await exchange(a, closing).catch(() => ['waiting', 'Something went wrong while saving. It will try again.']);
  a.busy = false; a.begun = status !== 'off';   // with no code open there is nothing to wait for, so answer at once
  if (status === 'saved' || status === 'off') a.fails = 0;
  else plan(a, Math.min(300, 15 * 2 ** a.fails++) * 1000);
  if (a.again) { a.again = false; plan(a, WAIT); }
  show(a, status === 'saved' && stable(a.getLocal()) !== a.saved ? 'waiting' : status, why);
  tell?.(status);
}
/* A put with rev 0 is how it looks at the saved copy: if there is one, the service refuses the put and hands the copy back.
   Each page starts that way, so a device that has been cleared can never write its empty copy over a full one. */
async function exchange(a, closing) {
  const s = closing && mine ? mine : await session(), at = era;
  if (!s) return ['off'];
  if (a.id !== s.id || a.since !== s.since) {
    Object.assign(a, { id: s.id, since: s.since, rev: 0, saved: null, ready: null, look: false });
    show(a, 'waiting');
  }
  for (let go = 0; go < 6; go++) {
    const text = stable(a.getLocal());
    if (a.rev && text === a.saved && !a.look) return ['saved'];
    if (text === 'null') a.rev = 0;   // nothing on this device, so fetch, never overwrite
    const blob = a.ready?.text === text && a.ready.id === s.id ? a.ready.blob : await seal(s.key, a.app, text);
    if (blob.length > MAX_BLOB) return ['waiting', 'There is too much here to save with a code.'];
    const r = await post({ action: 'put', id: s.id, app: a.app, blob, rev: a.look ? 0 : a.rev }, closing);
    if (at !== era) return [mine ? 'waiting' : 'off'];
    if (r.status === 0) return ['offline', 'Kept on this device. It will go up when you are back online.'];
    if (r.status === 429) { a.hold = Date.now() + (r.retry || 60) * 1000; return ['waiting', 'Kept on this device. It will go up in a few minutes.']; }
    if (r.status === 404) {
      if ((await session())?.since === s.since) await forget('This code has been deleted. Your progress is still on this device.');
      return ['off', a.why];
    }
    if (r.status !== 200 && r.status !== 409) return ['waiting', 'Kept on this device. The save service is not answering, so it will try again.'];
    a.seen = Date.now();
    if (r.status === 200) { Object.assign(a, { rev: r.rev, saved: text, look: false, sent: text === 'null' ? 0 : a.seen }); return ['saved']; }
    if (r.rev === a.rev) { a.look = false; continue; }
    if (!r.blob) { Object.assign(a, { rev: 0, saved: null, look: false }); continue; }
    let theirs;
    try { theirs = await unseal(s.key, a.app, r.blob); } catch { return ['waiting', "The saved copy can't be read here, so nothing was changed. Updating your browser may help."]; }
    if (at !== era) return [mine ? 'waiting' : 'off'];
    const here = a.getLocal(), before = stable(here);   // no await from here to setLocal
    const both = here == null ? theirs : theirs == null ? here : a.merge(here, theirs);
    if (stable(both) !== before) a.setLocal(both);
    Object.assign(a, { rev: r.rev, saved: stable(theirs), look: false });
  }
  return ['waiting', 'Kept on this device. Another device is saving too, so it will try again.'];
}

const leaving = () => { for (const a of apps.values()) if (a.timer && a.hold <= Date.now()) run(a, true); };
const waking = () => { for (const a of apps.values()) { if (Date.now() - a.seen > LOOK) a.look = true; if (a.look || a.timer) plan(a, 0); } };
globalThis.document?.addEventListener('visibilitychange', () => (document.visibilityState === 'hidden' ? leaving() : waking()));
globalThis.addEventListener?.('pagehide', leaving);
globalThis.addEventListener?.('pageshow', e => { if (e.persisted) waking(); });
globalThis.addEventListener?.('online', waking);
