// The two kinds of video: our own short clips, and a coach's video in YouTube's own player. Only ever one at a time, and never with sound.
// Either goes in underneath the drawing, and the drawing is only lifted off while the video is really playing. So a slow signal, a refusal,
// a removed video or the end of one all look the same: the drawing, still moving.
// on(): the video is playing, lift the drawing. off(): put the drawing back for now. gone(): the video has been taken away.
import { h } from './dom.js';

let playing = null;
export function stopVideo() { const p = playing; playing = null; if (p) { p.end(); p.box.remove(); p.gone(); } }
const dead = new Map();                     // what failed, and when it's worth another try
addEventListener('online', () => { for (const [k, t] of dead) if (t !== Infinity) dead.delete(k); });
const ok = name => !(dead.get(name) > Date.now());
export const kindOf = x => !x ? null : x.clip ? (ok(x.clip.src) ? 'clip' : null) : x.video && ok(x.video.id) && navigator.onLine !== false ? 'tube' : null;
export const saving = () => !!(navigator.connection && navigator.connection.saveData); // the phone's data saver
const begin = (box, gone, end) => { stopVideo(); return playing = { box, gone, end }; };
const fail = (me, name, forGood) => { if (playing !== me) return; dead.set(name, forGood ? Infinity : Date.now() + 6e4); stopVideo(); };

// ---- our own clips ----------------------------------------------------------
export function playClip(host, x, { on, off, gone }) {
  const v = h('video', { muted: '', loop: '', playsinline: '', disablepictureinpicture: '', disableremoteplayback: '', preload: 'none', 'aria-label': x.name + ', video' }), box = h('div', { class: 'fit clip' }, v), src = x.clip.src;
  const go = () => v.play().catch(e => { if (playing === me && e.name === 'NotAllowedError') stopVideo(); }), wake = () => { if (document.visibilityState === 'visible') go(); };
  let slow = 0, stuck = false; const me = begin(box, gone, () => { clearTimeout(slow); document.removeEventListener('visibilitychange', wake); v.pause(); v.removeAttribute('src'); v.load(); });
  v.muted = true; document.addEventListener('visibilitychange', wake);
  v.addEventListener('error', () => fail(me, src));
  v.addEventListener('waiting', () => { clearTimeout(slow); slow = setTimeout(() => { if (playing === me && v.readyState < 3) { stuck = true; off(); } }, 2500); });
  v.addEventListener('timeupdate', () => { if (stuck && playing === me && v.readyState > 2) { stuck = false; on(); } });
  v.addEventListener('playing', () => { if (playing === me) { on(); keep(v.src); } });
  host.prepend(box); v.src = src; go();
}
const sent = new Set(), keep = src => { if (sent.has(src)) return; sent.add(src); navigator.serviceWorker?.ready.then(r => r.active?.postMessage({ keep: [src] })).catch(() => {}); }; // for next time, with no signal

// ---- YouTube ----------------------------------------------------------------
let api = null;
function loadApi() {
  return api = api || new Promise((yes, no) => {
    const lost = () => { api = null; no(new Error('no video')); }, late = setTimeout(lost, 12000);
    window.onYouTubeIframeAPIReady = () => { clearTimeout(late); yes(window.YT); };
    const t = h('script', { src: 'https://www.youtube.com/iframe_api', async: true }); t.onerror = () => { clearTimeout(late); t.remove(); lost(); };
    document.head.append(t);
  });
}
export let barred = false;                  // this phone won't let a video start by itself (low power mode does this), so don't keep trying
export function playTube(host, x, { on, off, gone }) {
  const v = x.video, from = v.start || 0, spot = h('div', {}), box = h('div', { class: 'yt' + (v.tall ? ' tall' : '') }, spot);
  let player = null, beat = 0, slow = 0, shown = false;
  const me = begin(box, gone, () => { clearInterval(beat); clearTimeout(slow); document.removeEventListener('visibilitychange', wake); try { player && player.destroy(); } catch { /* already gone */ } });
  const mine = f => e => { if (playing === me) try { f(e); } catch { /* between videos */ } }, show = () => { clearTimeout(slow); shown = true; on(); };
  const bare = () => { try { player.unloadModule('captions'); } catch { /* none to take off */ } };   // YouTube puts its captions on by itself when there's no sound, over the person
  const quiet = () => { if (!player.isMuted()) player.mute(); }, again = () => { player.seekTo(from, true); player.playVideo(); };
  const wake = mine(() => { if (document.visibilityState === 'visible' && player) player.playVideo(); });
  const late = ms => { clearTimeout(slow); slow = setTimeout(() => { if (playing !== me) return; if (!shown) return fail(me, v.id); off(); slow = setTimeout(() => fail(me, v.id), 12000); }, ms); };
  late(24000); document.addEventListener('visibilitychange', wake);
  return loadApi().then(YT => {
    if (playing !== me) return;
    host.prepend(box); late(12000);
    player = new YT.Player(spot, {
      width: '100%', height: '100%', videoId: v.id, host: 'https://www.youtube-nocookie.com',
      playerVars: { autoplay: 1, mute: 1, playsinline: 1, controls: 0, rel: 0, disablekb: 1, fs: 0, iv_load_policy: 3, start: Math.floor(from), origin: location.origin },
      events: {
        onReady: mine(e => { player = e.target; player.getIframe().title = `${x.name}, video by ${v.by}`; player.mute(); bare(); again(); }),
        onApiChange: mine(bare),
        onError: mine(() => fail(me, v.id, true)),
        onAutoplayBlocked: mine(() => { barred = true; stopVideo(); }),
        onStateChange: mine(e => {
          if (e.data === 1) { barred = false; quiet(); bare(); show(); }                 // playing
          else if (e.data === 2) setTimeout(mine(() => { if (player.getPlayerState() !== 2) return; off(); if (document.visibilityState === 'visible') stopVideo(); }), 120); // paused by a tap: the drawing, and Play video to go on
          else if (e.data === 0) { off(); again(); late(4000); }                          // over, which the jump below should never let happen: no end screen
          else if (e.data === 3 && shown) late(2500);                                     // waiting for signal
        }),
      },
    });
    // Back to the start just before the end, and a second clear of the real end of the video, where YouTube shows other people's videos.
    beat = setInterval(mine(() => { if (!shown || player.getPlayerState() !== 1) return; quiet(); const t = player.getCurrentTime(), all = player.getDuration(), end = Math.min(v.end > from ? v.end : Infinity, all ? all - 1 : Infinity); if (t >= end || t < from - 1.5) player.seekTo(from, true); }), 100);
  }).catch(() => fail(me, v.id));
}
