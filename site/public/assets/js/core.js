/* Cold Library — a wish or a stone and its layers (site/src/core-view.mjs), and the page where one is made (/new).
   Talks only to this site's /api/cores and /api/blob. The key to a page lives in this browser and in the link after "#k=",
   which browsers never send by themselves; it goes to the library only when its owner changes something.
   Pictures are drawn again here before they are sent, so no place, time or camera goes with them. */
(() => {
  'use strict';
  var d = document, ZH = d.body.getAttribute('data-lang') === 'zh', LG = ZH ? 'zh' : 'en', box = d.querySelector('[data-core]'), make = d.querySelector('[data-new]'), R = window.CLRooms;
  if (!box && !make) return;
  var words = JSON.parse((d.querySelector('[data-t]') || { textContent: '{}' }).textContent), base = ZH ? '' : '/en', calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function U(k, o) { return (words[k] || k).replace(/\{(\w)\}/g, (m, x) => (o && o[x] !== undefined ? o[x] : m)); }
  function $(s, e) { return (e || d).querySelector(s); }
  function el(tag, cls, text, attrs) { var e = d.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (attrs) Object.keys(attrs).forEach((k) => { e.setAttribute(k, attrs[k]); }); return e; }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* blocked: this visit only */ } return v; }
  function keys(id, k) { var m = {}; try { m = JSON.parse(store('cl-keys') || '{}') || {}; } catch (e) { m = {}; } if (k === undefined) return m[id]; if (k === null) delete m[id]; else m[id] = k; store('cl-keys', JSON.stringify(m)); return k; }
  // The ones this browser has a key for, by name, so whoever made them finds them again on /new.
  function mine(id, name, kind) { var a = []; try { a = JSON.parse(store('cl-mine') || '[]') || []; } catch (e) { a = []; } if (id === undefined) return a.filter((x) => keys(x.i)); a = a.filter((x) => x.i !== id); if (name) a.unshift({ i: id, n: name, k: kind }); store('cl-mine', JSON.stringify(a.slice(0, 60))); return a; }
  function device() { var id = store('cl-device'); if (/^[0-9a-f]{32}$/.test(id || '')) return id; var a = crypto.getRandomValues(new Uint8Array(16)); id = Array.from(a, (x) => ('0' + x.toString(16)).slice(-2)).join(''); store('cl-device', id); return id; }
  function harm(s, stone) { return !!(R && R.harm && s && R.harm(s, stone)); } // on a stone only the first person counts
  async function post(o) {
    var r, j = null; try { r = await fetch('/api/cores', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({ locale: LG }, o)) }); j = await r.json(); } catch (e) { j = null; }
    if (!r || !r.ok) { var x = new Error((j && j.message) || U('fail')); x.care = !!(j && j.care); throw x; } return j;
  }
  // 1998.7.2, 1998 年 7 月, 19980702 and 1998 all mean a day here.
  function isoDay(v) { v = String(v || '').trim(); if (/^\d{8}$/.test(v)) return v.slice(0, 4) + '-' + v.slice(4, 6) + '-' + v.slice(6); if (/^\d{6}$/.test(v)) return v.slice(0, 4) + '-' + v.slice(4); return v.trim().replace(/[./年月]/g, '-').replace(/[日号\s]/g, '').replace(/-+$/, '').replace(/-(\d)(?=-|$)/g, '-0$1') || null; }
  function care() { var c = $('[data-care]'); if (!c) return; c.hidden = false; c.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); }

  /* ---------- a picture, drawn again: at most 1600 on its longer side, no trace of where it was taken ---------- */
  function draw(f) {
    return new Promise((ok, no) => {
      var i = new Image(), u = URL.createObjectURL(f); i.onerror = () => { URL.revokeObjectURL(u); no(new Error('image')); };
      i.onload = () => {
        var w = i.naturalWidth, h = i.naturalHeight, side = 1600, q = .84;
        (function go() {
          var k = Math.min(1, side / Math.max(w, h)), c = el('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
          var g = c.getContext('2d'); g.fillStyle = '#0B1A24'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height);
          c.toBlob((b) => { if (!b) return no(new Error('image')); if (b.size > 1200000 && side > 700) { side *= .8; q = .78; return go(); } URL.revokeObjectURL(u); ok({ blob: b, w: c.width, h: c.height, type: 'image/jpeg' }); }, 'image/jpeg', q);
        })();
      }; i.src = u;
    });
  }
  function length(b) { return new Promise((ok) => { var a = new Audio(), u = URL.createObjectURL(b); a.preload = 'metadata'; a.onloadedmetadata = () => { ok(isFinite(a.duration) ? Math.round(a.duration) : null); URL.revokeObjectURL(u); }; a.onerror = () => ok(null); a.src = u; setTimeout(() => ok(null), 2500); }); }
  var KINDS = /\.(txt|md|markdown|csv|json|js|ts|py|c|h|cpp|java|go|rs|rb|sh|css|yml|yaml|toml|tex|srt|log|mq4|mq5|mqh)$/i;

  /* ---------- the box you put things in: files, a line, a day ---------- */
  function putBox(o) { // o: { button, who, lead, send(data) }
    var root = el('form', 'co-put'), list = [], file = el('input', 'co-vh', null, { type: 'file', multiple: '', accept: 'image/*,audio/*,text/*,.md,.txt', tabindex: '-1', 'aria-hidden': 'true' }), drop = el('button', 'co-drop', null, { type: 'button' }), rows = el('ul', 'co-files'), said = el('p', 'co-err', null, { role: 'alert' });
    root.noValidate = true; drop.append(el('b', '', matchMedia('(pointer: coarse)').matches ? U('pickTouch') : U('drag')), el('span', '', matchMedia('(pointer: coarse)').matches ? U('kinds') : U('pick')));
    var rec = el('button', 'co-t co-rec', U('rec'), { type: 'button' }), t = el('textarea', 'cw', null, { rows: '3', maxlength: '4000', 'aria-label': U('words'), placeholder: U('words') }), day = el('input', '', null, { type: 'text', inputmode: 'decimal', maxlength: '12', placeholder: '1998.7.2', 'aria-label': U('about') }), who = el('input', 'cw', null, { type: 'text', maxlength: '24', 'aria-label': U('who') }), go = el('button', 'co-btn solid', o.button, { type: 'submit' });
    t.addEventListener('input', () => { t.style.height = 'auto'; t.style.height = Math.max(92, t.scrollHeight) + 'px'; });
    function field(n, i) { var l = el('label', 'co-f'); l.append(el('span', '', n), i); return l; }
    if (o.lead) root.append(el('p', 'co-lead', o.lead));
    root.append(drop, file, rows, t); if (navigator.mediaDevices && window.MediaRecorder) drop.after(rec); root.append(field(U('about'), day)); if (o.who) root.append(field(U('who'), who)); root.append(said, go);
    function show() {
      rows.textContent = ''; list.forEach((x, n) => {
        var li = el('li'), pic = x.thumb ? el('img', '', null, { src: x.thumb, alt: '' }) : el('i', 'co-ic', /^audio/.test(x.type) ? '♪' : '¶'), rm = el('button', '', '×', { type: 'button', 'aria-label': 'remove ' + x.name });
        rm.addEventListener('click', () => { if (x.thumb) URL.revokeObjectURL(x.thumb); list.splice(n, 1); show(); }); li.append(pic, el('b', '', x.name), el('small', '', Math.max(1, Math.round(x.blob.size / 1024)) + ' KB'), rm); rows.append(li);
      }); root.classList.toggle('has', list.length > 0);
    }
    async function add(files) {
      said.textContent = '';
      for (var f of files) {
        if (list.length >= 9) { said.textContent = U('full'); break; }
        try {
          if (/^image\//.test(f.type) || /\.(heic|heif)$/i.test(f.name)) { if (/svg/.test(f.type)) throw new Error('type'); var p = await draw(f); list.push({ name: f.name.replace(/\.[^.]*$/, '') + '.jpg', blob: p.blob, type: p.type, w: p.w, h: p.h, thumb: URL.createObjectURL(p.blob) }); }
          else if (/^audio\//.test(f.type)) { if (f.size > 1400000) throw new Error('big'); list.push({ name: f.name, blob: f, type: f.type, secs: await length(f) }); }
          else if (/^text\//.test(f.type) && !/html|xml/.test(f.type) || KINDS.test(f.name)) { if (f.size > 200000) throw new Error('big'); list.push({ name: f.name, blob: f, type: 'text/plain' }); }
          else throw new Error('type');
        } catch (e) { said.textContent = U(e.message === 'big' ? 'tooBig' : 'badType', { f: f.name }); }
        show();
      }
    }
    drop.addEventListener('click', () => file.click()); file.addEventListener('change', () => { add([].slice.call(file.files)); file.value = ''; });
    ['dragenter', 'dragover'].forEach((k) => root.addEventListener(k, (e) => { e.preventDefault(); root.classList.add('over'); })); ['dragleave', 'drop'].forEach((k) => root.addEventListener(k, (e) => { e.preventDefault(); if (k === 'drop' || !root.contains(e.relatedTarget)) root.classList.remove('over'); }));
    root.addEventListener('drop', (e) => add([].slice.call(e.dataTransfer.files))); t.addEventListener('paste', (e) => { var f = [].slice.call((e.clipboardData && e.clipboardData.files) || []); if (f.length) { e.preventDefault(); add(f); } });
    var mr = null; rec.addEventListener('click', async () => {
      if (mr) { mr.stop(); return; }
      try {
        var st = await navigator.mediaDevices.getUserMedia({ audio: true }), type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find((x) => MediaRecorder.isTypeSupported(x)) || '', bits = [], at = Date.now();
        mr = new MediaRecorder(st, Object.assign({ audioBitsPerSecond: 40000 }, type ? { mimeType: type } : {})); mr.ondataavailable = (e) => { if (e.data.size) bits.push(e.data); };
        var tick = setInterval(() => { var s = Math.round((Date.now() - at) / 1000); rec.textContent = U('recStop') + ' ' + s + ' s'; if (s >= 120 && mr) mr.stop(); }, 250); rec.classList.add('on');
        mr.onstop = () => { clearInterval(tick); st.getTracks().forEach((x) => x.stop()); var ty = (mr.mimeType || type).split(';')[0], b = new Blob(bits, { type: ty }); mr = null; rec.classList.remove('on'); rec.textContent = U('rec'); if (b.size) { list.push({ name: (ZH ? '录音' : 'voice') + '-' + (list.length + 1) + (/mp4/.test(ty) ? '.m4a' : '.webm'), blob: b, type: ty, secs: Math.round((Date.now() - at) / 1000) }); show(); } };
        mr.start(1000);
      } catch (e) { mr = null; said.textContent = U('noMic'); }
    });
    root.addEventListener('submit', async (e) => {
      e.preventDefault(); if (go.disabled) return; said.textContent = '';
      var x = t.value.trim(), dy = isoDay(day.value);
      if (harm(x, o.stone)) { care(); return; } if (!o.bare && !x && !list.length) { said.textContent = U('empty'); return; }
      if (dy && !/^\d{4}(-\d\d){0,2}$/.test(dy)) { said.textContent = U('badDay'); day.focus(); return; }
      go.disabled = true; var was = go.textContent; go.textContent = U('freezing'); root.classList.add('busy');
      try { await o.send({ words: x, day: dy || null, by: who.value.trim() || null, files: list }); } catch (err) { if (err.care) care(); said.textContent = err.message || U('fail'); go.disabled = false; go.textContent = was; root.classList.remove('busy'); }
    });
    return { root: root, focus: () => t.focus({ preventScroll: true }), list: list };
  }
  async function sendFiles(id, key, list) {
    var out = [];
    for (var x of list) {
      var r = null, j = null; try { r = await fetch('/api/blob?c=' + id, { method: 'POST', headers: Object.assign({ 'content-type': x.type || 'application/octet-stream' }, key ? { 'x-key': key } : {}), body: x.blob }); j = await r.json(); } catch (e) { j = null; }
      if (!r || !r.ok) throw new Error((j && j.message) || U('fail')); out.push({ blob: j.blob, name: x.name, w: x.w || null, h: x.h || null, secs: x.secs || null });
    } return out;
  }
  function at(id, core, extra) { return base + '/c/' + id + '?v=' + String(core.head || Date.now()).slice(0, 7) + (extra || ''); } // a new address for every head, so nobody is shown yesterday's copy

  /* ---------- a page: lamps, layers, the owner's drawer ---------- */
  if (box) {
    var id = box.getAttribute('data-core'), house = box.hasAttribute('data-house'), said = $('[data-said]', box), days = JSON.parse(box.getAttribute('data-days') || '{}'), total = +box.getAttribute('data-total') || 0, m = /[#&]k=([\w-]{20,})/.exec(location.hash), key = null;
    if (m) { keys(id, m[1]); history.replaceState(null, '', location.pathname + location.search); } key = keys(id) || null;
    // Days in the time of whoever reads: the page itself was printed for Beijing or London.
    var on = ZH ? '' : 'on ', two = (x) => ('0' + x).slice(-2), here = (iso) => { var x = new Date(iso); return isNaN(x) ? '' : x.getFullYear() + '-' + two(x.getMonth() + 1) + '-' + two(x.getDate()); }, long = (s) => { var q = s.split('-').map(Number); return ZH ? q[0] + ' 年 ' + q[1] + ' 月 ' + q[2] + ' 日' : q[2] + ' ' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][q[1] - 1] + ' ' + q[0]; };
    if (!house) {
      [].forEach.call(box.querySelectorAll('time[data-at]'), (e) => { var x = here(e.getAttribute('data-at')); if (x) e.textContent = U('frozen', { d: long(x) }); });
      if (box.getAttribute('data-kind') === 'wish') (() => { // the line under a wish: since when, how it ended
        var a = box.getAttribute('data-born') || here(box.getAttribute('data-created')), z = here(box.getAttribute('data-done-at')), dn = box.getAttribute('data-done'), p = $('.co-dates', box); if (!p || !/^\d{4}-\d\d-\d\d$/.test(a)) return;
        if (!dn) { p.textContent = U('wished', { d: on + long(a) }); return; } if (dn === 'rest') { p.textContent = U('restOn', { d: on + long(z) }); return; } var n = Math.round((Date.parse(z) - Date.parse(a)) / 864e5), y = z.slice(0, 4) - a.slice(0, 4);
        p.textContent = n < 1 ? U('cameSame', { d: on + long(z) }) : U('cameOn', { d: on + long(z), n: n < 366 ? (ZH ? n + ' 天' : n + (n === 1 ? ' day' : ' days')) : ZH ? y + ' 年' : y + (y === 1 ? ' year' : ' years') });
      })();
    }
    var say = (s) => { said.textContent = s; }, today = new Date().toISOString().slice(0, 10);
    if (house) fetch('/api/cores?lamps=' + id).then((r) => (r.ok ? r.json() : null)).then((r) => { // this page is a plain file: its lamps and what was carried on from it are read here
      if (!r) return; days = Object.assign(r.days || {}, days[today] ? { [today]: Math.max(days[today], (r.days || {})[today] || 0) } : {}); total = Math.max(total, r.total || 0); box.setAttribute('data-total', total); if (total) $('[data-count]', box).textContent = U(total === 1 ? 'one' : 'many', { n: total }); grid();
      var c = $('[data-carried]', box); (r.carried || []).forEach((x, i) => { c.hidden = false; if (i) c.append(' · '); c.append(el('a', 'cw', x.name, { href: base + '/c/' + x.id })); });
    }, () => {});
    var grid = () => { // the days somebody came: one column a week, this week at the right
      var g = $('[data-grid]', box); g.textContent = ''; var cols = Math.max(16, Math.min(53, Math.floor((g.clientWidth || 320) / 15))), t0 = new Date(today + 'T00:00:00Z'), end = 6 - t0.getUTCDay(), max = 1; Object.keys(days).forEach((k) => { max = Math.max(max, days[k]); });
      for (var i = cols * 7 - 1; i >= 0; i--) { var x = new Date(t0.getTime() + (end - i) * 864e5), k = x.toISOString().slice(0, 10), n = days[k] || 0, c = el('i', x > t0 ? 'no' : n ? 'q' + Math.ceil((n / max) * 4) : ''), mo = x.getUTCMonth(); if (n) c.title = k + ' · ' + n;
        if (x.getUTCDay() === 0) g.append(el('em', '', x.getUTCDate() <= 7 && i > 13 ? (ZH ? mo + 1 + ' 月' : 'JanFebMarAprMayJunJulAugSepOctNovDec'.slice(mo * 3, mo * 3 + 3)) : '')); g.append(c); }
    }; grid(); addEventListener('resize', grid);
    var lamp = $('[data-light]', box), litDay = store('cl-lit-' + id) === today, bright = () => { box.classList.add('lit'); $('[data-light-t]', box).textContent = U('lit'); lamp.setAttribute('aria-pressed', 'true'); }; if (litDay) bright();
    lamp.addEventListener('click', async () => {
      if (box.classList.contains('lit')) return; bright();
      try { var r = await post({ op: 'lamp', id: id, device: device() }); store('cl-lit-' + id, today); total = r.total; days[today] = Math.max(1, r.today || 1); $('[data-count]', box).textContent = U(total === 1 ? 'one' : 'many', { n: total }); grid(); } catch (e) { box.classList.remove('lit'); $('[data-light-t]', box).textContent = U('light'); say(e.message); }
    });
    $('[data-share]', box).addEventListener('click', async () => {
      var u = location.origin + location.pathname, ti = $('h1', box).textContent; if (navigator.share && matchMedia('(pointer: coarse)').matches) { navigator.share({ title: ti, url: u }).catch(() => {}); return; }
      try { await navigator.clipboard.writeText(u); say(U('copied')); } catch (e) { say(u); }
    });
    [].forEach.call(box.querySelectorAll('[data-pic]'), (b) => b.addEventListener('click', () => { // first touch thaws it, the second opens it
      if (!b.classList.contains('thaw')) { b.classList.add('thaw'); return; } var v = el('div', 'co-view', null, { role: 'dialog', 'aria-modal': 'true' }), i = el('img', '', null, { src: $('img', b).src, alt: '' }), x = el('button', 'co-t', U('close'), { type: 'button' }), off = () => { v.remove(); b.focus({ preventScroll: true }); removeEventListener('keydown', esc); }, esc = (e) => { if (e.key === 'Escape') off(); };
      v.append(i, x); v.addEventListener('click', off); addEventListener('keydown', esc); d.body.append(v); x.focus();
    }));
    var git = $('[data-git]', box); if (git) git.addEventListener('click', async () => { try { await navigator.clipboard.writeText(git.textContent); say(U('copied')); } catch (e) { /* it can be selected by hand */ } });
    [].forEach.call(box.querySelectorAll('.co-snd audio'), (a) => { // one button, one line, how long it is
      var w = a.parentNode, b = el('button', 'co-play', null, { type: 'button', 'aria-label': U('play') }), bar = el('span', 'co-line2'), on = el('i'), tm = el('small'), all = +a.getAttribute('data-secs') || 0, mmss = (s) => Math.floor(s / 60) + ':' + ('0' + Math.floor(s % 60)).slice(-2);
      a.controls = false; bar.append(on); tm.textContent = all ? mmss(all) : ''; w.append(b, bar, tm); w.classList.add('own');
      var len = () => (isFinite(a.duration) && a.duration) || all || 1; b.addEventListener('click', () => { if (a.paused) a.play().catch(() => { a.controls = true; w.classList.remove('own'); }); else a.pause(); });
      ['play', 'pause', 'ended'].forEach((k) => a.addEventListener(k, () => { w.classList.toggle('on', !a.paused); b.setAttribute('aria-label', U(a.paused ? 'play' : 'pause')); if (k === 'ended') { on.style.width = '0'; } }));
      a.addEventListener('timeupdate', () => { on.style.width = Math.min(100, (a.currentTime / len()) * 100) + '%'; tm.textContent = mmss(a.currentTime); }); bar.addEventListener('click', (e) => { var q = bar.getBoundingClientRect(); try { a.currentTime = ((e.clientX - q.left) / q.width) * len(); } catch (x) { /* not loaded yet */ } });
    });
    var formAt = $('[data-form]', box), addB = $('[data-add]', box);
    if (!house) {
      var openForm = (quiet) => {
        if (formAt.firstChild) { formAt.hidden = !formAt.hidden; return; }
        var p = putBox({ stone: box.getAttribute('data-kind') === 'stone', button: U(key ? 'freeze' : 'send'), who: !key, lead: key ? '' : U('offerLead'), send: async (x) => {
          var files = await sendFiles(id, key, x.files), r = await post(Object.assign({ op: key ? 'layer' : 'offer', id: id, words: x.words, files: files, day: x.day, by: x.by }, key ? { key: key } : {}));
          if (key) { formAt.classList.add('froze'); setTimeout(() => { location.assign(at(id, r.core || r, '#l' + (r.core || r).count)); }, calm ? 0 : 1100); } else { formAt.textContent = ''; formAt.append(el('p', 'co-lead', U('offerSent'))); addB.hidden = true; }
        } }); formAt.append(p.root); formAt.hidden = false; if (quiet !== true) p.root.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
      }; addB.addEventListener('click', () => openForm());
      var rep = $('[data-report]', box), tail = $('[data-tail]', box); if (rep) rep.addEventListener('click', () => {
        if (tail.firstChild) return; var f = el('form', 'co-put'), t = el('textarea', '', null, { rows: '2', maxlength: '400', placeholder: U('reportWhy'), 'aria-label': U('reportWhy') }), b = el('button', 'co-btn', U('send'), { type: 'submit' }); f.append(t, b); tail.append(f); t.focus();
        f.addEventListener('submit', async (e) => { e.preventDefault(); b.disabled = true; try { await post({ op: 'report', id: id, why: t.value.trim() }); tail.textContent = ''; tail.append(el('p', 'co-lead', U('reportSent'))); } catch (x) { b.disabled = false; say(x.message); } });
      });
      if (key) owner();
    }
    async function owner() {
      var r = null, dr = $('[data-owner]', box), state = box.getAttribute('data-state'), kind = box.getAttribute('data-kind'), done = box.classList.contains('done-true') || box.classList.contains('done-rest');
      try { r = await (await fetch('/api/cores?key-check=' + id, { headers: { 'x-key': key }, cache: 'no-store' })).json(); } catch (e) { r = null; } if (!r || !r.mine) { if (r && r.mine === false) { keys(id, null); mine(id, null); key = null; } return; } // an answer that is only an error must not cost the owner the key
      mine(id, $('h1', box).textContent, kind);
      box.classList.add('mine'); addB.textContent = U(box.querySelectorAll('.co-l').length < 2 ? 'first' : 'more'); dr.hidden = false; if (/[?&]new\b/.test(location.search) && !formAt.firstChild) openForm(true); var row = (lead, btns) => { var p = el('p', 'co-own'); if (lead) p.append(el('span', '', lead)); btns.forEach((b) => p.append(b)); dr.append(p); return p; }, btn = (k, fn) => { var b = el('button', 'co-t', U(k), { type: 'button' }); b.addEventListener('click', async () => { b.disabled = true; try { await fn(b); } catch (e) { say(e.message); } b.disabled = false; }); return b; }, set = async (o) => { var c = await post(Object.assign({ op: 'set', id: id, key: key }, o)); location.assign(at(id, c.core || c) + '&' + Object.keys(o)[0][0] + '=' + String(o[Object.keys(o)[0]])); };
      var fresh = /[?&]new\b/.test(location.search) || !store('cl-kept-' + id), low = el('div', '', null, { 'data-owner': '', id: 'own' }); if (fresh) { var k = el('div', 'co-key'); k.append(el('b', '', U('key')), el('p', '', U('keyLead')), btn('keyCopy', async (b) => { var u = location.origin + location.pathname + '#k=' + key; try { await navigator.clipboard.writeText(u); b.textContent = U('copied'); store('cl-kept-' + id, '1'); } catch (e) { say(u); } })); dr.append(k); }
      (r.waiting || []).forEach((w) => { var x = el('div', 'co-wait'); x.append(el('small', '', U('waiting'))); if (w.words) x.append(el('p', 'cw', w.words)); (w.files || []).forEach((f) => { if (/^image/.test(f.type)) { var im = el('img', '', null, { alt: '' }); x.append(im); fetch('/api/blob?c=' + id + '&b=' + f.blob, { headers: { 'x-key': key } }).then((q) => (q.ok ? q.blob() : null)).then((q) => { if (q) im.src = URL.createObjectURL(q); }, () => {}); } else x.append(el('small', '', f.name)); }); if (w.by) x.append(el('small', 'cw', w.by));
        [['yes', true], ['no', false]].forEach((q) => { x.append(btn(q[0], async () => { var c = await post({ op: 'take', id: id, key: key, offer: w.id, yes: q[1] }); if (q[1]) location.assign(at(id, c.core || c)); else x.remove(); })); }); dr.append(x); });
      if (kind === 'wish') row(U(done ? 'settled' : 'later'), done ? [btn('undo', () => set({ done: null }))] : [btn('came', () => set({ done: 'true' })), btn('rest', () => set({ done: 'rest' }))]);
      row('', [el('a', 'co-t', U('manage') + ' ↓', { href: '#own' })]); $('.co-ice', box).after(low); dr = low; low.append(el('h2', '', U('manage'))); // what is done once in a while stands below the ice, so that putting something in comes first
      if (!fresh) row(U('key'), [btn('keyCopy', async (b) => { await navigator.clipboard.writeText(location.origin + location.pathname + '#k=' + key); b.textContent = U('copied'); })]);
      if (state === 'link') row(U('linkOnly'), [btn('ask', () => set({ state: 'asked' }))]); else if (state === 'asked') row(U('asked'), [btn('back', () => set({ state: 'link' }))]); else row(U('open'), [btn('back', () => set({ state: 'link' }))]);
      var adds = box.getAttribute('data-adds') !== 'no'; row(U(adds ? 'addsOn' : 'addsOff'), [btn(adds ? 'turnOff' : 'turnOn', () => set({ adds: !adds }))]);
      row('', [btn('edit', async () => { // a new README on top; the old one stays in its layer
        if ($('.co-line-f', dr)) return; var f = el('form', 'co-put co-line-f'), inp = (k, v, n) => { var l = el('label', 'co-f'), i = el('input', 'cw', null, { type: 'text', maxlength: n }); i.value = v || ''; l.append(el('span', '', U(k)), i); f.append(l); return i; }, b = el('button', 'co-btn', U('save'), { type: 'submit' });
        f.append(el('p', 'co-lead', U('editLead'))); var nm = inp('nameIs', $('h1', box).textContent, kind === 'stone' ? 40 : 60), ln = inp('lineIs', ($('.co-line', box) || {}).textContent, 140), bo = kind === 'stone' ? inp('fromDay', box.getAttribute('data-born'), 10) : null, di = kind === 'stone' ? inp('toDay', box.getAttribute('data-died'), 10) : null; f.append(b); dr.append(f); nm.focus();
        f.addEventListener('submit', async (e) => { e.preventDefault(); if (harm(nm.value, kind === 'stone') || harm(ln.value, kind === 'stone')) { care(); return; } b.disabled = true; try { var c = await post({ op: 'line', id: id, key: key, name: nm.value.trim(), line: ln.value.trim(), born: bo ? isoDay(bo.value) : null, died: di ? isoDay(di.value) : null }); location.assign(at(id, c.core || c)); } catch (x) { b.disabled = false; say(x.message); } });
      })]);
      var last = row('', [btn('drop', async () => { if ($('.co-sure', dr)) return; var s = el('div', 'co-sure'); s.append(el('p', '', U('dropSure')), btn('dropYes', async () => { await post({ op: 'drop', id: id, key: key }); keys(id, null); mine(id, null); box.textContent = ''; box.append(el('p', 'co-lead co-bye', U('gone'))); }), btn('cancel', async () => s.remove())); last.after(s); })]);
    }
  }

  /* ---------- making one: the words go straight onto the stone, or under the lamp ---------- */
  if (make) {
    var f0 = $('form', make), q = new URLSearchParams(location.search), kindNow = '', err = $('[data-err]', make), F = f0.elements, go = $('[data-go]', make), kin = $('[data-kin]', make), sorts = [].slice.call(make.querySelectorAll('input[name=sort]'));
    var fit = (e) => { var n = Array.from(e.value).reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 2 : 1), 0); e.classList.remove('n1', 'n2', 'n3', 'n4'); e.classList.add(n <= 8 ? 'n1' : n <= 16 ? 'n2' : n <= 32 ? 'n3' : 'n4'); if (e.tagName === 'TEXTAREA') { e.style.height = 'auto'; e.style.height = e.scrollHeight + 'px'; } };
    ['name', 'wish', 'line', 'wline'].forEach((k) => { F[k].addEventListener('input', () => fit(F[k])); }); ['input', 'change'].forEach((k) => f0.addEventListener(k, () => { err.textContent = ''; })); [F.name, F.wish, F.line, F.wline].forEach((e) => e.addEventListener('keydown', (x) => { if (x.key === 'Enter' && !x.isComposing) { x.preventDefault(); if (e === F.name) F.born.focus({ preventScroll: true }); else e.blur(); } }));
    var choose = (k, quiet) => {
      kindNow = k; make.setAttribute('data-kind', k); [].forEach.call(make.querySelectorAll('[data-choose]'), (b) => b.setAttribute('aria-pressed', b.getAttribute('data-choose') === k ? 'true' : 'false')); f0.hidden = false; go.textContent = U(k === 'wish' ? 'wishIt' : 'raise'); err.textContent = ''; kin.hidden = k !== 'stone' || !sorts.some((s) => s.checked && s.value === 'person'); fit(F.name); fit(F.wish); fit(F.line); fit(F.wline);
      if (!quiet) setTimeout(() => { f0.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' }); if (k === 'wish') F.wish.focus({ preventScroll: true }); }, 60);
    };
    [].forEach.call(make.querySelectorAll('[data-choose]'), (b) => b.addEventListener('click', () => choose(b.getAttribute('data-choose'))));
    sorts.forEach((s) => s.addEventListener('change', () => { kin.hidden = s.value !== 'person'; if (!F.name.value) F.name.focus({ preventScroll: true }); }));
    var had = mine(); if (had.length) { var ul = $('[data-mine]', make); ul.hidden = false; had.forEach((x) => { ul.append(el('a', 'cw ' + (x.k === 'wish' ? 'w' : 's'), x.n, { href: base + '/c/' + x.i })); }); }
    // Words brought along: from 显化 the wish itself, from 送出去 (calls.js) also the line under it, which says where it comes from; it stands only under the wish it came with. Both can be changed here.
    var kept = null, under = null; try { kept = sessionStorage.getItem('cl-wish'); under = sessionStorage.getItem('cl-wish-line'); sessionStorage.removeItem('cl-wish'); sessionStorage.removeItem('cl-wish-line'); } catch (e) { /* no session storage */ } if (kept) F.wish.value = kept.slice(0, 60);
    under = (under || '').split('\n'); if (kept && under[0] === kept && under[1]) { F.wline.value = under[1].slice(0, 80); $('[data-wline]', make).hidden = false; }
    if (q.get('from')) { make.setAttribute('data-from', q.get('from')); $('[data-from-t]', make).hidden = false; choose('wish'); } else if (kept || q.get('kind') === 'wish') choose('wish'); else if (q.get('kind') === 'stone') choose('stone');
    f0.addEventListener('submit', async (e) => {
      e.preventDefault(); if (go.disabled) return; err.textContent = ''; var wish = kindNow === 'wish', nm = wish ? F.wish : F.name, name = nm.value.replace(/\s+/g, ' ').trim(), line = (wish ? F.wline : F.line).value.replace(/\s+/g, ' ').trim(), sort = (sorts.find((s) => s.checked) || {}).value || null, b = wish ? null : isoDay(F.born.value), x = wish ? null : isoDay(F.died.value), no = (k, at) => { err.textContent = U(k); if (at) at.focus(); };
      if (!wish && !sort) { no('needSort', sorts[0]); return; } if (!name) { no('needName', nm); return; } if ([b, x].some((v) => v && !/^\d{4}(-\d\d){0,2}$/.test(v))) { no('badDay', F.born); return; } if (!wish && sort === 'person' && !F.kin.checked) { no('needKin', F.kin); return; }
      if (harm(name, !wish) || harm(line, !wish)) { care(); return; }
      go.disabled = true; go.textContent = U('freezing');
      try { var r = await post({ op: 'new', kind: kindNow, sort: wish ? null : sort, name: name, line: line, born: b, died: x, kin: F.kin.checked, from: make.getAttribute('data-from') || null }), c = r.core; keys(c.id, r.key); mine(c.id, name, kindNow); f0.classList.add('froze'); setTimeout(() => { location.assign(at(c.id, c, '&new') + '#k=' + r.key); }, calm ? 0 : 1150); } catch (x2) { if (x2.care) care(); err.textContent = x2.message; go.disabled = false; go.textContent = U(wish ? 'wishIt' : 'raise'); }
    });
  }
})();
