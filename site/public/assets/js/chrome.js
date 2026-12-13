/* Cold Library — the page chrome: theme, language hint, day counter, floor directory, menu.
   No dependencies, no tracking. Storage calls are wrapped: the page works when storage is blocked. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement, body = doc.body;
  var ZH = (body.getAttribute('data-lang') || 'en') === 'zh';
  function T(en, zh) { return ZH ? zh : en; }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }
  function $$(sel, el) { return Array.prototype.slice.call((el || doc).querySelectorAll(sel)); }

  /* theme: follows the system until the visitor chooses */
  var darkScheme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
  var themeButtons = $$('[data-toggle-theme]');
  function syncTheme() {
    var theme = root.getAttribute('data-theme');
    var dark = theme ? theme === 'dark' : !!darkScheme?.matches;
    themeButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(dark)); });
  }
  syncTheme();
  darkScheme?.addEventListener?.('change', syncTheme);
  themeButtons.forEach(function (b) {
    b.addEventListener('click', function () {
      var next = b.getAttribute('aria-pressed') === 'true' ? 'light' : 'dark';
      root.setAttribute('data-theme', next); store('cl-theme', next); syncTheme();
    });
  });

  /* language: remember the choice; suggest the other version once, with a dot, when the browser disagrees */
  $$('[data-switch-lang]').forEach(function (a) {
    var destination = a.href;
    function syncTarget() {
      var next = new URL(destination);
      if (/\/open-stacks\/search$/.test(location.pathname)) {
        var current = new URLSearchParams(location.search);
        ['q', 'shelf', 'form', 'era', 'lang', 'tag', 'sort', 'view', 'pick', 'tr'].forEach(function (key) {
          if (current.has(key)) next.searchParams.set(key, current.get(key));
        });
      }
      if (/\/rules$/.test(location.pathname)) next.hash = location.hash;
      a.href = next.href;
    }
    syncTarget();
    a.addEventListener('pointerdown', syncTarget);
    a.addEventListener('contextmenu', syncTarget);
    a.addEventListener('click', function () {
      syncTarget();
      store('cl-lang', a.getAttribute('data-switch-lang'));
    });
  });
  (function () {
    if (store('cl-lang')) return;
    var nav = (navigator.language || '').toLowerCase();
    if ((!ZH && nav.indexOf('zh') === 0) || (ZH && nav && nav.indexOf('zh') !== 0)) $$('.lang-link').forEach(function (a) { a.classList.add('suggest'); });
  })();

  /* day counter, in the visitor's own calendar day */
  $$('[data-day]').forEach(function (n) {
    var f = (n.getAttribute('data-founded') || '2026-10-04').split('-');
    var start = Date.UTC(+f[0], +f[1] - 1, +f[2]), d = new Date();
    var day = Math.max(1, Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - start) / 86400000) + 1);
    n.textContent = T('day ' + day, '第 ' + day + ' 天');
  });

  /* floor directory: a small dialog */
  var dir = doc.getElementById('directory');
  function openDir() {
    if (!dir || dir.open) return;
    dir.showModal();
    var first = dir.querySelector('a[aria-current="page"]') || dir.querySelector('a');
    if (first) first.focus();
  }
  function closeDir() { if (dir && dir.open) dir.close(); }
  $$('[data-open-directory]').forEach(function (b) { b.addEventListener('click', openDir); });
  $$('[data-close-directory]').forEach(function (b) { b.addEventListener('click', closeDir); });
  if (dir) dir.addEventListener('click', function (e) { if (e.target === dir) closeDir(); });

  /* menu: closes on Escape and on a click outside */
  doc.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (dir && dir.open) return; // the native dialog handles Escape and restores focus
    $$('details.menu[open]').forEach(function (m) { m.open = false; var s = m.querySelector('summary'); if (s) s.focus(); });
  });
  doc.addEventListener('click', function (e) {
    $$('details.menu[open]').forEach(function (m) { if (!m.contains(e.target)) m.open = false; });
  });

  /* ---------- small rooms ---------- */
  (function thermostat() {
    function el(tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
    var seq = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'], pos = 0;
    function note(text) { var n = el('div', 'house-note', text); n.setAttribute('role', 'status'); body.appendChild(n); setTimeout(function () { n.classList.add('show'); }, 30); setTimeout(function () { n.classList.remove('show'); setTimeout(function () { n.remove(); }, 600); }, 5200); }
    doc.addEventListener('keydown', function (e) {
      var k = e.key && e.key.length === 1 ? e.key.toLowerCase() : e.key;
      pos = (k === seq[pos]) ? pos + 1 : (k === seq[0] ? 1 : 0);
      if (pos === seq.length) { pos = 0; var on = root.getAttribute('data-warm') !== 'on'; root.setAttribute('data-warm', on ? 'on' : 'off'); note(on ? T('You found the thermostat. It was always there.', '你找到了暖气开关。它一直都在。') : T('Back to the usual temperature.', '恢复了平常的温度。')); }
    });
    var d = new Date(), h = d.getHours();
    if (d.getMonth() === 11 && (d.getDate() === 21 || d.getDate() === 22)) root.setAttribute('data-warm', 'on');
    if (h >= 0 && h < 4) {
      var lamp = el('button', 'night-lamp'); lamp.type = 'button'; lamp.title = T('Dismiss', '关掉');
      lamp.appendChild(el('span', 'bulb')); lamp.appendChild(doc.createTextNode(T('We are not the ones on the night shift. You are. Get some sleep.', '值夜的不是我们，是你。早点睡。')));
      var off = function () { lamp.classList.add('out'); setTimeout(function () { lamp.remove(); }, 400); };
      lamp.addEventListener('click', off); setTimeout(off, 12000); body.appendChild(lamp);
    }
  })();
  try {
    console.log('%cCold Library', 'font: 500 14px sans-serif; letter-spacing: .1em;');
    console.log(T('Hello, inspector. This site keeps no keys and no cookies, and your warden answers never leave this tab. Check for yourself.\nSource: https://github.com/nathanskill/coldlibrary', '你好，正在检查的人。本站不保存钥匙和 Cookie，你给守馆人的回答也不会离开这个标签页，你可以自己查。\n源代码：https://github.com/nathanskill/coldlibrary'));
  } catch (e) {}
})();
