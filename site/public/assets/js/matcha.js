/* Cold Library — matcha (site/src/matcha.mjs): a hare's-fur bowl seen from above and fifteen seconds of whisking.
   Everything is drawn here, on the device. No request of any kind; nothing is stored. */
(() => {
  'use strict';
  var d = document, box = d.querySelector('[data-bowl]'); if (!box) return;
  var cv = box.querySelector('canvas'), g = cv.getContext && cv.getContext('2d'); if (!g) return;
  var btn = box.querySelector('[data-whisk]'), say = box.querySelector('[data-say]'), end = box.querySelector('[data-end]');
  /* every sentence comes from the page, so its characters are in the page's own type */
  var word = (k) => box.getAttribute('data-' + k) || '', FIRST = btn.textContent, READY = say.textContent;
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var LEN = 15, SLOW = 11.5, S = 0, k = 1, C = 0, R = 0, P = 0, wall = null, foam = null, fg = null, raf = 0;
  var st = { t0: 0, on: false, done: 0, x: 0, y: 0, px: 0, py: 0, hx: 0, hy: 0, lift: 0, hold: false, amount: 0, said: '' };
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

  /* the whisk, held at a slant: handle, binding, tines. The hand above moves slowly while the tines go back and forth. */
  function tines(x, y, a, bx, by) {
    var n = 96, i, q, c, s, m = P * 0.33, b = P * 0.125;
    g.save(); g.globalAlpha = a; g.lineCap = 'round';
    for (i = 0; i < n; i++) {
      q = i / n * 6.2832 + 0.9; c = Math.cos(q); s = Math.sin(q);
      g.strokeStyle = i % 4 === 0 ? 'rgba(122,94,48,.85)' : i % 2 ? 'rgba(232,214,164,.92)' : 'rgba(205,180,122,.9)'; g.lineWidth = Math.max(0.7, P * 0.0085);
      g.beginPath(); g.moveTo(bx + c * b, by + s * b); g.quadraticCurveTo((bx + x) / 2 + c * m * 0.98, (by + y) / 2 + s * m * 0.98, x + c * m, y + s * m); g.stroke();
    }
    g.restore();
  }
  function whisk(a, up) {
    var x = st.x + up * P * 0.3, y = st.y + up * P * 0.38, hx = st.hx + up * P * 0.42, hy = st.hy + up * P * 0.52, dx = hx - x, dy = hy - y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
    var bx = x + dx * 0.44, by = y + dy * 0.44, w0 = P * 0.125, w1 = P * 0.142, i, k2, gr;
    g.save(); g.globalAlpha = a * (1 - up * 0.7);
    gr = g.createRadialGradient(x + P * 0.1, y + P * 0.13, P * 0.06, x + P * 0.1, y + P * 0.13, P * 0.6); gr.addColorStop(0, 'rgba(12,18,5,.6)'); gr.addColorStop(1, 'rgba(12,18,5,0)'); g.fillStyle = gr; disc(g, x + P * 0.1, y + P * 0.13, P * 0.6); g.fill(); g.restore();
    if (!up && st.on) for (i = 1; i < 3; i++) { k2 = i / 3; tines(st.px + (st.x - st.px) * k2, st.py + (st.y - st.py) * k2, a * 0.22, bx, by); }
    gr = g.createRadialGradient(x, y, 0, x, y, P * 0.33); gr.addColorStop(0, 'rgba(66,54,24,' + 0.55 * a + ')'); gr.addColorStop(1, 'rgba(66,54,24,' + 0.1 * a + ')'); g.fillStyle = gr; disc(g, x, y, P * 0.32); g.fill();
    tines(x, y, a, bx, by);
    g.save(); g.globalAlpha = a;
    /* handle */
    gr = g.createLinearGradient(bx + nx * w1, by + ny * w1, bx - nx * w1, by - ny * w1); gr.addColorStop(0, '#7E6135'); gr.addColorStop(0.3, '#D9C189'); gr.addColorStop(0.52, '#F0E2B6'); gr.addColorStop(0.78, '#CBAE74'); gr.addColorStop(1, '#6F5329');
    g.beginPath(); g.moveTo(bx + nx * w0, by + ny * w0); g.lineTo(hx + nx * w1, hy + ny * w1); g.lineTo(hx - nx * w1, hy - ny * w1); g.lineTo(bx - nx * w0, by - ny * w0); g.closePath(); g.fillStyle = gr; g.fill();
    /* thread around the neck */
    for (i = 0; i < 4; i++) { var q = i * 0.026 * P, ex = bx + ux * q, ey = by + uy * q; g.lineWidth = Math.max(1, P * 0.014); g.strokeStyle = i % 2 ? '#3A2A18' : '#16100A'; g.beginPath(); g.ellipse(ex, ey, w0 * 1.03, w0 * 0.5, Math.atan2(uy, ux) - 1.5708, 0, 3.1416, true); g.stroke(); }
    /* the cut end of the bamboo */
    gr = g.createRadialGradient(hx - w1 * 0.3, hy - w1 * 0.35, 0, hx, hy, w1 * 1.05); gr.addColorStop(0, '#FBF1CF'); gr.addColorStop(0.7, '#E3CD97'); gr.addColorStop(1, '#B4955A');
    g.beginPath(); g.ellipse(hx, hy, w1 * 1.01, w1 * 0.86, Math.atan2(uy, ux) - 1.5708, 0, 6.2832); g.fillStyle = gr; g.fill(); g.lineWidth = Math.max(0.8, P * 0.008); g.strokeStyle = 'rgba(96,70,32,.7)'; g.stroke();
    g.beginPath(); g.ellipse(hx, hy, w1 * 0.7, w1 * 0.58, Math.atan2(uy, ux) - 1.5708, 0, 6.2832); g.strokeStyle = 'rgba(150,118,66,.55)'; g.stroke();
    g.restore();
  }

  function paint(now) {
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, S, S); g.drawImage(wall, 0, 0, S, S);
    g.save(); disc(g, C, C, P * 0.996); g.clip(); g.drawImage(foam, C - P, C - P, P * 2, P * 2);
    var v = g.createRadialGradient(C, C, P * 0.7, C, C, P); v.addColorStop(0, 'rgba(18,26,6,0)'); v.addColorStop(1, 'rgba(18,26,6,.46)'); g.fillStyle = v; disc(g, C, C, P); g.fill();
    g.restore();
    if (!calm && (st.on || st.hold || (st.done && st.lift < 1))) whisk(1 - st.lift, st.lift);
  }

  function tell(s) { if (s !== st.said) { st.said = s; say.textContent = s; } }
  function rest() { return [C + (st.x - C) * 0.42 + P * 0.56, C + (st.y - C) * 0.3 + P * 0.7]; }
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
      } else { st.on = false; st.done = now; st.lift = 0.001; tell(word('lift')); btn.textContent = word('again'); btn.disabled = false; }
    }
    st.last = now;
    if (st.done) {
      var q = (now - st.done) / 1000; more = true; if (!st.hold) move(st.x + (C - st.x) * 0.2, st.y + (C - st.y) * 0.2);
      st.lift = Math.max(0.001, Math.min(1, (q - 0.35) / 1.1)); if (q > 4.6) { end.classList.add('on'); more = false; }
    }
    if (st.hold) more = true;
    var h = rest(); st.hx += (h[0] - st.hx) * 0.12; st.hy += (h[1] - st.hy) * 0.12;
    paint(now); if (more) go();
  }
  function go() { if (!raf) raf = requestAnimationFrame(frame); }

  function fresh() { var l = layer(P * 2); foam = l[0]; fg = l[1]; st.amount = 0; st.lift = 0; st.done = 0; end.classList.remove('on'); edge(); }
  function size() {
    var w = Math.round(cv.clientWidth); if (!w || w === S) return; k = Math.min(2, window.devicePixelRatio || 1); S = w; C = S / 2; R = S * 0.492; P = S * 0.345;
    cv.width = cv.height = Math.round(S * k); drawWall(); if (st.on) st.on = false; fresh(); st.x = st.px = C; st.y = st.py = C; var h = rest(); st.hx = h[0]; st.hy = h[1]; paint(0); if (!st.on) { btn.disabled = false; btn.textContent = FIRST; }
  }
  btn.addEventListener('click', () => { if (st.on) return; fresh(); st.on = true; st.ph = 0; st.last = 0; st.t0 = performance.now(); st.x = st.px = C; st.y = st.py = C; btn.disabled = true; go(); });

  /* a finger or the mouse can hold the whisk as well; a vertical swipe still scrolls the page */
  function at(e) { var b = cv.getBoundingClientRect(), x = e.clientX - b.left - C, y = e.clientY - b.top - C, r = Math.hypot(x, y), m = P * 0.74; if (r > m) { x *= m / r; y *= m / r; } return [C + x, C + y, r]; }
  cv.addEventListener('pointerdown', (e) => { var p = at(e); if (p[2] > P * 1.05) return; st.hold = true; st.lift = 0; st.done = 0; end.classList.remove('on'); st.x = st.px = p[0]; st.y = st.py = p[1]; var h = rest(); st.hx = h[0]; st.hy = h[1]; if (!st.on) tell(word('fast')); go(); });
  cv.addEventListener('pointermove', (e) => { if (!st.hold) return; var p = at(e), v = Math.hypot(p[0] - st.x, p[1] - st.y); move(p[0], p[1]); var i, n = Math.min(5, 1 + (v / (P * 0.12) | 0)); for (i = 1; i <= n; i++) froth(st.px + (st.x - st.px) * i / n - C + P, st.py + (st.y - st.py) * i / n - C + P, Math.min(1, v / (P * 0.16)) * 0.8); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => cv.addEventListener(n, () => { if (!st.hold) return; st.hold = false; st.px = st.x; st.py = st.y; if (!st.on) { if (st.amount > 0.45) { st.done = performance.now(); st.lift = 0.001; tell(word('lift')); } else tell(READY); } go(); }));

  box.hidden = false; size(); window.addEventListener('resize', size);
})();
