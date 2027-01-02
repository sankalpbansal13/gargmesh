// Garg Industrial Mesh — interactions (vanilla, IntersectionObserver-based reveals)
(function () {
  'use strict';
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // --- Theme (light / dark) ---
  var THEME_KEY = 'gim-theme';
  var THEME_COLORS = { dark: '#0A0B0C', light: '#F5F6F7' };

  function currentTheme() {
    var t = document.documentElement.getAttribute('data-theme');
    return t === 'light' ? 'light' : 'dark';
  }

  function applyTheme(theme) {
    var next = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    var meta = document.getElementById('themeColorMeta');
    if (meta) meta.setAttribute('content', THEME_COLORS[next]);
    syncThemeToggle();
  }

  function syncThemeToggle() {
    var isLight = currentTheme() === 'light';
    var labelText = isLight ? 'Dark mode' : 'Light mode';
    var aria = isLight ? 'Switch to dark mode' : 'Switch to light mode';
    Array.prototype.forEach.call(document.querySelectorAll('[data-theme-toggle]'), function (btn) {
      btn.setAttribute('aria-pressed', isLight ? 'true' : 'false');
      btn.setAttribute('aria-label', aria);
      btn.setAttribute('title', aria);
      var label = btn.querySelector('.theme-label');
      if (label) label.textContent = labelText;
    });
  }

  (function initTheme() {
    var stored = null;
    try { stored = localStorage.getItem(THEME_KEY); } catch (e) {}
    if (stored === 'light' || stored === 'dark') {
      applyTheme(stored);
    } else {
      var meta = document.getElementById('themeColorMeta');
      if (meta) meta.setAttribute('content', THEME_COLORS.dark);
      syncThemeToggle();
    }
    Array.prototype.forEach.call(document.querySelectorAll('[data-theme-toggle]'), function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        applyTheme(currentTheme() === 'light' ? 'dark' : 'light');
      });
    });
  })();

  // --- Hero: phase 1 outline reveal, then 5s sheet-type carousel ---
  var hero = document.getElementById('heroBrand');
  if (hero && hero.classList.contains('hero-reveal')) {
    var canvas = document.getElementById('heroMeshCanvas');
    var outlineImg = document.getElementById('heroOutlineImg');
    var photoA = document.getElementById('heroPhotoA');
    var photoB = document.getElementById('heroPhotoB');
    var media = hero.querySelector('.hero-media');
    var typeEl = document.getElementById('heroType');
    var blurbEl = document.getElementById('heroBlurb');
    var cardEl = document.getElementById('heroCard');
    var dotsEl = document.getElementById('heroDots');
    var prevBtn = document.getElementById('heroPrev');
    var nextBtn = document.getElementById('heroNext');
    var isNarrow = window.matchMedia && window.matchMedia('(max-width: 859px)').matches;
    var slides = [];
    try { slides = JSON.parse(hero.getAttribute('data-hero-slides') || '[]'); } catch (e) { slides = []; }
    if (!slides.length) {
      slides = [{ src: '/hero-mesh-1280.webp', srcMobile: '/hero-mesh-768.webp', label: 'Perforated sheets', blurb: '' }];
    }
    function pickSlideSrc(slide) {
      if (!slide) return '';
      return (isNarrow && slide.srcMobile) ? slide.srcMobile : (slide.src || slide.srcMobile || '');
    }

    var slideIndex = 0;
    var targetIndex = 0;
    var activeIsA = true;
    var carouselTimer = null;
    var fadeTimer = null;
    var copyTimer = null;
    var copySeq = 0;
    var navSeq = 0;
    var slideCache = {};
    var HOLD_MS = 5000;
    var FADE_MS = 900;

    if (photoA && photoA.complete && photoA.naturalWidth > 0 && slides[0]) {
      var initialSrc = pickSlideSrc(slides[0]);
      if (initialSrc) slideCache[initialSrc] = { status: 'loaded', promise: Promise.resolve(true) };
    }

    function coverDraw(dw, dh, iw, ih) {
      var scale = Math.max(dw / iw, dh / ih);
      var w = iw * scale;
      var h = ih * scale;
      return { x: (dw - w) / 2, y: (dh - h) / 2, w: w, h: h };
    }

    function loadImg(src) {
      return new Promise(function (resolve, reject) {
        var img = new Image();
        img.onload = function () { resolve(img); };
        img.onerror = reject;
        img.src = src;
      });
    }

    function ensureSlideLoaded(src) {
      if (!src) return Promise.resolve(false);
      var entry = slideCache[src];
      if (entry && entry.status === 'loaded') return Promise.resolve(true);
      if (entry && entry.status === 'loading') return entry.promise;
      var img = new Image();
      var p = new Promise(function (resolve) {
        var done = function (ok) {
          if (slideCache[src] && slideCache[src].promise === p) {
            slideCache[src].status = ok ? 'loaded' : 'error';
          }
          resolve(ok);
        };
        img.onload = function () {
          if (!(img.naturalWidth > 0)) { done(false); return; }
          if (img.decode) {
            img.decode().then(function () { done(true); }, function () { done(true); });
          } else {
            done(true);
          }
        };
        img.onerror = function () { done(false); };
        img.src = src;
      });
      slideCache[src] = { status: 'loading', promise: p };
      return p;
    }

    function preloadNextSlide() {
      if (slides.length < 2 || reduceMotion || document.hidden) return;
      var nextIdx = (slideIndex + 1) % slides.length;
      var nextSrc = pickSlideSrc(slides[nextIdx]);
      if (nextSrc) {
        ensureSlideLoaded(nextSrc);
      }
    }

    function setSlideCopy(slide) {
      var seq = ++copySeq;
      if (copyTimer) {
        window.clearTimeout(copyTimer);
        copyTimer = null;
      }
      var apply = function () {
        if (seq !== copySeq) return;
        copyTimer = null;
        if (typeEl) typeEl.textContent = slide.label || '';
        if (blurbEl) blurbEl.textContent = slide.blurb || '';
        if (cardEl) cardEl.classList.remove('is-swap');
      };
      if (cardEl && !reduceMotion) {
        cardEl.classList.add('is-swap');
        copyTimer = window.setTimeout(apply, 180);
      } else {
        apply();
      }
    }

    function syncDots() {
      if (!dotsEl) return;
      var buttons = dotsEl.querySelectorAll('.hero-dot');
      Array.prototype.forEach.call(buttons, function (btn, i) {
        btn.classList.toggle('is-on', i === slideIndex);
        btn.setAttribute('aria-selected', i === slideIndex ? 'true' : 'false');
      });
    }

    function buildDots() {
      if (!dotsEl || slides.length < 2) return;
      dotsEl.textContent = '';
      slides.forEach(function (slide, i) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'hero-dot' + (i === 0 ? ' is-on' : '');
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-label', slide.label);
        btn.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
        btn.addEventListener('click', function () { goToSlide(i, true); });
        dotsEl.appendChild(btn);
      });
    }

    function clearCarouselTimer() {
      if (carouselTimer) {
        window.clearTimeout(carouselTimer);
        carouselTimer = null;
      }
    }

    function clearFadeTimer() {
      if (fadeTimer) {
        window.clearTimeout(fadeTimer);
        fadeTimer = null;
      }
    }

    function commitPendingFade() {
      if (!fadeTimer || !photoA || !photoB) return;
      clearFadeTimer();
      var current = activeIsA ? photoA : photoB;
      var incoming = activeIsA ? photoB : photoA;
      current.classList.remove('is-active', 'is-incoming');
      incoming.classList.remove('is-incoming');
      incoming.classList.add('is-active');
      activeIsA = !activeIsA;
    }

    function scheduleNext() {
      clearCarouselTimer();
      if (slides.length < 2 || reduceMotion) return;
      if (!document.hidden) preloadNextSlide();
      carouselTimer = window.setTimeout(function () {
        if (document.hidden) {
          scheduleNext();
          return;
        }
        goToSlide((slideIndex + 1) % slides.length, false);
      }, HOLD_MS);
    }

    function goToSlide(nextIndex, fromUser) {
      if (!photoA || !photoB || !slides[nextIndex]) {
        if (fromUser) scheduleNext();
        return;
      }
      if (nextIndex === slideIndex && !fadeTimer && targetIndex === slideIndex) {
        if (fromUser) scheduleNext();
        return;
      }
      if (nextIndex === targetIndex && nextIndex !== slideIndex) {
        return;
      }
      if (nextIndex === slideIndex) {
        navSeq += 1;
        commitPendingFade();
        targetIndex = slideIndex;
        syncDots();
        scheduleNext();
        return;
      }

      var seq = ++navSeq;
      var targetSlide = slides[nextIndex];
      targetIndex = nextIndex;
      clearCarouselTimer();

      var targetSrc = pickSlideSrc(targetSlide);
      ensureSlideLoaded(targetSrc).then(function (ok) {
        if (seq !== navSeq) return;
        if (!ok) {
          commitPendingFade();
          targetIndex = slideIndex;
          syncDots();
          scheduleNext();
          return;
        }

        if (reduceMotion) {
          var rmCurrent = activeIsA ? photoA : photoB;
          var rmNext = activeIsA ? photoB : photoA;
          rmNext.removeAttribute('srcset');
          rmNext.removeAttribute('sizes');
          rmNext.src = targetSrc;
          rmNext.alt = targetSlide.label || '';
          rmNext.classList.remove('is-incoming');
          rmNext.classList.add('is-active');
          rmNext.style.opacity = '1';
          rmCurrent.classList.remove('is-active', 'is-incoming');
          rmCurrent.style.opacity = '0';
          activeIsA = !activeIsA;
          slideIndex = nextIndex;
          targetIndex = nextIndex;
          setSlideCopy(targetSlide);
          syncDots();
          return;
        }

        commitPendingFade();
        var current = activeIsA ? photoA : photoB;
        var next = activeIsA ? photoB : photoA;
        next.classList.remove('is-active', 'is-incoming');
        next.removeAttribute('srcset');
        next.removeAttribute('sizes');
        next.src = targetSrc;
        next.alt = targetSlide.label || '';
        void next.offsetWidth;
        next.classList.add('is-incoming');
        slideIndex = nextIndex;
        targetIndex = nextIndex;
        setSlideCopy(targetSlide);
        syncDots();

        fadeTimer = window.setTimeout(function () {
          if (seq !== navSeq) return;
          fadeTimer = null;
          current.classList.remove('is-active', 'is-incoming');
          next.classList.remove('is-incoming');
          next.classList.add('is-active');
          hero.classList.remove('hero-carousel-on');
          void hero.offsetWidth;
          hero.classList.add('hero-carousel-on');
          activeIsA = !activeIsA;
          scheduleNext();
        }, FADE_MS);
      });
    }

    function stepSlide(dir) {
      if (slides.length < 2) return;
      var base = typeof targetIndex === 'number' ? targetIndex : slideIndex;
      var nextIndex = (base + dir + slides.length) % slides.length;
      goToSlide(nextIndex, true);
    }

    function startCarousel() {
      hero.classList.add('hero-carousel-on');
      buildDots();
      setSlideCopy(slides[0]);
      syncDots();
      if (prevBtn) prevBtn.addEventListener('click', function () { stepSlide(-1); });
      if (nextBtn) nextBtn.addEventListener('click', function () { stepSlide(1); });
      if (!reduceMotion) scheduleNext();
    }

    var finish = function () {
      hero.classList.remove('hero-reveal-photo');
      hero.classList.add('hero-reveal-done');
      if (canvas) canvas.hidden = true;
      startCarousel();
    };
    var startPhotoPhase = function () {
      hero.classList.add('hero-reveal-photo');
      window.setTimeout(finish, 1500);
    };

    // Mobile / reduced-motion: show static grey outline, then fade to photo (no heavy canvas).
    var startSimpleOutline = function () {
      if (canvas) canvas.hidden = true;
      if (outlineImg) outlineImg.hidden = false;
      if (reduceMotion) {
        if (photoA) {
          photoA.classList.add('is-active');
          photoA.style.opacity = '1';
        }
        hero.classList.add('hero-reveal-done');
        startCarousel();
        return;
      }
      var hold = isNarrow ? 900 : 1100;
      window.setTimeout(startPhotoPhase, hold);
    };

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) clearCarouselTimer();
      else if (hero.classList.contains('hero-reveal-done') && !fadeTimer) scheduleNext();
    });

    if (reduceMotion || !photoA || !media || isNarrow || !canvas) {
      startSimpleOutline();
    } else {
      var outlinePromise = (outlineImg && outlineImg.complete && outlineImg.naturalWidth > 0)
        ? Promise.resolve(outlineImg)
        : loadImg('/hero-mesh-outline-1280.webp');
      Promise.all([
        outlinePromise,
        photoA.decode ? photoA.decode().catch(function () {}) : Promise.resolve()
      ]).then(function (results) {
        var outline = results[0];
        var ctx = canvas.getContext('2d', { alpha: false });
        if (!ctx || !outline) {
          startSimpleOutline();
          return;
        }

        // Cap backing store so iOS/mobile GPUs don't abort the canvas.
        var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        var resize = function () {
          var rect = media.getBoundingClientRect();
          var cssW = Math.max(1, Math.round(rect.width));
          var cssH = Math.max(1, Math.round(rect.height));
          var maxEdge = 1400;
          if (cssW > maxEdge || cssH > maxEdge) {
            var s = maxEdge / Math.max(cssW, cssH);
            cssW = Math.max(1, Math.round(cssW * s));
            cssH = Math.max(1, Math.round(cssH * s));
          }
          canvas.style.width = rect.width + 'px';
          canvas.style.height = rect.height + 'px';
          canvas.width = Math.round(cssW * dpr);
          canvas.height = Math.round(cssH * dpr);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          return { w: cssW, h: cssH };
        };

        var size = resize();
        if (size.w * size.h * dpr * dpr > 2.5e6) {
          startSimpleOutline();
          return;
        }

        var fit = coverDraw(size.w, size.h, outline.naturalWidth, outline.naturalHeight);
        var full = document.createElement('canvas');
        full.width = canvas.width;
        full.height = canvas.height;
        var fctx = full.getContext('2d', { alpha: false });
        if (!fctx) {
          startSimpleOutline();
          return;
        }
        fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        fctx.fillStyle = '#070809';
        fctx.fillRect(0, 0, size.w, size.h);
        fctx.drawImage(outline, fit.x, fit.y, fit.w, fit.h);

        var spacing = Math.max(22, Math.round(Math.min(size.w, size.h) / 28));
        var radius = spacing * 0.62;
        var cols = Math.ceil(size.w / spacing) + 3;
        var rows = Math.ceil(size.h / (spacing * 0.86)) + 3;
        var cells = [];
        var r, c, x, y;
        for (r = 0; r < rows; r++) {
          for (c = 0; c < cols; c++) {
            x = c * spacing + (r % 2 ? spacing * 0.5 : 0) - spacing * 0.5;
            y = r * spacing * 0.86 - spacing * 0.5;
            cells.push({
              x: x,
              y: y,
              order: (x - size.w * 0.2) * 0.55 + (y - size.h * 0.75) * 0.8
            });
          }
        }
        cells.sort(function (a, b) { return a.order - b.order; });

        if (outlineImg) outlineImg.hidden = true;
        canvas.hidden = false;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = '#070809';
        ctx.fillRect(0, 0, size.w, size.h);

        var i = 0;
        var perFrame = Math.max(6, Math.ceil(cells.length / 85));
        var drawBatch = function () {
          var end = Math.min(i + perFrame, cells.length);
          for (; i < end; i++) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(cells[i].x, cells[i].y, radius, 0, Math.PI * 2);
            ctx.clip();
            ctx.drawImage(full, 0, 0, canvas.width, canvas.height, 0, 0, size.w, size.h);
            ctx.restore();
          }
          if (i < cells.length) {
            requestAnimationFrame(drawBatch);
          } else {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.drawImage(full, 0, 0, canvas.width, canvas.height, 0, 0, size.w, size.h);
            window.setTimeout(startPhotoPhase, 320);
          }
        };
        requestAnimationFrame(drawBatch);
      }).catch(function () {
        startSimpleOutline();
      });
    }
  }

  // --- Sticky header shrink ---
  var header = document.getElementById('siteHeader');
  if (header) {
    var onScroll = function () {
      if (window.scrollY > 8) header.classList.add('scrolled');
      else header.classList.remove('scrolled');
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // --- Top-bar nav dropdown (phone sheet + desktop panel) ---
  var toggle = document.getElementById('navToggle');
  var nav = document.getElementById('mainNav');
  if (toggle && nav) {
    // Keep on <body> so fixed sheet isn't clipped by header backdrop-filter
    if (nav.parentElement !== document.body) {
      document.body.appendChild(nav);
    }
    var backdrop = document.createElement('div');
    backdrop.className = 'nav-backdrop';
    document.body.appendChild(backdrop);

    var placeNav = function () {
      var desktop = window.matchMedia && window.matchMedia('(min-width: 900px)').matches;
      if (desktop) {
        var r = toggle.getBoundingClientRect();
        nav.style.top = Math.round(r.bottom + 8) + 'px';
        nav.style.right = Math.round(window.innerWidth - r.right) + 'px';
        nav.style.left = 'auto';
        nav.style.width = '280px';
      } else {
        nav.style.top = '';
        nav.style.right = '';
        nav.style.left = '';
        nav.style.width = '';
      }
    };

    var openNav = function () {
      placeNav();
      nav.classList.add('open');
      backdrop.classList.add('open');
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', 'Close menu');
    };
    var closeNav = function () {
      nav.classList.remove('open');
      backdrop.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Open menu');
    };
    toggle.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (nav.classList.contains('open')) closeNav();
      else openNav();
    });
    backdrop.addEventListener('click', closeNav);
    Array.prototype.forEach.call(nav.querySelectorAll('a'), function (a) {
      a.addEventListener('click', closeNav);
    });
    document.addEventListener('click', function (e) {
      if (!nav.classList.contains('open')) return;
      if (toggle.contains(e.target) || nav.contains(e.target)) return;
      closeNav();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) closeNav();
    });
    window.addEventListener('resize', function () {
      if (nav.classList.contains('open')) placeNav();
    }, { passive: true });
  }

  // --- Accordion ---
  document.querySelectorAll('.acc-head').forEach(function (head) {
    head.addEventListener('click', function () {
      var item = head.parentElement;
      var isOpen = item.classList.contains('open');
      var acc = item.closest('.accordion');
      if (acc) acc.querySelectorAll('.acc-item.open').forEach(function (i) {
        if (i !== item) { i.classList.remove('open'); i.querySelector('.acc-head').setAttribute('aria-expanded', 'false'); }
      });
      item.classList.toggle('open');
      head.setAttribute('aria-expanded', !isOpen ? 'true' : 'false');
    });
  });

  // --- Product image slider / carousel ---
  var slider = document.querySelector('.slider');
  if (slider) {
    var track = slider.querySelector('.slider-track');
    var slides = track ? Array.prototype.slice.call(track.children) : [];
    var dotsWrap = slider.querySelector('.slider-dots');
    var prevBtn = slider.querySelector('.slider-prev');
    var nextBtn = slider.querySelector('.slider-next');
    var thumbsWrap = document.getElementById('pdThumbs');
    var count = slides.length;
    var index = 0;
    var timer = null;
    var INTERVAL = 4500;

    function go(i) {
      index = (i + count) % count;
      track.style.transform = 'translateX(' + (-index * 100) + '%)';
      if (dotsWrap) {
        Array.prototype.forEach.call(dotsWrap.children, function (d, di) {
          d.classList.toggle('active', di === index);
        });
      }
      if (thumbsWrap) {
        Array.prototype.forEach.call(thumbsWrap.children, function (t, ti) {
          var on = ti === index;
          t.classList.toggle('active', on);
          t.setAttribute(t.hasAttribute('aria-pressed') ? 'aria-pressed' : 'aria-selected', String(on));
        });
      }
    }
    function next() { go(index + 1); }
    function prev() { go(index - 1); }
    function start() {
      if (count > 1 && !reduceMotion && !slider.hasAttribute('data-slider-manual')) {
        stop();
        timer = setInterval(next, INTERVAL);
      }
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }

    if (count > 1) {
      if (prevBtn) prevBtn.addEventListener('click', function () { prev(); start(); });
      if (nextBtn) nextBtn.addEventListener('click', function () { next(); start(); });
      if (dotsWrap) {
        Array.prototype.forEach.call(dotsWrap.children, function (d, di) {
          d.addEventListener('click', function () { go(di); start(); });
        });
      }
      if (thumbsWrap) {
        Array.prototype.forEach.call(thumbsWrap.children, function (t, ti) {
          t.addEventListener('click', function () { go(ti); start(); });
        });
      }
      // pause on hover (desktop)
      slider.addEventListener('mouseenter', stop);
      slider.addEventListener('mouseleave', start);
      // swipe / drag on touch
      var startX = 0, dragging = false, dx = 0;
      slider.addEventListener('touchstart', function (e) { stop(); startX = e.touches[0].clientX; dragging = true; }, { passive: true });
      slider.addEventListener('touchmove', function (e) { if (dragging) dx = e.touches[0].clientX - startX; }, { passive: true });
      slider.addEventListener('touchend', function () {
        if (dragging && Math.abs(dx) > 40) { dx < 0 ? next() : prev(); }
        dragging = false; dx = 0; start();
      }, { passive: true });
      // pause when tab hidden
      document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
      go(0);
      start();
    }
  }

  // --- Step-2 design card auto-sliders ---
  Array.prototype.forEach.call(document.querySelectorAll('[data-card-slider]'), function (media) {
    var imgs = media.querySelectorAll('img');
    media.classList.add('is-ready');
    // Unique src only — identical files must not blink
    var unique = [];
    var seenSrc = {};
    Array.prototype.forEach.call(imgs, function (img) {
      var src = img.getAttribute('src') || '';
      if (!src || seenSrc[src]) return;
      seenSrc[src] = true;
      unique.push(img);
    });
    // Hide duplicate imgs so they never flash
    Array.prototype.forEach.call(imgs, function (img) {
      if (unique.indexOf(img) === -1) img.style.display = 'none';
    });
    if (unique.length < 2 || reduceMotion) {
      media.removeAttribute('data-card-slider');
      media.classList.remove('wiz-card-media-slider');
      if (unique[0]) unique[0].classList.add('is-on');
      return;
    }
    var i = 0;
    unique[0].classList.add('is-on');
    setInterval(function () {
      unique[i].classList.remove('is-on');
      i = (i + 1) % unique.length;
      unique[i].classList.add('is-on');
    }, 2800);
  });

  // --- Prefill enquiry message with selected variant ---
  var variant = document.getElementById('variantSelect');
  var msgField = document.querySelector('textarea[name="message"]');
  if (variant && msgField && msgField.dataset.product) {
    var baseName = msgField.dataset.product;
    variant.addEventListener('change', function () {
      msgField.value = "I'm interested in " + baseName + " (" + variant.value + "). Please share price & availability.";
    });
  }

  // --- Scroll reveal: never leave content invisible ---
  var revealEls = document.querySelectorAll('.reveal, .reveal-stagger');
  function showAllReveals() {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }
  function markInView() {
    revealEls.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < (window.innerHeight || 800) + 80 && r.bottom > -40) {
        el.classList.add('is-visible');
      }
    });
  }
  if (reduceMotion || !('IntersectionObserver' in window)) {
    showAllReveals();
  } else {
    markInView();
    document.documentElement.classList.add('js-anim');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '80px 0px 80px 0px', threshold: 0.01 });
    revealEls.forEach(function (el) { io.observe(el); });
    // Safety: if anything is still hidden after load/scroll settle, show it
    setTimeout(showAllReveals, 900);
    window.addEventListener('load', function () {
      setTimeout(showAllReveals, 200);
    });
  }

  // --- Mobile filter toggle ---
  var filterToggle = document.getElementById('filterToggle');
  var filterSidebar = document.getElementById('filterSidebar');
  if (filterToggle && filterSidebar) {
    var syncFilterLabel = function () {
      var open = filterSidebar.classList.contains('is-open');
      filterToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      filterToggle.textContent = open ? 'Hide filters' : 'Filter products';
    };
    syncFilterLabel();
    filterToggle.addEventListener('click', function () {
      filterSidebar.classList.toggle('is-open');
      syncFilterLabel();
    });
  }

  // --- Hide utility bar on scroll (mobile) ---
  var utilBar = document.querySelector('.utility-bar');
  var lastY = 0;
  if (utilBar) {
    window.addEventListener('scroll', function () {
      var y = window.scrollY || 0;
      if (y > 60 && y > lastY) utilBar.classList.add('util-hidden');
      else utilBar.classList.remove('util-hidden');
      lastY = y;
    }, { passive: true });
  }
})();

// ============================================================
// Enquiry cart (localStorage) + GA4 hooks + back-to-top + loading state
// ============================================================
(function () {
  'use strict';
  var CART_KEY = 'gim_enquiry_cart';
  var WA = '919910238277';

  function readCart() { try { return JSON.parse(localStorage.getItem(CART_KEY) || '[]'); } catch (e) { return []; } }
  function writeCart(c) { try { localStorage.setItem(CART_KEY, JSON.stringify(c)); } catch (e) {} }

  function ga(name, data) {
    // GA4-style event hook. Wire analytics by listening for these on window.
    try { window.dispatchEvent(new CustomEvent('gim:analytics', { detail: { name: name, data: data || {} } })); } catch (e) {}
    if (typeof window.gtag === 'function') { try { window.gtag('event', name, data || {}); } catch (e) {} }
  }

  // Delegate GA4 data-ga clicks
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-ga]');
    if (el) ga(el.getAttribute('data-ga'), { label: el.getAttribute('aria-label') || el.textContent.trim().slice(0,40) });
  });

  // ---- Cart rendering ----
  var fabCart = document.getElementById('fabCart');
  var cartBadge = document.getElementById('cartBadge');
  var cartDrawer = document.getElementById('cartDrawer');
  var cartBackdrop = document.getElementById('cartBackdrop');
  var cartBody = document.getElementById('cartBody');
  var cartEmpty = document.getElementById('cartEmpty');
  var cartFoot = document.getElementById('cartFoot');
  var cartSendWa = document.getElementById('cartSendWa');
  var cartClear = document.getElementById('cartClear');
  var cartClose = document.getElementById('cartClose');

  function renderCart() {
    var cart = readCart();
    if (cartBadge) cartBadge.textContent = cart.length;
    if (fabCart) fabCart.style.display = cart.length ? 'flex' : 'none';
    if (!cartBody) return;
    if (!cart.length) {
      cartBody.textContent = '';
      if (cartEmpty) {
        cartEmpty.style.display = 'block';
        cartBody.appendChild(cartEmpty);
      }
      if (cartFoot) cartFoot.style.display = 'none';
      return;
    }
    if (cartEmpty) cartEmpty.style.display = 'none';
    if (cartFoot) cartFoot.style.display = 'block';
    cartBody.textContent = '';
    cart.forEach(function (it) {
      var row = document.createElement('div');
      row.className = 'cart-item';
      var info = document.createElement('div');
      var strong = document.createElement('strong');
      strong.textContent = it.name || '';
      info.appendChild(strong);
      info.appendChild(document.createElement('br'));
      var link = document.createElement('a');
      var slug = String(it.slug || '').replace(/[^a-z0-9-]/gi, '');
      link.href = '/products/' + slug;
      link.textContent = 'view product';
      info.appendChild(link);
      var rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'cart-rm';
      rm.setAttribute('data-rm', String(it.id));
      rm.setAttribute('aria-label', 'Remove ' + (it.name || ''));
      rm.textContent = '\u00d7';
      row.appendChild(info);
      row.appendChild(rm);
      cartBody.appendChild(row);
    });
    // Build WhatsApp message with all products
    var lines = cart.map(function (it) { return '\u2022 ' + it.name; });
    var msg = "Hi Garg Industrial Mesh, I'd like a quote for the following products:\n" + lines.join("\n") + "\n\nPlease share price & availability.";
    if (cartSendWa) cartSendWa.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(msg);
  }

  var lastCartTrigger = null;

  function isCartOpen() {
    return !!(cartDrawer && cartDrawer.classList.contains('open'));
  }

  function isFocusableVisible(el) {
    if (!el || !el.isConnected || el.disabled) return false;
    var style = window.getComputedStyle ? window.getComputedStyle(el) : null;
    if (style && (style.display === 'none' || style.visibility === 'hidden')) return false;
    var node = el.parentElement;
    while (node && node !== document.body) {
      var ps = window.getComputedStyle ? window.getComputedStyle(node) : null;
      if (ps && (ps.display === 'none' || ps.visibility === 'hidden')) return false;
      node = node.parentElement;
    }
    return true;
  }

  function getCartFocusable() {
    if (!cartDrawer) return [];
    var raw = cartDrawer.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])');
    return Array.prototype.filter.call(raw, isFocusableVisible);
  }

  function setDrawerClosedState() {
    if (!cartDrawer) return;
    cartDrawer.classList.remove('open');
    cartDrawer.setAttribute('aria-hidden', 'true');
    cartDrawer.inert = true;
    cartDrawer.setAttribute('inert', '');
    if (cartBackdrop) cartBackdrop.classList.remove('open');
    if (fabCart) fabCart.setAttribute('aria-expanded', 'false');
  }

  function openCart(trigger) {
    if (!cartDrawer) return;
    lastCartTrigger = (trigger && trigger.focus) ? trigger : (document.activeElement && document.activeElement.focus ? document.activeElement : null);
    cartDrawer.inert = false;
    cartDrawer.removeAttribute('inert');
    cartDrawer.setAttribute('aria-hidden', 'false');
    cartDrawer.classList.add('open');
    if (cartBackdrop) cartBackdrop.classList.add('open');
    if (fabCart) fabCart.setAttribute('aria-expanded', 'true');
    if (cartClose && cartClose.focus) cartClose.focus();
  }

  function closeCart(restoreFocus) {
    if (!isCartOpen()) return;
    var returnTo = lastCartTrigger;
    lastCartTrigger = null;
    var hadFocusInside = !!(cartDrawer && cartDrawer.contains(document.activeElement));
    if (restoreFocus !== false) {
      if (returnTo && isFocusableVisible(returnTo) && returnTo.focus) {
        returnTo.focus();
      } else if (fabCart && isFocusableVisible(fabCart) && fabCart.focus) {
        fabCart.focus();
      } else if (hadFocusInside && document.activeElement && document.activeElement.blur) {
        document.activeElement.blur();
      }
    } else if (hadFocusInside && document.activeElement && document.activeElement.blur) {
      document.activeElement.blur();
    }
    setDrawerClosedState();
  }

  setDrawerClosedState();

  if (fabCart) fabCart.addEventListener('click', function () { openCart(fabCart); });
  if (cartClose) cartClose.addEventListener('click', function () { closeCart(true); });
  if (cartBackdrop) cartBackdrop.addEventListener('click', function () { closeCart(true); });
  document.addEventListener('keydown', function (e) {
    if (!isCartOpen()) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeCart(true);
      return;
    }
    if (e.key === 'Tab') {
      var focusable = getCartFocusable();
      if (!focusable.length) return;
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first || !cartDrawer.contains(document.activeElement)) {
          e.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !cartDrawer.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    }
  });
  function markEnquiryButtons() {
    var cart = readCart();
    var ids = {};
    cart.forEach(function (it) { ids[String(it.id)] = true; });
    document.querySelectorAll('[data-add-enquiry]').forEach(function (btn) {
      var id = String(btn.getAttribute('data-id') || '');
      if (ids[id]) {
        btn.classList.add('added');
        btn.textContent = 'Added';
        btn.setAttribute('aria-pressed', 'true');
      } else {
        btn.classList.remove('added');
        if (btn.getAttribute('data-label')) btn.textContent = btn.getAttribute('data-label');
        else if (btn.classList.contains('pc-enquiry')) btn.textContent = 'Add to enquiry';
        btn.setAttribute('aria-pressed', 'false');
      }
    });
  }

  if (cartClear) cartClear.addEventListener('click', function () {
    writeCart([]);
    renderCart();
    markEnquiryButtons();
    if (isCartOpen() && cartClose && cartClose.focus) cartClose.focus();
  });

  document.addEventListener('click', function (e) {
    var rm = e.target.closest('[data-rm]');
    if (rm) {
      var id = rm.getAttribute('data-rm');
      writeCart(readCart().filter(function (it) { return String(it.id) !== String(id); }));
      renderCart();
      markEnquiryButtons();
      if (isCartOpen() && cartDrawer && !cartDrawer.contains(document.activeElement) && cartClose && cartClose.focus) {
        cartClose.focus();
      }
    }
  });

  // Add-to-enquiry: first click adds + "Added"; later clicks open enquiry list
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-add-enquiry]');
    if (!btn) return;
    var id = btn.getAttribute('data-id');
    var name = btn.getAttribute('data-name');
    var slug = btn.getAttribute('data-slug');
    if (!btn.getAttribute('data-label')) {
      btn.setAttribute('data-label', (btn.textContent || '').trim() || 'Add to enquiry');
    }
    var cart = readCart();
    var already = cart.some(function (it) { return String(it.id) === String(id); });
    if (already || btn.classList.contains('added')) {
      openCart(btn);
      return;
    }
    cart.push({ id: id, name: name, slug: slug });
    writeCart(cart);
    renderCart();
    btn.classList.add('added');
    btn.textContent = 'Added';
    btn.setAttribute('aria-pressed', 'true');
    ga('add_to_enquiry', { id: id, name: name });
  });

  renderCart();
  markEnquiryButtons();

  // ---- Back to top ----
  var btt = document.getElementById('backToTop');
  if (btt) {
    window.addEventListener('scroll', function () {
      if (window.scrollY > 600) btt.classList.add('show'); else btt.classList.remove('show');
    }, { passive: true });
    btt.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  }

  // ---- Area category group filter (progressive enhancement + keyboard nav) ----
  Array.prototype.forEach.call(document.querySelectorAll('[data-area-cat-filters]'), function (nav) {
    var links = Array.prototype.slice.call(nav.querySelectorAll('a[data-filter-group]'));
    var gridId = nav.getAttribute('data-target-grid');
    var statusId = nav.getAttribute('data-status-id');
    var grid = gridId ? document.getElementById(gridId) : null;
    var status = statusId ? document.getElementById(statusId) : null;
    if (!links.length || !grid) return;

    function applyFilter(group, label, sourceLink) {
      var cards = Array.prototype.slice.call(grid.querySelectorAll('.wiz-card[data-group]'));
      var total = parseInt(grid.getAttribute('data-total-count') || '', 10) || cards.length;
      var shown = 0;
      cards.forEach(function (card) {
        var match = group === 'all' || card.getAttribute('data-group') === group;
        card.hidden = !match;
        if (match) {
          card.classList.add('is-visible');
          shown += 1;
        }
      });
      links.forEach(function (link) {
        var isSelected = link === sourceLink;
        link.classList.toggle('is-on', isSelected);
        if (isSelected) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
      if (status) {
        status.textContent = 'Showing ' + shown + ' of ' + total + ' product categories' +
          (group !== 'all' && label ? ' in ' + label : '') + '.';
      }
      if (window.history && typeof window.history.replaceState === 'function') {
        try {
          var nextUrl = new URL(sourceLink.getAttribute('href'), window.location.origin);
          window.history.replaceState(null, '', nextUrl.pathname + nextUrl.search + (nextUrl.hash || ''));
        } catch (e) {}
      }
    }

    links.forEach(function (link, idx) {
      link.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        if (grid.getAttribute('data-all-rendered') !== 'true') return;
        e.preventDefault();
        var group = link.getAttribute('data-filter-group') || 'all';
        var label = link.getAttribute('data-filter-label') || '';
        applyFilter(group, label, link);
      });
      link.addEventListener('keydown', function (e) {
        var nextIdx = -1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') nextIdx = (idx + 1) % links.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') nextIdx = (idx - 1 + links.length) % links.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = links.length - 1;
        if (nextIdx !== -1) {
          e.preventDefault();
          links[nextIdx].focus();
        }
      });
    });
  });

  // ---- Instant search on /products ----
  var searchInput = document.getElementById('catalogSearch');
  if (searchInput) {
    var searchClear = document.getElementById('catalogSearchClear');
    var searchStatus = document.getElementById('catalogSearchStatus');
    var groups = Array.prototype.slice.call(document.querySelectorAll('.wiz-group'));
    var searchHelp = document.getElementById('catalogSearchHelp');
    var aliases = {
      'door-machhar-jali': 'mosquito net window screen',
      'anti-bird-net': 'kabutar jali pigeon net balcony net',
      'bird-spikes': 'kabutar spikes pigeon spikes',
      'monkey-spikes': 'bandar spikes',
      'number-perforated': 'atta chakki jali flour mill sieve',
      'laser-cut-panels': 'cnc jali decorative screen',
      'chicken-mesh': 'chicken jali poultry wire'
    };
    var normalize = function (value) {
      return value.toLowerCase()
        .replace(/\b(?:jaali|jal[iy])\b/g, 'jali')
        .replace(/\b(?:machhar|machar|machchhar)\b/g, 'mosquito')
        .replace(/\bchainlink\b/g, 'chain link')
        .replace(/\bstainless steel\b/g, 'ss')
        .replace(/(\d)\s*["″]/g, '$1 inch ')
        .replace(/(\d)\s*[×x]\s*(?=\d)/g, '$1 x ')
        .replace(/(\d)\s*mm\b/g, '$1 mm')
        .replace(/[^a-z0-9.]+/g, ' ').trim();
    };
    var index = groups.map(function (group) {
      return Array.from(group.querySelectorAll('.wiz-card[data-search]'), function (card) {
        var path = card.getAttribute('href');
        var slug = path.split('/').pop();
        var category = card.getAttribute('data-search');
        var identity = card.querySelector('h2').firstChild.textContent.trim() + ' ' + (aliases[slug] || '');
        return {
          card: card, path: path,
          category: normalize(category + ' ' + identity).split(' '),
          designs: JSON.parse(card.getAttribute('data-design-search') || '[]').map(function (design) {
            return { slug: design.slug, words: normalize(identity + ' ' + design.terms).split(' ') };
          })
        };
      });
    });
    var applySearch = function () {
      var q = normalize(searchInput.value);
      var tokens = q ? q.split(' ') : [];
      var matches = function (words) {
        return tokens.every(function (token) { return words.includes(token) ||
          (!/^[0-9.]+$/.test(token) && token.length >= 3 && words.some(function (word) { return word.startsWith(token); })); });
      };
      var totalShown = 0;
      groups.forEach(function (g, groupIndex) {
        var groupShown = 0;
        index[groupIndex].forEach(function (entry) {
          var categoryMatch = matches(entry.category);
          var designMatches = categoryMatch ? [] : entry.designs.filter(function (design) { return matches(design.words); });
          var match = categoryMatch || designMatches.length > 0;
          entry.card.hidden = !match;
          entry.card.href = designMatches.length === 1 ? entry.path + '/' + designMatches[0].slug : entry.path;
          if (match) groupShown += 1;
        });
        g.hidden = !!q && groupShown === 0;
        totalShown += groupShown;
      });
      if (searchClear) searchClear.hidden = !searchInput.value;
      if (searchHelp) searchHelp.hidden = !q || totalShown > 0;
      if (searchStatus) {
        searchStatus.hidden = !q;
        if (q) {
          searchStatus.textContent = totalShown
            ? 'Showing ' + totalShown + ' matching product categor' + (totalShown === 1 ? 'y' : 'ies') + '.'
            : 'No catalogue matches for "' + searchInput.value.trim() + '".';
        }
      }
    };
    searchInput.addEventListener('input', applySearch);
    applySearch();
    if (searchClear) {
      searchClear.addEventListener('click', function () {
        searchInput.value = '';
        applySearch();
        searchInput.focus();
      });
    }
  }

  // ---- Sync typed RFQ fields into WhatsApp quote link ----
  document.querySelectorAll('[data-wa-sync]').forEach(function (waBtn) {
    var box = waBtn.closest('#product-quote');
    if (!box) return;
    var form = box.querySelector('form[action="/enquiry"]');
    if (!form) return;
    var baseHref = waBtn.getAttribute('href') || '';
    var baseMsg = waBtn.getAttribute('data-wa-base') || '';
    var phoneMatch = baseHref.match(/wa\.me\/(\d+)/);
    var waPhone = phoneMatch ? phoneMatch[1] : WA;
    var fenceKitExtra = form.querySelector('[data-fence-kit-extra]');
    var updateWa = function () {
      if (fenceKitExtra) {
        var completeKit = form.elements.fence_package.value === fenceKitExtra.dataset.fenceKitExtra;
        fenceKitExtra.hidden = !completeKit;
        fenceKitExtra.querySelector('input').disabled = !completeKit;
      }
      var parts = [baseMsg];
      var specs = (form.querySelector('[name="specifications"]') || {}).value || '';
      var qty = (form.querySelector('[name="quantity"]') || {}).value || '';
      var details = (form.querySelector('[name="message"]') || {}).value || '';
      form.querySelectorAll('[data-wa-spec]').forEach(function (field) {
        if (field.disabled || (field.type === 'checkbox' && !field.checked)) return;
        var value = field.value.trim();
        if (value && field.validity.valid) parts.push(field.getAttribute('data-wa-spec') + ' — ' + value);
      });
      if (specs.trim()) parts.push('Specifications — ' + specs.trim());
      if (qty.trim()) parts.push('Quantity — ' + qty.trim());
      if (details.trim()) parts.push('Additional details — ' + details.trim());
      parts.push('', 'Please confirm price, availability, GST and freight.');
      waBtn.setAttribute('href', 'https://wa.me/' + waPhone + '?text=' + encodeURIComponent(parts.join('\n')));
    };
    form.addEventListener('input', updateWa);
    form.addEventListener('change', updateWa);
    waBtn.addEventListener('click', updateWa);
    updateWa();
  });

  // ---- Loading state on enquiry form submit ----
  document.querySelectorAll('form[action="/enquiry"]').forEach(function (f) {
    f.addEventListener('submit', function () {
      var btn = f.querySelector('button[type="submit"]');
      if (btn) { btn.classList.add('is-loading'); setTimeout(function () { btn.classList.remove('is-loading'); }, 4000); }
    });
  });
})();
