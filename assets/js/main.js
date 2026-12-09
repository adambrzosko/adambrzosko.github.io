/* Site-wide touches: theme toggle, reveal on scroll, active nav link, photo lightbox.
   Everything here is progressive: the site works fully with JavaScript off. */
(function () {
  'use strict';
  var root = document.documentElement;

  /* ---------- Theme toggle: Auto -> Light -> Dark ---------- */
  var toggle = document.querySelector('.theme-toggle');
  var order = ['auto', 'light', 'dark'];
  var labels = { auto: 'Auto', light: 'Light', dark: 'Dark' };
  function current() { return root.dataset.theme || 'auto'; }
  function apply(mode) {
    if (mode === 'auto') delete root.dataset.theme; else root.dataset.theme = mode;
    try { mode === 'auto' ? localStorage.removeItem('theme') : localStorage.setItem('theme', mode); } catch (e) {}
    if (toggle) {
      toggle.textContent = labels[mode];
      toggle.setAttribute('aria-label', 'Colour theme: ' + labels[mode] + '. Click to change.');
    }
    document.dispatchEvent(new CustomEvent('themechange'));
  }
  if (toggle) {
    apply(current());
    toggle.addEventListener('click', function () {
      apply(order[(order.indexOf(current()) + 1) % order.length]);
    });
  }
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var onSys = function () { document.dispatchEvent(new CustomEvent('themechange')); };
    mq.addEventListener ? mq.addEventListener('change', onSys) : mq.addListener(onSys);
  }

  /* ---------- Reveal sections as they scroll into view ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- Highlight the nav link for the section on screen ---------- */
  var links = {};
  document.querySelectorAll('nav a[href*="#"]').forEach(function (a) {
    var id = a.getAttribute('href').split('#')[1];
    if (id && id !== 'top') links[id] = a;
  });
  var sections = Object.keys(links).map(function (id) { return document.getElementById(id); }).filter(Boolean);
  if (sections.length && 'IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        Object.keys(links).forEach(function (id) { links[id].classList.toggle('active', id === e.target.id); });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    sections.forEach(function (s) { spy.observe(s); });
    // The last section is often too short to reach the middle band, so mark it at the bottom of the page.
    window.addEventListener('scroll', function () {
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        var lastId = sections[sections.length - 1].id;
        Object.keys(links).forEach(function (id) { links[id].classList.toggle('active', id === lastId); });
      }
    }, { passive: true });
  }

  /* ---------- Photo lightbox ---------- */
  var box = document.querySelector('dialog.lightbox');
  if (box && typeof box.showModal === 'function') {
    var big = box.querySelector('img');
    var cap = box.querySelector('p');
    document.addEventListener('click', function (ev) {
      var img = ev.target.closest('figure.photo img, article.post img');
      if (img) {
        var fig = img.closest('figure');
        var fc = fig && fig.querySelector('figcaption');
        big.src = img.currentSrc || img.src;
        big.alt = img.alt;
        cap.textContent = fc ? fc.textContent : img.alt;
        box.showModal();
      } else if (box.open && box.contains(ev.target)) {
        box.close();
      }
    });
    box.addEventListener('click', function (ev) { if (ev.target === box) box.close(); });
  }
})();
