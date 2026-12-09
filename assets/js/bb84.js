/* A small, honest BB84 simulation drawn on a canvas.
   Alice sends photons polarised in a random basis (+ or x), Bob measures in a random basis,
   and bits are kept only when the bases agree. An optional intercept-resend eavesdropper
   measures in her own random basis and re-sends what she saw, which gives about 25% errors
   in the kept key. Click the canvas to pause or play. */
(function () {
  'use strict';
  var canvas = document.getElementById('bb84');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var keyEl = document.getElementById('bb84-key');
  var qberEl = document.getElementById('bb84-qber');
  var eveBtn = document.getElementById('bb84-eve');

  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = 0, H = 0, dpr = 1;
  var colors = {};
  var photons = [], marks = [];
  var key = [];            // {bit, err}
  var kept = 0, errors = 0;
  var eveOn = false, eveFlash = 0;
  var bobBasis = 0, bobFlash = 0;
  var spawnTimer = 0;
  var userPaused = reduced, onScreen = true, last = 0, running = false;

  var EVE_AT = 0.5, TRAVEL = 2.6, SPAWN = 0.55; // position, seconds per crossing, seconds between photons
  var rnd = function () { return Math.random() < 0.5 ? 0 : 1; };

  function readColors() {
    var cs = getComputedStyle(document.documentElement);
    ['fg', 'muted', 'line', 'accent', 'card', 'ok', 'bad'].forEach(function (k) {
      colors[k] = cs.getPropertyValue('--' + k).trim();
    });
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  function x0() { return 58; }
  function x1() { return W - 58; }
  function xAt(p) { return x0() + (x1() - x0()) * p; }
  function yLine() { return H * 0.5; }

  function spawn() {
    var bit = rnd(), basis = rnd();
    photons.push({ p: 0, bit: bit, basis: basis, sBit: bit, sBasis: basis, eve: false });
  }

  function arrive(ph) {
    bobBasis = rnd(); bobFlash = 1;
    var result = bobBasis === ph.sBasis ? ph.sBit : rnd();
    var status;
    if (bobBasis !== ph.basis) {
      status = 'drop';
    } else {
      var err = result !== ph.bit;
      kept++; if (err) errors++;
      key.push({ bit: result, err: err });
      if (key.length > 64) key.shift();
      status = err ? 'bad' : 'ok';
      renderKey();
    }
    marks.push({ x: x1(), y: yLine(), t: 0, status: status });
  }

  function step(dt) {
    spawnTimer -= dt;
    if (spawnTimer <= 0) { spawn(); spawnTimer += SPAWN; }
    for (var i = photons.length - 1; i >= 0; i--) {
      var ph = photons[i];
      var before = ph.p;
      ph.p += dt / TRAVEL;
      if (eveOn && !ph.eve && before < EVE_AT && ph.p >= EVE_AT) {
        ph.eve = true; eveFlash = 1;
        var eb = rnd();
        var r = eb === ph.sBasis ? ph.sBit : rnd();
        ph.sBasis = eb; ph.sBit = r;
      }
      if (ph.p >= 1) { arrive(ph); photons.splice(i, 1); }
    }
    for (var j = marks.length - 1; j >= 0; j--) {
      marks[j].t += dt;
      if (marks[j].t > 1.2) marks.splice(j, 1);
    }
    eveFlash = Math.max(0, eveFlash - dt * 3);
    bobFlash = Math.max(0, bobFlash - dt * 3);
  }

  function angle(basis, bit) { return (basis ? Math.PI / 4 : 0) + (bit ? Math.PI / 2 : 0); }

  function station(x, label, sub, flash, col) {
    var y = yLine();
    ctx.fillStyle = colors.card; ctx.strokeStyle = flash ? col : colors.muted; ctx.lineWidth = 1.5 + flash * 1.5;
    ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = colors.fg; ctx.font = '600 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(label, x, y + 36);
    if (sub) { ctx.fillStyle = colors.muted; ctx.font = '12px system-ui, sans-serif'; ctx.fillText(sub, x, y + 52); }
  }

  function basisGlyph(x, basis, col) {
    var y = yLine(), s = 7;
    ctx.save(); ctx.translate(x, y); if (basis) ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = col; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-s, 0); ctx.lineTo(s, 0); ctx.moveTo(0, -s); ctx.lineTo(0, s); ctx.stroke();
    ctx.restore();
  }

  function draw() {
    if (!W) return;
    ctx.clearRect(0, 0, W, H);
    var y = yLine();

    // fibre
    ctx.strokeStyle = colors.line; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x0(), y); ctx.lineTo(x1(), y); ctx.stroke();

    // legend
    ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'left';
    var lx = 12, items = [['kept', colors.ok], ['error', colors.bad], ['discarded', colors.muted]];
    items.forEach(function (it) {
      ctx.fillStyle = it[1]; ctx.beginPath(); ctx.arc(lx + 4, 16, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = colors.muted; ctx.fillText(it[0], lx + 12, 20);
      lx += ctx.measureText(it[0]).width + 30;
    });
    if (userPaused) { ctx.textAlign = 'right'; ctx.fillText('paused, click to play', W - 12, 20); }

    // stations
    station(x0(), 'Alice', 'random basis', 0, colors.accent);
    station(x1(), 'Bob', 'random basis', bobFlash, colors.accent);
    basisGlyph(x1(), bobBasis, colors.accent);
    if (eveOn) {
      station(xAt(EVE_AT), 'Eve', 'intercept and resend', eveFlash, colors.bad);
      ctx.fillStyle = colors.bad; ctx.beginPath(); ctx.arc(xAt(EVE_AT), y, 4, 0, Math.PI * 2); ctx.fill();
    }

    // photons
    photons.forEach(function (ph) {
      var x = xAt(ph.p);
      var col = ph.eve ? colors.bad : colors.accent;
      ctx.save(); ctx.translate(x, y);
      ctx.shadowColor = col; ctx.shadowBlur = 12;
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.rotate(-angle(ph.sBasis, ph.sBit));
      ctx.strokeStyle = col; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(12, 0); ctx.stroke();
      ctx.restore();
    });

    // results floating up from Bob
    marks.forEach(function (m) {
      var a = Math.max(0, 1 - m.t / 1.2);
      ctx.globalAlpha = a;
      ctx.fillStyle = m.status === 'ok' ? colors.ok : m.status === 'bad' ? colors.bad : colors.muted;
      ctx.beginPath(); ctx.arc(m.x + 26, m.y - 8 - m.t * 30, 4, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    });
  }

  function renderKey() {
    var html = 'Key ';
    var show = key.slice(-40);
    for (var i = 0; i < show.length; i++) html += show[i].err ? '<span class="err">' + show[i].bit + '</span>' : show[i].bit;
    keyEl.innerHTML = html;
    qberEl.textContent = kept < 6 ? '–' : Math.round(100 * errors / kept) + '%';
  }

  function loop(t) {
    if (!running) return;
    var dt = Math.min(0.05, (t - (last || t)) / 1000);
    last = t;
    step(dt); draw();
    requestAnimationFrame(loop);
  }
  function sync() {
    var should = !userPaused && onScreen && !document.hidden;
    if (should && !running) { running = true; last = 0; requestAnimationFrame(loop); }
    else if (!should) { running = false; draw(); }
  }

  canvas.addEventListener('click', function () { userPaused = !userPaused; sync(); draw(); });
  eveBtn.addEventListener('click', function () {
    eveOn = !eveOn;
    eveBtn.setAttribute('aria-pressed', String(eveOn));
    eveBtn.textContent = eveOn ? 'Remove eavesdropper' : 'Add eavesdropper';
    key = []; kept = 0; errors = 0; renderKey(); draw();
  });
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('themechange', function () { readColors(); draw(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { onScreen = e[0].isIntersecting; sync(); }).observe(canvas);
  }
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener('resize', resize);

  readColors();
  // Pre-fill a few photons so a paused (reduced-motion) frame still shows something.
  for (var k = 0; k < 4; k++) { spawn(); photons[photons.length - 1].p = 0.15 + k * 0.22; }
  spawnTimer = SPAWN;
  renderKey();
  resize();
  sync();
})();
