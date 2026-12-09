/* AdamOS 98: windows you can drag, minimise, maximise and close, plus a taskbar,
   a Start menu, a clock and a wallpaper switch. */
(function () {
  'use strict';
  var root = document.documentElement;
  var desktop = document.getElementById('desktop');
  var tasks = document.getElementById('tasks');
  var startBtn = document.getElementById('start-btn');
  var startMenu = document.getElementById('start-menu');
  var wins = {};
  var z = 20;
  var small = window.matchMedia('(max-width: 700px)');

  document.querySelectorAll('.win').forEach(function (w) {
    wins[w.dataset.win] = w;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn98';
    btn.innerHTML = '<span class="ico ico-sm ico-' + w.dataset.ico + '" aria-hidden="true"></span>';
    btn.appendChild(document.createTextNode(w.dataset.title));
    btn.addEventListener('click', function () {
      if (!w.hidden && w.classList.contains('active')) minimise(w); else open(w.dataset.win);
    });
    w._task = btn;
    if (!w.hidden) tasks.appendChild(btn);
    w.addEventListener('pointerdown', function () { focus(w); });
    w.querySelectorAll('[data-act]').forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        var act = b.dataset.act;
        if (act === 'close') close(w);
        else if (act === 'min') minimise(w);
        else w.classList.toggle('maximized');
      });
    });
    var bar = w.querySelector('.titlebar');
    bar.addEventListener('dblclick', function (e) { if (!e.target.closest('.ctrls')) w.classList.toggle('maximized'); });
    drag(w, bar);
  });

  function focus(w) {
    Object.keys(wins).forEach(function (k) {
      wins[k].classList.remove('active');
      if (wins[k]._task) wins[k]._task.classList.remove('pressed');
    });
    w.classList.add('active');
    w.style.zIndex = ++z;
    w._task.classList.add('pressed');
  }
  function open(id) {
    var w = wins[id];
    if (!w) return;
    w.hidden = false;
    if (!w._task.parentNode) tasks.appendChild(w._task);
    focus(w);
    keepInView(w);
    if (history.replaceState) history.replaceState(null, '', '#' + id);
  }
  function keepInView(w) {
    if (small.matches || w.classList.contains('maximized')) return;
    var maxTop = desktop.clientHeight - w.offsetHeight - 8;
    if (w.offsetTop > maxTop) w.style.top = Math.max(0, maxTop) + 'px';
    var maxLeft = desktop.clientWidth - w.offsetWidth - 8;
    if (w.offsetLeft > maxLeft) w.style.left = Math.max(96, maxLeft) + 'px';
  }
  function close(w) {
    w.hidden = true;
    w.classList.remove('maximized');
    if (w._task.parentNode) w._task.remove();
    activateTop();
  }
  function minimise(w) {
    w.hidden = true;
    w._task.classList.remove('pressed');
    w.classList.remove('active');
    activateTop();
  }
  function activateTop() {
    var top = null;
    Object.keys(wins).forEach(function (k) {
      var w = wins[k];
      if (!w.hidden && (!top || +w.style.zIndex > +top.style.zIndex)) top = w;
    });
    if (top) focus(top);
  }

  function drag(w, handle) {
    var sx, sy, ox, oy, id = null;
    handle.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || e.target.closest('.ctrls') || small.matches || w.classList.contains('maximized')) return;
      id = e.pointerId; handle.setPointerCapture(id);
      sx = e.clientX; sy = e.clientY; ox = w.offsetLeft; oy = w.offsetTop;
    });
    handle.addEventListener('pointermove', function (e) {
      if (e.pointerId !== id) return;
      var maxX = desktop.clientWidth - 60, maxY = desktop.clientHeight - 24;
      w.style.left = Math.max(-w.offsetWidth + 80, Math.min(maxX, ox + e.clientX - sx)) + 'px';
      w.style.top = Math.max(0, Math.min(maxY, oy + e.clientY - sy)) + 'px';
    });
    var end = function (e) { if (e.pointerId === id) id = null; };
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
  }

  /* Icons: double-click to open on a desktop, single tap on touch screens. Links work without JS too. */
  document.querySelectorAll('[data-open]').forEach(function (a) {
    var inMenu = !!a.closest('.start-menu');
    a.addEventListener('click', function (e) {
      e.preventDefault();
      if (inMenu || small.matches || e.pointerType === 'touch') { open(a.dataset.open); toggleStart(false); return; }
      document.querySelectorAll('.icon.selected').forEach(function (i) { i.classList.remove('selected'); });
      a.classList.add('selected');
    });
    a.addEventListener('dblclick', function (e) { e.preventDefault(); open(a.dataset.open); });
    a.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); open(a.dataset.open); } });
  });

  /* Start menu */
  function toggleStart(force) {
    var show = typeof force === 'boolean' ? force : startMenu.hidden;
    startMenu.hidden = !show;
    startBtn.setAttribute('aria-expanded', String(show));
    startBtn.classList.toggle('pressed', show);
  }
  startBtn.addEventListener('click', function (e) { e.stopPropagation(); toggleStart(); });
  document.addEventListener('click', function (e) { if (!startMenu.hidden && !startMenu.contains(e.target)) toggleStart(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') toggleStart(false); });

  /* Wallpaper */
  var wallName = document.getElementById('wall-name');
  function setWall(w) {
    if (w === 'vapor') root.dataset.wall = 'vapor'; else delete root.dataset.wall;
    try { localStorage.setItem('retro-wall', w); } catch (e) {}
    wallName.textContent = w === 'vapor' ? 'Vaporwave' : 'Teal';
    document.dispatchEvent(new CustomEvent('themechange'));
  }
  setWall(root.dataset.wall === 'vapor' ? 'vapor' : 'teal');
  document.getElementById('wall-toggle').addEventListener('click', function () {
    setWall(root.dataset.wall === 'vapor' ? 'teal' : 'vapor');
  });

  /* Clock */
  var clock = document.getElementById('clock');
  function tick() { clock.textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }
  tick(); setInterval(tick, 15000);

  /* Personal visit counter, kept in this browser only. */
  try {
    var n = (parseInt(localStorage.getItem('retro-visits'), 10) || 0) + 1;
    localStorage.setItem('retro-visits', String(n));
    document.getElementById('visits').textContent = n;
  } catch (e) {}

  /* Open the window named in the URL, e.g. /retro/#research */
  Object.keys(wins).forEach(function (k) { if (!wins[k].hidden) keepInView(wins[k]); });
  var start = location.hash.slice(1);
  if (wins[start]) open(start); else focus(wins.about);
})();
