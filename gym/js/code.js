// Saving with a code. The locking and sending is done by /assets/save/save.js, shared with the other app on this site.
import { h, btn, iconBtn, shut, sheet, fill } from './dom.js';
import { go, back } from './route.js';
import { state, saving, push } from './store.js';

export const signedIn = async () => { const s = await saving(); try { return !!(s && await s.current()); } catch { return false; } };
const STATUS = { saved: 'Everything is saved.', waiting: 'Saved on this phone. It goes up in a moment.', offline: 'Saved on this phone. It goes up when you\'re back online.', off: '' };

export function code(open) {
  const body = h('div', {}), foot = h('div', {}), title = h('h1', { tabindex: '-1' }, open ? 'Open your code' : 'Save with a code'); let s = null, off = () => {};
  const bar = h('div', { class: 'bar' }, iconBtn('back', 'Back', () => back(state.set.ready ? 'you' : 'start/1')));
  const unavailable = () => { title.textContent = 'Save with a code'; fill(body, h('p', { class: 'gap soft' }, 'Saving with a code isn\'t available right now. Everything is still kept on this phone.')); fill(foot); };
  const after = () => go(!state.set.ready ? 'start/1' : open ? 'train' : 'you', true);   // a new phone that has just opened its code is here to train
  function form(opening) {
    title.textContent = opening ? 'Open your code' : 'Save with a code';
    const input = h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', maxlength: '200', id: 'code' }), say = h('p', { class: 'say', role: 'status' }), main = btn('main', opening ? 'Open it' : 'Save with this code', async () => {
      const c = input.value.trim(); if (!opening) { const k = s.checkCode(c); if (!k.ok) { say.textContent = k.why; input.focus(); return; } } else if (!c) { input.focus(); return; }
      main.disabled = true; say.textContent = opening ? 'Looking for it.' : 'Setting it up.';
      let r; try { r = await (opening ? s.openCode(c) : s.createCode(c)); } catch { r = { ok: false, why: 'Something went wrong. Try again in a moment.' }; }
      main.disabled = false; if (!r.ok) { say.textContent = r.why; return; }
      say.textContent = ''; const got = push(); if (opening) { say.textContent = 'Found it. Bringing your sessions over.'; await got; after(); } else made(c, r.kept);
    });
    fill(body, h('p', { class: 'gap soft' }, opening ? 'Type the code you chose. Spaces and capitals don\'t matter.' : 'Your sessions are on this phone only. A code keeps them safe and opens them on any phone or computer. The same code works for Marketing, Properly.'), h('label', { class: 'field', for: 'code' }, 'Your code', input),
      !opening && btn('link', 'Suggest one for me', async () => { try { input.value = await s.suggestCode(); say.textContent = ''; } catch { say.textContent = 'No suggestion right now. Make up your own.'; } }), say, !opening && h('p', { class: 'note' }, 'At least 8 letters or numbers. Write it down: nobody can find a lost code, not even us.'), h('div', { class: 'gap' }, btn('link', opening ? 'Make a new code instead' : 'I already have a code', () => form(!opening))));
    input.addEventListener('keydown', e => { if (e.key === 'Enter') main.click(); }); fill(foot, main);
  }
  function made(c, kept) {
    title.textContent = 'This is your code'; const copied = h('p', { class: 'say', role: 'status' });
    fill(body, h('p', { class: 'code gap' }, c), h('p', { class: 'gap soft' }, 'Write it down or take a screenshot. Nobody can look it up for you.'), ...(kept === false ? [h('p', { class: 'note' }, 'This browser won\'t remember it, so you\'ll need to type it next time.')] : []), btn('link', 'Copy it', async () => { try { await navigator.clipboard.writeText(c); copied.textContent = 'Copied.'; } catch { copied.textContent = 'Couldn\'t copy it. Write it down instead.'; } }), copied); fill(foot, btn('main', 'I\'ve got it', after));
  }
  async function on() {
    title.textContent = 'Your code is on'; const line = h('p', { class: 'gap soft', role: 'status' }), show = (st, why) => { line.textContent = why || STATUS[st] || STATUS.waiting; }, hear = e => { if (e.detail.app === 'gym') show(e.detail.status, e.detail.why); };
    addEventListener('save:status', hear); off = () => removeEventListener('save:status', hear); const c = await s.current(), a = c && c.apps && c.apps.gym; show(a && a.status, a && a.why); push();
    fill(body, line, h('p', { class: 'gap soft' }, 'To use another phone, open This Set there and choose "Open it with your code".'), h('div', { class: 'stack block' }, btn('plain', 'Sign out on this phone', async () => { await s.forget(); off(); form(false); }), btn('link bad', 'Delete this code', () => sheet('Delete this code?', h('p', { class: 'soft' }, 'This deletes everything saved under it, for This Set and for Marketing, Properly. What\'s on this phone stays here.'), { foot: h('div', { class: 'stack' }, btn('main', 'Delete the code', async e => { e.currentTarget.disabled = true; const r = await s.deleteEverything().catch(() => ({ ok: false, why: 'Something went wrong. Try again in a moment.' })); shut(); if (r.ok) { off(); form(false); } else line.textContent = r.why; }), btn('plain', 'Keep it', shut)) }))));
    fill(foot, btn('main', 'Done', after));
  }
  return { title: 'Your code', foot, el: h('main', { class: 'screen' }, bar, title, body), async start() { s = await saving(); if (!s) return unavailable(); let have = null; try { have = await s.current(); } catch { /* none */ } if (have && !open) on(); else form(!!open); }, end: () => off() };
}
