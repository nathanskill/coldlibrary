/* Cold Library — the rooms of 2026-12-28 (site/src/forever.mjs): today's date and page, the two faces of the front
   page, the slip for a thought, the certificate for the prize. No request of any kind; what a visitor writes goes into
   a picture, and for a thought into the link after "#", which browsers never send. Nothing is stored. */
(() => {
  'use strict';
  var d = document, b = d.body, ZH = b.getAttribute('data-lang') === 'zh', now = new Date(), Y = now.getFullYear(), FIRST = 2027;
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function T(en, zh) { return ZH ? zh : en; }
  function $(s, e) { return (e || d).querySelector(s); }
  function $$(s, e) { return [].slice.call((e || d).querySelectorAll(s)); }
  function base(p) { return (ZH ? '' : '/en') + (p ? '/' + p : ZH ? '/' : ''); }

  /* ---------- the date and today's page; nine places only on the hundred-million-year page ---------- */
  function nine(y) { var s = String(y).padStart(9, '0'), n = s.search(/[1-9]/); return [s.slice(0, n), s.slice(n)]; }
  function setNine(el, y) { if (!el.closest('.fv-now')) { el.textContent = y; return; } var p = nine(y); el.textContent = ''; var u = d.createElement('u'); u.textContent = p[0]; el.append(u, p[1]); }
  function utc(x) { return Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()); }
  // Page 1 is 1 January. 29 February has no page of its own: that day keeps the page before it.
  function pageOf(x) {
    var n = Math.round((utc(x) - Date.UTC(x.getFullYear(), 0, 1)) / 864e5) + 1, leap = new Date(x.getFullYear(), 1, 29).getMonth() === 1;
    return leap && n > 59 ? n - 1 : n;
  }
  var before = now < new Date(FIRST, 0, 1), today = before ? 0 : pageOf(now), wait = Math.round((Date.UTC(FIRST, 0, 1) - utc(now)) / 864e5);
  function dayText(x) { return ZH ? ' 年 ' + (x.getMonth() + 1) + ' 月 ' + x.getDate() + ' 日' : ' ' + x.getDate() + ' ' + MONTHS[x.getMonth()]; }
  $$('.fv-today, .fv-now').forEach((box) => { var y = $('[data-y9]', box), t = $('[data-date]', box); if (y) setNine(y, Y); if (t) t.textContent = (ZH ? '' : ',') + dayText(now); });
  $$('[data-today-short]').forEach((x) => { x.textContent = ZH ? (now.getMonth() + 1) + ' 月 ' + now.getDate() + ' 日' : now.getDate() + ' ' + MONTHS[now.getMonth()]; });
  $$('[data-today]').forEach((a) => {
    var go = $('[data-today-go]', a);
    if (before) { go.textContent = T('Page 1 opens in ' + wait + (wait === 1 ? ' day' : ' days') + ' →', '还有 ' + wait + ' 天，翻开第 1 页 →'); return; }
    a.setAttribute('href', base('page/' + today)); go.textContent = T('Turn to page ' + today + ' →', '翻开第 ' + today + ' 页 →');
  });
  // Works and thoughts that are still going gain a year every year.
  $$('[data-since]').forEach((x) => { var s = +x.getAttribute('data-since'), n = Math.max(Y, FIRST) - s - (s < 0 ? 1 : 0); x.textContent = ZH ? n : n.toLocaleString('en'); });
  // The front page has two faces. They take turns, a day each (1 January 2027 is the first face's).
  var faces = $$('.fv-front > .fv-face');
  if (faces.length === 2 && Math.abs(Math.round((utc(now) - Date.UTC(FIRST, 0, 1)) / 864e5)) % 2 === 1) {
    var front = faces[0].parentNode, a = faces[0], z = faces[1];
    front.insertBefore(z, a); front.appendChild(a);
    // one h1, always the first face
    [[z, 'h1'], [a, 'h2']].forEach((p) => { var h = $('.fv-h', p[0]), n = d.createElement(p[1]); n.className = h.className; n.innerHTML = h.innerHTML; h.replaceWith(n); });
  }

  /* ---------- paintings or AI pictures: one switch for all, kept on this device ---------- */
  var root = d.documentElement;
  function art() { var ai = root.getAttribute('data-art') === 'ai'; $$('[data-art-switch]').forEach((x) => { x.setAttribute('aria-pressed', ai ? 'true' : 'false'); }); }
  $$('[data-art-switch]').forEach((x) => { x.addEventListener('click', () => {
    var ai = root.getAttribute('data-art') !== 'ai'; if (ai) root.setAttribute('data-art', 'ai'); else root.removeAttribute('data-art');
    try { if (ai) localStorage.setItem('cl-art', 'ai'); else localStorage.removeItem('cl-art'); } catch (e) { /* blocked: the choice lasts for this page */ }
    art();
  }); }); art();

  /* ---------- the shelf and the daily page ---------- */
  $$('.fv-cal a').forEach((c) => { var n = +c.getAttribute('data-n'); if (Y > FIRST || n < today) c.classList.add('open'); if (n === today) { c.classList.remove('open'); c.classList.add('now'); } if (!c.classList.length) c.setAttribute('tabindex', '-1'); });
  var note = $('[data-cal-note]'); if (note) note.textContent = before ? T('Page 1 opens on 1 January ' + FIRST + ', in ' + wait + (wait === 1 ? ' day.' : ' days.'), '第 1 页，' + FIRST + ' 年 1 月 1 日翻开，还有 ' + wait + ' 天。') : T('Today is page ' + today + '.', '今天是第 ' + today + ' 页。');
  var sheet = $('[data-page]');
  if (sheet) {
    var n = +sheet.getAttribute('data-page'), y9 = $('.fv-turn [data-y9]'); if (y9 && Y > FIRST) setNine(y9, n <= today ? Y : Y - 1);
    if (Y <= FIRST && n > today && location.hash !== '#early') { $('[data-early]').hidden = false; $('[data-sheet]').hidden = true; }
    if (Y <= FIRST && n >= today) { var nx = $('[data-next]'); if (nx) nx.textContent = n === today ? T('tomorrow', '明天见') : ''; }
  }

  /* ---------- words that should not go on a slip (the same rules as the Eternal Room; judged here, never reported) ---------- */
  var HARM_ZH = /自[杀殺]|[轻輕]生|[寻尋]死|去死|求死|想死(?!你|妳|他|她|它|我了|[这這那]|[个個]?人)|不想(?:再)?活|活不下去|活[着著][没沒](?:意思|意[义義])|[结結]束(?:自己|生命|我的生命|[这這][条條]命)|了[结結断斷](?:自己|生命|此生)|自[残殘]|自[伤傷]|[伤傷]害自己|割腕|跳[楼樓]|上吊|[烧燒]炭|死了算了|一死了之|[离離][开開][这這][个個]?(?:世界|人世)|[从從]世界上消失/;
  var HARM_EN = /\bsuicid|\bkill(?:ing)? my ?self\b|\bkms\b|\bend(?:ing)? (?:my (?:own )?life|it all)\b|\btak(?:e|ing) my (?:own )?life\b|\b(?:want|wish|ready|going) to die\b|\bwanna die\b|\bwish i (?:was|were) dead\b|\bbetter off dead\b|\b(?:do not|don t|not) (?:want|wanna) (?:to )?(?:live(?= any| like this| $|$)|be alive|exist|wake up)\b|\bself ?harm|\b(?:hurt|hurting|cut|cutting|harm|harming|hang|hanging) my ?self\b|\bno reason to live\b|\boverdos/;
  function harm(s) { return HARM_ZH.test(s.replace(/[\s\p{P}\p{S}]/gu, '')) || HARM_EN.test(' ' + s.toLowerCase().replace(/[^a-z]+/g, ' ') + ' '); }
  var care = $('[data-care]'), out = $('[data-out]');

  /* ---------- pictures: 1080 × 1632, white paper, the same in either theme ---------- */
  var W = 1080, H = 1632, X = 92, INK = '#13222B', MU = '#55666E', ICE = '#3A7B93', SEAL = '#A33B2C';
  var DISP = '"Source Serif 4","Cold Song","Songti SC","Noto Serif CJK SC","Source Han Serif SC","SimSun",serif', TEXT = '"Source Serif 4","Cold Song Text","Songti SC","Noto Serif CJK SC","Source Han Serif SC","SimSun",serif';
  // What visitors type is set in one face from start to finish: the system's own.
  var OWN = '"Source Serif 4","Songti SC","Noto Serif CJK SC","Source Han Serif SC","SimSun",serif', WT = ZH ? '900 ' : '640 ';
  function wrap(g, text, width) {
    var lines = [], line = '';
    (text.match(/\n|[ \t]+|[⺀-鿿豈-﫿＀-￯][、。！），：；？》」』”’]*|[^\s⺀-鿿豈-﫿＀-￯]+/g) || []).forEach((w) => {
      if (w === '\n') { lines.push(line); line = ''; return; }
      if (g.measureText(line + w).width <= width || !line.trim()) line = line ? line + w : w.trimStart(); else { lines.push(line.trimEnd()); line = w.trimStart(); }
      while (g.measureText(line).width > width) { var c = Array.from(line), k = c.length - 1; while (k > 1 && g.measureText(c.slice(0, k).join('')).width > width) k--; lines.push(c.slice(0, k).join('')); line = c.slice(k).join(''); }
    });
    if (line.trim()) lines.push(line.trimEnd());
    return lines;
  }
  function block(g, text, weight, face, size, min, lh, width, max) {
    var l; do { g.font = weight + size + 'px ' + face; l = wrap(g, text, width); size -= 2; } while (l.length > max && size > min);
    size += 2; var w = width; while (l.length > 1 && w > width * .5) { var t = wrap(g, text, w - 20); if (t.length > l.length) break; l = t; w -= 20; }
    return { lines: l, size: size, h: l.length * size * lh, lh: lh, font: weight + size + 'px ' + face };
  }
  function center(g, bl, y, color) { g.font = bl.font; g.fillStyle = color; g.textAlign = 'center'; bl.lines.forEach((s, i) => { g.fillText(s, W / 2, y + bl.size + i * bl.size * bl.lh); }); return y + bl.h; }
  function paths(g, svg, x, y, w) {
    var vb = svg.viewBox.baseVal, k = w / vb.width; g.save(); g.translate(x - vb.x * k, y - vb.y * k); g.scale(k, k);
    // Read the transforms off the markup: getCTM() means different things in different browsers.
    $$('path', svg).forEach((p) => {
      var chain = []; for (var e = p; e && e !== svg; e = e.parentNode) chain.unshift(e);
      g.save(); chain.forEach((e) => { var t = e.transform && e.transform.baseVal.numberOfItems ? e.transform.baseVal.consolidate() : null; if (t) { var q = t.matrix; g.transform(q.a, q.b, q.c, q.d, q.e, q.f); } });
      g.fill(new Path2D(p.getAttribute('d'))); g.restore();
    });
    g.restore();
  }
  function paper(right) {
    var c = d.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H;
    g.fillStyle = '#F4F6F4'; g.fillRect(0, 0, W, H); g.textBaseline = 'alphabetic'; g.fillStyle = INK;
    paths(g, $('.fv-word'), X, 78, 216);
    g.font = '400 32px ' + TEXT; g.fillStyle = MU; g.textAlign = 'left'; g.fillText('Cold Library', X + 236, 116); g.textAlign = 'right'; g.fillText(right, W - X, 116);
    g.fillStyle = INK; g.fillRect(X, 152, W - 2 * X, 2);
    return [c, g];
  }
  function title(g, zh, en, y) { g.textAlign = 'center'; g.fillStyle = INK; g.font = WT + '58px ' + DISP; if ('letterSpacing' in g) g.letterSpacing = ZH ? '16px' : '0px'; g.fillText(T(en, zh), W / 2 + (ZH ? 8 : 0), y); if ('letterSpacing' in g) g.letterSpacing = '0px'; }
  function seal(g) { var s = $('.fv-seal'), z = 128, x = W - X - z, y = H - 92 - z; g.fillStyle = SEAL; g.fillRect(x, y, z, z); g.fillStyle = '#EEF2F1'; paths(g, s, x, y, z); }
  function dateOn(g, x, y, s, pre) { // s: YYYYMMDD
    var y4 = ['', s.slice(0, 4)], rest = ZH ? ' 年 ' + (+s.slice(4, 6)) + ' 月 ' + (+s.slice(6)) + ' 日' : ', ' + (+s.slice(6)) + ' ' + MONTHS[+s.slice(4, 6) - 1];
    g.textAlign = 'left'; g.font = '400 31px ' + TEXT; g.fillStyle = MU; if (pre) { g.fillText(pre, x, y); x += g.measureText(pre).width + 8; }
    g.globalAlpha = .38; g.fillText(y4[0], x, y); g.globalAlpha = 1; x += g.measureText(y4[0]).width; g.fillStyle = INK; g.fillText(y4[1], x, y); x += g.measureText(y4[1]).width; g.fillStyle = MU; g.fillText(rest, x, y);
  }
  function small(g, l, y) { g.textAlign = 'left'; g.font = '400 31px ' + TEXT; g.fillStyle = MU; l.forEach((s, i) => { g.fillText(s, X, y + i * 52); }); }
  function daysBetween(p, q) { var f = (s) => Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6)); return Math.round((f(q) - f(p)) / 864e5); }
  var blob = null, url = '', file = 'cold-library.png';
  function ready() { return d.fonts && d.fonts.load ? Promise.all(['900 40px "Cold Song"', '400 32px "Cold Song Text"', '400 32px "Source Serif 4"'].map((f) => d.fonts.load(f, ZH ? '显化永恒奖代领书馆里不存底哪天成了带着它回来' : 'Aa').catch(() => 0))) : Promise.resolve(); }
  function show(c, name) {
    c.toBlob((x) => {
      blob = x; file = name; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(x);
      var i = $('[data-img]'); i.src = url; i.alt = T('Your slip, as a picture', '你领到的那张纸'); out.hidden = false; said('');
      out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 'image/png');
  }
  function said(s) { var x = $('[data-said]'); if (x) x.textContent = s; }
  if (out) $('[data-save]').addEventListener('click', () => {
    if (!blob) return;
    var f = typeof File === 'function' ? new File([blob], file, { type: 'image/png' }) : null;
    if (f && navigator.canShare && navigator.canShare({ files: [f] }) && matchMedia('(pointer: coarse)').matches) { navigator.share({ files: [f] }).catch(() => {}); return; }
    var a = d.createElement('a'); a.href = url; a.download = file; b.appendChild(a); a.click(); a.remove(); said(T('Saved. On a phone you can also press and hold the picture.', '存好了。手机上也可以长按图片存。'));
  });
  function stamp(x) { return '' + x.getFullYear() + ('0' + (x.getMonth() + 1)).slice(-2) + ('0' + x.getDate()).slice(-2); }

  /* ---------- a thought: #1.<base64url of [day, text]>[.<day it happened>] ---------- */
  var form = $('[data-slip]'), back = $('[data-back]'), MAX = 120, th = null;
  function enc(t) { var u = new TextEncoder().encode(JSON.stringify([t.on, t.text])), s = ''; u.forEach((x) => { s += String.fromCharCode(x); }); return '#1.' + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') + (t.done ? '.' + t.done : ''); }
  function dec(h) {
    try {
      var m = /^#1\.([\w-]+)(?:\.(\d{8}))?$/.exec(h); if (!m) return null;
      var s = atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), a = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(s, (c) => c.charCodeAt(0))));
      return Array.isArray(a) && a.length === 2 && /^\d{8}$/.test(a[0]) && typeof a[1] === 'string' && a[1] && a[1].length <= MAX ? { on: a[0], text: a[1], done: m[2] || '' } : null;
    } catch (e) { return null; }
  }
  function slip() {
    ready().then(() => {
      var p = paper(th.done ? T('come true', '成真') : T('a thought', '起念')), g = p[1], L = X, R = W - X, y = 1130;
      title(g, '显化', 'Make It Real', 330);
      var bl = block(g, th.text, ZH ? '700 ' : '640 ', OWN, 92, 46, 1.55, W - 2 * X, 5);
      center(g, bl, 400 + (620 - bl.h) / 2, INK);
      g.fillStyle = ICE; g.fillRect(L, y - 20, 5, 40); g.strokeStyle = ICE; g.lineWidth = 7;
      if (th.done) { g.beginPath(); g.moveTo(L, y); g.lineTo(R, y); g.stroke(); g.fillRect(R - 5, y - 20, 5, 40); } else { g.setLineDash([16, 13]); g.beginPath(); g.moveTo(L + 8, y); g.lineTo(R, y); g.stroke(); g.setLineDash([]); }
      dateOn(g, L, y + 74, th.on, T('From', '起念'));
      if (th.done) { dateOn(g, L, y + 128, th.done, T('Real', '成真')); g.textAlign = 'right'; g.fillStyle = INK; g.font = WT + '40px ' + DISP; var n = daysBetween(th.on, th.done); g.fillText(T(n.toLocaleString('en') + (n === 1 ? ' day' : ' days'), '走了 ' + n + ' 天'), R, y + 128); }
      else { g.textAlign = 'right'; g.fillStyle = MU; g.fillText(T('Real ________', '成真 ＿＿＿＿'), R, y + 74); }
      small(g, th.done ? T(['It was only a thought once.'], ['起先只是一个念头。']) : T(['The library keeps no copy.', 'When it comes true, bring it back.'], ['馆里不存底。', '哪天成了，带着它回来。']), H - 92 - (th.done ? 6 : 58)); seal(g);
      show(p[0], 'cold-library-' + (th.done || th.on) + '.png');
    });
  }
  function route() {
    th = form ? dec(location.hash) : null; if (!form) return;
    form.hidden = !!th; back.hidden = !th || !!th.done; care.hidden = true; if (!th) { out.hidden = true; return; }
    if (harm(th.text)) { form.hidden = false; back.hidden = true; th = null; care.hidden = false; return; }
    $('[data-back-text]').textContent = th.text; var n = daysBetween(th.on, stamp(now));
    $('[data-back-since]').textContent = T('Written down ' + (n === 0 ? 'today' : n + (n === 1 ? ' day ago' : ' days ago')) + '.', n === 0 ? '今天写下的。' : '写下 ' + n + ' 天了。'); slip();
  }
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault(); var s = form.elements.text.value.replace(/\s+/g, ' ').trim(); if (!s) { form.elements.text.focus(); return; }
      if (harm(s)) { care.hidden = false; out.hidden = true; care.scrollIntoView({ block: 'nearest' }); return; }
      care.hidden = true; th = { on: stamp(new Date()), text: s, done: '' }; history.replaceState(null, '', location.pathname + enc(th)); slip();
    });
    $('[data-done]').addEventListener('click', () => { th.done = stamp(new Date()); history.replaceState(null, '', location.pathname + enc(th)); back.hidden = true; slip(); });
    $('[data-again]').addEventListener('click', () => { history.replaceState(null, '', location.pathname); route(); form.reset(); form.elements.text.focus(); });
    $('[data-copy]').addEventListener('click', () => { if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(() => { said(T('Copied. Keep it somewhere you will find it.', '复制好了，存到你找得到的地方。')); }, () => { said(location.href); }); else said(location.href); });
    addEventListener('hashchange', route); route();
    // The other language opens the same slip.
    $$('[data-switch-lang]').forEach((a) => { a.addEventListener('click', () => { a.href = a.href.split('#')[0] + location.hash; }); });
  }

  /* ---------- accepting the prize for someone who cannot come ---------- */
  var acc = $('[data-accept]');
  if (acc) acc.addEventListener('submit', (e) => {
    e.preventDefault(); var A = (k) => acc.getAttribute('data-' + k), who = acc.elements.who.value.trim(), s = acc.elements.text.value.replace(/\s+/g, ' ').trim();
    if (!who) { acc.elements.who.focus(); return; }
    if (harm(s) || harm(who)) { care.hidden = false; out.hidden = true; return; }
    care.hidden = true;
    ready().then(() => {
      var p = paper(T(MONTHS[+A('month') - 1] + ' ' + A('year'), A('year') + ' 年 ' + A('month') + ' 月')), g = p[1];
      title(g, '永恒奖代领书', 'Accepted for the author', 330);
      var y = center(g, { lines: [T(A('work-en'), A('work'))], size: ZH ? 150 : 104, lh: 1.25, h: ZH ? 188 : 140, font: WT + (ZH ? 150 : 104) + 'px ' + DISP }, 400, INK);
      y = center(g, { lines: [T(A('by-en'), A('by')) + '　' + A('life')], size: 38, lh: 1.5, h: 60, font: '400 38px ' + TEXT }, y + 14, MU);
      if (s) y = center(g, block(g, s, ZH ? '400 ' : '400 ', OWN, 50, 34, 1.6, W - 2 * X - 40, 3), y + 60, INK);
      var ny = 1190; g.font = (ZH ? '700 ' : '640 ') + '56px ' + OWN; var nw = g.measureText(who).width; g.font = '400 42px ' + TEXT; var tail = T('accepts it', '代领'), tw = g.measureText(tail).width, lw = Math.max(nw + 60, 340), x0 = (W - lw - 24 - tw) / 2;
      g.textAlign = 'center'; g.fillStyle = INK; g.font = (ZH ? '700 ' : '640 ') + '56px ' + OWN; g.fillText(who, x0 + lw / 2, ny); g.fillRect(x0, ny + 20, lw, 3); g.textAlign = 'left'; g.font = '400 42px ' + TEXT; g.fillText(tail, x0 + lw + 24, ny);
      center(g, block(g, T('The author can no longer come. I have read it, and I accept it for them.', '他领不到了。我读过，替他收下。'), '400 ', TEXT, 34, 28, 1.55, W - 2 * X - 60, 2), ny + 56, MU);
      small(g, [T('No money. Never taken back.', '没有奖金。给了不收回。')], H - 150); dateOn(g, X, H - 98, stamp(new Date()), ''); seal(g);
      show(p[0], 'cold-library-prize-' + A('year') + '-' + ('0' + A('month')).slice(-2) + '.png');
    });
  });
})();
