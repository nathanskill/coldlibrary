/* Cold Library — 送出去 (/send-out), the page of each call, and the slim line on the front page (site/src/calls.mjs).
   Says how many days are left and at what hour it closes where the reader is; once the hour has passed a call moves to the closed
   ones by itself. "Write it down here" carries the words over to /new. No request of any kind, nothing is counted. */
(() => {
  'use strict';
  var d = document, ZH = d.body.getAttribute('data-lang') === 'zh', say = JSON.parse((d.querySelector('[data-so]') || { textContent: '{}' }).textContent), now = new Date();
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function U(k, o) { return (say[k] || '').replace(/\{(\w)\}/g, (m, x) => (o && o[x] !== undefined ? o[x] : m)).replace(/(\d) (?=[年月日天])/g, '$1\u00a0').replace(/([年月]) (?=\d)/g, '$1\u00a0'); } // a number stays with the word it counts
  function $$(s, e) { return [].slice.call((e || d).querySelectorAll(s)); }
  function two(n) { return ('0' + n).slice(-2); }
  function utc(x) { return Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()); }
  function day(x, year) { return U(year || x.getFullYear() !== now.getFullYear() ? 'year' : 'day', { d: x.getDate(), m: ZH ? x.getMonth() + 1 : MONTHS[x.getMonth()], y: x.getFullYear() }); }

  /* ---------- one call: days by the reader's own calendar, the hour by the reader's own clock. Where the host gives a day and no hour
     (data-day), that day stands as the host wrote it, for everybody ---------- */
  function tell(box) {
    var at = new Date(box.getAttribute('data-closes')), only = box.getAttribute('data-day'), on = only ? new Date(+only.slice(0, 4), only.slice(5, 7) - 1, +only.slice(8)) : at;
    var shut = at <= now, n = Math.round((utc(on) - utc(now)) / 864e5), inBeijing = at.getTimezoneOffset() === -480;
    box.classList.toggle('shut', shut);
    $$('[data-left]', box).forEach((e) => { e.textContent = shut ? U('shut', { w: day(on) }) : n > 1 ? U('left', { n: n }) : U(n === 1 ? 'tomorrow' : 'today'); });
    $$('[data-when]', box).forEach((e) => {
      var t = two(at.getHours()) + ':' + two(at.getMinutes()), w = day(at, e.hasAttribute('data-year'));
      e.textContent = ZH ? U(inBeijing ? 'beijing' : 'here') + ' ' + w + ' ' + t : t + ' ' + U('here') + ', ' + w;
    });
    $$('[data-theirs]', box).forEach((e) => { e.hidden = at.getTimezoneOffset() === -e.getAttribute('data-theirs'); }); // the host's own hour, when it is another one
    return shut;
  }

  /* ---------- a line with room for one: whichever closes first and is still open, else the plain way in ---------- */
  $$('[data-so-strip]').forEach((s) => {
    var open = $$('a[data-closes]', s).filter((a) => !tell(a)), plain = $$('[data-plain]', s)[0];
    $$('a[data-closes]', s).forEach((a) => { a.hidden = a !== open[0]; });
    if (plain) plain.hidden = open.length > 0;
  });

  /* ---------- the list: what has closed goes down to the closed ones, the latest first ---------- */
  var live = $$('[data-so-live]')[0], past = $$('[data-so-past]')[0];
  $$('article[data-closes]').forEach((a) => {
    if (!tell(a) || !live || !live.contains(a)) return;
    past.insertBefore(a, past.querySelector('article')); past.hidden = false; live.hidden = !live.querySelector('article');
  });

  /* ---------- back to a wish here: the words are already written, and can be changed there. The line under a wish is kept together with that
     wish, so that it never ends up under another one; what is put in here cannot be taken back out ---------- */
  $$('a[data-wish]').forEach((a) => a.addEventListener('click', () => {
    try { var w = a.getAttribute('data-wish'); sessionStorage.setItem('cl-wish', w); sessionStorage.setItem('cl-wish-line', w + '\n' + (a.getAttribute('data-wish-line') || '')); } catch (e) { /* no session storage: the form opens empty */ }
  }));
})();
