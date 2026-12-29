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
  var sky = $('[data-sky]'), sc = $('canvas', sky), star = $('[data-star]'), land = $('[data-land]'), lit = [].slice.call(box.querySelectorAll('[data-lit]')), glint = $('canvas[data-lit]'), lan = $('[data-lantern]'), paper = $('img', lan), lc = $('canvas', lan);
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
  var OWN = '"Source Serif 4","Cold Song Wish","Songti SC","Noto Serif CJK SC","Source Han Serif SC","SimSun",serif', HOUSE = '"Source Serif 4","Cold Song","Songti SC","Noto Serif CJK SC",serif', TURN = { '「': '﹁', '」': '﹂', '『': '﹃', '』': '﹄', '《': '︽', '》': '︾', '（': '︵', '）': '︶', '(': '︵', ')': '︶', '“': '﹁', '”': '﹂', '—': '︱', '–': '︱', '-': '︱', '…': '︙' };
  var HAN = /[\u2e80-\u9fff\uf900-\ufaff\u3040-\u30ff\uac00-\ud7af]/, NUM = '0-9〇零一二三四五六七八九十百千万亿两几半';
  // The face for visitors' words (tools/wish-font.py) comes in small files; only those the words need are fetched, when they are written.
  var face = null; function type(s) {
    if (!HAN.test(s) || !d.fonts || !d.fonts.load) return Promise.resolve();
    if (!face) face = new Promise((ok) => { var l = d.createElement('link'); l.rel = 'stylesheet'; l.href = say('face'); l.onload = l.onerror = ok; d.head.appendChild(l); });
    return face.then(() => d.fonts.load('40px "Cold Song Wish"', s)).catch(() => 0);
  }
  function pieces(s, by) { return typeof Intl === 'object' && Intl.Segmenter ? Array.from(new Intl.Segmenter('zh', { granularity: by }).segment(s), (x) => x.segment) : Array.from(s); }
  // Words that stay together: a number keeps its measure, a particle stays with what it follows.
  function wordsOf(s) {
    var o = [], num = new RegExp('[' + NUM + ']$'), one = new RegExp('^[' + NUM + ']+$'), keep = /^[的了着过们吗呢吧啊地得呀哦]$/;
    pieces(s, 'word').forEach((x) => { var l = o[o.length - 1]; if (l && (keep.test(x) || (num.test(l) && (x.length === 1 || one.test(x))))) o[o.length - 1] = l + x; else o.push(x); });
    return o.map((x) => /^[A-Za-z0-9%+&@#$€£¥'’/_.-]+$/.test(x) && x.length > 2 ? [{ t: x, w: true }] : /^[A-Za-z0-9]+$/.test(x) ? [{ t: x }] : pieces(x, 'grapheme').map((c) => ({ t: TURN[c] || c })));
  }
  // Characters in columns, right to left, a new column at each comma, as on a real one; western words lie on their side.
  function clausesOf(s) { return s.split(/[，。！？；：、,!?;:\s]+/).filter(Boolean).map(wordsOf); }
  function high(q) { return q.w ? .56 * q.t.length + .3 : 1; }
  function tallOf(c) { return c.reduce((m, q) => m + high(q), 0); }
  function columnsOf(words, n) { // at most n characters high, as even as the words allow
    var fillUp = (m) => { var o = [], c = [], h = 0; words.forEach((w) => { var x = tallOf(w); if (x > m) { w.forEach((q) => { if (h + high(q) > m && c.length) { o.push(c); c = []; h = 0; } c.push(q); h += high(q); }); return; } if (h + x > m && c.length) { o.push(c); c = []; h = 0; } c = c.concat(w); h += x; }); if (c.length) o.push(c); return o; };
    var few = fillUp(n), m; for (m = Math.ceil(words.reduce((a, w) => a + tallOf(w), 0) / few.length); m < n; m++) { var got = fillUp(m); if (got.length <= few.length) return got; } return few;
  }
  function write(g, s, x0, y0, w, own) { // w: width of the lantern; x0, y0: its upper left corner
    var h = w * 982 / 760, tw = w * .6, hh = h * .52, R = w * .52, cy = y0 + h * .455, cx = x0 + w / 2, fam = own ? OWN : HOUSE, wt = own ? (HAN.test(s) ? '700 ' : '640 ') : (ZH ? '900 ' : '640 ');
    g.save(); g.fillStyle = 'rgba(78,25,6,.92)'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.shadowColor = 'rgba(122,48,12,.6)'; g.shadowBlur = w * .008;
    if (HAN.test(s)) {
      var parts = clausesOf(s), best = null, n; if (!parts.length) { g.restore(); return; }
      for (n = 1; n <= 14; n++) {
        var cols = []; parts.forEach((c) => { cols = cols.concat(columnsOf(c, n)); });
        var f = Math.min(hh / (Math.max.apply(null, cols.map(tallOf)) * 1.13), tw / (cols.length * 1.32), w * (s.length === 1 ? .46 : .19)); if (!best || f > best.f * 1.02) best = { f: f, cols: cols };
      }
      var fs = best.f, L = best.cols.length, pitch = fs * 1.13, tall = Math.max.apply(null, best.cols.map(tallOf)) * pitch; g.font = wt + fs + 'px ' + fam;
      best.cols.forEach((c, i) => {
        var a = ((L - 1) / 2 - i) * fs * 1.32 / R, x = cx + R * Math.sin(a), y = cy - tall / 2 - h * .04 * (Math.cos(a) - .92);
        c.forEach((q) => { var st = high(q) * pitch; g.save(); g.translate(x, y + st / 2); g.scale(Math.cos(a), 1); if (q.w) g.rotate(Math.PI / 2); g.fillText(q.t, 0, 0); g.restore(); y += st; });
      });
    } else {
      var z = w * (s.length < 9 ? .2 : .15), ls; do { g.font = wt + z + 'px ' + fam; ls = K.wrap(g, s, tw); z *= .95; } while ((ls.length * z * 1.24 > hh || ls.some((l) => g.measureText(l).width > tw)) && z > 6);
      z /= .95; ls.forEach((l, i) => { g.fillText(l, cx, cy + (i - (ls.length - 1) / 2) * z * 1.24); });
    }
    g.restore();
  }
  function letter() {
    var r = Math.min(3, window.devicePixelRatio || 1), w = lan.clientWidth, h = lan.clientHeight; if (!w) return;
    lc.width = Math.round(w * r); lc.height = Math.round(h * r); var g = lc.getContext('2d'); g.scale(r, r); var s = th ? th.text : field.value.replace(/\s+/g, ' ').trim(); write(g, s || say('yuan'), 0, 0, w, !!s); box.classList.toggle('typed', !!s);
  }
  function inked() { var s = th ? th.text : field.value; letter(); type(s).then(letter); }

  /* ---------- how far the light has got ---------- */
  var stops = [].slice.call(d.querySelectorAll('[data-road] [data-s]')).map((li) => ({ s: +li.getAttribute('data-s'), s0: +li.getAttribute('data-s'), grow: +li.getAttribute('data-grow') || 0, n: li.getAttribute('data-n'), el: li, st: li.querySelector('[data-state]') }));
  function day(x) { return ZH ? x.getFullYear() + ' 年 ' + (x.getMonth() + 1) + ' 月 ' + x.getDate() + ' 日' : x.getDate() + ' ' + MONTHS[x.getMonth()] + ' ' + x.getFullYear(); }
  function far(km) {
    if (!ZH) return Math.floor(km).toLocaleString('en') + ' km';
    if (km < 1e8) return Math.floor(km / 1e4).toLocaleString('en') + ' 万公里';
    return Math.floor(km / 1e8).toLocaleString('en') + ' 亿 ' + ('000' + Math.floor(km % 1e8 / 1e4)).slice(-4) + ' 万公里';
  }
  function gap(s, wait) { // seconds from now, or a date
    var z = Math.ceil(s), sp = ' ', y;
    if (z < 60) return fill(say('in'), { x: z + sp + U[4] });
    if (z < 3600) return fill(say('in'), { x: Math.floor(z / 60) + sp + U[3] + sp + (z % 60) + sp + U[4] });
    if (z < 172800) return fill(say('in'), { x: Math.floor(z / 3600) + sp + U[2] + sp + Math.floor(z % 3600 / 60) + sp + U[3] });
    if (z > 3000 * YEAR) return fill(say('in'), { x: ZH ? Math.round(z / YEAR / 1e4) + ' 万' + U[5] : (z / YEAR / 1e6).toFixed(1) + ' million years' });
    y = new Date(Date.now() + s * 1000); wait = wait ? say('wait') : '';
    if (z < 12 * YEAR) return wait + (ZH ? y.getFullYear() + ' 年 ' + (y.getMonth() + 1) + ' 月' : 'in ' + MONTHS[y.getMonth()] + ' ' + y.getFullYear());
    y = Math.round(y.getFullYear() + y.getMonth() / 12); y = z > 200 * YEAR ? Math.round(y / 10) * 10 : y; return wait + (ZH ? y + ' ' + U[6] : U[6] + y);
  }
  var kmEl = $('[data-km]'), nextEl = $('[data-next]'), lastSec = -1;
  function count() {
    var el = Math.max(0, Date.now() / 1000 - th.at); kmEl.textContent = far(el * C);
    var sec = Math.floor(el * 2); if (sec === lastSec) return; lastSec = sec;
    stops.forEach((x) => { if (x.grow) x.s = x.s0 + x.grow * Math.max(0, (th.at - 1794996967) / YEAR); }); // Voyager 1 keeps going too
    var i = stops.findIndex((x) => x.s > el), b = stops[i], a = stops[i - 1];
    nextEl.textContent = b ? fill(say(a ? 'past' : 'first'), { a: a && a.n, b: b.n, B: b.n[0].toUpperCase() + b.n.slice(1), c: gap(b.s - el, true) }) : '';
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
    letter(); ice(); if (th && !fly) rest();
  }
  function shine(o) { lit.forEach((x) => { x.style.opacity = o; }); }
  // The lamp on the ice: no mirror, a path of broken light, wider the nearer it comes.
  function ripples(g, cx, top, h, w) {
    var seed = 77, rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; }, i, v, l, x, y, q;
    g.save(); g.translate(cx, top + h * 1.04); g.scale(1, h / (w * .62)); q = g.createRadialGradient(0, 0, 0, 0, 0, w * .62); q.addColorStop(0, 'rgba(255,176,92,.4)'); q.addColorStop(.45, 'rgba(255,160,76,.17)'); q.addColorStop(1, 'rgba(255,150,64,0)'); g.fillStyle = q; g.fillRect(-w, -w, 2 * w, 2 * w); g.restore();
    for (i = 0; i < 520; i++) {
      v = Math.pow(rnd(), .6); y = top + v * h; l = w * (.02 + .13 * rnd() * rnd()) * (.4 + 1.1 * v); x = cx + (rnd() + rnd() + rnd() + rnd() - 2) * w * (.1 + .3 * v);
      g.fillStyle = 'rgba(255,' + (190 + 46 * rnd() | 0) + ',' + (112 + 70 * rnd() | 0) + ',' + ((.05 + .36 * rnd() * rnd()) * v * v).toFixed(3) + ')'; g.beginPath(); g.ellipse(x, y, l, .3 + .75 * v * rnd(), 0, 0, 6.2832); g.fill();
    }
  }
  function ice() {
    var im = $('img', land), h = Math.round(im.clientHeight * .438), r = Math.min(2, window.devicePixelRatio || 1); if (!h) return;
    glint.style.height = h + 'px'; glint.width = Math.round(W * r); glint.height = Math.round(h * r); var g = glint.getContext('2d'); g.scale(r, r); ripples(g, W / 2, 0, h, lan.clientWidth);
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
    shine(Math.pow(s, 1.5)); star.style.opacity = step(FLY - 1.9, FLY - .5, t); lan.style.opacity = step(FLY - .3, FLY - 1.2, t);
    if (t > FLY - 1.6) box.classList.add('there');
    if (t >= FLY) { fly = null; rest(); return; } requestAnimationFrame(frame);
  }
  function send() {
    gone.hidden = false; words(); lastSec = -1; tick(); box.classList.add('sent');
    if (calm) { rest(); return; }
    var r = lan.getBoundingClientRect(), b = box.getBoundingClientRect(); hang(); star.style.opacity = 0; fly = { t0: performance.now(), x: r.left - b.left + r.width / 2, y: r.top - b.top + r.height / 2, to: place() }; requestAnimationFrame(frame);
  }
  var run = 0, seen = true; function tick() { cancelAnimationFrame(run); if (!th || !seen) return; count(); run = requestAnimationFrame(tick); }
  function home() { fly = null; box.classList.remove('sent', 'there'); gone.hidden = true; lan.style.cssText = ''; shine(''); star.style.opacity = 0; cam(0); stops.forEach((x) => { x.el.classList.remove('past', 'next'); x.st.textContent = ''; }); letter(); }
  function route() {
    th = dec(location.hash); care.hidden = true; back = !!th; if (!th) { home(); return; }
    if (K.harm(th.text)) { th = null; care.hidden = false; home(); return; }
    box.classList.add('still'); inked(); gone.hidden = false; words(); lastSec = -1; rest(); tick(); setTimeout(() => { box.classList.remove('still'); }, 60);
  }
  $('[data-down]').addEventListener('click', () => { d.querySelector('.lm-road').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); });
  function said(s) { var x = $('[data-tiny]'); x.textContent = s; }

  field.addEventListener('input', inked); field.addEventListener('focus', () => { type('愿'); }, { once: true });
  open.addEventListener('click', (e) => { if (!e.target.closest('form, a, button')) field.focus(); });
  form.addEventListener('submit', (e) => {
    e.preventDefault(); var s = field.value.replace(/\s+/g, ' ').trim(); if (!s) { field.focus(); return; }
    if (K.harm(s)) { care.hidden = false; field.blur(); care.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); return; }
    care.hidden = true; field.blur(); back = false; th = { at: Math.floor(Date.now() / 1000), text: s, done: '' }; history.replaceState(null, '', location.pathname + enc(th)); window.scrollTo(0, 0); inked(); send();
  });
  $('[data-again]').addEventListener('click', () => { history.replaceState(null, '', location.pathname); form.reset(); th = null; home(); });
  $('[data-done]').addEventListener('click', () => { th.done = stamp(new Date()); history.replaceState(null, '', location.pathname + enc(th)); words(); });
  // Kept in the ice: the words go to /new inside this tab only, never in an address.
  $('[data-freeze]').addEventListener('click', () => { try { sessionStorage.setItem('cl-wish', th.text); } catch (e) { /* it can be written again */ } location.href = (ZH ? '' : '/en') + '/new?kind=wish'; });
  $('[data-copy]').addEventListener('click', () => { if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(() => { said(say('copied')); }, () => { said(location.href); }); else said(location.href); });
  addEventListener('hashchange', route);
  [].forEach.call(d.querySelectorAll('[data-switch-lang]'), (a) => { a.addEventListener('click', () => { a.href = a.href.split('#')[0] + location.hash; }); });

  /* ---------- a QR code (ISO 18004, byte mode, level L), so the picture leads back to its lamp ---------- */
  function qr(s) {
    var EC = [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28], NB = [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8], data = new TextEncoder().encode(s), v, raw, cap, i, j, k, x, y;
    for (v = 1; v <= 20; v++) { raw = (16 * v + 128) * v + 64; if (v > 1) { k = Math.floor(v / 7) + 2; raw -= (25 * k - 10) * k - 55; if (v > 6) raw -= 36; } raw = Math.floor(raw / 8); cap = raw - EC[v] * NB[v]; if (12 + (v > 9 ? 8 : 0) + data.length * 8 <= cap * 8) break; } if (v > 20) return null;
    var bits = [], add = (n, l) => { for (var b = l - 1; b >= 0; b--) bits.push((n >>> b) & 1); }; add(4, 4); add(data.length, v > 9 ? 16 : 8); data.forEach((b) => add(b, 8)); add(0, Math.min(4, cap * 8 - bits.length)); add(0, (8 - bits.length % 8) % 8); for (i = 0; bits.length < cap * 8; i++) add(i % 2 ? 17 : 236, 8);
    var cw = []; for (i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    var mul = (a, b) => { var z = 0; for (var q = 7; q >= 0; q--) { z = (z << 1) ^ ((z >>> 7) * 285); z ^= ((b >>> q) & 1) * a; } return z; }, gen = [], root = 1, e = EC[v]; for (i = 0; i < e; i++) gen.push(i === e - 1 ? 1 : 0); for (i = 0; i < e; i++) { for (j = 0; j < e; j++) { gen[j] = mul(gen[j], root); if (j + 1 < e) gen[j] ^= gen[j + 1]; } root = mul(root, 2); }
    var nb = NB[v], short = nb - raw % nb, len = Math.floor(raw / nb), blocks = [], at = 0; for (i = 0; i < nb; i++) { var part = cw.slice(at, at + len - e + (i < short ? 0 : 1)), rem = gen.map(() => 0); at += part.length; part.forEach((b) => { var f = b ^ rem.shift(); rem.push(0); gen.forEach((c, n) => { rem[n] ^= mul(c, f); }); }); if (i < short) part.push(-1); blocks.push(part.concat(rem)); }
    var all = []; for (i = 0; i < blocks[0].length; i++) blocks.forEach((b) => { if (b[i] >= 0) all.push(b[i]); });
    var n = v * 4 + 17, m = [], fn = []; for (i = 0; i < n; i++) { m.push(new Array(n).fill(0)); fn.push(new Array(n).fill(0)); } var set = (a, b, c) => { if (a >= 0 && b >= 0 && a < n && b < n) { m[b][a] = c ? 1 : 0; fn[b][a] = 1; } };
    for (i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    [[3, 3], [n - 4, 3], [3, n - 4]].forEach((c) => { for (y = -4; y <= 4; y++) for (x = -4; x <= 4; x++) { k = Math.max(Math.abs(x), Math.abs(y)); set(c[0] + x, c[1] + y, k !== 2 && k !== 4); } });
    var pos = []; if (v > 1) { k = Math.floor(v / 7) + 2; var st = Math.ceil((n - 13) / (2 * k - 2)) * 2; pos = [6]; for (i = n - 7; pos.length < k; i -= st) pos.splice(1, 0, i); } pos.forEach((a, p1) => { pos.forEach((b, p2) => { if ((p1 === 0 && p2 === 0) || (p1 === 0 && p2 === pos.length - 1) || (p1 === pos.length - 1 && p2 === 0)) return; for (y = -2; y <= 2; y++) for (x = -2; x <= 2; x++) set(a + x, b + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); }); });
    var format = (mask) => { var d5 = 8 | mask, q = d5; for (var z = 0; z < 10; z++) q = (q << 1) ^ ((q >>> 9) * 1335); var f = ((d5 << 10) | q) ^ 21522, b = (z2) => (f >>> z2) & 1; for (z = 0; z <= 5; z++) set(8, z, b(z)); set(8, 7, b(6)); set(8, 8, b(7)); set(7, 8, b(8)); for (z = 9; z < 15; z++) set(14 - z, 8, b(z)); for (z = 0; z < 8; z++) set(n - 1 - z, 8, b(z)); for (z = 8; z < 15; z++) set(8, n - 15 + z, b(z)); set(8, n - 8, 1); }; format(0);
    if (v > 6) { var q = v; for (i = 0; i < 12; i++) q = (q << 1) ^ ((q >>> 11) * 7973); q = (v << 12) | q; for (i = 0; i < 18; i++) { set(n - 11 + i % 3, Math.floor(i / 3), (q >>> i) & 1); set(Math.floor(i / 3), n - 11 + i % 3, (q >>> i) & 1); } }
    i = 0; for (var right = n - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (var vert = 0; vert < n; vert++) for (j = 0; j < 2; j++) { x = right - j; y = ((right + 1) & 2) === 0 ? n - 1 - vert : vert; if (!fn[y][x] && i < all.length * 8) { m[y][x] = (all[i >>> 3] >>> (7 - (i & 7))) & 1; i++; } } }
    var MASK = [(a, b) => (a + b) % 2, (a, b) => b % 2, (a) => a % 3, (a, b) => (a + b) % 3, (a, b) => (Math.floor(a / 3) + Math.floor(b / 2)) % 2, (a, b) => a * b % 2 + a * b % 3, (a, b) => (a * b % 2 + a * b % 3) % 2, (a, b) => ((a + b) % 2 + a * b % 3) % 2];
    var flip = (z) => { for (y = 0; y < n; y++) for (x = 0; x < n; x++) if (!fn[y][x] && MASK[z](x, y) === 0) m[y][x] ^= 1; };
    var cost = () => { var c = 0, a, b; for (a = 0; a < n; a++) [0, 1].forEach((w) => { var run = 0, last = -1; for (b = 0; b < n; b++) { var z = w ? m[b][a] : m[a][b]; if (z === last) { run++; if (run === 5) c += 3; else if (run > 5) c++; } else { last = z; run = 1; } } }); for (a = 0; a < n - 1; a++) for (b = 0; b < n - 1; b++) if (m[a][b] === m[a][b + 1] && m[a][b] === m[a + 1][b] && m[a][b] === m[a + 1][b + 1]) c += 3; return c; };
    var best = 0, low = 1e9; for (i = 0; i < 8; i++) { flip(i); format(i); k = cost(); if (k < low) { low = k; best = i; } flip(i); } flip(best); format(best); return m;
  }

  /* ---------- the picture: 1080 × 1920, a phone's own size ---------- */
  var blob = null, url = '';
  function ready() { return Promise.all([type(th.text)].concat(d.fonts && d.fonts.load ? ['400 32px "Cold Song Text"', '400 32px "Source Serif 4"'].map((f) => d.fonts.load(f, ZH ? '光还在走扫一下就能看它到哪了年月日放出去的灯，成天。' : 'Aa').catch(() => 0)) : [])); }
  function picture() {
    var c = d.createElement('canvas'), g = c.getContext('2d'), w = 432, h = 768; c.width = 1080; c.height = 1920; g.scale(2.5, 2.5); paintSky(g, w, h, 10, h / SPAN, 1.5);
    var lk = $('img', land), s = h * .00066, lw = 1774 * s, lh = 625 * s, x = w / 2 - lw * .586, pw = 226, px = w / 2 - pw / 2, py = 142, ph = pw * 982 / 760, q, i; 
    // the land, its snow warmed by the lamp
    var ld = d.createElement('canvas'), e = ld.getContext('2d'); ld.width = 1080; ld.height = Math.round(lh * 2.5); e.scale(2.5, 2.5); e.drawImage(lk, x, 0, lw, lh); e.globalCompositeOperation = 'overlay'; e.save(); e.translate(w / 2, 0); q = e.createRadialGradient(0, 0, 10, 0, 0, 270); q.addColorStop(0, 'rgba(255,156,70,.95)'); q.addColorStop(.5, 'rgba(255,146,62,.44)'); q.addColorStop(1, 'rgba(255,130,50,0)'); e.fillStyle = q; e.fillRect(-w, 0, 2 * w, lh); e.restore(); e.globalCompositeOperation = 'destination-in'; e.drawImage(lk, x, 0, lw, lh); g.drawImage(ld, 0, h - lh, w, lh);
    g.globalCompositeOperation = 'screen'; q = g.createRadialGradient(w / 2, py + ph * .7, 0, w / 2, py + ph * .7, 330); q.addColorStop(0, 'rgba(255,150,60,.42)'); q.addColorStop(.4, 'rgba(214,100,34,.16)'); q.addColorStop(1, 'rgba(120,50,10,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h);
    ripples(g, w / 2, h - lh * .43, lh * .43, pw); g.globalCompositeOperation = 'source-over';
    g.drawImage(paper, px, py, pw, ph); g.globalCompositeOperation = 'multiply'; write(g, th.text, px, py, pw, true); g.globalCompositeOperation = 'source-over';
    // the way back
    var code = qr(location.href), u = code.length > 45 ? 1.8 : 2, z = (code.length + 6) * u, X = w - 26 - z, Y = h - 26 - z; g.fillStyle = '#F3E6CD'; g.fillRect(X, Y, z, z); g.fillStyle = '#1A1008'; code.forEach((row, b) => { row.forEach((on, a) => { if (on) g.fillRect(X + (a + 3) * u, Y + (b + 3) * u, u + .02, u + .02); }); });
    var T = '"Source Serif 4","Cold Song Text","Songti SC","Noto Serif CJK SC",serif'; g.textBaseline = 'alphabetic'; g.shadowColor = 'rgba(3,7,18,.9)'; g.shadowBlur = 22;
    g.fillStyle = '#A33B2C'; g.fillRect(26, 28, 25, 25); g.shadowBlur = 0; g.fillStyle = '#EEF2F1'; K.paths(g, d.querySelector('.fv-seal'), 26, 28, 25); g.fillStyle = 'rgba(240,245,250,.95)'; K.paths(g, d.querySelector('.fv-word'), 59, 31, 92);
    g.shadowBlur = 22; g.textAlign = 'left'; g.font = '400 15.5px ' + T; g.fillStyle = 'rgba(243,247,251,.96)'; g.fillText($('[data-when]').textContent, 26, h - 54); g.fillStyle = 'rgba(214,225,237,.9)'; g.font = '400 14px ' + T; g.fillText(say('still'), 26, h - 31); g.shadowBlur = 0;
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
