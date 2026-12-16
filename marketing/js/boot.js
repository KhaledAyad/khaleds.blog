// If part of the course doesn't arrive, try once more by itself, then say so and offer a button.
(function () { var KEY = 'mp:retry', app = document.querySelector('script[type=module]');
  function waiting() { return document.querySelector('#app > .boot'); }
  function say() { var b = waiting(); if (!b) return; b.textContent = ''; var p = document.createElement('span'), r = document.createElement('button'); p.textContent = navigator.onLine === false ? 'You seem to be offline' : 'This is taking too long'; r.textContent = 'Try again'; r.className = 'btn main'; r.onclick = function () { location.reload(); }; b.append(p, r); }
  function failed() { var last = 0; try { last = +sessionStorage.getItem(KEY) || 0; sessionStorage.setItem(KEY, Date.now()); } catch (e) { last = Date.now(); } if (Date.now() - last > 60000) setTimeout(function () { location.reload(); }, 600); else say(); }
  if (app) app.addEventListener('error', failed); setTimeout(say, 9000); })();
