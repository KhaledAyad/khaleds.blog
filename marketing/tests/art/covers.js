// The link preview, the home page card and the app icon, made from the same paper as the course.
// covers.html?make=preview (1200x630), ?make=card (960x540), ?make=icon&size=512&square=1&bg=red|pink
import { svg } from '../../js/dom.js'; import { Pen, C, INK, lit, dim, rect } from '../../js/art/paper.js';
import { drawStreet, WIDE } from '../../js/art/street.js'; import { person } from '../../js/art/people.js'; import { tree, G } from '../../js/art/plants.js'; import { dog } from '../../js/art/things.js';
const q = new URLSearchParams(location.search), make = q.get('make') || 'preview', box = document.querySelector('#s'), done = Object.fromEntries(Array.from({ length: 40 }, (_, i) => [i + 1, true]));
const show = (p, w, h, W = w, H = h) => { const n = svg('svg', { viewBox: `0 0 ${w} ${h}`, width: W, height: H, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }); n.innerHTML = p.markup(); box.style.width = W + 'px'; box.style.height = H + 'px'; box.append(n); return n; };

if (make === 'preview') { const { p } = drawStreet({ done, current: 40 }, { ...WIDE, h: 630, at: i => [78 + i * 149.2, 598], ground: 544, bunt: 372 });
  // a paper sign hung from the roofs; everything on it stays inside the middle square
  p.line('M292 -10L292 60M908 -10L908 60', INK, 5); p.cut('M262 40L938 36L942 358L258 362Z', C.paper, { s: 9, e: 2 }); p.dot(292, 62, 6, INK); p.dot(908, 62, 6, INK);
  const z = [['M', 286, 338]]; for (let i = 1; i <= 24; i++) z.push(['L', 286 + i * 26.2, i % 2 ? 322 : 338]); for (let i = 24; i >= 0; i--) z.push(['L', 286 + i * 26.2, i % 2 ? 333 : 349]); z.push(['Z']); p.flat(z, C.tomato, undefined, .3); show(p, 1200, 630);
  const t = document.createElement('div'); t.className = 't'; t.style.top = '48px'; t.append('Marketing,', document.createElement('br'), 'Properly'); box.append(t); }

if (make === 'card') { const L = { ...WIDE, w: 960, h: 540, at: i => [74 + i * 152, 404], ground: 350, rows: [54, 104, 154], bh: 40, tk: .34, bunt: 190, lod: 2.4, spot: j => [[2, -36, 50], [2, 36, 50], [1, -36, 50], [1, 36, 50], [0, 0, 66]][j - 1] };
  const { p } = drawStreet({ done, current: 40 }, L); p.lod = 1; // the label sits bottom left, so that corner is only paving
  for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) if ((i * 2 + j * 3) % 5 < 3) p.flat(rect(18 + i * 112 + j * 50, 440 + j * 48, 86, 26), '#EFDCBE', undefined, .6);
  dog(p, 640, 512, .9, '#8A5A3C', 1); person(p, 'mina', { x: 806, y: 640, k: 1.22, f: -1, mood: 'grin', eyes: [1, 0], a: [66, -196, 1], b: [84, -206, -1], ha: 'palm', hb: 'palm', mid: () => tree(p, 92, -202, .98, { fruit: 8 }) }); show(p, 960, 540); }

if (make === 'icon') { const size = +(q.get('size') || 512), pink = q.get('bg') === 'pink', bg = pink ? '#FFB9AB' : C.tomato, p = new Pen(1, 5); p.c = p.cd = p.ct = '-'; p.wob = .8;
  p.out.push(`<path fill="${bg}" d="${q.has('square') ? 'M0 0H512V512H0Z' : 'M112 0H400Q512 0 512 112V400Q512 512 400 512H112Q0 512 0 400V112Q0 0 112 0Z'}"/>`);
  // one sapling with two leaves in a slatted crate; safe=1 keeps it all inside the circle a phone may cut
  const s = { s: 9, e: 4, w: .6 }, half = (d, c) => p.flat(d, c, undefined, .4); p.at(256, 256, q.has('safe') ? .84 : 1.04, () => p.at(-256, -266, 1, () => {
    p.cut('M243 330Q242 270 249 214L267 214Q266 270 271 330Z', G.deep, { s: 6, e: 0 });
    p.cut('M256 240Q226 112 98 118Q110 244 256 240Z', '#8FD05A', s); half('M256 240Q190 164 98 118Q110 244 256 240Z', '#5FBF58'); p.cut('M256 222Q286 84 416 92Q404 226 256 222Z', '#B5DB62', s); half('M256 222Q324 138 416 92Q404 226 256 222Z', '#7CC85A');
    p.cut('M134 304L378 304L372 436L140 436Z', dim(C.gold, .5), { s: 10, e: 0 }); p.cut('M118 298L394 294L392 354L120 357Z', C.sun, { s: 8, e: 4 }); p.cut('M122 378L390 376L386 438L126 440Z', C.sun, { s: 8, e: 4 }); for (const x of [118, 358]) p.cut(`M${x} 290L${x + 37} 289L${x + 36} 446L${x + 2} 447Z`, lit(C.sun, .45), { s: 6, e: 0 }); })); 
  const n = show(p, 512, 512, size, size); window.source = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${n.innerHTML}</svg>`; }
await document.fonts.load('800 138px Bricolage'); await document.fonts.ready; window.ready = true;
