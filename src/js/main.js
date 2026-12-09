/*
  Interacciones del sitio. Sin dependencias.
  Todo funciona aunque este archivo no cargue: el contenido ya está en el HTML.
*/
(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.add('app');

  var reduceMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var SVG_NS = 'http://www.w3.org/2000/svg';

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* ---------- Encabezado: borde al hacer scroll ---------- */
  var header = $('[data-header]');
  if (header) {
    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Menú en pantallas chicas ---------- */
  var toggle = $('[data-menu-toggle]');
  var nav = $('[data-nav]');
  if (toggle && nav) {
    var label = $('[data-menu-label]', toggle);
    var setOpen = function (open) {
      toggle.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
      if (label) label.textContent = open ? toggle.dataset.labelClose : toggle.dataset.labelOpen;
    };
    toggle.addEventListener('click', function () { setOpen(toggle.getAttribute('aria-expanded') !== 'true'); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { setOpen(false); toggle.focus(); }
    });
    document.addEventListener('click', function (e) {
      if (toggle.getAttribute('aria-expanded') === 'true' && !nav.contains(e.target) && !toggle.contains(e.target)) setOpen(false);
    });
    if (window.matchMedia) {
      var wide = window.matchMedia('(min-width: 921px)');
      var onWide = function () { if (wide.matches) setOpen(false); };
      if (wide.addEventListener) wide.addEventListener('change', onWide); else if (wide.addListener) wide.addListener(onWide);
    }
  }

  /* ---------- Idioma elegido: se recuerda para la próxima visita ---------- */
  document.addEventListener('click', function (e) {
    var link = e.target.closest('[data-lang-link]');
    if (!link) return;
    try { localStorage.setItem('lang', link.getAttribute('data-lang-link')); } catch (err) { /* sin almacenamiento */ }
  });

  /* ---------- Tema: oscuro por defecto; se recuerda si el visitante elige el claro ---------- */
  var themeBtn = $('[data-theme-toggle]');
  var themeMeta = $('[data-theme-color]');
  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    if (themeMeta) themeMeta.setAttribute('content', theme === 'dark' ? '#0c141c' : '#ffffff');
    if (themeBtn) themeBtn.setAttribute('aria-pressed', String(theme === 'dark'));
    var ev;
    try { ev = new Event('themechange'); } catch (e) { ev = document.createEvent('Event'); ev.initEvent('themechange', false, false); }
    document.dispatchEvent(ev);
  }
  if (themeBtn) {
    themeBtn.setAttribute('aria-pressed', String(root.getAttribute('data-theme') === 'dark'));
    themeBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('theme', next); } catch (e) { /* modo privado: solo para esta visita */ }
      if (!document.startViewTransition || reduceMotion.matches) { applyTheme(next); return; }
      // El nuevo tema se abre en círculo desde el botón.
      var r = themeBtn.getBoundingClientRect();
      var x = Math.round(r.left + r.width / 2);
      var y = Math.round(r.top + r.height / 2);
      var radius = Math.ceil(Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)));
      root.classList.add('theme-switching');
      var done = function () { root.classList.remove('theme-switching'); };
      var vt = document.startViewTransition(function () { applyTheme(next); });
      vt.ready.then(function () {
        root.animate(
          { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + radius + 'px at ' + x + 'px ' + y + 'px)'] },
          { duration: 560, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', pseudoElement: '::view-transition-new(root)' }
        );
      }).catch(done);
      vt.finished.then(done, done);
    });
  }

  /* ---------- Simulación del flujo de pedidos (tablero en vivo) ---------- */
  function bezierPoint(p, t) {
    var u = 1 - t;
    return [
      u * u * u * p[0] + 3 * u * u * t * p[2] + 3 * u * t * t * p[4] + t * t * t * p[6],
      u * u * u * p[1] + 3 * u * u * t * p[3] + 3 * u * t * t * p[5] + t * t * t * p[7]
    ];
  }
  function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function cssAttr(value) { return String(value).replace(/["\\]/g, '\\$&'); }

  /**
   * Recorre una conexión con un pulso de datos y su estela, cargando la línea a su paso.
   * Devuelve una promesa que se resuelve al llegar al destino (o al cancelarse).
   */
  function travelEdge(edge, state, isCurrent, duration) {
    if (!edge || reduceMotion.matches) return Promise.resolve();
    var svg = edge.ownerSVGElement;
    var layer = svg && svg.querySelector('.dg-tokens');
    var pts = (edge.getAttribute('data-points') || '').split(',').map(Number);
    if (!layer || pts.length !== 8) return Promise.resolve();
    var glow = edge.querySelector('.dg-glow');
    edge.classList.add('is-charging');
    edge.setAttribute('data-charge', state);
    var trail = [];
    for (var i = 5; i >= 0; i--) {
      var c = document.createElementNS(SVG_NS, 'circle');
      c.setAttribute('r', i === 0 ? '5' : String(4.2 - i * 0.5));
      c.setAttribute('class', 'dg-token is-' + state + (i === 0 ? ' dg-token--head' : ''));
      c.setAttribute('opacity', i === 0 ? '1' : String(0.75 - i * 0.12));
      c.setAttribute('cx', pts[0]);
      c.setAttribute('cy', pts[1]);
      layer.appendChild(c);
      trail.unshift(c);
    }
    var finish = function () {
      trail.forEach(function (c) { c.remove(); });
      edge.classList.remove('is-charging');
      edge.removeAttribute('data-charge');
      if (glow) glow.style.strokeDashoffset = '';
    };
    return new Promise(function (resolve) {
      var start = null;
      function frame(now) {
        if (!isCurrent()) { finish(); resolve(); return; }
        if (start === null) start = now;
        var t = Math.min(1, (now - start) / duration);
        var e = easeInOut(t);
        trail.forEach(function (c, i) {
          var xy = bezierPoint(pts, Math.max(0, e - i * 0.045));
          c.setAttribute('cx', xy[0].toFixed(1));
          c.setAttribute('cy', xy[1].toFixed(1));
        });
        if (glow) glow.style.strokeDashoffset = String(1 - e);
        if (t < 1) requestAnimationFrame(frame);
        else { finish(); resolve(); }
      }
      requestAnimationFrame(frame);
    });
  }

  function initDemo(demo) {
    var dataEl = $('[data-demo-data]', demo);
    if (!dataEl) return;
    var data;
    try { data = JSON.parse(dataEl.textContent); } catch (err) { return; }

    var hero = demo.closest('[data-hero]');
    var svgs = $$('svg.dg', demo);
    var logEl = $('[data-log]', demo);
    var statusEl = $('[data-status]', demo);
    var caseNameEl = $('[data-case-name]', demo);
    var buttons = $$('[data-case]', demo);
    var toggleBtn = $('[data-demo-toggle]', demo);
    var toggleText = toggleBtn ? $('[data-toggle-text]', toggleBtn) : null;
    var keywords = hero ? $$('[data-kw-nodes]', hero) : [];
    var STATES = ['is-ok', 'is-warn', 'is-fault', 'is-visited', 'is-active', 'is-charging', 's-ok', 's-visited'];
    var runId = 0;
    var autoplay = !reduceMotion.matches;
    var visible = false;
    var started = false;
    var running = false;
    var loopTimer = null;
    var caseIndex = 0;

    function inAll(selector) {
      var found = [];
      svgs.forEach(function (svg) { var el = svg.querySelector(selector); if (el) found.push(el); });
      return found;
    }
    function visibleSvg() {
      for (var i = 0; i < svgs.length; i++) if (svgs[i].getBoundingClientRect().width > 0) return svgs[i];
      return null;
    }
    function setStatus(text) { if (statusEl) statusEl.textContent = text || ''; }

    function reset() {
      svgs.forEach(function (svg) {
        svg.classList.remove('is-running', 'is-done', 's-done', 'is-lamptest');
        $$('.dg-node, .dg-edge, .dg-label', svg).forEach(function (el) {
          STATES.forEach(function (c) { el.classList.remove(c); });
          el.removeAttribute('data-charge');
        });
        $$('.dg-glow', svg).forEach(function (g) { g.style.strokeDashoffset = ''; });
        var tokens = $('.dg-tokens', svg);
        if (tokens) tokens.textContent = '';
      });
      if (logEl) logEl.textContent = '';
      keywords.forEach(function (k) { k.classList.remove('is-lit', 'is-warn', 'is-fault'); });
    }

    function lightKeywords(node, state) {
      keywords.forEach(function (k) {
        if ((k.getAttribute('data-kw-nodes') || '').split(' ').indexOf(node) < 0) return;
        k.classList.remove('is-warn', 'is-fault');
        if (state !== 'ok') k.classList.add('is-' + state);
        k.classList.add('is-lit');
      });
    }

    function appendLog(step) {
      if (!logEl) return;
      var li = document.createElement('li');
      li.className = 'log__line log__line--' + step.state;
      var tag = document.createElement('span');
      tag.className = 'log__tag';
      tag.textContent = step.tag;
      var msg = document.createElement('span');
      msg.className = 'log__msg';
      msg.textContent = step.log;
      li.appendChild(tag);
      li.appendChild(msg);
      logEl.appendChild(li);
    }

    function setAutoplay(on, startNow) {
      autoplay = on;
      if (toggleBtn) {
        toggleBtn.classList.toggle('is-paused', !on);
        if (toggleText) toggleText.textContent = on ? toggleBtn.getAttribute('data-text-pause') : toggleBtn.getAttribute('data-text-play');
        toggleBtn.setAttribute('aria-label', on ? toggleBtn.getAttribute('data-aria-pause') : toggleBtn.getAttribute('data-aria-play'));
      }
      clearTimeout(loopTimer);
      if (on && startNow && !running) {
        caseIndex = (caseIndex + 1) % data.cases.length;
        run(data.cases[caseIndex].id);
      }
    }

    function scheduleNext() {
      clearTimeout(loopTimer);
      if (!autoplay || !visible || document.hidden) return;
      loopTimer = setTimeout(function () {
        caseIndex = (caseIndex + 1) % data.cases.length;
        run(data.cases[caseIndex].id);
      }, 2800);
    }

    // Prueba de lámparas: todo se enciende dos veces, como un tablero al arrancar.
    function lampTest() {
      if (reduceMotion.matches) return Promise.resolve(true);
      var testId = ++runId;
      var alive = function () { return testId === runId; };
      setStatus(data.statuses.lamptest);
      var set = function (on) {
        if (!alive()) return;
        svgs.forEach(function (svg) { svg.classList.toggle('is-lamptest', on); });
        demo.classList.toggle('is-lamptest', on);
        if (hero) hero.classList.toggle('is-lamptest', on);
      };
      set(true);
      return wait(420).then(function () { set(false); return wait(160); })
        .then(function () { set(true); return wait(360); })
        .then(function () { set(false); return wait(320); })
        .then(function () { return alive(); });
    }

    function run(caseId) {
      var c = null;
      data.cases.forEach(function (x, i) { if (x.id === caseId) { c = x; caseIndex = i; } });
      if (!c) return;
      started = true;
      running = true;
      clearTimeout(loopTimer);
      var myRun = ++runId;
      var isCurrent = function () { return myRun === runId; };
      reset();
      demo.classList.remove('is-lamptest');
      if (hero) hero.classList.remove('is-lamptest');
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-case') === caseId)); });
      if (caseNameEl) caseNameEl.textContent = c.label;
      setStatus(data.statuses.running);
      svgs.forEach(function (svg) { svg.classList.add('is-running'); });
      var fast = reduceMotion.matches;

      var chain = Promise.resolve();
      var prev = null;
      var prevState = 'ok';
      c.steps.forEach(function (step) {
        var from = prev;
        var edgeState = prevState; // la conexión toma el estado de su origen: el problema se marca donde se detecta
        chain = chain.then(function () {
          if (!isCurrent()) return;
          var edges = from ? inAll('[data-edge="' + cssAttr(from + '>' + step.node) + '"]') : [];
          edges.forEach(function (e) { e.classList.add('is-visited'); });
          var shown = visibleSvg();
          var moving = null;
          edges.forEach(function (e) { if (shown && shown.contains(e)) moving = e; });
          return travelEdge(moving, edgeState, isCurrent, 520).then(function () {
            if (!isCurrent()) return;
            edges.forEach(function (e) { e.classList.add('is-' + edgeState); });
            inAll('[data-node="' + cssAttr(step.node) + '"]').forEach(function (n) {
              n.classList.add('is-' + step.state, 'is-visited', 'is-active');
              setTimeout(function () { n.classList.remove('is-active'); }, 700);
            });
            inAll('[data-label-for="' + cssAttr(step.node) + '"]').forEach(function (l) { l.classList.add('is-visited'); });
            lightKeywords(step.node, step.state);
            appendLog(step);
            return fast ? null : wait(230);
          });
        });
        prev = step.node;
        prevState = step.state;
      });
      chain.then(function () {
        if (!isCurrent()) return;
        running = false;
        svgs.forEach(function (svg) { svg.classList.remove('is-running'); svg.classList.add('is-done'); });
        setStatus(data.statuses[c.result]);
        scheduleNext();
      });
    }

    reset();
    setStatus(data.statuses.idle);
    setAutoplay(autoplay, false);
    buttons.forEach(function (b) {
      b.addEventListener('click', function () {
        setAutoplay(false, false);
        run(b.getAttribute('data-case'));
      });
    });
    if (toggleBtn) toggleBtn.addEventListener('click', function () { setAutoplay(!autoplay, true); });

    var begin = function () {
      if (started) { if (!running) scheduleNext(); return; }
      started = true;
      lampTest().then(function (ok) { if (ok) run(data.cases[0].id); });
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          visible = entry.isIntersecting;
          if (visible) begin();
          else clearTimeout(loopTimer);
        });
      }, { threshold: 0.2 }).observe(demo);
    } else {
      visible = true;
      begin();
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) clearTimeout(loopTimer);
      else if (visible && started && !running) scheduleNext();
    });
  }
  $$('[data-demo]').forEach(initDemo);

  /* ---------- Historia al bajar: el tablero queda fijo y cada capítulo enciende una parte ---------- */
  function initStory(story) {
    var viewport = $('[data-story-viewport]', story);
    var svg = viewport && $('svg.dg', viewport);
    var chapters = $$('[data-chapter]', story);
    var stageEl = $('.story__stage', story);
    if (!viewport || !svg || !chapters.length || !stageEl) return;
    var cards = {};
    $$('[data-scard]', story).forEach(function (c) { cards[c.getAttribute('data-scard')] = c; });
    var vb = (svg.getAttribute('viewBox') || '0 0 1000 300').split(/[\s,]+/).map(Number);
    var VW = vb[2] || 1000;
    var VH = vb[3] || 300;
    var centers = {};
    $$('.dg-node', svg).forEach(function (n) {
      var m = /translate\(\s*([-\d.]+)[\s,]+([-\d.]+)\s*\)/.exec(n.getAttribute('transform') || '');
      if (m) centers[n.getAttribute('data-node')] = [parseFloat(m[1]), parseFloat(m[2])];
    });
    var narrowQ = window.matchMedia ? window.matchMedia('(max-width: 999px)') : { matches: false };
    var active = -2;
    var token = 0;
    var currentFocus = [];
    story.classList.add('is-live');
    svg.style.width = VW + 'px';
    svg.style.height = VH + 'px';

    function nodeEl(id) { return svg.querySelector('[data-node="' + cssAttr(id) + '"]'); }
    function toneOf(el) {
      if (!el) return 'ok';
      return el.classList.contains('dg-tone--fault') ? 'fault' : el.classList.contains('dg-tone--warn') ? 'warn' : 'ok';
    }

    function light(ids) {
      var my = ++token;
      var alive = function () { return my === token; };
      var before = {};
      $$('.dg-node.is-visited', svg).forEach(function (n) { before[n.getAttribute('data-node')] = true; });
      $$('.dg-node, .dg-edge, .dg-label', svg).forEach(function (el) {
        el.classList.remove('is-ok', 'is-warn', 'is-fault', 'is-visited', 'is-active', 'is-charging');
        el.removeAttribute('data-charge');
      });
      $$('.dg-glow', svg).forEach(function (g) { g.style.strokeDashoffset = ''; });
      var layer = $('.dg-tokens', svg);
      if (layer) layer.textContent = '';
      svg.classList.toggle('is-done', ids.length > 0);
      var on = {};
      ids.forEach(function (id) { on[id] = true; });
      ids.forEach(function (id) {
        var n = nodeEl(id);
        if (!n) return;
        n.classList.add('is-visited', 'is-' + toneOf(n));
        if (!before[id] && !reduceMotion.matches) {
          n.classList.add('is-active');
          setTimeout(function () { n.classList.remove('is-active'); }, 700);
        }
        var l = svg.querySelector('[data-label-for="' + cssAttr(id) + '"]');
        if (l) l.classList.add('is-visited');
      });
      $$('.dg-edge', svg).forEach(function (e) {
        var a = e.getAttribute('data-from');
        var b = e.getAttribute('data-to');
        if (!on[a] || !on[b]) return;
        var state = toneOf(nodeEl(b));
        e.classList.add('is-visited');
        if (!before[b] && !reduceMotion.matches) {
          travelEdge(e, state, alive, 650).then(function () { if (alive()) e.classList.add('is-' + state); });
        } else {
          e.classList.add('is-' + state);
        }
      });
    }

    // Lleva el dibujo hasta la parte que cuenta el capítulo (como un zoom de cámara).
    function focus(ids) {
      currentFocus = ids;
      var vr = viewport.getBoundingClientRect();
      var vw = vr.width;
      var vh = vr.height;
      if (!vw || !vh) return;
      var narrow = narrowQ.matches;
      var fit = Math.min(vw / VW, vh / VH) * 0.92;
      var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      ids.forEach(function (id) {
        var c = centers[id];
        if (!c) return;
        x0 = Math.min(x0, c[0] - 84); x1 = Math.max(x1, c[0] + 84);
        y0 = Math.min(y0, c[1] - 60); y1 = Math.max(y1, c[1] + 60);
      });
      var s, cx, cy, fy;
      if (!isFinite(x0)) {
        s = fit; cx = VW / 2; cy = VH / 2; fy = vh / 2;
      } else {
        var areaW = vw * (narrow ? 0.92 : 0.86);
        var areaH = vh * (narrow ? 0.5 : 0.56);
        s = Math.max(fit, Math.min(narrow ? 1.9 : 1.75, areaW / (x1 - x0), areaH / (y1 - y0)));
        cx = (x0 + x1) / 2; cy = (y0 + y1) / 2;
        fy = vh * (narrow ? 0.3 : 0.36);
      }
      var tx = vw / 2 - cx * s;
      var ty = fy - cy * s;
      svg.style.transform = 'translate(' + tx.toFixed(1) + 'px, ' + ty.toFixed(1) + 'px) scale(' + s.toFixed(4) + ')';
    }

    function countUp(ch) {
      var el = $('[data-count-to]', ch);
      if (!el) return;
      var to = +el.getAttribute('data-count-to');
      var from = +el.getAttribute('data-count-from');
      if (reduceMotion.matches || from === to) { el.textContent = String(to); return; }
      var run = (el.__run || 0) + 1;
      el.__run = run;
      var start = null;
      el.textContent = String(from);
      requestAnimationFrame(function step(now) {
        if (el.__run !== run) return;
        if (start === null) start = now;
        var p = Math.min(1, (now - start) / 900);
        var e = 1 - Math.pow(1 - p, 3);
        el.textContent = String(Math.round(from + (to - from) * e));
        if (p < 1) requestAnimationFrame(step);
      });
    }

    function setActive(i) {
      if (i === active) return;
      active = i;
      var ch = chapters[i] || null;
      chapters.forEach(function (c, j) { c.classList.toggle('is-active', j === i); });
      var list = function (attr) { return ch ? (ch.getAttribute(attr) || '').split(' ').filter(Boolean) : []; };
      var card = ch ? ch.getAttribute('data-card') : '';
      Object.keys(cards).forEach(function (k) { cards[k].classList.toggle('is-on', k === card); });
      light(list('data-light'));
      focus(list('data-focus'));
      if (ch) countUp(ch);
    }

    var ticking = false;
    function update() {
      ticking = false;
      var line;
      if (narrowQ.matches) {
        var sr = stageEl.getBoundingClientRect();
        line = sr.bottom + (window.innerHeight - sr.bottom) * 0.4;
      } else {
        line = window.innerHeight * 0.56;
      }
      var idx = -1;
      chapters.forEach(function (c, i) { if (c.getBoundingClientRect().top <= line) idx = i; });
      setActive(idx);
    }
    var onScroll = function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', function () { focus(currentFocus); onScroll(); });
    update();
  }
  $$('[data-story]').forEach(initStory);

  /* ---------- Portada: tarjetas de trabajo que flotan en desorden y se ordenan solas ---------- */
  // El titular se escribe letra por letra. El texto completo ya está en la página (y en una copia
  // para lectores de pantalla), así que no hay saltos de diseño ni contenido que falte sin JavaScript.
  function typeTitle(el) {
    if (!el || reduceMotion.matches) return;
    var text = el.textContent;
    el.textContent = '';
    var chars = [];
    for (var i = 0; i < text.length; i++) {
      var span = document.createElement('span');
      span.className = 'ch';
      span.textContent = text.charAt(i);
      el.appendChild(span);
      chars.push(span);
    }
    var caret = document.createElement('span');
    caret.className = 'hero__caret';
    el.insertBefore(caret, chars[0] || null);
    el.classList.add('is-typing');
    var n = 0;
    function next() {
      if (n >= chars.length) {
        el.classList.remove('is-typing');
        el.classList.add('is-typed');
        setTimeout(function () { el.classList.add('is-done'); }, 3200);
        return;
      }
      chars[n].classList.add('on');
      n++;
      el.insertBefore(caret, chars[n] || null);
      var ch = text.charAt(n - 1);
      setTimeout(next, ch === ' ' ? 70 : ch === ',' || ch === '.' ? 160 : 34 + Math.random() * 30);
    }
    setTimeout(next, 260);
  }

  function initDesk(hero) {
    typeTitle($('[data-type]', hero));
    var stage = $('[data-desk-stage]', hero);
    var desk = stage && $('[data-desk]', stage);
    if (!desk) return;
    var cfg = {};
    try { cfg = JSON.parse(($('[data-desk-data]', hero) || {}).textContent || '{}'); } catch (e) { cfg = {}; }
    var badges = cfg.badges || [];
    var colEls = $$('[data-col]', desk);
    var NC = colEls.length || 4;
    var PER = 2;
    var svg = $('[data-desk-wires]', desk);
    var cards = $$('[data-card]', desk).map(function (el, i) {
      return { el: el, i: i, seed: Math.random() * 100, x: 0, y: 0, z: -600, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, o: 0, role: 'cloud', col: -1, row: 0, from: 0, exitT: 0, zi: null };
    });
    if (cards.length < NC * PER + 1) return;
    desk.classList.add('is-live');

    var W = 0, H = 0, cw = 160, ch = 96, compact = false;
    var colX = [], rowY = [], railY = 0;
    var columns = [];
    for (var c = 0; c < NC; c++) columns.push([]);
    var t = 0, last = 0, raf = null, running = false;
    var visible = true, paused = false, assembled = false, nextTick = 0;
    var still = reduceMotion.matches;
    var ASSEMBLE_AT = still ? 0 : 1.15;
    var TICK = 2.6;
    var pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    var rail = null, spark = null;

    function rand(a, b) { return a + Math.random() * (b - a); }
    var PERSP = 1100;
    var block = { x0: 0, x1: 1, y0: 0, y1: 1 };
    // Posición en pantalla (0 a 1) y profundidad. Las tarjetas lejanas se ubican alrededor del tablero, no detrás.
    function seedCloud(card, near) {
      card.bz = near ? rand(-320, 150) : rand(-720, -380);
      for (var tries = 0; tries < 14; tries++) {
        card.sx = near ? rand(-0.04, 0.96) : rand(-0.12, 1.02);
        card.sy = near ? rand(0.02, 0.92) : rand(-0.12, 1.04);
        if (near) break;
        var inside = card.sx > block.x0 - 0.1 && card.sx < block.x1 && card.sy > block.y0 - 0.12 && card.sy < block.y1;
        if (!inside) break;
      }
    }
    // De la posición en pantalla a la posición real, según la perspectiva y la profundidad.
    function world(card, z) {
      var f = (PERSP - z) / PERSP;
      var cx = W * 0.5, cy = H * 0.42;
      return { x: cx + (card.sx * (W - cw) - cx) * f, y: cy + (card.sy * (H - ch) - cy) * f };
    }
    cards.forEach(function (card) { seedCloud(card, true); });

    function setStage(card, c) {
      card.el.setAttribute('data-stage', String(c));
      var b = $('[data-badge]', card.el);
      if (b) b.textContent = badges[c] || '';
    }

    function layout() {
      var r = stage.getBoundingClientRect();
      W = Math.max(1, r.width);
      H = Math.max(1, r.height);
      compact = W < 560;
      desk.classList.toggle('is-compact', compact);
      var gap = compact ? 7 : Math.max(16, Math.min(30, W * 0.03));
      cw = Math.floor(Math.min(compact ? 130 : 190, (W - gap * (NC - 1)) / NC));
      desk.style.setProperty('--cw', cw + 'px');
      desk.style.removeProperty('--ch');
      ch = 0;
      cards.forEach(function (card) { ch = Math.max(ch, card.el.offsetHeight); });
      if (!ch) ch = compact ? 58 : 96;
      desk.style.setProperty('--ch', ch + 'px');
      var rowGap = compact ? 8 : 14;
      var headH = compact ? 40 : 52;
      var block = headH + PER * ch + (PER - 1) * rowGap;
      var top = Math.max(6, (H - block) / 2);
      var x0 = (W - (cw * NC + gap * (NC - 1))) / 2;
      colX = [];
      for (var i = 0; i < NC; i++) colX.push(x0 + i * (cw + gap));
      railY = top + headH - (compact ? 12 : 16);
      rowY = [];
      for (var k = 0; k < PER; k++) rowY.push(top + headH + k * (ch + rowGap));
      block = { x0: x0 / W, x1: (x0 + cw * NC + gap * (NC - 1) - cw) / W, y0: top / H, y1: (top + block_h(headH, rowGap)) / H };
      colEls.forEach(function (el, i) {
        el.style.transform = 'translate(' + colX[i].toFixed(1) + 'px,' + top.toFixed(1) + 'px)';
        el.style.width = cw + 'px';
      });
      drawRail(top);
    }

    function block_h(headH, rowGap) { return headH + PER * ch + (PER - 1) * rowGap - ch; }
    function drawRail() {
      if (!svg) return;
      var x1 = colX[0] + 5, x2 = colX[NC - 1] + 5;
      var d = 'M' + x1.toFixed(1) + ' ' + railY.toFixed(1) + 'H' + x2.toFixed(1);
      if (!rail) {
        svg.innerHTML = '<path class="desk__rail" pathLength="1"></path><path class="desk__spark" pathLength="1"></path>';
        rail = svg.firstChild;
        spark = svg.lastChild;
      }
      rail.setAttribute('d', d);
      spark.setAttribute('d', d);
    }

    function target(card) {
      var s = card.seed;
      if (card.role === 'slot' && t >= card.from) {
        return { x: colX[card.col], y: rowY[card.row], z: 0, rx: 0, ry: 0, rz: still ? 0 : Math.sin(t * 0.9 + s) * 0.6, o: 1 };
      }
      if (card.role === 'exit') {
        var k = Math.min(1, (t - card.exitT) / 0.9);
        return { x: W + cw * 0.3, y: rowY[PER - 1] - 30, z: -240, rx: 4, ry: -26, rz: 5, o: 1 - k };
      }
      var depth = (card.bz + 760) / 900;
      var z = card.bz + (still ? 0 : Math.sin(t * 0.16 + s * 0.7) * 70);
      var p = world(card, z);
      return {
        x: p.x + (still ? 0 : Math.sin(t * 0.21 + s) * W * 0.04),
        y: p.y + (still ? 0 : Math.cos(t * 0.17 + s * 1.7) * H * 0.05),
        z: z,
        rx: Math.sin((still ? 0 : t * 0.29) + s) * 24,
        ry: Math.cos((still ? 0 : t * 0.23) + s * 1.3) * 30,
        rz: Math.sin((still ? 0 : t * 0.19) + s * 2.1) * 14,
        o: assembled ? Math.max(0.3, Math.min(0.62, 0.25 + depth * 0.55)) : Math.max(0.4, Math.min(1, depth * 1.1)),
      };
    }

    function setCloud(card, on) {
      if (card.isCloud !== on) { card.isCloud = on; card.el.classList.toggle('is-far', on); }
    }
    function apply(card) {
      var depth = Math.max(0.15, 1 + card.z / 900);
      var px = pointer.x * 26 * depth;
      var py = pointer.y * 16 * depth;
      card.el.style.transform = 'translate3d(' + (card.x + px).toFixed(1) + 'px,' + (card.y + py).toFixed(1) + 'px,' + card.z.toFixed(1) + 'px) rotateX(' + card.rx.toFixed(2) + 'deg) rotateY(' + card.ry.toFixed(2) + 'deg) rotateZ(' + card.rz.toFixed(2) + 'deg)';
      card.el.style.opacity = card.o.toFixed(3);
      var zi = Math.round(card.z + 1000);
      if (zi !== card.zi) { card.zi = zi; card.el.style.zIndex = String(zi); }
    }

    function pickCloud() {
      var best = null;
      cards.forEach(function (card) {
        if (card.role !== 'cloud') return;
        if (!best || card.bz + card.seed * 2 > best.bz + best.seed * 2) best = card;
      });
      return best;
    }

    function assemble() {
      assembled = true;
      var pool = cards.slice().sort(function (a, b) { return b.bz - a.bz; });
      var n = 0;
      for (var c = 0; c < NC; c++) {
        for (var r = 0; r < PER; r++) {
          var card = pool[n++];
          card.role = 'slot';
          card.col = c;
          card.row = r;
          card.from = t + (still ? 0 : (c * PER + r) * 0.075);
          columns[c].push(card);
          setStage(card, c);
        }
      }
      cards.forEach(function (card) { if (card.role === 'cloud') seedCloud(card, false); });
      nextTick = t + TICK + 0.6;
    }

    function pulse() {
      colEls.forEach(function (el) {
        el.classList.remove('is-hot');
        void el.offsetWidth;
        el.classList.add('is-hot');
      });
      if (spark) {
        spark.classList.remove('is-on');
        void spark.getBoundingClientRect();
        spark.classList.add('is-on');
      }
    }

    // Cada pulso: la última columna entrega su tarjeta, las demás avanzan y entra trabajo nuevo.
    function tick() {
      var out = columns[NC - 1].pop();
      if (out) { out.role = 'exit'; out.exitT = t; out.col = -1; }
      for (var c = NC - 2; c >= 0; c--) {
        var mv = columns[c].pop();
        if (mv) { columns[c + 1].unshift(mv); mv.col = c + 1; setStage(mv, c + 1); }
      }
      var inc = pickCloud();
      if (inc) { columns[0].unshift(inc); inc.role = 'slot'; inc.col = 0; inc.from = t; setStage(inc, 0); }
      columns.forEach(function (list) { list.forEach(function (card, r) { card.row = r; }); });
      pulse();
    }

    function step(dt) {
      t += dt;
      pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 3);
      pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 3);
      if (!assembled && t >= ASSEMBLE_AT) assemble();
      if (assembled && !still && t >= nextTick) { tick(); nextTick = t + TICK; }
      cards.forEach(function (card) {
        if (card.role === 'exit' && t - card.exitT >= 0.95) {
          card.role = 'cloud';
          seedCloud(card, false);
          card.el.removeAttribute('data-stage');
          var badge = $('[data-badge]', card.el);
          if (badge) badge.textContent = '';
          card.z = card.bz - 200;
          var q = world(card, card.z);
          card.x = q.x;
          card.y = q.y;
          card.vx = card.vy = card.vz = 0;
        }
        var g = target(card);
        var slot = card.role === 'slot' && t >= card.from;
        setCloud(card, assembled && card.role === 'cloud');
        var K = slot ? 90 : card.role === 'exit' ? 30 : 10;
        var D = slot ? 16 : card.role === 'exit' ? 9 : 6;
        card.vx += (K * (g.x - card.x) - D * card.vx) * dt; card.x += card.vx * dt;
        card.vy += (K * (g.y - card.y) - D * card.vy) * dt; card.y += card.vy * dt;
        card.vz += (K * (g.z - card.z) - D * card.vz) * dt; card.z += card.vz * dt;
        var k = 1 - Math.exp(-dt * (slot ? 7 : 2.2));
        card.rx += (g.rx - card.rx) * k;
        card.ry += (g.ry - card.ry) * k;
        card.rz += (g.rz - card.rz) * k;
        card.o += (g.o - card.o) * (1 - Math.exp(-dt * 4));
        apply(card);
      });
    }

    // Movimiento reducido: el tablero aparece ordenado y quieto, sin tarjetas que viajen.
    function settle() {
      cards.forEach(function (card) {
        var g = target(card);
        card.x = g.x; card.y = g.y; card.z = g.z; card.rx = g.rx; card.ry = g.ry; card.rz = g.rz; card.o = g.o;
        apply(card);
      });
    }

    function frame(now) {
      raf = null;
      if (!running) return;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      step(dt);
      raf = requestAnimationFrame(frame);
    }
    function play() {
      if (running || still) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(frame);
    }
    function pause() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = null;
    }
    function sync() {
      if (visible && !document.hidden && !paused) play(); else pause();
    }

    layout();
    if (still) {
      assemble();
      settle();
    } else {
      cards.forEach(function (card) {
        card.z = card.bz - 300;
        var q = world(card, card.z);
        card.x = q.x;
        card.y = q.y;
        apply(card);
      });
    }
    var onResize = function () { layout(); if (still || !running) settle(); };
    if (window.ResizeObserver) new ResizeObserver(onResize).observe(stage);
    else window.addEventListener('resize', onResize);
    if (window.matchMedia && window.matchMedia('(pointer: fine)').matches && !still) {
      hero.addEventListener('pointermove', function (e) {
        var r = stage.getBoundingClientRect();
        pointer.tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
        pointer.ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
      });
      hero.addEventListener('pointerleave', function () { pointer.tx = 0; pointer.ty = 0; });
    }
    var pauseBtn = $('[data-hero-pause]', hero);
    if (pauseBtn) {
      pauseBtn.addEventListener('click', function () {
        paused = !paused;
        hero.classList.toggle('is-paused', paused);
        pauseBtn.setAttribute('aria-label', paused ? pauseBtn.getAttribute('data-aria-play') : pauseBtn.getAttribute('data-aria-pause'));
        sync();
      });
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; sync(); }).observe(hero);
    }
    document.addEventListener('visibilitychange', sync);
    sync();
  }
  $$('[data-hero]').forEach(initDesk);

  /* ---------- Cinta de automatizaciones ---------- */
  $$('[data-ticker]').forEach(function (ticker) {
    var btn = $('[data-ticker-toggle]', ticker);
    if (btn) {
      btn.addEventListener('click', function () {
        var paused = ticker.classList.toggle('is-paused');
        btn.setAttribute('aria-label', paused ? btn.getAttribute('data-aria-play') : btn.getAttribute('data-aria-pause'));
      });
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        ticker.classList.toggle('is-offscreen', !entries[0].isIntersecting);
      }).observe(ticker);
    }
  });

  /* ---------- Cable conductor: se energiza al bajar y enciende cada sección ---------- */
  function initWire(root) {
    var wire = $('.wire', root);
    if (!wire) return;
    var stops = $$('[data-wire-stop]', root).map(function (section) {
      var el = document.createElement('span');
      el.className = 'wire__stop';
      wire.appendChild(el);
      return { section: section, el: el, y: 0 };
    });
    if (!stops.length) return;
    var length = 0;
    var ticking = false;
    function update() {
      ticking = false;
      if (!length) return;
      var top = root.getBoundingClientRect().top;
      var y = reduceMotion.matches ? length : Math.max(0, Math.min(length, window.innerHeight * 0.55 - top));
      wire.style.setProperty('--wire-p', (y / length).toFixed(4));
      wire.style.setProperty('--wire-y', y.toFixed(1) + 'px');
      wire.classList.toggle('is-active', y > 0 && y < length);
      stops.forEach(function (s) { s.el.classList.toggle('is-on', y >= s.y - 2); });
    }
    function layout() {
      var rootRect = root.getBoundingClientRect();
      var wireRect = wire.getBoundingClientRect();
      stops.forEach(function (s) {
        var title = s.section.querySelector('.section__title') || s.section;
        var r = title.getBoundingClientRect();
        s.y = r.top - rootRect.top + r.height / 2;
        s.el.style.top = s.y.toFixed(1) + 'px';
        s.el.style.setProperty('--branch', Math.max(0, r.left - (wireRect.left + 7) - 18).toFixed(1) + 'px');
      });
      length = stops[stops.length - 1].y;
      wire.style.setProperty('--wire-length', length.toFixed(1) + 'px');
      update();
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener('resize', layout);
    if (window.ResizeObserver) new ResizeObserver(layout).observe(root);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
    layout();
  }
  $$('[data-wire]').forEach(initWire);

  var cable = $('[data-scroll-cable]');
  if (cable) {
    var cableTick = false;
    var updateCable = function () {
      cableTick = false;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      cable.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0).toFixed(4) + ')';
    };
    window.addEventListener('scroll', function () {
      if (!cableTick) { cableTick = true; requestAnimationFrame(updateCable); }
    }, { passive: true });
    window.addEventListener('resize', updateCable);
    updateCable();
  }

  /* ---------- Diagramas: los que están fuera de pantalla se dibujan al aparecer ---------- */
  var diagrams = $$('.diagram');
  if (diagrams.length && 'IntersectionObserver' in window && !reduceMotion.matches) {
    var reveal = function (d) {
      if (!d.classList.contains('is-pending')) return;
      d.classList.add('is-revealing');
      // Un cuadro de espera para que el navegador registre el estado oculto antes de animar.
      requestAnimationFrame(function () { requestAnimationFrame(function () { d.classList.remove('is-pending'); }); });
    };
    var drawObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { reveal(entry.target); drawObserver.unobserve(entry.target); }
      });
    }, { threshold: 0.2 });
    diagrams.forEach(function (d) {
      if (d.getBoundingClientRect().top > window.innerHeight) {
        d.classList.add('is-pending');
        drawObserver.observe(d);
      }
    });
    window.addEventListener('beforeprint', function () { diagrams.forEach(function (d) { d.classList.remove('is-pending'); }); });
  }

  /* ---------- Diagramas interactivos: ejecutar el flujo y ver la ficha de cada paso ---------- */
  function initInteractiveDiagram(fig) {
    var svgs = $$('svg.dg', fig);
    if (!svgs.length) return;
    var runBtn = $('[data-dg-run]', fig);
    var runText = runBtn && $('[data-dg-run-text]', runBtn);
    var panel = $('[data-dg-panel]', fig);
    var hint = $('[data-dg-hint]', fig);
    var slot = $('[data-dg-slot]', fig);
    var closeBtn = $('[data-dg-close]', fig);
    var STATES = ['is-ok', 'is-warn', 'is-fault', 'is-visited', 'is-active', 'is-charging', 'is-selected'];
    var toneOf = function (el) {
      return el.classList.contains('dg-tone--fault') ? 'fault' : el.classList.contains('dg-tone--warn') ? 'warn' : 'ok';
    };

    // El grafo se lee del propio dibujo: nodos, conexiones y su tono.
    var nodes = {};
    var order = [];
    $$('.dg-node', svgs[0]).forEach(function (n) {
      var id = n.getAttribute('data-node');
      nodes[id] = { id: id, tone: toneOf(n), out: [], inc: [] };
      order.push(id);
    });
    $$('.dg-edge', svgs[0]).forEach(function (el) {
      var from = el.getAttribute('data-from');
      var to = el.getAttribute('data-to');
      if (!nodes[from] || !nodes[to]) return;
      var edge = { from: from, to: to, tone: toneOf(el) };
      nodes[from].out.push(edge);
      nodes[to].inc.push(edge);
    });
    var starts = order.filter(function (id) { return !nodes[id].inc.length; });
    if (!starts.length && order.length) starts = [order[0]];

    // Sin JavaScript los pasos son parte de la imagen; acá se vuelven botones.
    svgs.forEach(function (svg) {
      svg.setAttribute('role', 'group');
      $$('.dg-node[data-dg-label]', svg).forEach(function (n) {
        n.setAttribute('tabindex', '0');
        n.setAttribute('role', 'button');
        n.setAttribute('aria-pressed', 'false');
        n.setAttribute('aria-label', n.getAttribute('data-dg-label'));
      });
    });

    function inAll(selector) {
      var found = [];
      svgs.forEach(function (svg) { $$(selector, svg).forEach(function (el) { found.push(el); }); });
      return found;
    }
    function visibleSvg() {
      for (var i = 0; i < svgs.length; i++) if (svgs[i].getBoundingClientRect().width > 0) return svgs[i];
      return svgs[0];
    }
    function nodeEls(id) { return inAll('[data-node="' + cssAttr(id) + '"]'); }
    function light(id, state, pulse) {
      nodeEls(id).forEach(function (n) {
        n.classList.add('is-visited', 'is-' + state);
        if (pulse) {
          n.classList.add('is-active');
          setTimeout(function () { n.classList.remove('is-active'); }, 700);
        }
      });
      inAll('[data-label-for="' + cssAttr(id) + '"]').forEach(function (l) { l.classList.add('is-visited'); });
    }
    function clearStates() {
      fig.classList.remove('is-pending', 'is-revealing');
      svgs.forEach(function (svg) {
        svg.classList.remove('is-running', 'is-done');
        $$('.dg-node, .dg-edge, .dg-label', svg).forEach(function (el) {
          STATES.forEach(function (c) { el.classList.remove(c); });
          el.removeAttribute('data-charge');
        });
        $$('.dg-node[aria-pressed]', svg).forEach(function (n) { n.setAttribute('aria-pressed', 'false'); });
        $$('.dg-glow', svg).forEach(function (g) { g.style.strokeDashoffset = ''; });
        var tokens = $('.dg-tokens', svg);
        if (tokens) tokens.textContent = '';
      });
    }

    var runId = 0;
    var selected = null;
    function setRunLabel(key) {
      if (runText && runBtn) runText.textContent = runBtn.getAttribute('data-text-' + key) || runText.textContent;
      if (runBtn) runBtn.classList.toggle('is-running', key === 'running');
    }

    function closeCard(restoreFocus) {
      var prev = selected;
      selected = null;
      if (slot) { slot.textContent = ''; slot.hidden = true; }
      if (hint) hint.hidden = false;
      if (closeBtn) closeBtn.hidden = true;
      if (panel) panel.classList.remove('has-card');
      if (restoreFocus && prev) {
        var target = visibleSvg().querySelector('[data-node="' + cssAttr(prev) + '"]');
        if (target) target.focus();
      }
    }
    function reset() {
      runId++;
      clearStates();
      closeCard(false);
      setRunLabel('run');
    }

    // Camino más corto desde el disparador hasta el paso elegido.
    function pathTo(target) {
      var prev = {};
      var seen = {};
      var queue = starts.slice();
      starts.forEach(function (id) { seen[id] = true; });
      while (queue.length) {
        var id = queue.shift();
        if (id === target) break;
        nodes[id].out.forEach(function (e) {
          if (!seen[e.to]) { seen[e.to] = true; prev[e.to] = id; queue.push(e.to); }
        });
      }
      var path = [target];
      while (prev[path[0]] !== undefined) path.unshift(prev[path[0]]);
      return path;
    }

    function select(id) {
      if (!nodes[id]) return;
      if (selected === id) { reset(); return; }
      runId++;
      clearStates();
      setRunLabel('run');
      selected = id;
      var path = pathTo(id);
      // El problema se marca donde se detecta: la decisión anterior toma el tono de la salida.
      var states = {};
      path.forEach(function (p) { states[p] = 'ok'; });
      if (nodes[id].tone !== 'ok') {
        states[id] = nodes[id].tone;
        if (path.length > 1) states[path[path.length - 2]] = nodes[id].tone;
      }
      svgs.forEach(function (svg) { svg.classList.add('is-done'); });
      path.forEach(function (p, i) {
        light(p, states[p], p === id);
        if (i > 0) {
          inAll('[data-edge="' + cssAttr(path[i - 1] + '>' + p) + '"]').forEach(function (e) {
            e.classList.add('is-visited', 'is-' + states[path[i - 1]]);
          });
        }
      });
      nodeEls(id).forEach(function (n) { n.classList.add('is-selected'); n.setAttribute('aria-pressed', 'true'); });

      var tpl = fig.querySelector('template[data-dg-card="' + cssAttr(id) + '"]');
      if (slot) {
        slot.textContent = '';
        if (tpl && tpl.content) slot.appendChild(document.importNode(tpl.content, true));
        slot.hidden = false;
        slot.scrollTop = 0;
      }
      if (hint) hint.hidden = true;
      if (closeBtn) closeBtn.hidden = false;
      if (panel) panel.classList.add('has-card');
      keepNodeVisible(id);
    }

    // La ficha queda fija abajo mientras se mira el diagrama: si tapa el paso elegido, se corre la página.
    function keepNodeVisible(id) {
      if (!panel) return;
      requestAnimationFrame(function () {
        var n = visibleSvg().querySelector('[data-node="' + cssAttr(id) + '"]');
        if (!n) return;
        var nr = n.getBoundingClientRect();
        var pr = panel.getBoundingClientRect();
        var overlap = nr.bottom + 16 - pr.top;
        if (pr.top < window.innerHeight && overlap > 0 && nr.top - overlap > 72) {
          window.scrollBy({ top: overlap, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
        }
      });
    }

    // Recorre el camino principal (sin errores ni alertas), nivel por nivel.
    function run() {
      reset();
      var my = runId;
      var alive = function () { return my === runId; };
      var fast = reduceMotion.matches;
      var levels = [];
      var seen = {};
      var level = starts.slice();
      level.forEach(function (id) { seen[id] = true; });
      while (level.length) {
        levels.push(level);
        var next = [];
        level.forEach(function (id) {
          nodes[id].out.forEach(function (e) {
            if (e.tone === 'ok' && nodes[e.to].tone === 'ok' && !seen[e.to]) { seen[e.to] = true; next.push(e.to); }
          });
        });
        level = next;
      }
      svgs.forEach(function (svg) { svg.classList.add('is-running'); });
      setRunLabel('running');
      var shown = visibleSvg();
      var chain = Promise.resolve();
      levels.forEach(function (lvl, i) {
        chain = chain.then(function () {
          if (!alive()) return null;
          var moves = [];
          if (i > 0) {
            lvl.forEach(function (id) {
              nodes[id].inc.forEach(function (e) {
                if (e.tone !== 'ok' || levels[i - 1].indexOf(e.from) === -1) return;
                var els = inAll('[data-edge="' + cssAttr(e.from + '>' + e.to) + '"]');
                els.forEach(function (el) { el.classList.add('is-visited'); });
                var moving = null;
                els.forEach(function (el) { if (shown.contains(el)) moving = el; });
                moves.push(travelEdge(moving, 'ok', alive, 560).then(function () {
                  if (alive()) els.forEach(function (el) { el.classList.add('is-ok'); });
                }));
              });
            });
          }
          return Promise.all(moves).then(function () {
            if (!alive()) return null;
            lvl.forEach(function (id) { light(id, 'ok', true); });
            return fast ? null : wait(i === 0 ? 260 : 180);
          });
        });
      });
      chain.then(function () {
        if (!alive()) return;
        svgs.forEach(function (svg) { svg.classList.remove('is-running'); svg.classList.add('is-done'); });
        setRunLabel('again');
      });
    }

    if (runBtn) runBtn.addEventListener('click', run);
    if (closeBtn) closeBtn.addEventListener('click', function () {
      var prev = selected;
      reset();
      var back = prev && visibleSvg().querySelector('[data-node="' + cssAttr(prev) + '"]');
      if (back) back.focus();
    });
    fig.addEventListener('click', function (e) {
      var n = e.target.closest && e.target.closest('.dg-node[tabindex]');
      if (n && fig.contains(n)) select(n.getAttribute('data-node'));
    });
    fig.addEventListener('keydown', function (e) {
      var n = e.target.closest && e.target.closest('.dg-node[tabindex]');
      if (n && (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar')) {
        e.preventDefault();
        select(n.getAttribute('data-node'));
      } else if (e.key === 'Escape' && selected) {
        var prev = selected;
        reset();
        var back = visibleSvg().querySelector('[data-node="' + cssAttr(prev) + '"]');
        if (back) back.focus();
      }
    });
  }
  $$('[data-dg-interactive]').forEach(initInteractiveDiagram);

  /* ---------- Servicios: pestañas (flechas, Inicio y Fin para moverse) ---------- */
  $$('[data-svc]').forEach(function (svc) {
    var tabs = $$('[role="tab"]', svc);
    var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
    var narrow = window.matchMedia ? window.matchMedia('(max-width: 899px)') : { matches: false };
    function select(i, focus) {
      tabs.forEach(function (t, j) {
        var on = j === i;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        if (panels[j]) panels[j].hidden = !on;
      });
      if (focus) tabs[i].focus();
      if (narrow.matches) {
        var row = tabs[i].parentNode;
        var left = tabs[i].offsetLeft - (row.clientWidth - tabs[i].offsetWidth) / 2;
        if (row.scrollTo) row.scrollTo({ left: left, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
      }
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(i, false); });
      t.addEventListener('keydown', function (e) {
        var n = tabs.length;
        var j = null;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') j = (i + 1) % n;
        else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') j = (i - 1 + n) % n;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = n - 1;
        if (j !== null) { e.preventDefault(); select(j, true); }
      });
    });
  });

  /* ---------- Comparación y proceso: se encienden al llegar ---------- */
  var compares = $$('.compare, .process');
  if (compares.length && 'IntersectionObserver' in window && !reduceMotion.matches) {
    var compareObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.remove('is-pending'); compareObserver.unobserve(entry.target); }
      });
    }, { threshold: 0.15 });
    compares.forEach(function (table) {
      if (table.getBoundingClientRect().top > window.innerHeight) { table.classList.add('is-pending'); compareObserver.observe(table); }
    });
    window.addEventListener('beforeprint', function () { compares.forEach(function (t) { t.classList.remove('is-pending'); }); });
  }

  /* ---------- Videos: el reproductor se carga recién al hacer clic ---------- */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-embed]');
    if (!btn) return;
    var iframe = document.createElement('iframe');
    iframe.src = btn.getAttribute('data-embed');
    iframe.title = btn.getAttribute('data-title') || '';
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen';
    iframe.setAttribute('allowfullscreen', '');
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    btn.parentNode.replaceChild(iframe, btn);
    iframe.focus();
  });

  /* ---------- Videos propios: botón grande sobre la portada; un solo video sonando a la vez ---------- */
  $$('[data-play-file]').forEach(function (btn) {
    var video = btn.parentNode.querySelector('video');
    if (!video) return;
    btn.hidden = false;
    video.removeAttribute('controls');
    function showButton(show) {
      btn.hidden = !show;
      if (show) video.removeAttribute('controls'); else video.setAttribute('controls', '');
    }
    btn.addEventListener('click', function () {
      showButton(false);
      var played = video.play();
      if (played && played.catch) played.catch(function () { /* el navegador bloqueó la reproducción: quedan los controles */ });
      video.focus();
    });
    video.addEventListener('play', function () {
      showButton(false);
      $$('video').forEach(function (other) { if (other !== video && !other.paused) other.pause(); });
    });
    video.addEventListener('ended', function () { showButton(true); });
  });

  /* ---------- Capturas: se amplían en la misma página (sin JavaScript abren la imagen) ---------- */
  var lightbox = null;
  function openLightbox(link) {
    if (!lightbox) {
      lightbox = document.createElement('dialog');
      lightbox.className = 'lightbox';
      var close = document.createElement('button');
      close.type = 'button';
      close.className = 'lightbox__close';
      close.setAttribute('aria-label', (link.closest('[data-lightbox-close]') || link).getAttribute('data-lightbox-close') || 'Close');
      close.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/></svg>';
      var figure = document.createElement('figure');
      figure.className = 'lightbox__figure';
      var img = document.createElement('img');
      var cap = document.createElement('figcaption');
      cap.className = 'lightbox__caption';
      figure.appendChild(img);
      figure.appendChild(cap);
      lightbox.appendChild(close);
      lightbox.appendChild(figure);
      document.body.appendChild(lightbox);
      close.addEventListener('click', function () { lightbox.close(); });
      lightbox.addEventListener('click', function (e) { if (e.target === lightbox || e.target === figure) lightbox.close(); });
    }
    var source = link.querySelector('img');
    var caption = link.closest('figure') ? link.closest('figure').querySelector('figcaption') : null;
    var big = lightbox.querySelector('img');
    big.src = link.getAttribute('href');
    big.alt = source ? source.alt : '';
    lightbox.querySelector('figcaption').textContent = caption ? caption.textContent : '';
    lightbox.showModal();
  }
  document.addEventListener('click', function (e) {
    var link = e.target.closest('[data-lightbox]');
    if (!link || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (typeof HTMLDialogElement !== 'function') return;
    e.preventDefault();
    openLightbox(link);
  });

  /* ---------- Copiar código ---------- */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-copy]');
    if (!btn) return;
    var code = $('code', btn.closest('.code'));
    var text = btn.querySelector('span');
    var original = text.textContent;
    var done = function (msg, ok) {
      text.textContent = msg;
      btn.classList.toggle('is-done', ok);
      setTimeout(function () { text.textContent = original; btn.classList.remove('is-done'); }, 2200);
    };
    var selectCode = function () {
      var range = document.createRange();
      range.selectNodeContents(code);
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      done(btn.getAttribute('data-failed'), false);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code.textContent).then(function () { done(btn.getAttribute('data-copied'), true); }, selectCode);
    } else {
      selectCode();
    }
  });

  /* ---------- Formulario de contacto ---------- */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function initForm(form) {
    var msg = {};
    try { msg = JSON.parse(form.getAttribute('data-msg')); } catch (err) { /* textos por defecto vacíos */ }
    var provider = form.getAttribute('data-provider');
    var status = $('[data-form-status]', form);
    var submit = $('[data-submit]', form);
    var submitText = submit ? submit.querySelector('span') : null;
    var submitLabel = submitText ? submitText.textContent : '';
    var attempted = false;
    var fields = { name: form.elements.name, email: form.elements.email, message: form.elements.message };

    function setError(input, text) {
      var field = input.closest('.field');
      var err = field ? $('.field__error', field) : null;
      if (field) field.classList.toggle('is-invalid', Boolean(text));
      input.setAttribute('aria-invalid', text ? 'true' : 'false');
      if (err) { err.textContent = text || ''; err.hidden = !text; }
    }

    function values() {
      return {
        name: fields.name.value.trim(),
        email: fields.email.value.trim(),
        company: form.elements.company ? form.elements.company.value.trim() : '',
        topic: form.elements.topic ? form.elements.topic.value : '',
        message: fields.message.value.trim()
      };
    }

    function validate() {
      var v = values();
      var invalid = [];
      setError(fields.name, v.name ? '' : msg.errName);
      if (!v.name) invalid.push(fields.name);
      var emailOk = EMAIL_RE.test(v.email);
      setError(fields.email, emailOk ? '' : msg.errEmail);
      if (!emailOk) invalid.push(fields.email);
      var messageOk = v.message.length >= 20;
      setError(fields.message, messageOk ? '' : msg.errMessage);
      if (!messageOk) invalid.push(fields.message);
      return invalid;
    }

    function showStatus(kind, title, text) {
      status.hidden = false;
      status.className = 'form__status is-' + kind;
      while (status.firstChild) status.removeChild(status.firstChild);
      var strong = document.createElement('strong');
      strong.textContent = title;
      var p = document.createElement('p');
      p.textContent = text;
      status.appendChild(strong);
      status.appendChild(p);
      status.focus({ preventScroll: true });
      var rect = status.getBoundingClientRect();
      if (rect.top < 80 || rect.bottom > window.innerHeight) status.scrollIntoView({ block: 'center', behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    }

    function setBusy(busy) {
      if (!submit) return;
      submit.disabled = busy;
      submit.setAttribute('aria-busy', String(busy));
      if (submitText) submitText.textContent = busy ? msg.sending : submitLabel;
    }

    function send(v) {
      var controller = window.AbortController ? new AbortController() : null;
      var timer = controller ? setTimeout(function () { controller.abort(); }, 15000) : null;
      var opts = { method: 'POST', signal: controller ? controller.signal : undefined };
      var json = { 'Content-Type': 'application/json', Accept: 'application/json' };
      var request;
      if (provider === 'web3forms') {
        request = fetch('https://api.web3forms.com/submit', Object.assign(opts, {
          headers: json,
          body: JSON.stringify({
            access_key: form.getAttribute('data-key'), subject: msg.subject, from_name: v.name, replyto: v.email,
            name: v.name, email: v.email, company: v.company, topic: v.topic, message: v.message
          })
        }));
      } else if (provider === 'formspree') {
        request = fetch(form.getAttribute('action'), Object.assign(opts, {
          headers: json,
          body: JSON.stringify({ name: v.name, email: v.email, company: v.company, topic: v.topic, message: v.message, _subject: msg.subject })
        }));
      } else if (provider === 'n8n') {
        request = fetch(form.getAttribute('action'), Object.assign(opts, {
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: v.name, email: v.email, company: v.company, topic: v.topic, message: v.message,
            lang: form.getAttribute('data-lang'), page: location.href, sentAt: new Date().toISOString()
          })
        }));
      } else if (provider === 'netlify') {
        var params = new URLSearchParams();
        params.append('form-name', 'contacto');
        Object.keys(v).forEach(function (k) { params.append(k, v[k]); });
        request = fetch('/', Object.assign(opts, { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: params.toString() }));
      } else {
        request = Promise.reject(new Error('Proveedor desconocido'));
      }
      return request.then(function (res) {
        if (timer) clearTimeout(timer);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        var type = res.headers.get('content-type') || '';
        if (type.indexOf('application/json') < 0) return true;
        return res.json().then(function (body) {
          if (body && (body.success === false || body.ok === false)) throw new Error(body.message || 'Rechazado');
          return true;
        }, function () { return true; });
      }, function (err) { if (timer) clearTimeout(timer); throw err; });
    }

    form.addEventListener('input', function (e) {
      if (attempted && e.target && fields[e.target.name]) validate();
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      attempted = true;
      var invalid = validate();
      if (invalid.length) { invalid[0].focus(); return; }
      var v = values();

      if (form.elements.website && form.elements.website.value) {
        form.reset();
        showStatus('success', msg.successTitle, msg.successText);
        return;
      }
      if (provider === 'none') {
        showStatus('error', msg.errorTitle, msg.notConfigured);
        return;
      }
      // Vista previa fuera del hosting real: no hay a dónde enviar, así que se avisa sin simular un envío.
      if (provider === 'preview') {
        showStatus('info', msg.previewTitle, (msg.previewText || '').replace('{email}', form.getAttribute('data-email')));
        return;
      }
      function openMail() {
        var lines = [v.message, '', '— ' + v.name, v.email];
        if (v.company) lines.push(v.company);
        if (v.topic) lines.push(v.topic);
        var href = 'mailto:' + form.getAttribute('data-email') +
          '?subject=' + encodeURIComponent(msg.mailSubject + (v.topic ? ': ' + v.topic : '')) +
          '&body=' + encodeURIComponent(lines.join('\n'));
        window.location.href = href;
        showStatus('info', msg.mailtoTitle, (msg.mailtoText || '').replace('{email}', form.getAttribute('data-email')));
      }
      if (provider === 'mailto') {
        openMail();
        return;
      }

      setBusy(true);
      send(v).then(function () {
        form.reset();
        attempted = false;
        showStatus('success', msg.successTitle, msg.successText);
      }, function () {
        // Netlify Forms solo existe si el sitio está publicado en Netlify: en otro hosting, el mensaje sale por email.
        if (provider === 'netlify' && form.getAttribute('data-email')) openMail();
        else showStatus('error', msg.errorTitle, msg.errorText);
      }).then(function () { setBusy(false); });
    });
  }
  $$('[data-form]').forEach(initForm);

  /* ---------- Simulaciones de los casos de estudio ---------- */
  // Reloj propio: solo avanza mientras la simulación se ve y no está en pausa, así se puede pausar y seguir.
  function vizClock() {
    var queue = [];
    var now = 0;
    var last = null;
    var raf = 0;
    var on = false;
    function frame(ts) {
      if (!on) return;
      if (last !== null) now += Math.min(64, ts - last);
      last = ts;
      while (queue.length && queue[0].t <= now) queue.shift().fn();
      raf = requestAnimationFrame(frame);
    }
    return {
      at: function (delay, fn) {
        var job = { t: now + delay, fn: fn };
        var k = queue.length;
        while (k > 0 && queue[k - 1].t > job.t) k--;
        queue.splice(k, 0, job);
      },
      clear: function () { queue = []; },
      start: function () { if (on) return; on = true; last = null; raf = requestAnimationFrame(frame); },
      stop: function () { on = false; cancelAnimationFrame(raf); },
    };
  }
  function vizRunner(root, clock) {
    var btn = $('[data-viz-pause]', root);
    var visible = !('IntersectionObserver' in window);
    var paused = false;
    function sync() {
      if (visible && !paused && !document.hidden) clock.start();
      else clock.stop();
    }
    if (btn) {
      btn.addEventListener('click', function () {
        paused = !paused;
        root.classList.toggle('is-paused', paused);
        btn.setAttribute('aria-label', btn.getAttribute(paused ? 'data-aria-play' : 'data-aria-pause'));
        sync();
      });
    }
    if (!visible) {
      new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; sync(); }, { threshold: 0.15 }).observe(root);
    }
    document.addEventListener('visibilitychange', sync);
    sync();
  }
  function capital(word) { return word.charAt(0).toUpperCase() + word.slice(1); }

  /* Flujo de prospectos: cada consulta pasa por los controles hasta llegar al CRM */
  function initLeadflow(root) {
    var board = $('[data-leadflow-board]', root);
    var lane = $('[data-leadflow-lane]', root);
    var stages = $$('.leadflow__stage', root);
    var chips = $$('[data-lead]', root);
    if (!board || !lane || !stages.length || !chips.length) return;
    if (reduceMotion.matches) {
      var text = $('.viz-text', root);
      if (text) text.open = true;
      return;
    }
    var labels = {};
    try { labels = JSON.parse(root.getAttribute('data-labels') || '{}'); } catch (e) { labels = {}; }
    var counts = {};
    $$('[data-count]', root).forEach(function (el) { counts[el.getAttribute('data-count')] = el; });
    var narrow = window.matchMedia ? window.matchMedia('(max-width: 760px)') : { matches: false };
    var index = {};
    stages.forEach(function (st, i) { index[st.getAttribute('data-stage')] = i; });
    var last = stages.length - 1;
    var scoreAt = index.score !== undefined ? index.score : last - 1;
    var STEP = 780;
    var clock = vizClock();

    function place(chip, i, extra) {
      var e = extra || {};
      var vertical = narrow.matches;
      board.classList.toggle('is-vertical', vertical);
      var gate = $('.leadflow__gate', stages[Math.max(0, i)]);
      var lr = lane.getBoundingClientRect();
      var gr = gate.getBoundingClientRect();
      var gx = gr.left + gr.width / 2 - lr.left;
      var gy = gr.top + gr.height / 2 - lr.top;
      var w = chip.offsetWidth;
      var h = chip.offsetHeight;
      // Centro al que tiene que llegar la tarjeta (las medidas de offset no incluyen el transform)
      var cx;
      var cy;
      if (e.into) {
        cx = gx;
        cy = gy;
      } else if (vertical) {
        cx = chip.offsetLeft + w / 2;
        cy = gy + (i < 0 ? -44 : 0);
      } else {
        cx = Math.max(w / 2 - 20, Math.min(lr.width - w / 2 + 20, gx + (i < 0 ? -70 : 0)));
        cy = chip.offsetTop + h / 2;
      }
      var x = cx - (chip.offsetLeft + w / 2) + (e.dx || 0);
      var y = cy - (chip.offsetTop + h / 2) + (e.dy || 0);
      chip.style.setProperty('--x', x.toFixed(1) + 'px');
      chip.style.setProperty('--y', y.toFixed(1) + 'px');
      chip.style.setProperty('--s', String(e.s || 1));
    }
    function flash(i, cls) {
      var st = stages[i];
      var name = cls || 'is-hit';
      st.classList.remove('is-hit', 'is-miss');
      void st.offsetWidth;
      st.classList.add(name);
      clock.at(650, function () { st.classList.remove(name); });
    }
    function setTag(chip, text, temp) {
      var tag = $('[data-tag]', chip);
      tag.className = 'lead-chip__tag' + (temp ? ' temp temp--' + temp : '');
      tag.textContent = text || '';
      chip.classList.toggle('has-tag', !!text);
    }
    function resetChip(chip) {
      chip.classList.remove('is-live', 'is-rejected', 'is-merged');
      setTag(chip, '');
      chip.style.transition = 'none';
      place(chip, -1, { s: 0.9 });
      void chip.offsetWidth;
      chip.style.transition = '';
    }
    function bump(key) {
      var el = counts[key];
      if (!el) return;
      el.textContent = String((+el.textContent || 0) + 1);
      var pill = el.parentNode;
      pill.classList.remove('is-bump');
      void pill.offsetWidth;
      pill.classList.add('is-bump');
    }
    function arrive(chip, i, outcome, stopAt) {
      if (i === stopAt && outcome === 'rejected') {
        flash(i, 'is-miss');
        chip.classList.add('is-rejected');
        setTag(chip, chip.getAttribute('data-reason') || labels.rejected);
        clock.at(850, function () {
          place(chip, i, narrow.matches ? { dx: 70, s: 0.9 } : { dy: 38, s: 0.9 });
          chip.classList.remove('is-live');
        });
        return;
      }
      flash(i);
      if (i === stopAt && outcome === 'merged') {
        chip.classList.add('is-merged');
        setTag(chip, chip.getAttribute('data-reason') || labels.merged);
        clock.at(750, function () { place(chip, i, { into: true, s: 0.3 }); chip.classList.remove('is-live'); });
        return;
      }
      if (i === scoreAt) setTag(chip, capital(outcome), outcome);
      if (i === last) {
        clock.at(380, function () { place(chip, i, { s: 0.5 }); chip.classList.remove('is-live'); bump(outcome); });
      }
    }
    function runChip(chip, start) {
      var outcome = chip.getAttribute('data-outcome');
      var stop = chip.getAttribute('data-stop');
      var stopAt = stop && index[stop] !== undefined ? index[stop] : -1;
      var end = stopAt >= 0 ? stopAt : last;
      clock.at(start, function () { chip.classList.add('is-live'); place(chip, 0); flash(0); });
      for (var i = 1; i <= end; i++) {
        (function (i) {
          var t = start + i * STEP;
          clock.at(t, function () { place(chip, i); });
          clock.at(t + 430, function () { arrive(chip, i, outcome, stopAt); });
        })(i);
      }
      return start + end * STEP + 1500;
    }
    function cycle() {
      clock.clear();
      stages.forEach(function (st) { st.classList.remove('is-hit', 'is-miss'); });
      Object.keys(counts).forEach(function (k) { counts[k].textContent = '0'; });
      chips.forEach(resetChip);
      var end = 0;
      chips.forEach(function (chip, k) { end = Math.max(end, runChip(chip, 400 + k * 1300)); });
      clock.at(end + 2000, cycle);
    }
    cycle();
    vizRunner(root, clock);
  }

  /* Simulador de puntaje: presupuesto, urgencia e interés */
  function initScoring(root) {
    var ranges = $$('.scoring__range', root);
    var scoreEl = $('[data-score]', root);
    var classEl = $('[data-class]', root);
    var actionEl = $('[data-action]', root);
    var result = $('.scoring__result', root);
    var fill = $('[data-gauge-fill]', root);
    var needle = $('[data-gauge-needle]', root);
    var legend = $$('.scoring__legend-item', root);
    if (!ranges.length || !scoreEl || !result) return;
    var hot = +root.getAttribute('data-hot') || 70;
    var warm = +root.getAttribute('data-warm') || 40;
    var classes = {};
    try { classes = JSON.parse(root.getAttribute('data-classes') || '{}'); } catch (e) { classes = {}; }
    var shown = +scoreEl.textContent || 0;
    var run = 0;
    function countTo(to) {
      var from = shown;
      shown = to;
      if (reduceMotion.matches || from === to) { scoreEl.textContent = String(to); return; }
      var id = ++run;
      var start = null;
      requestAnimationFrame(function step(now) {
        if (id !== run) return;
        if (start === null) start = now;
        var p = Math.min(1, (now - start) / 450);
        scoreEl.textContent = String(Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(step);
      });
    }
    function update() {
      var total = 0;
      ranges.forEach(function (r) {
        var levels = [];
        try { levels = JSON.parse(r.getAttribute('data-levels') || '[]'); } catch (e) { levels = []; }
        var v = +r.value;
        var max = +r.max || 1;
        total += ((+r.getAttribute('data-weight') || 0) * v) / max;
        r.setAttribute('aria-valuetext', levels[v] || String(v));
        r.style.setProperty('--p', (v / max) * 100 + '%');
        var out = $('[data-level]', r.parentNode);
        if (out) out.textContent = levels[v] || '';
      });
      var score = Math.round(total);
      var cls = score >= hot ? 'hot' : score >= warm ? 'warm' : 'cold';
      var info = classes[cls] || {};
      result.setAttribute('data-tone', cls);
      if (classEl) { classEl.className = 'scoring__class temp temp--' + cls; classEl.textContent = info.label || capital(cls); }
      if (actionEl) actionEl.textContent = info.text || '';
      if (fill) fill.setAttribute('stroke-dasharray', score + ' 200');
      if (needle) needle.style.setProperty('--a', (score / 100) * 180 - 90 + 'deg');
      legend.forEach(function (li) { li.classList.toggle('is-on', li.getAttribute('data-temp') === cls); });
      countTo(score);
    }
    ranges.forEach(function (r) { r.addEventListener('input', update); });
    update();
  }

  /* Pipeline del CRM: los negocios avanzan solos y cada acción queda en el registro */
  function initPipeline(root) {
    var events = [];
    try { events = JSON.parse(root.getAttribute('data-events') || '[]'); } catch (e) { return; }
    var board = $('[data-pipeline-board]', root);
    var feed = $('[data-feed]', root);
    var cols = $$('.pipeline__col', root);
    var lists = cols.map(function (c) { return $('[data-list]', c); });
    var countEls = cols.map(function (c) { return $('[data-count]', c); });
    var all = $$('[data-deal]', root).sort(function (a, b) { return a.getAttribute('data-i') - b.getAttribute('data-i'); });
    var deals = {};
    all.forEach(function (d) { deals[d.getAttribute('data-deal')] = d; });
    // Sin movimiento: queda el estado final que ya trae el HTML
    if (!events.length || !board || !feed || reduceMotion.matches) return;
    var clock = vizClock();
    var minute = 14;
    var touched = 0;
    board.addEventListener('pointerdown', function () { touched = Date.now(); });
    board.addEventListener('wheel', function () { touched = Date.now(); }, { passive: true });

    function recount(bumpAt) {
      lists.forEach(function (l, i) {
        countEls[i].textContent = String(l.children.length);
        if (i === bumpAt) {
          countEls[i].classList.add('is-bump');
          clock.at(900, function () { countEls[i].classList.remove('is-bump'); });
        }
      });
    }
    function reveal(col) {
      // En pantallas chicas el tablero se desplaza solo hasta la columna que cambió, salvo que la persona lo esté moviendo
      if (board.scrollWidth <= board.clientWidth + 4 || Date.now() - touched < 6000) return;
      var left = col.offsetLeft - board.offsetLeft - 12;
      if (left < board.scrollLeft || left + col.offsetWidth > board.scrollLeft + board.clientWidth) {
        board.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
      }
    }
    function move(deal, to) {
      var first = deal.getBoundingClientRect();
      lists[to].insertBefore(deal, lists[to].firstChild);
      recount(to);
      var end = deal.getBoundingClientRect();
      if (deal.animate) {
        deal.animate(
          [{ transform: 'translate(' + (first.left - end.left) + 'px, ' + (first.top - end.top) + 'px) scale(1.04)' }, { transform: 'none' }],
          { duration: 760, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' }
        );
      }
      deal.classList.add('is-moved');
      clock.at(1900, function () { deal.classList.remove('is-moved'); });
      reveal(cols[to]);
    }
    function log(text) {
      var li = document.createElement('li');
      li.className = 'feed-item is-new';
      var time = document.createElement('span');
      time.className = 'feed-item__time';
      time.textContent = '09:' + (minute < 10 ? '0' : '') + minute;
      minute += 3;
      var msg = document.createElement('span');
      msg.textContent = text;
      li.appendChild(time);
      li.appendChild(msg);
      feed.insertBefore(li, feed.firstChild);
      while (feed.children.length > 7) feed.removeChild(feed.lastChild);
    }
    // Fija la altura máxima que va a tener el tablero, para que la página no salte mientras los negocios se mueven
    function lockHeight() {
      board.style.minHeight = '';
      var clone = board.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      clone.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;width:' + board.offsetWidth + 'px';
      root.appendChild(clone);
      var cl = $$('[data-list]', clone);
      var cd = {};
      $$('[data-deal]', clone)
        .sort(function (a, b) { return a.getAttribute('data-i') - b.getAttribute('data-i'); })
        .forEach(function (d) { cd[d.getAttribute('data-deal')] = d; cl[+d.getAttribute('data-home')].appendChild(d); });
      var max = clone.offsetHeight;
      events.forEach(function (ev) {
        var d = cd[ev.deal];
        if (!d || !cl[ev.to]) return;
        cl[ev.to].insertBefore(d, cl[ev.to].firstChild);
        max = Math.max(max, clone.offsetHeight);
      });
      root.removeChild(clone);
      board.style.minHeight = Math.ceil(max) + 'px';
    }
    function reset() {
      all.forEach(function (d) { d.classList.remove('is-moved'); lists[+d.getAttribute('data-home')].appendChild(d); });
      recount(-1);
      feed.textContent = '';
      minute = 14;
    }
    function play(k) {
      if (k >= events.length) {
        clock.at(4200, function () {
          root.classList.add('is-resetting');
          clock.at(450, function () {
            reset();
            board.scrollLeft = 0;
            root.classList.remove('is-resetting');
            clock.at(1100, function () { play(0); });
          });
        });
        return;
      }
      var ev = events[k];
      if (deals[ev.deal] && lists[ev.to]) move(deals[ev.deal], ev.to);
      log(ev.log);
      clock.at(2700, function () { play(k + 1); });
    }
    reset();
    lockHeight();
    var lastWidth = window.innerWidth;
    var resizeTimer = null;
    window.addEventListener('resize', function () {
      if (window.innerWidth === lastWidth) return;
      lastWidth = window.innerWidth;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(lockHeight, 200);
    });
    clock.at(800, function () { play(0); });
    vizRunner(root, clock);
  }

  /* Secuencia de seguimiento: con respuesta se detiene y la IA decide qué hacer */
  function initSequence(root) {
    var steps = $$('.seq-step', root);
    var btns = $$('[data-scenario]', root);
    var intents = $$('.seq-intent', root);
    if (!steps.length) return;
    var replyDay = +root.getAttribute('data-reply-day');
    var chosen = root.getAttribute('data-chosen');
    var stoppedText = root.getAttribute('data-stopped') || '';
    var states = steps.map(function (s) { return $('[data-state]', s); });
    var pending = [];
    function later(fn, ms) { pending.push(setTimeout(fn, ms)); }
    function cancel() { pending.forEach(clearTimeout); pending = []; }
    function afterReply(s) { return +s.getAttribute('data-day') > replyDay; }
    var track = steps[0].parentNode;
    // La línea verde avanza hasta el último correo enviado
    function fillTo(step) {
      if (!step) { track.style.setProperty('--seq-fill', '0px'); return; }
      var a = $('.seq-step__node', steps[0]).getBoundingClientRect();
      var b = $('.seq-step__node', step).getBoundingClientRect();
      var d = Math.abs(b.left - a.left) < 2 ? b.top - a.top : b.left - a.left;
      track.style.setProperty('--seq-fill', Math.max(0, Math.round(d)) + 'px');
    }
    function fillToLastSent() {
      var sent = steps.filter(function (s) { return s.classList.contains('is-sent'); });
      fillTo(sent[sent.length - 1]);
    }
    window.addEventListener('resize', fillToLastSent);
    function markStopped(on) {
      steps.forEach(function (s, i) {
        var stop = on && afterReply(s);
        s.classList.toggle('is-stopped', stop);
        if (states[i]) states[i].textContent = stop ? stoppedText : '';
      });
    }
    function setScenario(sc) {
      root.classList.toggle('is-reply', sc === 'reply');
      btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-scenario') === sc)); });
    }
    function settle(sc) {
      root.classList.remove('is-running');
      root.classList.toggle('is-replied', sc === 'reply');
      steps.forEach(function (s) {
        s.classList.remove('is-current');
        s.classList.toggle('is-sent', sc !== 'reply' || !afterReply(s));
      });
      markStopped(sc === 'reply');
      intents.forEach(function (x) {
        x.classList.remove('is-scan');
        x.classList.toggle('is-chosen', sc === 'reply' && x.getAttribute('data-intent') === chosen);
      });
      fillToLastSent();
    }
    function play(sc) {
      cancel();
      setScenario(sc);
      if (reduceMotion.matches) { settle(sc); return; }
      root.classList.add('is-running');
      root.classList.remove('is-replied');
      steps.forEach(function (s) { s.classList.remove('is-sent', 'is-current'); });
      markStopped(false);
      intents.forEach(function (x) { x.classList.remove('is-chosen', 'is-scan'); });
      fillTo(null);
      var t = 250;
      steps.forEach(function (s) {
        if (sc === 'reply' && afterReply(s)) return;
        later(function () {
          steps.forEach(function (x) { x.classList.remove('is-current'); });
          s.classList.add('is-sent', 'is-current');
          fillTo(s);
        }, t);
        t += 800;
      });
      if (sc !== 'reply') {
        later(function () { settle(sc); }, t + 200);
        return;
      }
      later(function () { root.classList.add('is-replied'); markStopped(true); }, t + 100);
      var scan = t + 900;
      intents.forEach(function (it, k) {
        later(function () { intents.forEach(function (x) { x.classList.toggle('is-scan', x === it); }); }, scan + k * 380);
      });
      later(function () { settle(sc); }, scan + intents.length * 380 + 120);
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { play(b.getAttribute('data-scenario')); }); });
    if ('IntersectionObserver' in window && !reduceMotion.matches) {
      // Queda en blanco hasta que se ve, y entonces se reproduce el caso con respuesta
      root.classList.add('is-running');
      root.classList.remove('is-replied');
      steps.forEach(function (s) { s.classList.remove('is-sent'); });
      markStopped(false);
      intents.forEach(function (x) { x.classList.remove('is-chosen'); });
      var io = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        play('reply');
      }, { threshold: 0.35 });
      io.observe(root);
    } else {
      settle('reply');
    }
  }

  /* Portadas animadas de proyectos: se mueven al verse y al pasar el cursor; con movimiento reducido, quedan quietas */
  function initCover(svg) {
    if (!svg.pauseAnimations) return;
    try { svg.setCurrentTime(2.4); } catch (e) { /* algunos navegadores no lo permiten antes de empezar */ }
    svg.pauseAnimations();
    if (reduceMotion.matches) return;
    var host = svg.closest('.project, .case__visual') || svg;
    var timer = null;
    function runFor(ms) {
      svg.unpauseAnimations();
      clearTimeout(timer);
      timer = setTimeout(function () { svg.pauseAnimations(); }, ms);
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) runFor(7000);
        else { clearTimeout(timer); svg.pauseAnimations(); }
      }, { threshold: 0.3 }).observe(svg);
    }
    host.addEventListener('pointerenter', function () { runFor(60000); });
    host.addEventListener('pointerleave', function () { runFor(1600); });
    host.addEventListener('focusin', function () { runFor(60000); });
    host.addEventListener('focusout', function () { runFor(1600); });
  }

  $$('[data-leadflow]').forEach(initLeadflow);
  $$('[data-scoring]').forEach(initScoring);
  $$('[data-pipeline]').forEach(initPipeline);
  $$('[data-sequence]').forEach(initSequence);
  $$('svg.leads-cover').forEach(initCover);
})();
