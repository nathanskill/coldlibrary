/* Cold Library — The Eternal Room 永恒屋 (2026-12-18). Makes no request of any kind. The note is written into the
   link after "#", which browsers never send to a server, and it is kept nowhere else. The opening day is a promise
   kept by this page, not a lock: whoever can decode the link can read it early, and the page says so. */
(() => {
  'use strict';
  var d = document, ZH = d.body.getAttribute('data-lang') === 'zh', MAX = 140;
  function $(s) { return d.querySelector(s); }
  function $$(s) { return [].slice.call(d.querySelectorAll(s)); }
  function T(en, zh) { return ZH ? zh : en; }
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var OUT = { y: T('It happened', '成了'), n: T('Not this time', '没成'), x: T('I stopped wanting it', '早就不想要了') };
  var note = null, cardBlob = null, cardUrl = '';

  /* ---------- days: the visitor's own calendar day, written YYYYMMDD ---------- */
  function pad(n) { return ('0' + n).slice(-2); }
  function ymd(x) { return x.getFullYear() + pad(x.getMonth() + 1) + pad(x.getDate()); }
  function parts(s) { return [+s.slice(0, 4), +s.slice(4, 6), +s.slice(6, 8)]; }
  function isDay(s) { if (!/^20\d{6}$/.test(s)) return false; var p = parts(s), x = new Date(p[0], p[1] - 1, p[2]); return ymd(x) === s; }
  function say(s) { var p = parts(s); return ZH ? p[0] + ' 年 ' + p[1] + ' 月 ' + p[2] + ' 日' : p[2] + ' ' + MONTHS[p[1] - 1] + ' ' + p[0]; }
  function daysTo(s) { var p = parts(s), n = parts(ymd(new Date())); return Math.round((Date.UTC(p[0], p[1] - 1, p[2]) - Date.UTC(n[0], n[1] - 1, n[2])) / 86400000); }
  // Same day of the month, or the month's last day (31 January + 1 month = 28 or 29 February).
  function addMonths(x, m) { var last = new Date(x.getFullYear(), x.getMonth() + m + 1, 0).getDate(); return new Date(x.getFullYear(), x.getMonth() + m, Math.min(x.getDate(), last)); }

  /* ---------- the link: #1.<base64url of [sealed, opens, wish, snag]>[.<outcome>]; opens is empty when there is no day ---------- */
  function encode(n) {
    var b = new TextEncoder().encode(JSON.stringify([n.sealed, n.opens, n.wish, n.snag])), s = '';
    for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return '#1.' + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') + (n.out ? '.' + n.out : '');
  }
  function decode(hash) {
    try {
      var m = /^#1\.([\w-]+)(?:\.([ynx]))?$/.exec(hash); if (!m) return null;
      var s = atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), b = new Uint8Array(s.length);
      for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
      var a = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(b));
      if (!Array.isArray(a) || a.length !== 4 || !a.every((x) => typeof x === 'string') || !isDay(a[0]) || (a[1] && !isDay(a[1]))) return null;
      if (!a[2] || a[2].length > MAX || a[3].length > MAX) return null;
      return { sealed: a[0], opens: a[1], wish: a[2], snag: a[3], out: m[2] || '' };
    } catch (e) { return null; }
  }
  function link() { return location.origin + location.pathname + encode({ sealed: note.sealed, opens: note.opens, wish: note.wish, snag: note.snag, out: note.opens ? '' : note.out }); }
  // The sealed link replaces the address, so a refresh, the history and a bookmark all keep it.
  function keep() { history.replaceState(null, '', location.pathname + encode(note)); langLinks(); }
  function langLinks() { $$('[data-switch-lang]').forEach((a) => { a.setAttribute('href', a.getAttribute('href').split('#')[0] + location.hash); }); }

  /* ---------- signs of self-harm: judged here, in the browser, and never reported ---------- */
  var HARM_ZH = /自[杀殺]|[轻輕]生|[寻尋]死|去死|求死|想死(?!你|妳|他|她|它|我了|[这這那]|[个個]?人)|不想(?:再)?活|活不下去|活[着著][没沒](?:意思|意[义義])|[结結]束(?:自己|生命|我的生命|[这這][条條]命)|了[结結断斷](?:自己|生命|此生)|自[残殘]|自[伤傷]|[伤傷]害自己|割腕|跳[楼樓]|上吊|[烧燒]炭|死了算了|一死了之|[离離][开開][这這][个個]?(?:世界|人世)|[从從]世界上消失/;
  var HARM_EN = /\bsuicid|\bkill(?:ing)? my ?self\b|\bkms\b|\bend(?:ing)? (?:my (?:own )?life|it all)\b|\btak(?:e|ing) my (?:own )?life\b|\b(?:want|wish|ready|going) to die\b|\bwanna die\b|\bwish i (?:was|were) dead\b|\bbetter off dead\b|\b(?:do not|don t|not) (?:want|wanna) (?:to )?(?:live(?= any| like this| $|$)|be alive|exist|wake up)\b|\bself ?harm|\b(?:hurt|hurting|cut|cutting|harm|harming|hang|hanging) my ?self\b|\bno reason to live\b|\boverdos/;
  function harm(s) {
    var zh = s.replace(/[\s\p{P}\p{S}]/gu, ''), en = ' ' + s.toLowerCase().replace(/[^a-z]+/g, ' ') + ' ';
    return HARM_ZH.test(zh) || HARM_EN.test(en);
  }

  /* ---------- which panel ---------- */
  function show(name, focus) {
    $$('[data-cr]').forEach((x) => { x.hidden = x.getAttribute('data-cr') !== name; });
    d.body.setAttribute('data-cr-at', name);
    if (focus) { window.scrollTo(0, 0); var h = $('[data-cr="' + name + '"] h2'); if (h) h.focus({ preventScroll: true }); }
  }
  function ice(fresh) {
    var n = note.opens ? daysTo(note.opens) : 0;
    $('[data-cr-ics]').hidden = !note.opens; $('[data-cr-look]').hidden = !!note.opens;
    $('[data-cr-ice-title]').textContent = !note.opens ? T('Kept.', '留下了。') : fresh ? T('Sealed.', '封好了。') : T('Still sealed.', '还封着。');
    $('[data-cr-ice-sub]').textContent = !note.opens ? T('There is no opening day. Come back any time with your link.', '没有开封日，随时凭链接回来看。') : fresh ? T('Opens on ' + say(note.opens) + '.', say(note.opens) + '拆。')
      : T('Opens on ' + say(note.opens) + ', in ' + n + (n === 1 ? ' day' : ' days') + '. This page waits until then. That is an agreement, not a lock: anyone who knows how can read the link early.', say(note.opens) + '拆，还有 ' + n + ' 天。没到日子这里不拆。这是约定，不是锁，懂技术的人能提前看到。');
    said(''); $('[data-cr-manual]').hidden = true;
    show('ice', fresh);
  }
  function opened(focus) {
    $('[data-cr-wish]').textContent = note.wish;
    $('[data-cr-snag]').textContent = note.snag;
    $('[data-cr-snag-row]').hidden = !note.snag;
    $$('[name="outcome"]').forEach((r) => { r.checked = r.value === note.out; });
    $('[data-cr-since]').textContent = note.opens ? '' : T('Left here on ' + say(note.sealed), say(note.sealed) + '留下的');
    $('[data-cr-card]').hidden = true; $('[data-cr-save]').hidden = true; said('');
    $('[data-cr-stay]').hidden = !note.opens; $('[data-cr="open"] [data-cr-copy]').hidden = !!note.opens;
    show('open', focus);
    if (note.out) card();
  }
  function route() {
    note = location.hash.length > 1 ? decode(location.hash) : null;
    langLinks();
    if (location.hash.length > 1 && /^#\d/.test(location.hash) && !note) return show('bad');
    if (!note) return show('write');
    if (!note.opens) return opened(false);
    if (daysTo(note.opens) > 0) { note.out = ''; return ice(false); }
    if (note.out) return opened(false);
    $('[data-cr-due-sub]').textContent = T('Sealed on ' + say(note.sealed) + '.', say(note.sealed) + '封的。');
    show('due');
  }

  /* ---------- write and seal ---------- */
  var form = $('form[data-cr]');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    var w = form.elements.wish, s = form.elements.snag, wish = w.value.trim(), snag = s.value.trim();
    if (!wish) { w.value = ''; w.reportValidity(); return; }
    if (harm(wish) || harm(snag)) return show('care', true);
    var now = new Date(), m = +form.elements.months.value;
    note = { sealed: ymd(now), opens: m ? ymd(addMonths(now, m)) : '', wish: wish, snag: snag, out: '' };
    keep(); form.reset(); ice(true);
  });
  $('[data-cr-back]').addEventListener('click', () => { show('write'); form.elements.wish.focus(); });

  /* ---------- calendar and link ---------- */
  // RFC 5545: CRLF, escaped text, lines folded at 75 octets. 09:00 in whatever time zone the reader is in that day.
  function fold(line) {
    var out = '', n = 0;
    Array.from(line).forEach((c) => { var k = new TextEncoder().encode(c).length; if (n + k > 73) { out += '\r\n '; n = 1; } out += c; n += k; });
    return out;
  }
  function ics() {
    var t = (s) => s.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n');
    var title = T('The Eternal Room: open your sealed note', '永恒屋：到日子了，去拆那一句'), u = link();
    var id = [].map.call(crypto.getRandomValues(new Uint8Array(8)), (x) => ('0' + x.toString(16)).slice(-2)).join('');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Cold Library//Eternal Room//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
      'UID:' + id + '@coldlibrary.com', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''),
      'DTSTART:' + note.opens + 'T090000', 'DTEND:' + note.opens + 'T091500', 'SUMMARY:' + t(title), 'DESCRIPTION:' + t(u), 'URL:' + u, 'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + t(title), 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
  }
  function download(blob, name) {
    var u = URL.createObjectURL(blob), a = d.createElement('a');
    a.href = u; a.download = name; d.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => { URL.revokeObjectURL(u); }, 60000);
  }
  function said(s) { $$('[data-cr-said]').forEach((x) => { x.textContent = s; }); }
  $('[data-cr-ics]').addEventListener('click', () => {
    download(new Blob([ics()], { type: 'text/calendar;charset=utf-8' }), 'eternal-room-' + note.opens + '.ics');
    said(T('Open the downloaded file to add the day.', '打开刚下载的文件，就加进日历了。'));
  });
  function byHand() { ice(true); var b = $('[data-cr-manual]'), i = $('#cr-link'); i.value = link(); b.hidden = false; i.focus(); i.select(); }
  $$('[data-cr-copy]').forEach((c) => { c.addEventListener('click', () => {
    if (!navigator.clipboard) return byHand();
    navigator.clipboard.writeText(link()).then(() => { said(T('Copied. Put it somewhere you will find it.', '复制好了，存到你找得到的地方。')); }, byHand);
  }); });
  $('[data-cr-look]').addEventListener('click', () => { opened(true); });
  // Keeping an opened note: the same words and outcome, in a link without a day.
  $('[data-cr-stay]').addEventListener('click', () => { note.opens = ''; keep(); ice(true); });

  /* ---------- open, and the card ---------- */
  $('[data-cr-open]').addEventListener('click', () => { if (note && note.opens && daysTo(note.opens) <= 0) opened(true); });
  $$('[name="outcome"]').forEach((r) => { r.addEventListener('change', () => { note.out = r.value; keep(); card(); }); });
  $('[data-cr-again]').addEventListener('click', (e) => { e.preventDefault(); history.pushState(null, '', location.pathname); route(); window.scrollTo(0, 0); });

  // Break text into lines that fit: between any two Han characters, at spaces otherwise; closing marks never start a line.
  function wrap(g, text, width) {
    var lines = [], line = '';
    (text.match(/\n|[ \t]+|[⺀-鿿豈-﫿＀-￯][、。！），：；？》」』”’]*|[^\s⺀-鿿豈-﫿＀-￯]+/g) || []).forEach((w) => {
      if (w === '\n') { lines.push(line); line = ''; return; }
      if (g.measureText(line + w).width <= width || !line.trim()) line = line ? line + w : w.trimStart();
      else { lines.push(line.trimEnd()); line = w.trimStart(); }
      while (g.measureText(line).width > width) { var c = Array.from(line), k = c.length - 1; while (k > 1 && g.measureText(c.slice(0, k).join('')).width > width) k--; lines.push(c.slice(0, k).join('')); line = c.slice(k).join(''); }
    });
    if (line.trim()) lines.push(line.trimEnd());
    return lines;
  }
  // The night-lake palette of 01-tokens.css; a saved picture looks the same in either theme.
  function draw() {
    var c = d.createElement('canvas'), g = c.getContext('2d'), W = 1080, H = 1440, X = 96, w = W - 2 * X;
    var css = getComputedStyle(d.body), SERIF = css.getPropertyValue('--f-serif-base') || 'serif', SANS = css.getPropertyValue('--f-sans-base') || 'sans-serif';
    c.width = W; c.height = H;
    g.fillStyle = '#0E1417'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(230,236,239,0.24)'; g.lineWidth = 2; g.strokeRect(40, 40, W - 80, H - 80);
    // the library on the lake, as in the logo
    g.save(); g.translate(X - 6, 92); g.scale(2.6, 2.6); g.strokeStyle = '#E6ECEF'; g.lineWidth = 1.3; g.lineCap = 'round';
    ['M3 7h34', 'M5 7v11h30V7', 'M5 11.5h30', 'M11 11.5V18M17 11.5V18M23 11.5V18M29 11.5V18', 'M1 21.5h38', 'M6 24.5h28M11 27h18'].forEach((p, i) => { g.globalAlpha = [1, 1, .55, .7, 1, .4][i]; g.stroke(new Path2D(p)); });
    g.globalAlpha = 1; g.fillStyle = '#F2A04E'; g.fillRect(23.6, 12.6, 4.8, 4.6); g.restore();
    g.textBaseline = 'alphabetic'; g.fillStyle = '#A9B4B9'; g.font = '400 32px ' + SANS;
    g.fillText(T('Cold Library  ·  The Eternal Room', '冷冻图书馆  ·  永恒屋'), X + 122, 142);
    // The largest size that fits, then the narrowest measure with the same number of lines, so no last line is one character.
    function block(text, font, size, min, lh, maxH) {
      var l, m, n, k;
      for (;; size -= 4) { g.font = '400 ' + size + 'px ' + font; l = wrap(g, text, w); if (l.length * size * lh <= maxH || size <= min) break; }
      for (n = l.length, k = w - size / 2; n > 1 && k > w / 2 && (m = wrap(g, text, k)).length === n; k -= size / 2) l = m;
      return { l: l, size: size, step: size * lh, h: l.length * size * lh };
    }
    function put(b, font, color, y) { g.font = '400 ' + b.size + 'px ' + font; g.fillStyle = color; b.l.forEach((s, i) => { g.fillText(s, X, y + b.step * i + b.size); }); return y + b.h; }
    var y = 250;
    g.font = '400 30px ' + SANS; g.fillStyle = '#7F8B91'; g.fillText(T('I wanted', '当时想要'), X, y + 30);
    y = put(block(note.wish, SERIF, 76, 36, 1.42, 470), SERIF, '#E6ECEF', y + 62) + 56;
    if (note.snag) { g.font = '400 30px ' + SANS; g.fillStyle = '#7F8B91'; g.fillText(T('What I thought might get in the way', '当时觉得会卡在'), X, y + 30);
    put(block(note.snag, SERIF, 44, 28, 1.5, 250), SERIF, '#A9B4B9', y + 54); }
    g.strokeStyle = 'rgba(230,236,239,0.24)'; g.beginPath(); g.moveTo(X, 1170); g.lineTo(W - X, 1170); g.stroke();
    g.font = '400 60px ' + SERIF; g.fillStyle = '#C9A465'; g.fillText(OUT[note.out], X, 1256);
    g.font = '400 28px ' + SANS; g.fillStyle = '#7F8B91';
    g.fillText(note.opens ? say(note.sealed) + ' – ' + say(note.opens) : say(note.sealed), X, 1326);
    return c;
  }
  function card() {
    var ready = d.fonts && d.fonts.load ? Promise.race([Promise.all([d.fonts.load('400 60px "Plex Serif"'), d.fonts.load('400 30px "Plex Sans"')]), new Promise((r) => { setTimeout(r, 1500); })]) : Promise.resolve();
    var mine = note;
    ready.catch(() => {}).then(() => {
      if (note !== mine) return; // another link was opened meanwhile
      draw().toBlob((b) => {
        if (!b || note !== mine) return;
        if (cardUrl) URL.revokeObjectURL(cardUrl);
        cardBlob = b; cardUrl = URL.createObjectURL(b);
        var i = $('.cr-card'); i.src = cardUrl; i.alt = note.wish + ' · ' + OUT[note.out];
        $('[data-cr-card]').hidden = false; $('[data-cr-save]').hidden = false;
      }, 'image/png');
    });
  }
  // Phones save pictures from the share sheet; elsewhere the picture is downloaded.
  $('[data-cr-save]').addEventListener('click', () => {
    var name = 'eternal-room-' + (note.opens || note.sealed) + '.png', f;
    try { f = new File([cardBlob], name, { type: 'image/png' }); } catch (e) { f = null; }
    if (f && matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) {
      navigator.share({ files: [f] }).catch((e) => { if (!e || e.name !== 'AbortError') download(cardBlob, name); });
    } else download(cardBlob, name);
  });

  window.addEventListener('hashchange', route);
  route();
})();
