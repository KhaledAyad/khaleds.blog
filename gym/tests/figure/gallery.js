// Every exercise, moving. Open /gym/tests/figure/gallery.html on a local server (node gym/tests/server.mjs). Add ?id=push-up for just one.
import { mountFigure, stillFigure } from '../../js/figure.js';
const get = f => fetch('../../data/' + f).then(r => r.json()), [list, poses] = await Promise.all([get('exercises.json'), get('poses.json')]);
const $ = id => document.getElementById(id), make = (tag, text) => { const e = document.createElement(tag); if (text) e.textContent = text; return e; };
let up = [];
function show() {
  up.forEach(f => f.destroy()); up = []; const small = $('small').checked, want = $('find').value.trim().toLowerCase(), only = new URLSearchParams(location.search).get('id');
  const on = list.filter(x => only ? x.id === only : (x.name + ' ' + x.id + ' ' + x.parts).toLowerCase().includes(want)); $('grid').className = small ? 'grid small' : 'grid'; $('count').textContent = on.length + ' of ' + list.length;
  $('grid').replaceChildren(...on.map(x => {
    const card = make('div'), art = make('div'), words = make('div'), pose = poses[x.id], opts = { parts: x.parts, also: x.also }; card.className = 'card'; art.className = 'art'; words.append(make('h2', x.name), make('p', pose ? x.id : x.id + ' has no pose yet')); card.append(art, words);
    if (pose && small) art.append(stillFigure(pose, pose.tempo === 'hold' ? 0 : pose.tempo === 'cycle' ? 0.25 : 1, opts)); else if (pose) up.push(mountFigure(art, pose, opts)); return card; }));
}
$('find').addEventListener('input', show); $('small').addEventListener('change', show); show(); document.documentElement.dataset.ready = '1';
