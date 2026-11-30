/* Atend-Car · page behaviour (everything that is not 3D). */
(function () {
  'use strict';

  var WA = '5581992394626';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var root = document.documentElement;

  /* ------------------------------------------------ smooth scrolling --- */
  var lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 0.9 });
    window.__lenis = lenis;
    var raf = function (t) { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    // Lenis owns the scroll position, so the browser's own "scroll the focused
    // element into view" gets undone. Do it here for keyboard users.
    document.addEventListener('focusin', function (e) {
      var el = e.target;
      if (!el || !el.getBoundingClientRect || el.closest('.bar, .dock, dialog')) return;
      try { if (!el.matches(':focus-visible')) return; } catch (_) { /* old browsers: keep going */ }
      var r = el.getBoundingClientRect();
      var css = getComputedStyle(document.documentElement);
      var top = parseFloat(css.getPropertyValue('--bar-h')) || 0;
      var bottom = innerHeight - (document.querySelector('.dock') ? document.querySelector('.dock').offsetHeight : 0);
      if (r.top >= top && r.bottom <= bottom) return;
      lenis.scrollTo(r.top + scrollY - top - Math.max(24, (bottom - top - r.height) / 3), { immediate: true, force: true });
    });
  }
  function goTo(target) {
    var el = typeof target === 'string' ? document.querySelector(target) : target;
    if (!el) return;
    var y = el.getBoundingClientRect().top + scrollY;
    if (lenis) lenis.scrollTo(y, { duration: 1.3 });
    else scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href');
    if (id.length < 2 || !document.querySelector(id)) return;
    e.preventDefault();
    var sheet = $('#indice'); if (sheet && sheet.open) sheet.close();
    goTo(id);
    history.replaceState(null, '', id);
  });

  /* ------------------------------------------------------ text reveal --- */
  // Headings arrive word by word from behind a mask; everything else fades up.
  $$('[data-words]').forEach(function (el) {
    var i = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var w = document.createElement('span'); w.className = 'w';
            var inner = document.createElement('i'); inner.textContent = part; inner.style.setProperty('--i', i++);
            w.appendChild(inner); frag.appendChild(w);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1) walk(n);
      });
    })(el);
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
  });
  // stagger siblings that fade in together
  $$('[data-fade]').forEach(function (el) {
    var sibs = $$('[data-fade]', el.parentElement).filter(function (s) { return s.parentElement === el.parentElement; });
    var idx = sibs.indexOf(el); if (idx > 0) el.style.setProperty('--d', Math.min(idx, 6) * 90 + 'ms');
  });
  var reveal = $$('[data-words], [data-fade]');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -10% 0px' });
    reveal.forEach(function (el) { io.observe(el); });
  } else reveal.forEach(function (el) { el.classList.add('is-in'); });

  function loaded() { root.classList.add('is-loaded'); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { requestAnimationFrame(loaded); });
  else addEventListener('load', loaded);
  setTimeout(loaded, 1200);

  /* ------------------------------------------- header + hero depth ---- */
  var bar = $('#bar'), far = $('.hero__far'), glyph = $('.hero__glyph'), glow = $('.hero__glow');
  function onScroll() {
    var y = scrollY;
    bar.classList.toggle('is-scrolled', y > 24);
    if (!reduce && y < innerHeight * 1.4) {
      if (far) far.style.transform = 'translate3d(0,' + (y * 0.18) + 'px,0)';
      if (glyph) glyph.style.transform = 'translate3d(0,' + (y * 0.42) + 'px,0) rotate(' + (y * 0.012) + 'deg) scale(' + (1 + y / innerHeight * 0.12) + ')';
      if (glow) glow.style.opacity = String(Math.max(0, 1 - y / innerHeight * 0.8));
    }
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ------------------------------------------------ WhatsApp message --- */
  var chips = $$('#chips .chip'), svcs = $$('#servicos .chip'), modelo = $('#modelo'), out = $('#msg');
  var on = function (c) { return c.getAttribute('aria-pressed') === 'true'; };
  function message() {
    var picked = chips.filter(on).map(function (c) { return c.dataset.msg; });
    var services = svcs.filter(on).map(function (c) { return c.dataset.svc; });
    var car = modelo && modelo.value.trim();
    var lines = ['Olá, Atend-Car! Gostaria de agendar um serviço.'];
    if (services.length) lines.push('Serviço: ' + services.join(', ') + '.');
    if (car) lines.push('Carro: ' + car + '.');
    if (picked.length) lines.push('O que está acontecendo: ' + picked.join('; ') + '.');
    return lines.join('\n');
  }
  function syncWa() {
    var text = message();
    if (out) out.textContent = text;
    $$('[data-wa]').forEach(function (a) { a.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text); });
  }
  chips.concat(svcs).forEach(function (c) {
    c.addEventListener('click', function () {
      c.setAttribute('aria-pressed', on(c) ? 'false' : 'true'); syncWa();
      if (c.dataset.key) document.dispatchEvent(new CustomEvent('atendcar:services'));
    });
  });
  // the 3D card adds a service with the same switch the form uses
  window.AtendCar = {
    has: function (key) { var c = svcs.filter(function (x) { return x.dataset.key === key; })[0]; return !!c && on(c); },
    toggle: function (key) { var c = svcs.filter(function (x) { return x.dataset.key === key; })[0]; if (c) c.click(); return this.has(key); },
  };
  if (modelo) modelo.addEventListener('input', syncWa);
  syncWa();

  /* ----------------------------------------------- open / closed now --- */
  // Mon-Fri 08-17, Sat 08-11, Sun closed, Recife time. Holidays unknown.
  var DAYS = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  function recifeNow() {
    try {
      var o = {};
      new Intl.DateTimeFormat('en-US', { timeZone: 'America/Recife', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
        .formatToParts(new Date()).forEach(function (p) { o[p.type] = p.value; });
      return { day: DAYS[o.weekday], min: (+o.hour % 24) * 60 + (+o.minute) };
    } catch (e) { var d = new Date(); return { day: d.getDay(), min: d.getHours() * 60 + d.getMinutes() }; }
  }
  function status() {
    var n = recifeNow(), c = n.day >= 1 && n.day <= 5 ? 1020 : n.day === 6 ? 660 : 0;
    var open = c && n.min >= 480 && n.min < c, text;
    if (open) text = 'Aberto agora · fecha às ' + (c / 60) + 'h';
    else if (c && n.min < 480) text = 'Fechado · abre hoje às 8h';
    else if (n.day === 5) text = 'Fechado · abre sábado às 8h';
    else if (n.day === 6 || n.day === 0) text = 'Fechado · abre segunda às 8h';
    else text = 'Fechado · abre amanhã às 8h';
    $$('[data-status]').forEach(function (el) { el.textContent = text; el.dataset.open = open ? 'true' : 'false'; });
    $$('#horario tr').forEach(function (tr) { tr.dataset.today = tr.dataset.days.split(',').indexOf(String(n.day)) > -1 ? 'true' : 'false'; });
  }
  status(); setInterval(status, 60000);


  /* ------------------------------------------- guia: tabs ------------- */
  var tabs = $$('.guia__tabs [role="tab"]');
  function pick(t, focus) {
    tabs.forEach(function (b) {
      var on = b === t; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1;
      var panel = document.getElementById(b.getAttribute('aria-controls')); if (panel) panel.hidden = !on;
    });
    if (focus) t.focus();
    t.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduce ? 'auto' : 'smooth' });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { pick(t); });
    t.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length], true); }
    });
  });

  /* -------------------------------------------------- nav + dock ------ */
  var links = $$('.bar__index a');
  if ('IntersectionObserver' in window) {
    var nio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) { a.setAttribute('aria-current', a.getAttribute('href') === '#' + en.target.id ? 'true' : 'false'); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['quem-somos', 'especialidades', 'preventiva', 'agendar'].forEach(function (id) { var s = document.getElementById(id); if (s) nio.observe(s); });
    var dock = $('#dock'), send = $('#enviar');
    if (dock && send) new IntersectionObserver(function (en) { dock.dataset.hidden = en[0].isIntersecting ? 'true' : 'false'; }).observe(send);
  }

  var sheet = $('#indice'), opener = $('#abrir-indice');
  if (sheet && opener && sheet.showModal) {
    opener.addEventListener('click', function () { sheet.showModal(); });
    sheet.addEventListener('click', function (ev) { if (ev.target === sheet || ev.target.closest('[data-close]')) sheet.close(); });
  }
})();
