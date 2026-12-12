// Light and Dark follow the device on a first visit, then the choice is remembered. The key is the same
// one the portfolio uses, so the two sites agree.
(function () {
  var SUN = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  var MOON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/></svg>';
  var r = document.documentElement, b = document.getElementById('theme');
  function set(t) {
    r.setAttribute('data-theme', t);
    var d = t === 'dark';
    b.innerHTML = d ? SUN : MOON;
    var l = d ? 'Switch to Light Mode' : 'Switch to Dark Mode';
    b.setAttribute('aria-label', l);
    b.title = l;
  }
  var s;
  try { s = localStorage.getItem('theme'); } catch (e) {}
  set(s || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  b.onclick = function () {
    var n = r.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    set(n);
    try { localStorage.setItem('theme', n); } catch (e) {}
  };
})();
