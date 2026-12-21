/* KrewireTS Scoped Reactive & FX Runtime (powered by @krewire/ui/runtime) */
(function (root) {
  'use strict';
  var P = "kui-";
  var behaviors = {};
  var directives = [];
  var api = { prefix: P, version: '1.1.0' };
  function qsa(scope, sel) { return Array.prototype.slice.call((scope || root.document).querySelectorAll(sel)); }
  function bound(el, key) {
    var attr = 'data-' + P + 'bound-' + key;
    if (el.hasAttribute(attr)) return true;
    el.setAttribute(attr, '1');
    return false;
  }
  /* --- behavior: toggle --- */
  function toggleTarget(trigger) {
    var sel = trigger.getAttribute('data-' + P + 'toggle') || trigger.getAttribute(P + 'toggle');
    if (!sel) return;
    var targets = sel.charAt(0) === '#' || sel.charAt(0) === '.'
      ? root.document.querySelectorAll(sel)
      : [root.document.getElementById(sel)].filter(Boolean);
    targets.forEach(function (el) {
      var isHidden = el.classList.contains(P + 'hidden') || el.classList.contains('hidden') || el.getAttribute('data-state') === 'closed';
      if (isHidden) {
        el.classList.remove(P + 'hidden', 'hidden');
        el.setAttribute('data-state', 'open');
        trigger.setAttribute('aria-expanded', 'true');
      } else {
        el.classList.add(P + 'hidden');
        el.setAttribute('data-state', 'closed');
        trigger.setAttribute('aria-expanded', 'false');
      }
    });
  }
  behaviors.toggle = function (scope) {
    qsa(scope, '[data-' + P + 'toggle], [' + P + 'toggle]').forEach(function (btn) {
      if (bound(btn, 'toggle')) return;
      btn.addEventListener('click', function () { toggleTarget(btn); });
    });
  };
  api.toggle = function (elOrSel) {
    var el = typeof elOrSel === 'string' ? root.document.querySelector(elOrSel) : elOrSel;
    if (el) toggleTarget(el);
  };

  /* --- behavior: copy --- */
  function copyText(text, btn) {
    var done = function () {
      if (!btn) return;
      var orig = btn.getAttribute('data-' + P + 'copy-label') || btn.textContent;
      btn.setAttribute('data-' + P + 'copy-label', orig);
      btn.setAttribute('data-copied', 'true');
      btn.textContent = btn.getAttribute('data-' + P + 'copied-text') || 'Copied';
      root.setTimeout(function () {
        btn.removeAttribute('data-copied');
        btn.textContent = orig;
      }, 1600);
    };
    if (root.navigator && root.navigator.clipboard && root.navigator.clipboard.writeText) {
      root.navigator.clipboard.writeText(text).then(done).catch(function () {});
    } else {
      var ta = root.document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      root.document.body.appendChild(ta);
      ta.select();
      try { root.document.execCommand('copy'); done(); } catch (e) {}
      root.document.body.removeChild(ta);
    }
  }
  behaviors.copy = function (scope) {
    qsa(scope, '[data-' + P + 'copy], [' + P + 'copy]').forEach(function (btn) {
      if (bound(btn, 'copy')) return;
      btn.addEventListener('click', function () {
        var val = btn.getAttribute('data-' + P + 'copy') || btn.getAttribute(P + 'copy');
        var target = val && (val.charAt(0) === '#' || val.charAt(0) === '.') ? root.document.querySelector(val) : null;
        copyText(target ? target.textContent.trim() : val, btn);
      });
    });
  };
  api.copy = function (text) { copyText(text, null); };

  /* --- behavior: drawer --- */
  function setDrawer(el, open) {
    if (typeof el === 'string') el = root.document.getElementById(el);
    if (!el) return;
    el.setAttribute('data-state', open ? 'open' : 'closed');
    el.classList.toggle('drawer-open', open);
    el.classList.toggle('open', open);
    if (el.id) {
      var bd = root.document.getElementById(el.id + '-backdrop') || root.document.querySelector('[data-' + P + 'drawer-backdrop="' + el.id + '"]');
      if (bd) {
        bd.classList.toggle('drawer-open', open);
        bd.classList.toggle('open', open);
      }
      qsa(root.document, '[data-' + P + 'drawer-toggle="' + el.id + '"], [data-' + P + 'drawer-open="' + el.id + '"]').forEach(function (t) {
        t.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }
  }
  behaviors.drawer = function (scope) {
    qsa(scope, '[data-' + P + 'drawer-open], [' + P + 'drawer-open]').forEach(function (btn) {
      if (bound(btn, 'drawer-open')) return;
      btn.addEventListener('click', function () { setDrawer(btn.getAttribute('data-' + P + 'drawer-open') || btn.getAttribute(P + 'drawer-open'), true); });
    });
    qsa(scope, '[data-' + P + 'drawer-toggle], [' + P + 'drawer-toggle]').forEach(function (btn) {
      if (bound(btn, 'drawer-toggle')) return;
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-' + P + 'drawer-toggle') || btn.getAttribute(P + 'drawer-toggle');
        var el = id ? root.document.getElementById(id) : null;
        if (el) setDrawer(el, !(el.classList.contains('drawer-open') || el.classList.contains('open')));
      });
    });
    qsa(scope, '[data-' + P + 'drawer-close], [' + P + 'drawer-close]').forEach(function (btn) {
      if (bound(btn, 'drawer-close')) return;
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-' + P + 'drawer-close') || btn.getAttribute(P + 'drawer-close');
        setDrawer(id && id !== 'true' ? id : btn.closest('[data-' + P + 'drawer], [' + P + 'drawer], .drawer'), false);
      });
    });
    qsa(scope, '[data-' + P + 'drawer] a, .drawer a').forEach(function (a) {
      if (bound(a, 'drawer-link')) return;
      a.addEventListener('click', function () {
        var d = a.closest('[data-' + P + 'drawer], [' + P + 'drawer], .drawer');
        if (d) setDrawer(d, false);
      });
    });
    if (!root.__kuiEscDrawer) {
      root.__kuiEscDrawer = true;
      root.document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          qsa(root.document, '[data-' + P + 'drawer].drawer-open, .drawer.drawer-open').forEach(function (d) { setDrawer(d, false); });
        }
      });
    }
  };
  api.openDrawer = function (id) { setDrawer(id, true); };
  api.closeDrawer = function (id) { setDrawer(id, false); };
  api.toggleDrawer = function (id) {
    var el = typeof id === 'string' ? root.document.getElementById(id) : id;
    if (el) setDrawer(el, !(el.classList.contains('drawer-open') || el.classList.contains('open')));
  };

  /* --- behavior: dropdown --- */
  behaviors.dropdown = function (scope) {
    function setDropdown(dd, open) {
      var trigger = dd.querySelector('[data-' + P + 'dropdown-trigger], [' + P + 'dropdown-trigger]');
      var menu = dd.querySelector('[data-' + P + 'dropdown-menu], [' + P + 'dropdown-menu]');
      if (!trigger || !menu) return;
      menu.setAttribute('data-state', open ? 'open' : 'closed');
      menu.classList.toggle(P + 'hidden', !open);
      trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    qsa(scope, '[data-' + P + 'dropdown], [' + P + 'dropdown]').forEach(function (dd) {
      if (bound(dd, 'dropdown')) return;
      var trigger = dd.querySelector('[data-' + P + 'dropdown-trigger], [' + P + 'dropdown-trigger]');
      var menu = dd.querySelector('[data-' + P + 'dropdown-menu], [' + P + 'dropdown-menu]');
      if (!trigger || !menu) return;
      trigger.addEventListener('click', function (e) {
        e.stopPropagation();
        setDropdown(dd, menu.getAttribute('data-state') !== 'open');
      });
      trigger.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setDropdown(dd, menu.getAttribute('data-state') !== 'open');
        } else if (e.key === 'Escape') {
          setDropdown(dd, false);
        }
      });
    });
    if (!root.__kuiDropdownDoc) {
      root.__kuiDropdownDoc = true;
      root.document.addEventListener('click', function () {
        qsa(root.document, '[data-' + P + 'dropdown-menu][data-state="open"], [' + P + 'dropdown-menu][data-state="open"]').forEach(function (m) {
          m.setAttribute('data-state', 'closed');
          m.classList.add(P + 'hidden');
        });
      });
      root.document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          qsa(root.document, '[data-' + P + 'dropdown-menu][data-state="open"], [' + P + 'dropdown-menu][data-state="open"]').forEach(function (m) {
            m.setAttribute('data-state', 'closed');
            m.classList.add(P + 'hidden');
          });
        }
      });
    }
  };

  /* --- behavior: theme --- */
  function setTheme(mode) {
    var html = root.document.documentElement;
    var dark = mode === 'dark';
    html.setAttribute('data-theme', dark ? 'dark' : 'light');
    html.classList.toggle('dark', dark);
    try { root.localStorage.setItem(P + 'theme', dark ? 'dark' : 'light'); } catch (e) {}
  }
  behaviors.theme = function (scope) {
    qsa(scope, '[data-' + P + 'theme-toggle], [' + P + 'theme-toggle]').forEach(function (btn) {
      if (bound(btn, 'theme')) return;
      btn.addEventListener('click', function () {
        var isDark = root.document.documentElement.classList.contains('dark') || root.document.documentElement.getAttribute('data-theme') === 'dark';
        setTheme(isDark ? 'light' : 'dark');
      });
    });
  };
  api.setTheme = setTheme;

  /* --- behavior: fx --- */
  behaviors.fx = function (scope) {
    var doc = root.document;
    if (!doc || root.__kuiFxBound) return;
    root.__kuiFxBound = true;
    /**
 * Computes pointer spotlight coordinates (px) and subtle 3D tilt angles (deg)
 * relative to a bounding box.
 */
function computeCardPointerMetrics(clientX, clientY, rect, maxTiltDeg = 2.5) {
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const w = rect.width > 0 ? rect.width : 1;
    const h = rect.height > 0 ? rect.height : 1;
    const nx = Math.max(-0.5, Math.min(0.5, x / w - 0.5));
    const ny = Math.max(-0.5, Math.min(0.5, y / h - 0.5));
    return {
        x: Math.round(x * 10) / 10 || 0,
        y: Math.round(y * 10) / 10 || 0,
        rx: Math.round(-ny * 2 * maxTiltDeg * 100) / 100 || 0,
        ry: Math.round(nx * 2 * maxTiltDeg * 100) / 100 || 0,
    };
}
/**
 * Computes smooth ease-out cubic interpolation for animated telemetry counters.
 */
function easeOutCubic(progress) {
    const t = Math.max(0, Math.min(1, progress));
    return 1 - Math.pow(1 - t, 3);
}
/**
 * Initializes futuristic interactive visual effects in a browser DOM:
 * - Pointer spotlight & 3D micro-tilt on cards and panels
 * - Magnetic hover & radial glow tracking on buttons
 * - Tactile click pulse feedback
 * - Scroll-aware navbar glass elevation
 * - Telemetry counter animation for [data-<prefix>count]
 */
function initVisualEffects(doc = globalThis.document, opts = {}) {
    if (!doc || typeof doc.addEventListener !== "function") {
        return () => { };
    }
    const prefix = opts.prefix ?? "kui-";
    const maxTilt = opts.maxTiltDeg ?? 2.5;
    const respectReduced = opts.respectReducedMotion !== false;
    const win = doc.defaultView ?? globalThis;
    const reduced = respectReduced &&
        typeof win?.matchMedia === "function" &&
        win.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cardSelector = `.kui-card, .kui-metric-card, .kui-stat, .kui-stat-card, .kui-chapter-card, .kui-learning-guide, .card, .metric-card, .stat-card, .chapter-card, .learning-guide, .${prefix}glow-card, [data-${prefix}fx="spotlight"]`;
    const magneticSelector = `.kui-btn-primary, .kui-btn-secondary, .kui-btn-sso, .btn-primary, .btn-secondary, .btn-sso, .${prefix}btn-cyber, [data-${prefix}fx="magnetic"]`;
    let rafId = 0;
    let lastCard = null;
    const onPointerMove = (e) => {
        const target = e.target;
        if (!target || typeof target.closest !== "function")
            return;
        const card = target.closest(cardSelector);
        if (card) {
            if (lastCard && lastCard !== card) {
                lastCard.style.removeProperty("--rx");
                lastCard.style.removeProperty("--ry");
            }
            lastCard = card;
            if (rafId)
                win.cancelAnimationFrame?.(rafId);
            const cx = e.clientX;
            const cy = e.clientY;
            const apply = () => {
                const metrics = computeCardPointerMetrics(cx, cy, card.getBoundingClientRect(), reduced ? 0 : maxTilt);
                card.style.setProperty("--mx", `${metrics.x}px`);
                card.style.setProperty("--my", `${metrics.y}px`);
                if (!reduced) {
                    card.style.setProperty("--rx", `${metrics.rx}deg`);
                    card.style.setProperty("--ry", `${metrics.ry}deg`);
                }
            };
            if (typeof win.requestAnimationFrame === "function") {
                rafId = win.requestAnimationFrame(apply);
            }
            else {
                apply();
            }
        }
        else if (lastCard) {
            lastCard.style.removeProperty("--rx");
            lastCard.style.removeProperty("--ry");
            lastCard = null;
        }
        const mag = target.closest(magneticSelector);
        if (mag) {
            const r = mag.getBoundingClientRect();
            mag.style.setProperty("--btn-mx", `${Math.round((e.clientX - r.left) * 10) / 10}px`);
            mag.style.setProperty("--btn-my", `${Math.round((e.clientY - r.top) * 10) / 10}px`);
            if (!reduced) {
                const dx = Math.round((e.clientX - r.left - r.width / 2) * 0.1 * 10) / 10;
                const dy = Math.round((e.clientY - r.top - r.height / 2) * 0.1 * 10) / 10;
                mag.style.setProperty("--mag-x", `${dx}px`);
                mag.style.setProperty("--mag-y", `${dy}px`);
            }
        }
    };
    const onPointerOut = (e) => {
        const target = e.target;
        if (!target || typeof target.closest !== "function")
            return;
        const card = target.closest(cardSelector);
        if (card && !card.contains(e.relatedTarget)) {
            card.style.removeProperty("--rx");
            card.style.removeProperty("--ry");
        }
        const mag = target.closest(magneticSelector);
        if (mag && !mag.contains(e.relatedTarget)) {
            mag.style.removeProperty("--mag-x");
            mag.style.removeProperty("--mag-y");
        }
    };
    const onPointerDown = (e) => {
        if (reduced)
            return;
        const target = e.target;
        if (!target || typeof target.closest !== "function")
            return;
        const btn = target.closest(`.kui-btn, .btn, .${prefix}btn-cyber`);
        if (!btn)
            return;
        btn.setAttribute(`data-${prefix}pulse`, "1");
        win.setTimeout?.(() => btn.removeAttribute(`data-${prefix}pulse`), 320);
    };
    const onScroll = () => {
        const scrolled = (win.scrollY ?? doc.documentElement?.scrollTop ?? 0) > 12;
        doc.querySelectorAll("header.kui-navbar, header.kui-topbar, header.kui-top-bar, header.navbar, header.top-bar").forEach((el) => {
            if (scrolled) {
                el.setAttribute(`data-${prefix}scrolled`, "true");
            }
            else {
                el.removeAttribute(`data-${prefix}scrolled`);
            }
        });
    };
    doc.addEventListener("pointermove", onPointerMove, { passive: true });
    doc.addEventListener("pointerout", onPointerOut, { passive: true });
    doc.addEventListener("pointerdown", onPointerDown, { passive: true });
    win.addEventListener?.("scroll", onScroll, { passive: true });
    onScroll();
    // Telemetry counter animation
    if (!reduced && typeof win.IntersectionObserver === "function") {
        const counters = doc.querySelectorAll(`[data-${prefix}count]`);
        if (counters.length > 0) {
            const obs = new win.IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting)
                        return;
                    const el = entry.target;
                    const targetVal = Number(el.getAttribute(`data-${prefix}count`) || 0);
                    if (!Number.isFinite(targetVal) || targetVal <= 0)
                        return;
                    obs.unobserve(el);
                    const suffix = el.getAttribute(`data-${prefix}count-suffix`) || "";
                    const start = win.performance?.now?.() ?? Date.now();
                    const duration = 680;
                    const step = (now) => {
                        const elapsed = (now || Date.now()) - start;
                        const eased = easeOutCubic(elapsed / duration);
                        el.textContent = `${Math.round(targetVal * eased)}${suffix}`;
                        if (elapsed < duration)
                            win.requestAnimationFrame?.(step);
                    };
                    win.requestAnimationFrame?.(step);
                });
            }, { threshold: 0.2 });
            counters.forEach((c) => obs.observe(c));
        }
    }
    const disposePreloader = initPreloader(doc, { prefix, reduced });
    return () => {
        disposePreloader();
        if (rafId)
            win.cancelAnimationFrame?.(rafId);
        doc.removeEventListener("pointermove", onPointerMove);
        doc.removeEventListener("pointerout", onPointerOut);
        doc.removeEventListener("pointerdown", onPointerDown);
        win.removeEventListener?.("scroll", onScroll);
    };
}
/**
 * Initializes futuristic HUD preloaders matching [data-<prefix>preloader],
 * [data-preloader], .<prefix>preloader, or .preloader.
 */
function initPreloader(doc = globalThis.document, opts = {}) {
    if (!doc || typeof doc.querySelector !== "function") {
        return () => { };
    }
    const prefix = opts.prefix ?? "kui-";
    const win = doc.defaultView ?? globalThis;
    const reduced = opts.reduced ??
        (typeof win?.matchMedia === "function" &&
            win.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const el = doc.querySelector(`[data-${prefix}preloader], [data-preloader], .${prefix}preloader, .preloader`);
    if (!el)
        return () => { };
    const onceMode = el.getAttribute(`data-${prefix}preloader-once`) ??
        el.getAttribute("data-preloader-once") ??
        "";
    const storageKey = `${prefix}preloader_seen`;
    const hideNow = () => {
        el.classList.add("is-hidden");
        el.setAttribute("aria-hidden", "true");
    };
    if (onceMode === "session") {
        try {
            if (win.sessionStorage?.getItem(storageKey) === "1") {
                hideNow();
                return () => { };
            }
            win.sessionStorage?.setItem(storageKey, "1");
        }
        catch {
            // Ignore storage access errors in private contexts.
        }
    }
    const fillEl = el.querySelector(`.${prefix}preloader-bar-fill, .preloader-bar-fill`);
    const pctEl = el.querySelector(`[data-${prefix}preloader-pct], [data-preloader-pct], .${prefix}preloader-pct, .preloader-pct`);
    const statusEl = el.querySelector(`[data-${prefix}preloader-status], [data-preloader-status], .${prefix}preloader-status, .preloader-status`);
    const minMsAttr = Number(el.getAttribute(`data-${prefix}preloader-min-ms`) ??
        el.getAttribute("data-preloader-min-ms") ??
        380);
    const timeoutAttr = Number(el.getAttribute(`data-${prefix}preloader-timeout`) ??
        el.getAttribute("data-preloader-timeout") ??
        3500);
    const minMs = reduced ? 0 : Number.isFinite(minMsAttr) && minMsAttr >= 0 ? minMsAttr : 380;
    const maxWait = Number.isFinite(timeoutAttr) && timeoutAttr > 0 ? timeoutAttr : 3500;
    const startedAt = Date.now();
    let pct = 18;
    let finished = false;
    let timers = [];
    const render = (nextPct, label) => {
        pct = Math.max(0, Math.min(100, Math.round(nextPct)));
        fillEl?.style?.setProperty("--preloader-progress", `${pct}%`);
        if (pctEl)
            pctEl.textContent = `${pct}%`;
        if (statusEl && label)
            statusEl.textContent = label;
    };
    render(18, statusEl?.textContent || "INITIALIZING");
    const tick = win.setInterval?.(() => {
        if (finished)
            return;
        if (pct < 84) {
            const next = pct + Math.max(2, (88 - pct) * 0.18);
            render(next, next >= 55 ? "SYNCING MODULES" : "INITIALIZING");
        }
    }, 110);
    const dismiss = () => {
        if (finished)
            return;
        finished = true;
        if (tick !== undefined)
            win.clearInterval?.(tick);
        render(100, "SYSTEM READY");
        el.classList.add("is-leaving");
        const exitDelay = reduced ? 60 : 380;
        const hideTimer = win.setTimeout?.(() => {
            hideNow();
        }, exitDelay);
        if (typeof hideTimer === "number")
            timers.push(hideTimer);
    };
    const scheduleDismiss = () => {
        if (finished)
            return;
        const elapsed = Date.now() - startedAt;
        const wait = Math.max(0, minMs - elapsed);
        if (wait === 0) {
            dismiss();
            return;
        }
        const t = win.setTimeout?.(dismiss, wait);
        if (typeof t === "number")
            timers.push(t);
    };
    const failsafe = win.setTimeout?.(dismiss, maxWait);
    if (typeof failsafe === "number")
        timers.push(failsafe);
    const onLoad = () => scheduleDismiss();
    if (doc.readyState === "complete") {
        scheduleDismiss();
    }
    else {
        win.addEventListener?.("load", onLoad, { once: true });
    }
    return () => {
        finished = true;
        if (tick !== undefined)
            win.clearInterval?.(tick);
        timers.forEach((t) => win.clearTimeout?.(t));
        timers = [];
        win.removeEventListener?.("load", onLoad);
    };
}
    if (typeof initVisualEffects === 'function') {
      api.disposeFx = initVisualEffects(doc, { prefix: P });
    }
  };

  /* --- behavior: reader --- */
  behaviors.reader = function (scope) {
    var doc = root.document;
    if (!doc) return;

    var sidebar = doc.getElementById('sidebar');
    var toggle = doc.getElementById('sidebar-toggle');
    var closeBtn = doc.getElementById('sidebar-close');
    var overlay = doc.getElementById('sidebar-overlay');
    function setSidebarOpen(open) {
      doc.documentElement.classList.toggle('sidebar-open', open);
      if (toggle) toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (sidebar) sidebar.setAttribute('aria-hidden', open ? 'false' : 'true');
    }
    if (toggle && !bound(toggle, 'reader-toggle')) {
      toggle.addEventListener('click', function (e) {
        e.preventDefault();
        setSidebarOpen(!doc.documentElement.classList.contains('sidebar-open'));
      });
    }
    if (closeBtn && !bound(closeBtn, 'reader-close')) {
      closeBtn.addEventListener('click', function (e) { e.preventDefault(); setSidebarOpen(false); });
    }
    if (overlay && !bound(overlay, 'reader-overlay')) {
      overlay.addEventListener('click', function (e) { e.preventDefault(); setSidebarOpen(false); });
    }
    if (!doc._kuiReaderEscBound) {
      doc._kuiReaderEscBound = true;
      doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') setSidebarOpen(false); });
    }

    qsa(doc, '[data-lang-toggle], .lang-switch').forEach(function (btn) {
      if (bound(btn, 'reader-lang')) return;
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        var path = root.location.pathname;
        var isId = path.indexOf('/id/') !== -1 || path === '/id';
        var target = isId
          ? path.replace(/^\/id(\/|$)/, '/')
          : '/id' + (path.replace(/^\/en(\/|$)/, '/').startsWith('/') ? path.replace(/^\/en(\/|$)/, '/') : '/' + path.replace(/^\/en(\/|$)/, '/'));
        try { root.localStorage.setItem('krewire-lang', isId ? 'en' : 'id'); } catch (_) {}
        root.location.href = target;
      });
    });

    qsa(doc, '[data-theme-toggle], .theme-toggle').forEach(function (btn) {
      if (bound(btn, 'reader-theme')) return;
      btn.addEventListener('click', function () {
        if (root.krewireTheme && typeof root.krewireTheme.toggle === 'function') {
          root.krewireTheme.toggle();
          return;
        }
        var cur = doc.documentElement.getAttribute('data-theme') || 'dark';
        var next = cur === 'dark' ? 'light' : 'dark';
        doc.documentElement.setAttribute('data-theme', next);
        try { root.localStorage.setItem('krewire-theme', next); } catch (_) {}
      });
    });

    qsa(doc, '[data-group] .toc-toggle, [data-subgroup] .toc-toggle').forEach(function (btn) {
      if (bound(btn, 'reader-toc-toggle')) return;
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var g = btn.closest('[data-subgroup], [data-group]');
        if (!g) return;
        var open = g.classList.toggle('open');
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        try {
          var l = g.querySelector('.toc-link, .toc-sub');
          if (l) root.localStorage.setItem('krewire-toc-' + l.getAttribute('href'), open ? '1' : '0');
        } catch (_) {}
      });
    });

    if (!doc._kuiTocRestored) {
      doc._kuiTocRestored = true;
      try {
        qsa(doc, '[data-group], [data-subgroup]').forEach(function (g) {
          if (g.querySelector('.active')) {
            g.classList.add('open');
            g.classList.add('has-active');
            var b = g.querySelector('.toc-toggle');
            if (b) b.setAttribute('aria-expanded', 'true');
            return;
          }
          var l = g.querySelector('.toc-link, .toc-sub');
          if (!l) return;
          var v = root.localStorage.getItem('krewire-toc-' + l.getAttribute('href'));
          if (v === '0' || v === '1') {
            g.classList.toggle('open', v === '1');
            var tb = g.querySelector('.toc-toggle');
            if (tb) tb.setAttribute('aria-expanded', v === '1' ? 'true' : 'false');
          }
        });
      } catch (_) {}
    }

    var toggleAll = doc.getElementById('toc-toggle-all');
    if (toggleAll && !bound(toggleAll, 'reader-toggle-all')) {
      toggleAll.addEventListener('click', function (e) {
        e.preventDefault();
        var groups = qsa(doc, '[data-group]');
        var anyClosed = groups.some(function (g) { return !g.classList.contains('open'); });
        groups.forEach(function (g) {
          g.classList.toggle('open', anyClosed);
          var b = g.querySelector('.toc-toggle');
          if (b) b.setAttribute('aria-expanded', anyClosed ? 'true' : 'false');
          try {
            var l = g.querySelector('.toc-link');
            if (l) root.localStorage.setItem('krewire-toc-' + l.getAttribute('href'), anyClosed ? '1' : '0');
          } catch (_) {}
        });
      });
    }

    var searchInput = doc.getElementById('toc-search');
    var searchClear = doc.getElementById('toc-search-clear');
    var searchKbd = doc.getElementById('toc-search-kbd');
    var noResults = doc.getElementById('toc-no-results');
    if (searchInput && !bound(searchInput, 'reader-search')) {
      searchInput.addEventListener('input', function () {
        var q = searchInput.value.trim().toLowerCase();
        if (searchClear) searchClear.style.display = q ? 'inline-flex' : 'none';
        if (searchKbd) searchKbd.style.display = q ? 'none' : '';
        var matchCount = 0;
        qsa(doc, '#sidebar-toc > *').forEach(function (el) {
          if (!q) {
            el.style.display = '';
            if (el.hasAttribute('data-group')) {
              qsa(el, '.toc-sub').forEach(function (s) { s.style.display = ''; });
            }
            return;
          }
          if (el.hasAttribute('data-group')) {
            var pLink = el.querySelector('.toc-link');
            var parentMatch = ((pLink && pLink.textContent) || '').toLowerCase().indexOf(q) !== -1;
            var subMatches = 0;
            qsa(el, '.toc-sub').forEach(function (s) {
              var m = (s.textContent || '').toLowerCase().indexOf(q) !== -1;
              s.style.display = (m || parentMatch) ? '' : 'none';
              if (m) subMatches++;
            });
            if (parentMatch || subMatches > 0) {
              el.style.display = '';
              el.classList.add('open');
              var b = el.querySelector('.toc-toggle');
              if (b) b.setAttribute('aria-expanded', 'true');
              matchCount += (parentMatch ? 1 : 0) + subMatches;
            } else {
              el.style.display = 'none';
            }
          } else {
            var match = (el.textContent || '').toLowerCase().indexOf(q) !== -1;
            el.style.display = match ? '' : 'none';
            if (match) matchCount++;
          }
        });
        if (noResults) noResults.style.display = (q && matchCount === 0) ? 'block' : 'none';
      });
      if (searchClear) {
        searchClear.addEventListener('click', function () {
          searchInput.value = '';
          searchInput.dispatchEvent(new root.Event('input'));
          searchInput.focus();
        });
      }
      if (!doc._kuiSearchHotkeyBound) {
        doc._kuiSearchHotkeyBound = true;
        doc.addEventListener('keydown', function (e) {
          var tag = (e.target && e.target.tagName) || '';
          if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable)) return;
          if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
            e.preventDefault();
            searchInput.focus();
            searchInput.select();
          }
        });
      }
      searchInput.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          if (searchInput.value) {
            searchInput.value = '';
            searchInput.dispatchEvent(new root.Event('input'));
          } else {
            searchInput.blur();
          }
        }
      });
    }

    qsa(doc, '.chapter pre').forEach(function (pre) {
      if (pre.closest('.terminal') || pre.closest('.code-window') || pre.closest('.code-block-wrapper')) return;
      if (pre.querySelector('.code-copy-btn')) return;
      var wrapper = doc.createElement('div');
      wrapper.className = 'code-block-wrapper';
      pre.parentNode.insertBefore(wrapper, pre);
      wrapper.appendChild(pre);
      var btn = doc.createElement('button');
      btn.className = 'code-copy-btn';
      btn.setAttribute('type', 'button');
      btn.setAttribute('aria-label', 'Copy code to clipboard');
      btn.innerHTML = '<span class="copy-txt">Copy</span>';
      btn.addEventListener('click', function () {
        var code = pre.querySelector('code');
        var text = (code ? code.innerText : pre.innerText).replace(/\n$/, '');
        var done = function () {
          btn.innerHTML = '<span class="copy-txt copied">✓ Copied</span>';
          root.setTimeout(function () { btn.innerHTML = '<span class="copy-txt">Copy</span>'; }, 2000);
        };
        if (root.navigator && root.navigator.clipboard && root.navigator.clipboard.writeText) {
          root.navigator.clipboard.writeText(text).then(done).catch(function () {});
        }
      });
      wrapper.appendChild(btn);
    });

    qsa(doc, 'pre code').forEach(function (code) {
      if (!bound(code, 'terminal-prompt') && (code.innerText || '').indexOf('$ ') !== -1) {
        code.innerHTML = code.innerHTML.replace(/(^|\n)(\$\s)/g, '$1<span class="terminal-prompt">$2</span>');
      }
    });

    var article = doc.getElementById('docContent');
    var tocContainer = doc.getElementById('rightRailTOC');
    if (article && tocContainer && !bound(tocContainer, 'right-rail')) {
      var headings = qsa(article, 'h2, h3');
      if (headings.length === 0) {
        tocContainer.innerHTML = '<span style="font-size:0.8rem;color:var(--fg-muted)">No sub-sections</span>';
      } else {
        headings.forEach(function (h, i) {
          if (!h.id) {
            h.id = 'heading-' + i + '-' + (h.textContent || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
          }
          var a = doc.createElement('a');
          a.href = '#' + h.id;
          a.innerText = (h.textContent || '').replace(/#/g, '').trim();
          if (h.tagName.toLowerCase() === 'h3') a.className = 'toc-h3';
          tocContainer.appendChild(a);
        });
        if ('IntersectionObserver' in root) {
          var obs = new root.IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
              if (!entry.isIntersecting) return;
              var id = entry.target.id;
              qsa(tocContainer, 'a').forEach(function (link) {
                link.classList.toggle('active', link.getAttribute('href') === '#' + id);
              });
            });
          }, { rootMargin: '0px 0px -70% 0px' });
          headings.forEach(function (h) { obs.observe(h); });
        }
      }
    }
  };

  api.init = function (scope) {
    var target = scope || root.document;
    if (behaviors["copy"]) behaviors["copy"](target);
    if (behaviors["drawer"]) behaviors["drawer"](target);
    if (behaviors["dropdown"]) behaviors["dropdown"](target);
    if (behaviors["fx"]) behaviors["fx"](target);
    if (behaviors["reader"]) behaviors["reader"](target);
    if (behaviors["theme"]) behaviors["theme"](target);
    if (behaviors["toggle"]) behaviors["toggle"](target);
  };

  function boot() {
    api.init(root.document);
    if (root.MutationObserver && root.document.body && !root.__kuiObserver) {
      root.__kuiObserver = true;
      new root.MutationObserver(function (muts) {
        muts.forEach(function (m) {
          m.addedNodes.forEach(function (n) {
            if (n.nodeType === 1) api.init(n.parentNode || root.document);
          });
        });
      }).observe(root.document.body, { childList: true, subtree: true });
    }
  }

  root.KrewireUI = Object.assign(root.KrewireUI || {}, api);
  root.kui = root.KrewireUI;
  if (root.document.readyState === 'loading') {
    root.document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* --- Component & Layout Scripts --- */
/* assets/registry.js */
const LANG_ORDER = [
  { key: "go", label: "Go Modules", hint: "go get pkg.krewire.com/go/<package>" },
  { key: "npm", label: "TypeScript / npm", hint: "@krewire:registry=https://pkg.krewire.com/npm/" },
  { key: "rs", label: "Rust Crates", hint: "sparse+https://pkg.krewire.com/rs/index/" },
  { key: "php", label: "PHP Composer", hint: "https://pkg.krewire.com/php/packages.json" },
  { key: "py", label: "Python Packages", hint: "https://pkg.krewire.com/py/simple/" },
];

function esc(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function installCmd(pkg) {
  if (pkg.lang === "go") {
    return "go get " + (pkg.import_path || pkg.name) + "@" + pkg.version;
  }
  if (pkg.lang === "npm") return "npm install " + pkg.name;
  if (pkg.lang === "rs") return "cargo add " + pkg.name;
  if (pkg.lang === "php") return "composer require " + pkg.name;
  if (pkg.lang === "py") return "pip install " + pkg.name;
  return "krew add " + pkg.name;
}

function renderSections(packages, activeLang) {
  const container = document.getElementById("registry-sections");
  if (!container) return;

  const grouped = {};
  for (const pkg of packages) {
    const k = pkg.lang.toLowerCase();
    if (!grouped[k]) grouped[k] = [];
    grouped[k].push(pkg);
  }

  let html = "";
  for (const meta of LANG_ORDER) {
    const list = grouped[meta.key] || [];
    if (list.length === 0) continue;
    if (activeLang && activeLang !== meta.key) continue;

    html += '<section class="grid gap-4 min-w-0">';
    html += '<div class="flex items-center justify-between gap-4 flex-wrap border-b pb-3">';
    html += '<div class="flex items-center gap-3">';
    html += '<h2 class="text-2xl font-bold">' + esc(meta.label) + "</h2>";
    html += '<span class="badge badge-primary badge-md" data-kiw-component="Badge"><span class="badge-text">' + list.length + "</span></span>";
    html += "</div>";
    html += '<code class="text-xs text-muted break-all">' + esc(meta.hint) + "</code>";
    html += "</div>";
    html += '<div class="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 min-w-0">';
    for (const pkg of list) {
      const srcLink = pkg.repo_url
        ? '<a href="' + esc(pkg.repo_url) + '" target="_blank" rel="noopener" class="text-xs font-semibold hover:underline shrink-0">Source ↗</a>'
        : "";
      html += '<article class="card p-5 grid gap-3 min-w-0 overflow-hidden" data-kiw-component="Card">';
      html += '<div class="flex items-center justify-between gap-2 min-w-0">';
      html += '<span class="badge badge-neutral badge-sm" data-kiw-component="Badge"><span class="badge-text">' + esc(pkg.version) + "</span></span>";
      html += srcLink + "</div>";
      html += '<h3 class="font-bold text-base break-all">' + esc(pkg.name) + "</h3>";
      html += '<p class="text-sm text-muted">' + esc(pkg.description || "") + "</p>";
      html += '<div class="pkg-terminal-slot min-w-0 max-w-full" data-cmd="' + esc(installCmd(pkg)) + '"></div></article>';
    }
    html += "</div></section>";
  }
  container.innerHTML = html || '<p class="text-muted">No packages found.</p>';

  const tpl = document.getElementById("pkg-terminal-template") ;
  if (tpl && tpl.content) {
    const slots = container.querySelectorAll(".pkg-terminal-slot");
    slots.forEach((slot) => {
      const cmd = slot.getAttribute("data-cmd") || "";
      const frag = tpl.content.cloneNode(true) ;
      const codeEl = frag.querySelector(".terminal-code");
      if (codeEl) codeEl.textContent = cmd;
      slot.replaceWith(frag);
    });
  }
}

async function initRegistry() {
  try {
    const res = await fetch("/v1/index.json");
    const data = (await res.json()) ;
    const packages = data.packages || [];
    let activeLang = "";
    renderSections(packages, activeLang);

    const buttons = document.querySelectorAll("#registry-filters button[data-lang]");
    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        activeLang = btn.getAttribute("data-lang") || "";
        buttons.forEach((b) => {
          const isCurrent = (b.getAttribute("data-lang") || "") === activeLang;
          b.classList.toggle("btn-primary", isCurrent);
          b.classList.toggle("btn-outline", !isCurrent);
        });
        renderSections(packages, activeLang);
      });
    });
  } catch {
    const container = document.getElementById("registry-sections");
    if (container) {
      container.innerHTML = '<p class="text-muted">Failed to load package index.</p>';
    }
  }
}

initRegistry();