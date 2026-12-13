(function () {
  'use strict';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(pointer: fine)').matches;
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- MAX: канал готовится, ведём в Telegram ---------- */
  var toast = $('toast'), toastTimer = null;
  function showToast() {
    if (!toast) return;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 3600);
  }
  document.querySelectorAll('[data-social="max"]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); showToast(); });
  });

  /* ---------- единый scroll-цикл ---------- */
  var header = $('header'), progress = $('progress'), toTop = $('toTop'),
      hero = $('top'), photo = $('heroPhoto'),
      docH = 1, heroH = 1, mx = 0, my = 0, ticking = false;

  function measure() {
    docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (hero) heroH = hero.offsetHeight;
  }
  function photoEnabled() { return !reduced && window.innerWidth > 1180 && photo; }
  function applyPhoto(y) {
    if (!photo) return;
    if (!photoEnabled()) { photo.style.transform = ''; return; }
    var sy = Math.min(y * 0.10, 110);
    photo.style.transform = 'translate3d(' + mx + 'px,' + (my + sy) + 'px,0)';
  }
  function update() {
    var y = window.scrollY || 0;
    if (header) header.classList.toggle('scrolled', y > 24);
    if (progress) progress.style.transform = 'scaleX(' + Math.min(1, y / docH) + ')';
    if (toTop) toTop.classList.toggle('show', y > 640);
    if (y < heroH + 200) applyPhoto(y);
    ticking = false;
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { measure(); onScroll(); }, { passive: true });
  window.addEventListener('load', function () { measure(); update(); });
  measure(); update();

  if (finePointer && !reduced && hero && photo) {
    hero.addEventListener('mousemove', function (e) {
      if (!photoEnabled()) return;
      mx = (e.clientX / window.innerWidth - .5) * 12;
      my = (e.clientY / window.innerHeight - .5) * 8;
      applyPhoto(window.scrollY || 0);
    });
    hero.addEventListener('mouseleave', function () { mx = 0; my = 0; applyPhoto(window.scrollY || 0); });
  }
  if (toTop) toTop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  });

  /* ---------- мобильное меню ---------- */
  var burger = $('burger'), nav = $('nav');
  function closeNav() {
    if (!burger || !nav) return;
    burger.classList.remove('open'); nav.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
  }
  if (burger && nav) {
    burger.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      burger.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', String(open));
    });
    nav.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', closeNav); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeNav(); });
    window.addEventListener('resize', function () { if (window.innerWidth > 1180) closeNav(); }, { passive: true });
  }

  /* ---------- появление блоков ---------- */
  var revealIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add('visible'); revealIO.unobserve(en.target); }
    });
  }, { threshold: .12 });
  document.querySelectorAll('.reveal').forEach(function (el) { revealIO.observe(el); });

  /* ---------- активный раздел в навигации ---------- */
  if (nav) {
    var navLinks = {};
    nav.querySelectorAll('a[href^="#"]').forEach(function (a) { navLinks[a.getAttribute('href').slice(1)] = a; });
    var spyIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        Object.keys(navLinks).forEach(function (id) {
          var active = id === en.target.id;
          navLinks[id].classList.toggle('active', active);
          if (active) navLinks[id].setAttribute('aria-current', 'true');
          else navLinks[id].removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    ['socials', 'directions', 'check', 'about', 'steps', 'contacts'].forEach(function (id) {
      var s = $(id); if (s) spyIO.observe(s);
    });
  }

  /* ---------- счётчики ---------- */
  function countUp(el) {
    var target = parseInt(el.getAttribute('data-count'), 10) || 0;
    if (reduced) { el.textContent = target; return; }
    var t0 = null, dur = 1200;
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * e);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var countIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { countUp(en.target); countIO.unobserve(en.target); }
    });
  }, { threshold: .6 });
  document.querySelectorAll('[data-count]').forEach(function (el) { countIO.observe(el); });

  /* ---------- самопроверка вен ---------- */
  var symGrid = $('symGrid');
  if (symGrid) {
    var inputs = Array.prototype.slice.call(symGrid.querySelectorAll('input[type="checkbox"]'));
    var needle = $('needle'), scoreEl = $('symScore'), countEl = $('symCount'),
        result = $('symResult'), title = $('symTitle'), desc = $('symDesc'), cta = $('symCta'),
        reset = $('symReset'), MAX = 8;

    var STATES = [
      { min: 0, max: 0, c: '#14B8A6', ink: '#0B7F74',
        t: 'Пока поводов нет',
        d: 'Продолжайте наблюдение: движение, компрессия при нагрузках и профилактический осмотр раз в год.',
        btn: 'Записаться на профилактику' },
      { min: 1, max: 2, c: '#1273C4', ink: '#0E5A9C',
        t: 'Плановый визит к флебологу',
        d: 'Похоже на ранние проявления. Консультация с УЗДС вен расставит всё по местам — спокойно и по делу.',
        btn: 'Записаться на консультацию' },
      { min: 3, max: 4, c: '#F5A83C', ink: '#9A6410',
        t: 'Не откладывайте визит',
        d: 'Сочетание симптомов — повод показаться врачу в ближайшие недели и сделать УЗДС вен.',
        btn: 'Записаться в ближайшее время' },
      { min: 5, max: 8, c: '#F0564A', ink: '#B3372C',
        t: 'Запишитесь как можно скорее',
        d: 'Такая картина требует очной оценки и УЗИ вен. Большинство ситуаций решается малоинвазивно за один день.',
        btn: 'Записаться срочно' }
    ];

    function stateFor(score) {
      for (var i = 0; i < STATES.length; i++) {
        if (score >= STATES[i].min && score <= STATES[i].max) return STATES[i];
      }
      return STATES[STATES.length - 1];
    }

    function render(flash) {
      var score = 0, n = 0;
      inputs.forEach(function (inp) {
        var on = inp.checked;
        inp.closest('.sym').classList.toggle('on', on);
        if (on) { score += parseInt(inp.getAttribute('data-w'), 10) || 1; n++; }
      });
      var st = stateFor(score);
      if (needle) needle.style.transform = 'rotate(' + (-90 + (score / MAX) * 180) + 'deg)';
      if (scoreEl) scoreEl.textContent = score;
      if (countEl) countEl.textContent = 'Выбрано: ' + n + ' из ' + inputs.length;
      if (result) {
        result.style.setProperty('--state', st.c);
        result.style.setProperty('--state-ink', st.ink);
        if (flash && !reduced) {
          result.classList.remove('flash');
          void result.offsetWidth;
          result.classList.add('flash');
        }
      }
      if (scoreEl) scoreEl.style.color = st.ink;
      if (title) title.textContent = st.t;
      if (desc) desc.textContent = st.d;
      if (cta) cta.textContent = st.btn;
    }

    inputs.forEach(function (inp) {
      inp.addEventListener('change', function () { render(true); });
    });
    if (reset) reset.addEventListener('click', function () {
      inputs.forEach(function (inp) { inp.checked = false; });
      render(true);
    });
    render(false);
  }

  /* ---------- год в подвале ---------- */
  var year = $('year');
  if (year) year.textContent = new Date().getFullYear();
})();