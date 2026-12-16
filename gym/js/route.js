// Which screen is showing. The address keeps it, so the phone's own back button works.
let draw = () => {};
const places = new Map();                   // how far down each page was left
export const onGo = f => { draw = f; };
export const here = () => decodeURIComponent(location.hash.slice(1)).split('/').filter(Boolean);
export const deep = () => depth() > 0;       // there's a page of ours to go back to
const depth = () => (history.state && history.state.n) || 0;
export function go(path, replace) {
  places.set(location.hash, scrollY);
  if (replace) history.replaceState({ n: depth() }, '', '#' + path); else history.pushState({ n: depth() + 1 }, '', '#' + path);
  draw(0);
}
export const back = to => depth() ? history.back() : go(to, true);
addEventListener('popstate', () => draw(places.get(location.hash) || 0));
try { history.scrollRestoration = 'manual'; } catch { /* fine */ }
