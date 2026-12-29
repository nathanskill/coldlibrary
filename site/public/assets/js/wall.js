/* Cold Library — what visitors asked to hang on a wall (/eternal-cemetery, /make-it-real). The library's own are already in the page;
   these come from /api/cores?wall= and go in front of them, newest first. Without an answer the page simply stays as it is. */
(() => {
  'use strict';
  var d = document, ZH = d.body.getAttribute('data-lang') === 'zh', base = ZH ? '' : '/en';
  function el(t, c, s) { var e = d.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; }
  function big(s) { var n = Array.from(s).reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 2 : 1), 0); return n <= 8 ? 'n1' : n <= 16 ? 'n2' : n <= 32 ? 'n3' : 'n4'; }
  function year(s) { var m = /^(-?\d+)/.exec(s || ''); return m ? (+m[1] < 0 ? (ZH ? '前 ' + -m[1] : -m[1] + ' BCE') : m[1]) : ''; }
  function card(c) {
    var wish = c.kind === 'wish', a = el('a', 'co-card ' + (wish ? 'w' : 's') + (c.done === 'true' ? ' true' : '')); a.href = base + '/c/' + c.id;
    a.append(el('b', 'cw ' + big(c.name), c.name)); var y = !wish && (c.born || c.died) ? (year(c.born) + ' — ' + year(c.died)).trim() : wish && c.done === 'true' ? (ZH ? '成真了' : 'came true') : ''; if (y) a.append(el('i', '', y)); if (c.line) a.append(el('span', 'cw', c.line)); return a;
  }
  ['stone', 'wish'].forEach((kind) => {
    var walls = [].slice.call(d.querySelectorAll('[data-wall="' + kind + '"]')); if (!walls.length) return;
    (function page(p, left) {
      fetch('/api/cores?wall=' + kind + '&page=' + p).then((r) => (r.ok ? r.json() : null)).then((r) => {
        if (!r || !r.cores || !r.cores.length) return; var frag = {};
        if (!d.querySelector('link[href*="/fonts/wish/"]')) { var face = el('link'); face.rel = 'stylesheet'; face.href = '/assets/fonts/wish/wish.css'; d.head.append(face); } // the face visitors' own words are set in
        r.cores.forEach((c) => { var w = walls.find((x) => !x.getAttribute('data-sort') || x.getAttribute('data-sort') === c.sort); if (!w) return; var k = walls.indexOf(w); (frag[k] = frag[k] || []).push(card(c)); });
        Object.keys(frag).forEach((k) => { var w = walls[k], at = w.querySelector('[data-end]'); if (!at) { at = el('span'); at.hidden = true; at.setAttribute('data-end', ''); w.prepend(at); } frag[k].forEach((x) => w.insertBefore(x, at)); var s = w.closest('[data-sec]'); if (s) s.hidden = false; });
        if (r.next && left > 1) page(r.next, left - 1);
      }, () => {});
    })(1, 5);
  });
})();
