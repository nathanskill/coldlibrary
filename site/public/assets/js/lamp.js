/* Cold Library — 显化 (site/src/lamp.mjs): a lamp on a frozen lake, let go, and how far its light has got since.
   The stars are where they are in the real sky: Orion, Sirius and the winter Milky Way, seen looking south.
   Everything happens on the device. No request of any kind; the words live only in the link, after "#", which browsers
   never send. Links: #2.<base64url of [second, text]>[.<day it came true>]; #1. (slips of 2026) carry a day instead. */
(() => {
  'use strict';
  var d = document, box = d.querySelector('[data-lamp]'), K = window.CLRooms; if (!box || !K) return;
  var ZH = d.body.getAttribute('data-lang') === 'zh', calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, e) { return (e || box).querySelector(s); }
  function say(k) { return box.getAttribute('data-' + k) || ''; }
  function fill(s, o) { return s.replace(/\{(\w)\}/g, (m, k) => (o[k] === undefined ? '' : o[k])); }
  function step(a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  var sky = $('[data-sky]'), sc = $('canvas', sky), star = $('[data-star]'), land = $('[data-land]'), pool = $('[data-pool]'), lan = $('[data-lantern]'), paper = $('img', lan), lc = $('canvas', lan);
  var open = $('[data-open]'), gone = $('[data-gone]'), form = $('form', open), field = form.elements.text, care = d.querySelector('[data-care]'), pic = $('[data-pic]');
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], C = 299792.458, MAX = 120, YEAR = 31557600;
  var U = say('units').split('|'), W = 0, H = 0, P = 0, milky = null, th = null, fly = null, back = false;

  /* ---------- the sky: right ascension, declination (degrees), magnitude, B-V ---------- */
  var RA0 = 91, TOP = 23, SPAN = 55;
  var S = [88.79, 7.41, .5, 1.85, 78.63, -8.2, .13, 0, 81.28, 6.35, 1.64, -.2, 83, -.3, 2.23, -.2, 84.05, -1.2, 1.7, -.2, 85.19, -1.94, 1.77, -.2, 86.94, -9.67, 2.06, -.2, 83.78, 9.93, 3.4, -.2, 83.86, -5.91, 2.77, -.2, 81.12, -2.4, 3.36, -.2, 72.46, 6.96, 3.19, .45, 72.8, 5.61, 3.69, -.1, 73.56, 2.44, 3.72, -.1, 73.72, 10.15, 4.6, 0, 74.64, 1.71, 4.47, 1.4, 84.69, -2.6, 3.81, -.2, 79.4, -6.84, 3.59, -.1, 91.89, 14.77, 4.42, -.1, 92.98, 14.21, 4.47, -.1, 90.6, 9.65, 4.12, .1, 88.6, 20.28, 4.41, .6,
    101.29, -16.72, -1.46, 0, 104.66, -28.97, 1.5, -.2, 107.1, -26.39, 1.83, .67, 95.67, -17.96, 1.98, -.2, 111.02, -29.3, 2.45, -.1, 95.08, -30.06, 3.02, -.2, 105.76, -23.83, 3.02, -.1, 103.53, -24.18, 3.87, 1.7, 99.17, -19.26, 3.95, 1, 105.43, -27.93, 3.47, 1.7, 108.7, -26.77, 3.85, -.1, 109.68, -24.95, 4.4, -.1, 103.55, -12.04, 4.07, 1.4, 105.94, -15.63, 4.11, -.1, 104.03, -17.05, 4.37, 0, 102.46, -32.51, 3.96, -.2, 114.83, 5.22, .34, .42, 111.79, 8.29, 2.9, -.1,
    99.43, 16.4, 1.93, 0, 95.74, 22.51, 2.88, 1.64, 93.72, 22.51, 3.28, 1.6, 110.03, 21.98, 3.53, .3, 106.03, 20.57, 3.79, .8, 109.52, 16.54, 3.58, .1, 101.32, 12.9, 3.36, .4, 97.24, 20.21, 4.15, -.1, 68.98, 16.51, .86, 1.54, 84.41, 21.14, 3, -.2, 67.17, 15.87, 3.4, .2, 64.95, 15.63, 3.65, 1, 65.73, 17.54, 3.77, 1, 67.15, 19.18, 3.53, 1, 60.17, 12.49, 3.47, -.1, 51.79, 9.73, 3.74, -.1, 51.2, 9.03, 3.6, .9,
    83.18, -17.82, 2.58, .2, 82.06, -20.76, 2.84, .8, 76.37, -22.37, 3.19, 1.5, 78.23, -16.21, 3.31, -.1, 86.74, -14.82, 3.55, .1, 89.1, -14.17, 3.71, .3, 86.12, -22.45, 3.6, .5, 87.83, -20.88, 3.81, 1, 84.91, -34.07, 2.65, -.1, 87.74, -35.77, 3.12, 1.2, 95.53, -33.44, 3.85, .9, 82.8, -35.47, 3.87, 1.1, 76.96, -5.09, 2.79, .1, 69.08, -3.35, 3.93, -.2, 71.38, -3.25, 4.02, -.2, 62.97, -6.84, 4.04, .3, 59.51, -13.51, 2.95, 1.6, 55.81, -9.76, 3.54, .9, 53.23, -9.46, 3.73, .9, 49.88, -21.76, 3.7, 1.6, 69.55, -14.3, 3.87, 1.1, 64.47, -33.8, 3.56, -.1,
    97.2, -7.03, 3.76, -.1, 115.31, -9.55, 3.93, 1, 93.71, -6.27, 3.98, 1.3, 107.97, -.49, 4.15, 0, 122.15, -2.98, 4.34, 1, 95.94, 4.59, 4.39, .2, 98.23, 7.33, 4.5, 0, 100.24, 9.9, 4.66, -.2, 120.9, -40, 2.25, -.3, 109.29, -37.1, 2.7, 1.6, 121.89, -24.3, 2.81, .4, 99.44, -43.2, 3.17, -.1, 112.31, -43.3, 3.25, 1.5, 117.32, -24.86, 3.34, 1.2, 122.38, -47.34, 1.75, -.2, 137, -43.43, 2.2, 1.7, 133.85, 5.95, 3.11, 1, 131.69, 6.42, 3.38, .7, 124.13, 9.19, 3.52, 1.5, 131.17, 18.15, 3.94, 1.1, 141.9, -8.66, 1.98, 1.44, 45.57, 4.09, 2.54, 1.6, 40.83, 3.24, 3.47, .1];
  function tint(bv) { return bv > 1.2 ? [255, 206, 158] : bv > .6 ? [255, 228, 196] : bv > .2 ? [255, 246, 232] : bv > -.05 ? [240, 245, 255] : [204, 221, 255]; }
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function glow(g, x, y, r, c, a) { var q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, rgba(c, a)); q.addColorStop(.28, rgba(c, a * .34)); q.addColorStop(1, rgba(c, 0)); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  // w × h of sky with declination `top` along its upper edge, k pixels to a degree.
  function paintSky(g, w, h, top, k, many) {
    var i, j, x, y, r, u, c, a, n, seed = 20261228, rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
    var at = (dec) => (top - dec) * k, q = g.createLinearGradient(0, at(23), 0, at(-51));
    q.addColorStop(0, '#02040C'); q.addColorStop(.34, '#040918'); q.addColorStop(.66, '#081430'); q.addColorStop(.88, '#0F2450'); q.addColorStop(1, '#1A376C');
    g.fillStyle = q; g.fillRect(0, 0, w, h);
    if (milky && milky.width) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .82; g.drawImage(milky, w / 2 - 50 * k, at(26), 100 * k, 78 * k); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    for (i = 0, n = Math.round(Math.min(6400, w * h * .0031) * many); i < n; i++) {
      x = rnd() * w; y = rnd() * h; u = rnd(); c = rnd(); a = .1 + .62 * Math.pow(u, 5); r = .5 + .95 * Math.pow(u, 9);
      // more of them where the Milky Way runs
      j = rnd(); if (j < .46) { var de = top - y / k, l = (de + 52) / 78; x = w / 2 + (-30 + 28 * l + 4 * l * l + (rnd() + rnd() + rnd() - 1.5) * 13) * k; a *= .8; r *= .86; }
      a *= 1 - .5 * step(-26, -52, top - y / k);
      g.fillStyle = rgba(c < .5 ? [214, 226, 255] : c < .82 ? [255, 255, 255] : [255, 232, 208], a); if (r < .9) g.fillRect(x, y, r, r); else { g.beginPath(); g.arc(x, y, r * .62, 0, 6.2832); g.fill(); }
    }
    var put = (ra, dec) => [w / 2 + (RA0 - ra) * Math.cos(dec * Math.PI / 180) * k, at(dec)];
    x = put(83.82, -5.39); glow(g, x[0], x[1], k * .9, [236, 150, 178], .34);
    for (i = 0; i < S.length; i += 4) {
      x = put(S[i], S[i + 1]); y = x[1]; x = x[0]; if (x < -30 || x > w + 30 || y < -30 || y > h + 30) continue;
      c = tint(S[i + 3]); u = Math.max(0, 4.9 - S[i + 2]); r = .5 + .3 * Math.pow(u, 1.06);
      glow(g, x, y, r * (4 + u * .8), c, .2 + .05 * u); g.fillStyle = rgba(c, .92); g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill();
      g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(x, y, r * .55, 0, 6.2832); g.fill();
    }
  }

  /* ---------- the words on the paper ---------- */
  var OWN = '"Source Serif 4","Songti SC","Noto Serif CJK SC","Source Han Serif SC","SimSun",serif', HOUSE = '"Source Serif 4","Cold Song","Songti SC","Noto Serif CJK SC",serif', TURN = { '「': '﹁', '」': '﹂', '『': '﹃', '』': '﹄', '《': '︽', '》': '︾', '（': '︵', '）': '︶', '(': '︵', ')': '︶', '“': '﹁', '”': '﹂', '—': '︱', '–': '︱', '-': '︱', '…': '︙', '～': '︴', '~': '︴' };
  function marks(s) { return typeof Intl === 'object' && Intl.Segmenter ? Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s), (x) => x.segment) : Array.from(s); }
  // Characters in columns, right to left, a new column at each comma, as on a real one; western words lie on their side.
  function columns(s) {
    return s.split(/[，。！？；：、,.!?;:\s]+/).filter(Boolean).map((p) => { var o = []; (p.match(/[A-Za-z0-9%+&@#$€£¥'’/_.]+|[^A-Za-z0-9%+&@#$€£¥'’/_.]+/g) || []).forEach((t) => { if (/^[A-Za-z0-9%+]/.test(t)) o.push({ t: t, w: t.length > 2 }); else marks(t).forEach((c) => { o.push({ t: TURN[c] || c }); }); }); return o; });
  }
  function write(g, s, x0, y0, w, own) { // w: width of the lantern; x0, y0: its upper left corner
    var h = w * 982 / 760, tw = w * .62, hh = h * .56, R = w * .52, cy = y0 + h * .485, cx = x0 + w / 2, face = own ? OWN : HOUSE, wt = own ? (ZH ? '700 ' : '640 ') : (ZH ? '900 ' : '640 ');
    g.fillStyle = 'rgba(66,20,5,.9)'; g.textBaseline = 'middle'; g.textAlign = 'center';
    if (/[\u2e80-\u9fff\uf900-\ufaff\u3040-\u30ff\uac00-\ud7af]/.test(s)) {
      var parts = columns(s), best = null, n; if (!parts.length) return;
      var size = (c) => c.reduce((m, q) => m + (q.w ? .56 * q.t.length + .3 : 1), 0);
      for (n = 1; n <= 16; n++) {
        var cols = []; parts.forEach((c) => { var k = Math.ceil(c.length / n), m = Math.ceil(c.length / k); for (var i = 0; i < c.length; i += m) cols.push(c.slice(i, i + m)); });
        var f = Math.min(hh / (Math.max.apply(null, cols.map(size)) * 1.13), tw / (cols.length * 1.3), w * (s.length === 1 ? .46 : .2)); if (!best || f > best.f * 1.02) best = { f: f, cols: cols };
      }
      var fs = best.f, L = best.cols.length, pitch = fs * 1.13, tall = Math.max.apply(null, best.cols.map(size)) * pitch; g.font = wt + fs + 'px ' + face;
      best.cols.forEach((c, i) => {
        var u = ((L - 1) / 2 - i) * fs * 1.3, a = u / R, x = cx + R * Math.sin(a), y = cy - tall / 2 - h * .02 * (Math.cos(a) - .9) * 6;
        c.forEach((q) => { var st = (q.w ? .56 * q.t.length + .3 : 1) * pitch; g.save(); g.translate(x, y + st / 2); g.scale(Math.cos(a), 1); if (q.w) g.rotate(Math.PI / 2); g.fillText(q.t, 0, 0); g.restore(); y += st; });
      });
    } else {
      var z = w * (s.length < 9 ? .2 : .15), ls; do { g.font = wt + z + 'px ' + face; ls = K.wrap(g, s, tw); z *= .95; } while ((ls.length * z * 1.24 > hh || ls.some((l) => g.measureText(l).width > tw)) && z > 6);
      z /= .95; ls.forEach((l, i) => { g.fillText(l, cx, cy + (i - (ls.length - 1) / 2) * z * 1.24); });
    }
  }
  function letter() {
    var r = Math.min(3, window.devicePixelRatio || 1), w = lan.clientWidth, h = lan.clientHeight; if (!w) return;
    lc.width = Math.round(w * r); lc.height = Math.round(h * r); var g = lc.getContext('2d'); g.scale(r, r); var s = th ? th.text : field.value.replace(/\s+/g, ' ').trim(); write(g, s || say('yuan'), 0, 0, w, !!s);
  }

  /* ---------- how far the light has got ---------- */
  var stops = [].slice.call(d.querySelectorAll('[data-road] [data-s]')).map((li) => ({ s: +li.getAttribute('data-s'), n: li.getAttribute('data-n'), el: li, st: li.querySelector('[data-state]') }));
  function day(x) { return ZH ? x.getFullYear() + ' 年 ' + (x.getMonth() + 1) + ' 月 ' + x.getDate() + ' 日' : x.getDate() + ' ' + MONTHS[x.getMonth()] + ' ' + x.getFullYear(); }
  function far(km) {
    if (!ZH) return Math.floor(km).toLocaleString('en') + ' km';
    if (km < 1e8) return Math.floor(km / 1e4).toLocaleString('en') + ' 万公里';
    return Math.floor(km / 1e8).toLocaleString('en') + ' 亿 ' + ('000' + Math.floor(km % 1e8 / 1e4)).slice(-4) + ' 万公里';
  }
  function gap(s) { // seconds from now, or a date
    var z = Math.ceil(s), sp = ' ', y;
    if (z < 60) return fill(say('in'), { x: z + sp + U[4] });
    if (z < 3600) return fill(say('in'), { x: Math.floor(z / 60) + sp + U[3] + sp + (z % 60) + sp + U[4] });
    if (z < 172800) return fill(say('in'), { x: Math.floor(z / 3600) + sp + U[2] + sp + Math.floor(z % 3600 / 60) + sp + U[3] });
    if (z > 3000 * YEAR) return fill(say('in'), { x: ZH ? Math.round(z / YEAR / 1e4) + ' 万' + U[5] : (z / YEAR / 1e6).toFixed(1) + ' million years' });
    y = new Date(Date.now() + s * 1000);
    if (z < 12 * YEAR) return ZH ? y.getFullYear() + ' 年 ' + (y.getMonth() + 1) + ' 月' : 'in ' + MONTHS[y.getMonth()] + ' ' + y.getFullYear();
    y = Math.round(y.getFullYear() + y.getMonth() / 12); y = z > 200 * YEAR ? Math.round(y / 10) * 10 : y; return ZH ? y + ' ' + U[6] : U[6] + y;
  }
  var kmEl = $('[data-km]'), nextEl = $('[data-next]'), lastSec = -1;
  function count() {
    var el = Math.max(0, Date.now() / 1000 - th.at); kmEl.textContent = far(el * C);
    var sec = Math.floor(el * 2); if (sec === lastSec) return; lastSec = sec;
    var i = stops.findIndex((x) => x.s > el), b = stops[i], a = stops[i - 1];
    nextEl.textContent = b ? fill(say(a ? 'past' : 'first'), { a: a && a.n, b: b.n, c: gap(b.s - el) }) : '';
    stops.forEach((x, j) => { var p = x.s <= el; x.el.classList.toggle('past', p); x.el.classList.toggle('next', j === i); x.st.textContent = p ? say('gone') : gap(x.s - el); });
  }

  /* ---------- the link ---------- */
  function stamp(x) { return '' + x.getFullYear() + ('0' + (x.getMonth() + 1)).slice(-2) + ('0' + x.getDate()).slice(-2); }
  function ymd(s) { return new Date(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6)); }
  function enc(t) { var u = new TextEncoder().encode(JSON.stringify([t.at, t.text])), s = ''; u.forEach((x) => { s += String.fromCharCode(x); }); return '#2.' + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') + (t.done ? '.' + t.done : ''); }
  function dec(h) {
    try {
      var m = /^#([12])\.([\w-]+)(?:\.(\d{8}))?$/.exec(h); if (!m) return null;
      var a = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(m[2].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
      if (!Array.isArray(a) || a.length !== 2 || typeof a[1] !== 'string' || !a[1] || a[1].length > MAX) return null;
      var at = m[1] === '1' ? (/^\d{8}$/.test(a[0]) ? ymd(a[0]).getTime() / 1000 : 0) : (Number.isInteger(a[0]) ? a[0] : 0);
      return at > 0 && at < 4e11 ? { at: at, text: a[1], done: m[3] || '' } : null;
    } catch (e) { return null; }
  }
  function place() { // where this lamp hangs: always the same place for the same words
    var n = 2166136261, s = th.at + th.text; for (var i = 0; i < s.length; i++) n = Math.imul(n ^ s.charCodeAt(i), 16777619); n >>>= 0;
    var f = (n % 997) / 997; return [W * (H < 520 && W > H ? .07 + .13 * f : .3 + .4 * f), H * (.15 + .08 * ((n >>> 10) % 991) / 991)];
  }

  /* ---------- setting the scene ---------- */
  function size() {
    var w = box.clientWidth, h = box.clientHeight; if (w === W && h === H) return; if (w === W && Math.abs(h - H) < 130 && fly) return;
    W = w; H = h; P = Math.round(H * .75); var k = H / SPAN, r = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(8e6 / (W * (H + P))));
    sky.style.top = -P + 'px'; sky.style.height = H + P + 'px'; sc.width = Math.round(W * r); sc.height = Math.round((H + P) * r); var g = sc.getContext('2d'); g.scale(r, r); paintSky(g, W, H + P, TOP, k, 1);
    letter(); if (th && !fly) rest();
  }
  function cam(p) { sky.style.transform = 'translate3d(0,' + p.toFixed(1) + 'px,0)'; land.style.transform = 'translate3d(0,' + (p * 1.04).toFixed(1) + 'px,0)'; }
  function hang() { var q = place(); star.style.left = q[0] + 'px'; star.style.top = q[1] + 'px'; return q; }
  function words() {
    var n, wish = $('[data-wish]'); wish.textContent = ''; wish.setAttribute('data-long', th.text.length > (ZH ? 26 : 60) ? 2 : th.text.length > (ZH ? 15 : 34) ? 1 : 0);
    // Lines break where the sentence does.
    (th.text.match(/[^，。！？；、,;!?]+[，。！？；、,;!?]*|[，。！？；、,;!?]+/g) || [th.text]).forEach((x) => { var u = d.createElement('span'); u.textContent = x; wish.append(u); }); $('[data-when]').textContent = fill(say('let'), { d: day(new Date(th.at * 1000)) });
    if (th.done) { n = Math.round((Date.UTC(+th.done.slice(0, 4), +th.done.slice(4, 6) - 1, +th.done.slice(6)) - Date.UTC(new Date(th.at * 1000).getFullYear(), new Date(th.at * 1000).getMonth(), new Date(th.at * 1000).getDate())) / 864e5); $('[data-when]').textContent = fill(say('real'), { d: day(ymd(th.done)), n: n + ' ' + (n === 1 ? U[0] : U[1]) }); }
    $('[data-done]').hidden = !back || !!th.done; star.classList.toggle('real', !!th.done);
  }
  function rest() { hang(); cam(P); star.style.opacity = 1; lan.style.visibility = 'hidden'; box.classList.add('sent', 'there'); }
  var FLY = 9.6;
  function frame(now) {
    if (!fly) return; var t = (now - fly.t0) / 1000, z = .15 * Math.pow(Math.max(0, t - .45), 1.95), s = 1 / (1 + z), q = step(.3, FLY, t), out = 1 - step(FLY - 2.2, FLY - .7, t);
    var x = fly.x + (fly.to[0] - fly.x) * q + Math.sin(t * .95) * 15 * s * step(.4, 2, t), y = fly.y + (fly.to[1] - fly.y) * Math.pow(q, .8);
    s = s * out + .012 * (1 - out); cam(P * step(.9, FLY - 1.2, t));
    lan.style.transform = 'translate3d(' + (x - fly.x).toFixed(2) + 'px,' + (y - fly.y).toFixed(2) + 'px,0) rotate(' + (Math.sin(t * 1.25 + .4) * 2.4 * s * step(.4, 1.6, t)).toFixed(2) + 'deg) scale(' + s.toFixed(4) + ')';
    pool.style.opacity = Math.pow(s, 1.5); star.style.opacity = step(FLY - 1.9, FLY - .5, t); lan.style.opacity = step(FLY - .3, FLY - 1.2, t);
    if (t > FLY - 1.6) box.classList.add('there');
    if (t >= FLY) { fly = null; rest(); return; } requestAnimationFrame(frame);
  }
  function send() {
    gone.hidden = false; words(); lastSec = -1; tick(); box.classList.add('sent');
    if (calm) { rest(); return; }
    var r = lan.getBoundingClientRect(), b = box.getBoundingClientRect(); hang(); star.style.opacity = 0; fly = { t0: performance.now(), x: r.left - b.left + r.width / 2, y: r.top - b.top + r.height / 2, to: place() }; requestAnimationFrame(frame);
  }
  var run = 0, seen = true; function tick() { cancelAnimationFrame(run); if (!th || !seen) return; count(); run = requestAnimationFrame(tick); }
  function home() { fly = null; box.classList.remove('sent', 'there'); gone.hidden = true; lan.style.cssText = ''; pool.style.opacity = ''; star.style.opacity = 0; cam(0); stops.forEach((x) => { x.el.classList.remove('past', 'next'); x.st.textContent = ''; }); letter(); }
  function route() {
    th = dec(location.hash); care.hidden = true; back = !!th; if (!th) { home(); return; }
    if (K.harm(th.text)) { th = null; care.hidden = false; home(); return; }
    box.classList.add('still'); letter(); gone.hidden = false; words(); lastSec = -1; rest(); tick(); setTimeout(() => { box.classList.remove('still'); }, 60);
  }
  function said(s) { var x = $('[data-tiny]'); x.textContent = s; }

  field.addEventListener('input', letter);
  form.addEventListener('submit', (e) => {
    e.preventDefault(); var s = field.value.replace(/\s+/g, ' ').trim(); if (!s) { field.focus(); return; }
    if (K.harm(s)) { care.hidden = false; field.blur(); care.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); return; }
    care.hidden = true; field.blur(); back = false; th = { at: Math.floor(Date.now() / 1000), text: s, done: '' }; history.replaceState(null, '', location.pathname + enc(th)); window.scrollTo(0, 0); letter(); send();
  });
  $('[data-again]').addEventListener('click', () => { history.replaceState(null, '', location.pathname); form.reset(); th = null; home(); });
  $('[data-done]').addEventListener('click', () => { th.done = stamp(new Date()); history.replaceState(null, '', location.pathname + enc(th)); words(); });
  $('[data-copy]').addEventListener('click', () => { if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(() => { said(say('copied')); }, () => { said(location.href); }); else said(location.href); });
  addEventListener('hashchange', route);
  [].forEach.call(d.querySelectorAll('[data-switch-lang]'), (a) => { a.addEventListener('click', () => { a.href = a.href.split('#')[0] + location.hash; }); });

  /* ---------- the picture: 1080 × 1920, a phone's own size ---------- */
  var blob = null, url = '';
  function ready() { return d.fonts && d.fonts.load ? Promise.all(['900 40px "Cold Song"', '400 32px "Cold Song Text"', '400 32px "Source Serif 4"'].map((f) => d.fonts.load(f, ZH ? '愿光还在走年月日放出去的灯成了天' : 'Aa').catch(() => 0))) : Promise.resolve(); }
  function picture() {
    var c = d.createElement('canvas'), g = c.getContext('2d'), w = 432, h = 768; c.width = 1080; c.height = 1920; g.scale(2.5, 2.5); paintSky(g, w, h, 6, h / SPAN, 1.5);
    var lk = $('img', land), s = h * .00066, lw = 1774 * s, lh = 625 * s, x = w / 2 - lw * .586; g.drawImage(lk, x, h - lh, lw, lh);
    var pw = 250, px = w / 2 - pw / 2, py = 128, ph = pw * 982 / 760, q;
    g.globalCompositeOperation = 'screen'; q = g.createRadialGradient(w / 2, py + ph * .7, 0, w / 2, py + ph * .7, 330); q.addColorStop(0, 'rgba(255,150,60,.42)'); q.addColorStop(.4, 'rgba(214,100,34,.16)'); q.addColorStop(1, 'rgba(120,50,10,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h);
    g.save(); g.translate(w / 2, h - lh * .30); g.scale(1, .30); q = g.createRadialGradient(0, 0, 0, 0, 0, 190); q.addColorStop(0, 'rgba(255,164,74,.44)'); q.addColorStop(1, 'rgba(255,130,40,0)'); g.fillStyle = q; g.fillRect(-190, -190, 380, 380); g.restore(); g.globalCompositeOperation = 'source-over';
    g.drawImage(paper, px, py, pw, ph); write(g, th.text, px, py, pw, true);
    var T = '"Source Serif 4","Cold Song Text","Songti SC","Noto Serif CJK SC",serif'; g.fillStyle = 'rgba(238,243,248,.94)'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    K.paths(g, d.querySelector('.fv-word'), 30, 34, 92); g.font = '400 13.5px ' + T; g.fillStyle = 'rgba(214,224,236,.8)'; g.textAlign = 'right'; g.fillText('Cold Library', w - 30, 50);
    g.textAlign = 'left'; g.font = '400 15px ' + T; g.fillStyle = 'rgba(238,243,248,.92)'; g.fillText($('[data-when]').textContent, 30, h - 56); g.fillStyle = 'rgba(206,218,232,.78)'; g.fillText(say('still'), 30, h - 32);
    g.fillStyle = '#A33B2C'; g.fillRect(w - 30 - 44, h - 32 - 40, 44, 44); g.fillStyle = '#EEF2F1'; K.paths(g, d.querySelector('.fv-seal'), w - 74, h - 72, 44);
    return c;
  }
  $('[data-save]').addEventListener('click', () => { ready().then(() => { var cv = picture(); cv.toBlob((b) => { blob = b; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(b); var i = $('[data-img]'); i.src = /MicroMessenger/i.test(navigator.userAgent) ? cv.toDataURL('image/jpeg', .9) : url; // WeChat saves only what is in the page itself
      i.alt = th.text; pic.hidden = false; $('[data-keep]').focus({ preventScroll: true }); }, 'image/jpeg', .93); }); });
  function shut() { pic.hidden = true; $('[data-save]').focus({ preventScroll: true }); }
  $('[data-shut]').addEventListener('click', shut); pic.addEventListener('click', (e) => { if (e.target === pic) shut(); }); addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pic.hidden) shut(); });
  $('[data-keep]').addEventListener('click', () => {
    var name = 'cold-library-lamp-' + stamp(new Date(th.at * 1000)) + '.jpg', f = typeof File === 'function' ? new File([blob], name, { type: 'image/jpeg' }) : null;
    if (f && navigator.canShare && navigator.canShare({ files: [f] }) && matchMedia('(pointer: coarse)').matches) { navigator.share({ files: [f] }).catch(() => {}); return; }
    var a = d.createElement('a'); a.href = url; a.download = name; d.body.appendChild(a); a.click(); a.remove(); $('[data-keep]').textContent = say('saved');
  });

  /* ---------- go ---------- */
  var im = new Image(); im.onload = () => { milky = im; W = 0; size(); }; im.src = sky.getAttribute('data-milky');
  size(); route(); addEventListener('resize', size); if (d.fonts && d.fonts.load) d.fonts.load(ZH ? '900 40px "Cold Song"' : '640 40px "Source Serif 4"', ZH ? '愿' : 'I wish').then(letter, () => {});
  if ('IntersectionObserver' in window) new IntersectionObserver((e) => { seen = e[0].isIntersecting; if (seen) tick(); else if (th) { lastSec = -1; } }).observe(box);
  if (d.querySelector('[data-road]')) setInterval(() => { if (th && !seen) count(); }, 1000);
  box.classList.add('on');
})();
