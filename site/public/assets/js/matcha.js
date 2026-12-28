/* Cold Library — matcha (site/src/matcha.mjs): a hare's-fur bowl seen from above and fifteen seconds of whisking.
   Everything is drawn here, on the device. No request of any kind; nothing is stored. */
(() => {
  'use strict';
  var d = document, box = d.querySelector('[data-bowl]'); if (!box) return;
  var cv = box.querySelector('canvas'), g = cv.getContext && cv.getContext('2d'); if (!g) return;
  var btn = box.querySelector('[data-whisk]'), say = box.querySelector('[data-say]'), end = box.querySelector('[data-end]');
  /* every sentence comes from the page, so its characters are in the page's own type */
  var word = (k) => box.getAttribute('data-' + k) || '', FIRST = btn.textContent;
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var LEN = 15, SLOW = 11.5, S = 0, k = 1, C = 0, R = 0, P = 0, wall = null, foam = null, fg = null, raf = 0;
  var st = { t0: 0, on: false, done: 0, x: 0, y: 0, px: 0, py: 0, lift: 0, show: 0, hold: false, amount: 0, said: '' };
  var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function layer(n) { var c = d.createElement('canvas'); c.width = c.height = Math.max(1, Math.round(n * k)); var x = c.getContext('2d'); x.scale(k, k); return [c, x]; }
  function disc(x, a, b, r) { x.beginPath(); x.arc(a, b, r, 0, 6.2832); }

  /* the bowl: blue-black glaze, iron streaks running down from a metal rim */
  function drawWall() {
    var l = layer(S), w = l[1], i, a, r0, len, m, gr; wall = l[0]; seed = 7;
    gr = w.createRadialGradient(C, C, P * 0.92, C, C, R);
    gr.addColorStop(0, '#070B10'); gr.addColorStop(0.4, '#0D1826'); gr.addColorStop(0.74, '#1B1A1C'); gr.addColorStop(0.93, '#4A2B14'); gr.addColorStop(1, '#6A3F1C');
    disc(w, C, C, R); w.fillStyle = gr; w.fill();
    w.save(); disc(w, C, C, R); w.clip(); w.lineCap = 'round';
    var n = Math.round(S * 5.2);
    for (i = 0; i < n; i++) {
      a = rnd() * 6.2832; r0 = R * (0.995 - rnd() * 0.05); len = (R - P) * (0.22 + Math.pow(rnd(), 1.7) * 0.86); m = r0 - len * 0.45;
      var ca = Math.cos(a), sa = Math.sin(a), j = a + (rnd() - 0.5) * 0.012, cj = Math.cos(j), sj = Math.sin(j);
      w.lineWidth = 0.35 + rnd() * 0.95; w.strokeStyle = 'rgba(' + (168 + rnd() * 50 | 0) + ',' + (100 + rnd() * 40 | 0) + ',' + (44 + rnd() * 26 | 0) + ',' + (0.12 + rnd() * 0.36) + ')';
      w.beginPath(); w.moveTo(C + ca * r0, C + sa * r0); w.lineTo(C + cj * m, C + sj * m); w.stroke();
      w.strokeStyle = 'rgba(' + (84 + rnd() * 40 | 0) + ',' + (112 + rnd() * 40 | 0) + ',' + (150 + rnd() * 50 | 0) + ',' + (0.05 + rnd() * 0.2) + ')';
      w.beginPath(); w.moveTo(C + cj * m, C + sj * m); w.lineTo(C + cj * (r0 - len), C + sj * (r0 - len)); w.stroke();
    }
    gr = w.createLinearGradient(C - R, C - R, C + R, C + R); gr.addColorStop(0, 'rgba(0,0,0,.62)'); gr.addColorStop(0.45, 'rgba(0,0,0,.12)'); gr.addColorStop(1, 'rgba(255,240,214,.1)');
    w.fillStyle = gr; w.fillRect(0, 0, S, S);
    /* a soft window of light on the far wall */
    gr = w.createRadialGradient(C + R * 0.52, C + R * 0.62, 0, C + R * 0.52, C + R * 0.62, R * 0.42); gr.addColorStop(0, 'rgba(214,226,240,.2)'); gr.addColorStop(1, 'rgba(214,226,240,0)');
    w.fillStyle = gr; w.fillRect(0, 0, S, S); w.restore();
    gr = w.createLinearGradient(C - R, C - R, C + R * 0.8, C + R); gr.addColorStop(0, '#F2E3B8'); gr.addColorStop(0.32, '#A6844C'); gr.addColorStop(0.62, '#5B4322'); gr.addColorStop(1, '#CDB079');
    w.lineWidth = Math.max(2, S * 0.0085); w.strokeStyle = gr; disc(w, C, C, R - w.lineWidth / 2); w.stroke();
    /* the tea before anything has been done to it */
    gr = w.createRadialGradient(C - P * 0.2, C - P * 0.25, P * 0.1, C, C, P); gr.addColorStop(0, '#5E6E24'); gr.addColorStop(0.7, '#48561A'); gr.addColorStop(1, '#2C3610');
    disc(w, C, C, P); w.fillStyle = gr; w.fill(); w.lineWidth = Math.max(1, S * 0.004); w.strokeStyle = 'rgba(6,9,5,.75)'; w.stroke();
    w.lineWidth = Math.max(1, S * 0.003); w.strokeStyle = 'rgba(214,226,150,.35)'; w.beginPath(); w.arc(C, C, P * 0.985, 0.35, 1.55); w.stroke();
  }

  /* froth: many small bubbles, coarse at first and finer as it goes on */
  function bubble(x, y, r, a, ring) {
    disc(fg, x, y, r);
    if (ring) { fg.fillStyle = 'rgba(150,172,78,' + a * 0.5 + ')'; fg.fill(); fg.lineWidth = Math.max(0.5, r * 0.22); fg.strokeStyle = 'rgba(214,226,160,' + a + ')'; fg.stroke(); }
    else { fg.fillStyle = 'rgba(' + (178 + Math.random() * 40 | 0) + ',' + (196 + Math.random() * 32 | 0) + ',' + (104 + Math.random() * 44 | 0) + ',' + a + ')'; fg.fill(); }
  }
  function froth(x, y, power) {
    var w = P * 0.34, fine = Math.min(1, st.amount), i, a, r, gr, n = 1 + power * (3 + fine * 13), q = Math.random() * 34;
    fg.save(); disc(fg, P, P, P); fg.clip();
    gr = fg.createRadialGradient(x, y, 0, x, y, w * 1.5); gr.addColorStop(0, 'rgba(' + (146 + q | 0) + ',' + (168 + q * 0.8 | 0) + ',' + (72 + q | 0) + ',' + power * (0.006 + 0.03 * fine) + ')'); gr.addColorStop(1, 'rgba(160,181,86,0)');
    fg.fillStyle = gr; fg.fillRect(x - w * 1.5, y - w * 1.5, w * 3, w * 3);
    for (i = 0; i < n; i++) {
      a = Math.random() * 6.2832; r = w * Math.sqrt(Math.random()) * 1.15;
      var big = Math.random() > 0.6 + fine * 0.39;
      bubble(x + Math.cos(a) * r, y + Math.sin(a) * r, big ? S * (0.004 + Math.random() * 0.008) : S * (0.0009 + Math.random() * 0.0022), 0.16 + Math.random() * 0.3, big);
    }
    fg.restore(); st.amount += power * 0.00068;
  }
  function edge() { var i, a, r; for (i = 0; i < 90; i++) { a = Math.random() * 6.2832; r = P * (0.9 + Math.random() * 0.085); bubble(P + Math.cos(a) * r, P + Math.sin(a) * r, S * (0.0014 + Math.random() * 0.0052), 0.3, Math.random() > 0.4); } }

  function whisk(x, y, a, grow) {
    var r = P * 0.31 * grow, i, t;
    g.save(); g.globalAlpha = a; g.translate(x, y);
    var sh = g.createRadialGradient(r * 0.16, r * 0.2, r * 0.3, r * 0.16, r * 0.2, r * 1.25); sh.addColorStop(0, 'rgba(14,20,6,.5)'); sh.addColorStop(1, 'rgba(14,20,6,0)'); g.fillStyle = sh; disc(g, r * 0.16, r * 0.2, r * 1.25); g.fill();
    for (i = 0; i < 84; i++) { t = i / 84 * 6.2832 + (i % 2 ? 0.02 : 0); g.strokeStyle = i % 3 ? 'rgba(226,207,154,.72)' : 'rgba(146,116,66,.75)'; g.lineWidth = Math.max(0.6, r * 0.022); g.beginPath(); g.moveTo(Math.cos(t) * r * 0.32, Math.sin(t) * r * 0.32); g.quadraticCurveTo(Math.cos(t + 0.05) * r * 0.78, Math.sin(t + 0.05) * r * 0.78, Math.cos(t + 0.02) * r, Math.sin(t + 0.02) * r); g.stroke(); }
    var c = g.createRadialGradient(-r * 0.1, -r * 0.12, 0, 0, 0, r * 0.36); c.addColorStop(0, '#F0E0B4'); c.addColorStop(0.75, '#CDB079'); c.addColorStop(1, '#8D6F3E'); disc(g, 0, 0, r * 0.35); g.fillStyle = c; g.fill();
    g.lineWidth = Math.max(0.8, r * 0.03); g.strokeStyle = 'rgba(70,48,20,.65)'; disc(g, 0, 0, r * 0.35); g.stroke(); disc(g, 0, 0, r * 0.2); g.fillStyle = '#5C4524'; g.fill(); disc(g, r * 0.02, r * 0.03, r * 0.165); g.fillStyle = '#2E210F'; g.fill();
    g.restore();
  }

  var stars = [];
  function sky() { var i, a, r; stars = []; for (i = 0; i < 34; i++) { a = Math.random() * 6.2832; r = P * (0.3 + 0.62 * Math.sqrt(Math.random())); stars.push([C + Math.cos(a) * r, C + Math.sin(a) * r, S * (0.0016 + Math.random() * 0.0036), Math.random() * 6]); } }
  function paint(now) {
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, S, S); g.drawImage(wall, 0, 0, S, S);
    g.save(); disc(g, C, C, P * 0.996); g.clip(); g.drawImage(foam, C - P, C - P, P * 2, P * 2);
    if (st.show > 0) {
      var m = g.createRadialGradient(C, C, 0, C, C, P * 0.3), s = st.show; m.addColorStop(0, 'rgba(240,246,206,' + 0.92 * s + ')'); m.addColorStop(0.62, 'rgba(228,238,180,' + 0.62 * s + ')'); m.addColorStop(0.8, 'rgba(212,226,150,' + 0.2 * s + ')'); m.addColorStop(1, 'rgba(212,226,150,0)');
      g.fillStyle = m; disc(g, C, C, P * 0.3); g.fill();
      stars.forEach((q) => { var tw = calm ? 0.8 : 0.55 + 0.45 * Math.sin(now / 620 + q[3]); g.fillStyle = 'rgba(250,253,232,' + tw * s + ')'; disc(g, q[0], q[1], q[2]); g.fill(); });
    }
    var v = g.createRadialGradient(C, C, P * 0.7, C, C, P); v.addColorStop(0, 'rgba(18,26,6,0)'); v.addColorStop(1, 'rgba(18,26,6,.46)'); g.fillStyle = v; disc(g, C, C, P); g.fill();
    g.restore();
    if ((st.on || st.hold || st.lift > 0) && !calm) {
      var up = 1 + st.lift * 0.7, al = Math.max(0, 1 - st.lift);
      if (!st.lift) { whisk(st.px + (st.x - st.px) * 0.33, st.py + (st.y - st.py) * 0.33, 0.22, 1); whisk(st.px + (st.x - st.px) * 0.66, st.py + (st.y - st.py) * 0.66, 0.3, 1); }
      whisk(st.x, st.y, 0.94 * al, up);
    }
  }

  function tell(s) { if (s !== st.said) { st.said = s; say.textContent = s; } }
  function move(x, y) { st.px = st.x; st.py = st.y; st.x = x; st.y = y; }
  function frame(now) {
    raf = 0; var more = false;
    if (st.on) {
      var t = (now - st.t0) / 1000, left = Math.max(0, Math.ceil(LEN - t)); more = true;
      if (t < LEN) {
        var slow = Math.max(0, (t - SLOW) / (LEN - SLOW)), f = 5.2 - 3.6 * slow, A = 1 - 0.8 * slow; st.ph = (st.ph || 0) + Math.min(0.05, (now - (st.last || now)) / 1000) * f * 6.2832;
        var dx = 0.64 * A * Math.sin(st.ph * 0.117 + 0.6), dy = Math.sqrt(Math.max(0.03, 0.5 * A * A - dx * dx)); if (!st.hold) move(C + P * dx, C + P * dy * Math.sin(st.ph));
        var steps = calm ? 1 : 3, i; for (i = 1; i <= steps; i++) froth(st.px + (st.x - st.px) * i / steps - C + P, st.py + (st.y - st.py) * i / steps - C + P, (1 - slow * 0.6) / (calm ? 0.8 : 1.5));
        btn.textContent = word('left').replace('%', left);
        tell(word(t < SLOW ? 'fast' : 'slow'));
      } else { st.on = false; st.done = now; st.lift = 0.001; sky(); tell(word('lift')); btn.textContent = word('again'); btn.disabled = false; }
    }
    st.last = now;
    if (st.done) {
      var q = (now - st.done) / 1000; more = true; if (!st.hold) move(st.x + (C - st.x) * 0.2, st.y + (C - st.y) * 0.2);
      st.lift = Math.min(1, q / 0.9); st.show = Math.max(0, Math.min(1, (q - 0.5) / 1.6)); if (st.show > 0.35) end.classList.add('on');
      if (st.lift >= 1) st.lift = st.hold ? 0 : 1; if (calm && st.show >= 1) more = false; if (q > 40) more = false;
    }
    if (st.hold) more = true;
    paint(now); if (more) go();
  }
  function go() { if (!raf) raf = requestAnimationFrame(frame); }

  function fresh() { var l = layer(P * 2); foam = l[0]; fg = l[1]; st.amount = 0; st.show = 0; st.lift = 0; st.done = 0; end.classList.remove('on'); edge(); }
  function size() {
    var w = Math.round(cv.clientWidth); if (!w || w === S) return; k = Math.min(2, window.devicePixelRatio || 1); S = w; C = S / 2; R = S * 0.492; P = S * 0.345;
    cv.width = cv.height = Math.round(S * k); drawWall(); if (st.on) st.on = false; fresh(); st.x = st.px = C; st.y = st.py = C; paint(0); if (!st.on) { btn.disabled = false; btn.textContent = FIRST; }
  }
  btn.addEventListener('click', () => { if (st.on) return; fresh(); st.on = true; st.ph = 0; st.last = 0; st.t0 = performance.now(); st.x = st.px = C; st.y = st.py = C; btn.disabled = true; go(); });

  /* a finger or the mouse can hold the whisk as well; a vertical swipe still scrolls the page */
  function at(e) { var b = cv.getBoundingClientRect(), x = e.clientX - b.left - C, y = e.clientY - b.top - C, r = Math.hypot(x, y), m = P * 0.74; if (r > m) { x *= m / r; y *= m / r; } return [C + x, C + y, r]; }
  cv.addEventListener('pointerdown', (e) => { var p = at(e); if (p[2] > P * 1.05) return; st.hold = true; st.show = 0; st.lift = 0; if (st.done) { st.done = 0; end.classList.remove('on'); } st.x = st.px = p[0]; st.y = st.py = p[1]; go(); });
  cv.addEventListener('pointermove', (e) => { if (!st.hold) return; var p = at(e), v = Math.hypot(p[0] - st.x, p[1] - st.y); move(p[0], p[1]); var i, n = Math.min(5, 1 + (v / (P * 0.12) | 0)); for (i = 1; i <= n; i++) froth(st.px + (st.x - st.px) * i / n - C + P, st.py + (st.y - st.py) * i / n - C + P, Math.min(1, v / (P * 0.16)) * 0.8); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => cv.addEventListener(n, () => { if (!st.hold) return; st.hold = false; st.px = st.x; st.py = st.y; go(); }));

  box.hidden = false; size(); window.addEventListener('resize', size);
})();
