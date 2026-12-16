// Nothing the app loads may be missing from the list that's kept for no signal.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const at = p => new URL('../' + p, import.meta.url), sw = fs.readFileSync(at('sw.js'), 'utf8'), shell = new Function('return ' + /const SHELL = (\[[^]*?\]);/.exec(sw)[1])();
test('every script, style and data file is kept for offline, and nothing that is not there', () => {
  for (const d of ['js', 'css', 'data']) for (const f of fs.readdirSync(at(d + '/'))) if (/\.(js|css|json)$/.test(f)) assert.ok(shell.includes(`${d}/${f}`), `${d}/${f} is missing from sw.js`);
  for (const f of shell) if (f !== './') assert.ok(fs.existsSync(f[0] === '/' ? at('..' + f) : at(f)), f + ' is listed but is not there');
});
test('the page may only talk to what it uses', () => { const csp = /Content-Security-Policy" content="([^"]+)/.exec(fs.readFileSync(at('index.html'), 'utf8'))[1]; assert.match(csp, /default-src 'none'/); assert.match(csp, /media-src 'self'/); assert.ok(!/unsafe|\*|data:|blob:/.test(csp), csp); });
