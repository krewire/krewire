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
  var stores = {};
  var dataFactories = {};
  var activeEffect = null;
  var effectStack = [];
  var pendingFlush = false;
  var queuedEffects = new Set();

  function flushEffects() {
    pendingFlush = false;
    var list = Array.from(queuedEffects);
    queuedEffects.clear();
    for (var i = 0; i < list.length; i++) list[i]();
  }

  function scheduleEffect(fn) {
    queuedEffects.add(fn);
    if (!pendingFlush) {
      pendingFlush = true;
      Promise.resolve().then(flushEffects);
    }
  }

  function createEffect(fn) {
    function runner() {
      if (effectStack.indexOf(runner) !== -1) return;
      try {
        effectStack.push(runner);
        activeEffect = runner;
        return fn();
      } finally {
        effectStack.pop();
        activeEffect = effectStack.length ? effectStack[effectStack.length - 1] : null;
      }
    }
    runner();
    return runner;
  }

  function reactive(obj, onMutate) {
    if (!obj || typeof obj !== 'object') return obj;
    if (obj.__kuiProxy) return obj;
    var deps = new Map();
    var proxy = new Proxy(obj, {
      get: function (target, key, receiver) {
        if (key === '__kuiProxy') return true;
        if (key === '__kuiRaw') return target;
        if (activeEffect) {
          var set = deps.get(key);
          if (!set) { set = new Set(); deps.set(key, set); }
          set.add(activeEffect);
        }
        var val = Reflect.get(target, key, receiver);
        if (val && typeof val === 'object' && !(val instanceof root.Node) && !(val instanceof root.Date)) {
          return reactive(val, onMutate);
        }
        return val;
      },
      set: function (target, key, value, receiver) {
        var oldVal = target[key];
        var ok = Reflect.set(target, key, value, receiver);
        if (oldVal !== value) {
          var set = deps.get(key);
          if (set) set.forEach(function (ef) { scheduleEffect(ef); });
          if (onMutate) onMutate(key, value, oldVal);
        }
        return ok;
      }
    });
    return proxy;
  }

  function evalExpr(expr, scope, extra) {
    var keys = Object.keys(scope || {});
    var vals = keys.map(function (k) { return scope[k]; });
    if (extra) {
      Object.keys(extra).forEach(function (k) { keys.push(k); vals.push(extra[k]); });
    }
    try {
      var fn = new Function(keys.join(','), 'with(arguments[0] || {}){ return (' + expr + '); }');
      return fn.apply(scope, [scope].concat(vals));
    } catch (e) {
      try {
        var stmt = new Function(keys.join(','), 'with(arguments[0] || {}){ ' + expr + '; }');
        return stmt.apply(scope, [scope].concat(vals));
      } catch (err) {
        if (root.console && root.console.warn) root.console.warn('[KrewireTS] eval error:', expr, err);
      }
    }
  }

  function getAttr(el, name) {
    if (el.hasAttribute(P + name)) return el.getAttribute(P + name);
    if (el.hasAttribute('data-' + P + name)) return el.getAttribute('data-' + P + name);
    return null;
  }

  function hasAttr(el, name) {
    return el.hasAttribute(P + name) || el.hasAttribute('data-' + P + name);
  }

  function collectRefs(rootEl) {
    var refs = {};
    qsa(rootEl, '[' + P + 'ref], [data-' + P + 'ref]').forEach(function (el) {
      var name = getAttr(el, 'ref');
      if (name) refs[name] = el;
    });
    return refs;
  }

  function walkScope(el, scope) {
    if (!el || el.nodeType !== 1) return;
    if (el !== scope.__kuiRoot && hasAttr(el, 'data')) return; // nested scope handled separately
    if (hasAttr(el, 'cloak')) {
      el.removeAttribute(P + 'cloak');
      el.removeAttribute('data-' + P + 'cloak');
    }
    applyDirectives(el, scope);
    var child = el.firstElementChild;
    while (child) {
      var next = child.nextElementSibling;
      walkScope(child, scope);
      child = next;
    }
  }

  function initReactiveScope(el) {
    if (bound(el, 'scope')) return;
    var rawExpr = (getAttr(el, 'data') || '{}').trim();
    var baseObj = {};
    if (rawExpr && dataFactories[rawExpr]) {
      baseObj = dataFactories[rawExpr]();
    } else if (rawExpr) {
      baseObj = evalExpr(rawExpr, { $store: stores }) || {};
    }
    var watchers = {};
    var scope = reactive(baseObj, function (k, nv, ov) {
      if (watchers[k]) watchers[k].forEach(function (cb) { cb(nv, ov); });
    });
    scope.__kuiRoot = el;
    scope.$el = el;
    scope.$store = stores;
    scope.$refs = collectRefs(el);
    scope.$nextTick = function (cb) { Promise.resolve().then(cb); };
    scope.$dispatch = function (name, detail) {
      el.dispatchEvent(new root.CustomEvent(name, { detail: detail, bubbles: true, composed: true }));
    };
    scope.$watch = function (prop, cb) {
      if (!watchers[prop]) watchers[prop] = [];
      watchers[prop].push(cb);
    };
    el.__kuiScope = scope;

    var initExpr = getAttr(el, 'init');
    if (initExpr) evalExpr(initExpr, scope);
    walkScope(el, scope);
    if (typeof scope.init === 'function') scope.init();
  }

  api.store = function (name, val) {
    if (arguments.length === 1) return stores[name];
    stores[name] = reactive(val);
    return stores[name];
  };
  api.data = function (name, factory) {
    dataFactories[name] = factory;
  };
  api.reactive = reactive;

  function applyDirectives(el, scope) {
    for (var i = 0; i < directives.length; i++) directives[i](el, scope);
  }

  /* --- directive: text --- */
  directives.push(function (el, scope) {
    var expr = getAttr(el, 'text');
    if (expr === null) return;
    createEffect(function () {
      var val = evalExpr(expr, scope, { $el: el });
      el.textContent = val == null ? '' : String(val);
    });
  });

  /* --- directive: on --- */
  directives.push(function (el, scope) {
    Array.prototype.slice.call(el.attributes).forEach(function (attr) {
      var name = attr.name;
      var raw = null;
      if (name.indexOf(P + 'on:') === 0) raw = name.slice((P + 'on:').length);
      else if (name.indexOf('data-' + P + 'on:') === 0) raw = name.slice(('data-' + P + 'on:').length);
      else if (name.charAt(0) === '@' && name.length > 1) raw = name.slice(1);
      if (!raw) return;
      var parts = raw.split('.');
      var evt = parts[0];
      var mods = parts.slice(1);
      var expr = attr.value;
      var target = mods.indexOf('window') !== -1 ? root : (mods.indexOf('document') !== -1 ? root.document : el);
      var handler = function (e) {
        if (mods.indexOf('outside') !== -1 && el.contains(e.target)) return;
        if (mods.indexOf('self') !== -1 && e.target !== el) return;
        if (mods.indexOf('prevent') !== -1) e.preventDefault();
        if (mods.indexOf('stop') !== -1) e.stopPropagation();
        evalExpr(expr, scope, { $event: e, $el: el });
      };
      if (mods.indexOf('outside') !== -1) target = root.document;
      target.addEventListener(evt, handler, { once: mods.indexOf('once') !== -1 });
    });
  });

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

  /* --- behavior: dismiss --- */
  behaviors.dismiss = function (scope) {
    qsa(scope, '[data-' + P + 'dismiss], [' + P + 'dismiss]').forEach(function (btn) {
      if (bound(btn, 'dismiss')) return;
      btn.addEventListener('click', function () {
        var sel = btn.getAttribute('data-' + P + 'dismiss') || btn.getAttribute(P + 'dismiss');
        var target = sel && sel !== 'true'
          ? (root.document.querySelector(sel) || btn.closest(sel))
          : btn.closest('.alert, .toast, [data-' + P + 'alert], [data-' + P + 'toast]');
        if (target) {
          target.setAttribute('data-state', 'closed');
          target.classList.add(P + 'hidden');
        }
      });
    });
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

  /* --- behavior: modal --- */
  function setModal(id, open) {
    var el = typeof id === 'string' ? root.document.getElementById(id) : id;
    if (!el) return;
    el.setAttribute('data-state', open ? 'open' : 'closed');
    el.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (open) el.classList.remove(P + 'hidden', 'hidden');
    else el.classList.add(P + 'hidden');
  }
  behaviors.modal = function (scope) {
    qsa(scope, '[data-' + P + 'modal-open], [' + P + 'modal-open]').forEach(function (btn) {
      if (bound(btn, 'modal-open')) return;
      btn.addEventListener('click', function () { setModal(btn.getAttribute('data-' + P + 'modal-open') || btn.getAttribute(P + 'modal-open'), true); });
    });
    qsa(scope, '[data-' + P + 'modal-close], [' + P + 'modal-close]').forEach(function (btn) {
      if (bound(btn, 'modal-close')) return;
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-' + P + 'modal-close') || btn.getAttribute(P + 'modal-close');
        setModal(id && id !== 'true' ? id : btn.closest('[data-' + P + 'modal], [' + P + 'modal], .modal'), false);
      });
    });
    qsa(scope, '[data-' + P + 'modal], [' + P + 'modal]').forEach(function (m) {
      if (bound(m, 'modal')) return;
      m.addEventListener('click', function (e) { if (e.target === m) setModal(m, false); });
    });
    if (!root.__kuiEscModal) {
      root.__kuiEscModal = true;
      root.document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          qsa(root.document, '[data-' + P + 'modal][data-state="open"], [' + P + 'modal][data-state="open"]').forEach(function (m) { setModal(m, false); });
        }
      });
    }
  };
  api.openModal = function (id) { setModal(id, true); };
  api.closeModal = function (id) { setModal(id, false); };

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

  /* --- behavior: sidebar --- */
  behaviors.sidebar = function (scope) {
    var html = root.document.documentElement;
    qsa(scope, '[data-' + P + 'sidebar-toggle], [' + P + 'sidebar-toggle]').forEach(function (btn) {
      if (bound(btn, 'sidebar')) return;
      btn.addEventListener('click', function () {
        if (root.innerWidth < 1024) {
          html.classList.toggle('sidebar-open');
        } else {
          html.classList.toggle('sidebar-collapsed');
        }
      });
    });
    var closeBtn = root.document.getElementById('site-sidebar-close');
    if (closeBtn && !bound(closeBtn, 'sidebar-close')) {
      closeBtn.addEventListener('click', function () { html.classList.remove('sidebar-open'); });
    }
    var overlay = root.document.getElementById('site-sidebar-overlay');
    if (overlay && !bound(overlay, 'sidebar-overlay')) {
      overlay.addEventListener('click', function () { html.classList.remove('sidebar-open'); });
    }
  };

  /* --- behavior: lang --- */
  behaviors.lang = function (scope) {
    qsa(scope, '[data-' + P + 'lang-toggle], [' + P + 'lang-toggle]').forEach(function (btn) {
      if (bound(btn, 'lang')) return;
      btn.addEventListener('click', function () {
        var html = root.document.documentElement;
        var next = (html.lang || 'en').toLowerCase() === 'en' ? 'id' : 'en';
        html.lang = next;
        try { root.localStorage.setItem(P + 'lang', next); } catch (e) {}
        qsa(root.document, '.lang-code').forEach(function (el) { el.textContent = next.toUpperCase(); });
      });
    });
  };

  /* --- behavior: reveal --- */
  behaviors.reveal = function (scope) {
    var items = qsa(scope, '[data-' + P + 'reveal], [' + P + 'reveal]');
    if (!items.length) return;
    var reduced = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function showEl(el) {
      var delay = Number(el.getAttribute('data-' + P + 'delay') || el.getAttribute(P + 'delay') || 0);
      if (delay > 0 && !reduced) {
        el.style.transitionDelay = delay + 'ms';
      }
      el.classList.remove(P + 'reveal-out');
      el.classList.add(P + 'reveal-in');
      el.setAttribute('data-state', 'entered');
    }
    function hideEl(el) {
      el.style.transitionDelay = '0ms';
      el.classList.remove(P + 'reveal-in');
      el.classList.add(P + 'reveal-out');
      el.setAttribute('data-state', 'left');
    }
    if (reduced || !('IntersectionObserver' in root)) {
      items.forEach(showEl);
      return;
    }
    if (!root.__kuiRevealObs) {
      root.__kuiRevealObs = new root.IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          var el = entry.target;
          var once = (el.getAttribute('data-' + P + 'once') || el.getAttribute(P + 'once') || 'true') !== 'false';
          if (entry.isIntersecting) {
            showEl(el);
            if (once) root.__kuiRevealObs.unobserve(el);
          } else if (!once && el.getAttribute('data-state') === 'entered') {
            hideEl(el);
          }
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -32px 0px' });
    }
    items.forEach(function (el) {
      if (bound(el, 'reveal')) return;
      var rect = el.getBoundingClientRect();
      if (rect.top < (root.innerHeight || 800) * 0.96 && rect.bottom > 0) {
        showEl(el);
        var once = (el.getAttribute('data-' + P + 'once') || el.getAttribute(P + 'once') || 'true') !== 'false';
        if (!once) root.__kuiRevealObs.observe(el);
      } else {
        root.__kuiRevealObs.observe(el);
      }
    });
  };

  /* --- behavior: learning-progress --- */
  behaviors['learning-progress'] = function (scope) {
    var doc = root.document;
    var lpRoot = doc.querySelector('[data-' + P + 'learning-progress], #learning-progress');
    if (lpRoot && !bound(lpRoot, 'learning-progress')) {
      var lpKey = lpRoot.getAttribute('data-progress-key') || 'krewire-book-progress:/';
      var lpTotal = parseInt(lpRoot.getAttribute('data-total-steps') || '0', 10);
      var lpCount = doc.getElementById('learning-progress-count');
      var lpPct = doc.getElementById('learning-progress-pct');
      var lpFill = doc.getElementById('learning-progress-fill');
      var lpBar = doc.getElementById('learning-progress-bar');
      var lpResume = doc.getElementById('learning-progress-resume');
      var isId = (doc.documentElement.lang || '').toLowerCase() === 'id';

      function loadProgress() {
        try {
          var raw = root.localStorage.getItem(lpKey);
          var parsed = raw ? JSON.parse(raw) : {};
          return {
            completed: (parsed && parsed.completed && typeof parsed.completed === 'object') ? parsed.completed : {},
            lastRead: (parsed && parsed.lastRead && typeof parsed.lastRead === 'object') ? parsed.lastRead : null,
            streak: (parsed && typeof parsed.streak === 'number') ? parsed.streak : 0,
            lastDay: (parsed && typeof parsed.lastDay === 'string') ? parsed.lastDay : ''
          };
        } catch (_) {
          return { completed: {}, lastRead: null, streak: 0, lastDay: '' };
        }
      }

      function todayKey() {
        var d = new Date();
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      }

      function bumpStreak(state) {
        var today = todayKey();
        if (state.lastDay === today) {
          if (state.streak < 1) state.streak = 1;
          return;
        }
        if (state.lastDay) {
          var prev = new Date(state.lastDay + 'T00:00:00');
          var cur = new Date(today + 'T00:00:00');
          var diffDays = Math.round((cur - prev) / 86400000);
          state.streak = diffDays === 1 ? (state.streak + 1) : 1;
        } else {
          state.streak = 1;
        }
        state.lastDay = today;
      }

      function saveProgress(state) {
        try { root.localStorage.setItem(lpKey, JSON.stringify(state)); } catch (_) {}
      }

      function syncProgressUI() {
        var state = loadProgress();
        var completedMap = state.completed || {};
        var done = 0;
        qsa(doc, '#sidebar-toc a[href]').forEach(function (a) {
          var href = a.getAttribute('href');
          var isDone = !!completedMap[href];
          a.classList.toggle('is-completed', isDone);
          if (isDone) done++;
        });
        var total = lpTotal > 0 ? lpTotal : qsa(doc, '#sidebar-toc a[href]').length;
        if (done > total && total > 0) done = total;
        var pct = total > 0 ? Math.round((done / total) * 100) : 0;
        if (lpCount) lpCount.textContent = done + '/' + total;
        if (lpPct) lpPct.textContent = pct + '%';
        if (lpFill) lpFill.style.width = pct + '%';
        if (lpBar) lpBar.setAttribute('aria-valuenow', String(pct));

        qsa(doc, '[data-' + P + 'progress-toggle], [data-progress-toggle]').forEach(function (btn) {
          var path = btn.getAttribute('data-' + P + 'progress-toggle') || btn.getAttribute('data-progress-toggle');
          var active = !!completedMap[path];
          btn.classList.toggle('is-completed', active);
          btn.setAttribute('aria-pressed', active ? 'true' : 'false');
          var icon = btn.querySelector('.check-icon');
          var label = btn.querySelector('.label-text');
          if (icon) icon.textContent = active ? '✓' : '○';
          if (label) label.textContent = active ? (isId ? 'Selesai' : 'Completed') : (isId ? 'Tandai selesai' : 'Mark as completed');
        });

        if (lpResume && state.lastRead && state.lastRead.href && state.lastRead.href !== root.location.pathname) {
          lpResume.style.display = 'flex';
          lpResume.innerHTML = '';
          var link = doc.createElement('a');
          link.className = 'lp-resume-link';
          link.href = state.lastRead.href;
          link.textContent = (isId ? 'Lanjutkan: ' : 'Resume: ') + (state.lastRead.title || state.lastRead.href) + ' →';
          lpResume.appendChild(link);
        } else if (lpResume) {
          lpResume.style.display = 'none';
        }

        var chaptersDone = 0;
        qsa(doc, '#sidebar-toc > [data-group]').forEach(function (g) {
          var subs = qsa(g, 'a[href]');
          var gDone = 0;
          subs.forEach(function (a) {
            if (completedMap[a.getAttribute('href')]) gDone++;
          });
          if (subs.length > 0 && gDone === subs.length) chaptersDone++;
          var row = g.querySelector('.toc-parent-row');
          if (row && subs.length > 0) {
            var badge = row.querySelector('.toc-group-count');
            if (!badge) {
              badge = doc.createElement('span');
              badge.className = 'toc-group-count';
              var toggleBtn = row.querySelector('.toc-toggle');
              row.insertBefore(badge, toggleBtn || null);
            }
            badge.textContent = gDone + '/' + subs.length;
          }
        });

        var badgesEl = lpRoot.querySelector('.lp-badges');
        if (!badgesEl) {
          badgesEl = doc.createElement('div');
          badgesEl.className = 'lp-badges';
          lpRoot.appendChild(badgesEl);
        }
        badgesEl.innerHTML = '';
        if (state.streak > 0) {
          var sBadge = doc.createElement('span');
          sBadge.className = 'lp-badge';
          sBadge.textContent = '🔥 ' + state.streak + (isId ? ' hari' : 'd streak');
          badgesEl.appendChild(sBadge);
        }
        if (chaptersDone > 0) {
          var cBadge = doc.createElement('span');
          cBadge.className = 'lp-badge';
          cBadge.textContent = '★ ' + chaptersDone + (isId ? ' bab tuntas' : ' ch mastered');
          badgesEl.appendChild(cBadge);
        }
      }

      var firstToggle = doc.querySelector('[data-' + P + 'progress-toggle], [data-progress-toggle]');
      if (firstToggle) {
        var st = loadProgress();
        st.lastRead = {
          href: firstToggle.getAttribute('data-' + P + 'progress-toggle') || firstToggle.getAttribute('data-progress-toggle') || root.location.pathname,
          title: firstToggle.getAttribute('data-progress-title') || doc.title
        };
        saveProgress(st);
      }

      qsa(doc, '[data-' + P + 'progress-toggle], [data-progress-toggle]').forEach(function (btn) {
        if (bound(btn, 'progress-toggle')) return;
        btn.addEventListener('click', function () {
          var path = btn.getAttribute('data-' + P + 'progress-toggle') || btn.getAttribute('data-progress-toggle');
          if (!path) return;
          var st = loadProgress();
          if (st.completed[path]) {
            delete st.completed[path];
          } else {
            st.completed[path] = true;
            bumpStreak(st);
          }
          saveProgress(st);
          syncProgressUI();
        });
      });

      qsa(doc, '[data-' + P + 'complete-next]').forEach(function (nextLink) {
        if (bound(nextLink, 'complete-next')) return;
        nextLink.addEventListener('click', function () {
          var path = nextLink.getAttribute('data-' + P + 'complete-next');
          if (!path) return;
          var st = loadProgress();
          st.completed[path] = true;
          bumpStreak(st);
          saveProgress(st);
        });
      });

      syncProgressUI();
    }

    var sectionLinks = qsa(doc, '.lg-section-link[data-section-id]');
    if (sectionLinks.length > 0 && !doc._kuiSectionsBound) {
      doc._kuiSectionsBound = true;
      var readMap = {};
      var secCounter = doc.querySelector('[data-' + P + 'section-counter], #lg-section-counter');
      function updateActiveSection() {
        var activeId = sectionLinks[0].getAttribute('data-section-id');
        var readCount = 0;
        for (var i = 0; i < sectionLinks.length; i++) {
          var id = sectionLinks[i].getAttribute('data-section-id');
          var h = doc.getElementById(id);
          if (h && h.getBoundingClientRect().top <= 160) {
            activeId = id;
            readMap[id] = true;
          }
          if (readMap[id]) readCount++;
        }
        sectionLinks.forEach(function (a) {
          var id = a.getAttribute('data-section-id');
          a.classList.toggle('is-active', id === activeId);
          a.classList.toggle('is-read', !!readMap[id]);
        });
        if (secCounter) {
          secCounter.textContent = readCount + '/' + sectionLinks.length;
        }
      }
      root.addEventListener('scroll', updateActiveSection, { passive: true });
      updateActiveSection();
    }

    var readFill = doc.querySelector('[data-' + P + 'reading-progress], #reading-progress-fill');
    var articleEl = doc.querySelector('article.chapter');
    if (readFill && articleEl && !bound(readFill, 'reading-progress')) {
      function updateReadBar() {
        var rect = articleEl.getBoundingClientRect();
        var total = articleEl.offsetHeight - root.innerHeight;
        var pct = total <= 0 ? 100 : Math.min(100, Math.max(0, ((-rect.top) / total) * 100));
        readFill.style.width = pct.toFixed(1) + '%';
      }
      root.addEventListener('scroll', updateReadBar, { passive: true });
      updateReadBar();
    }
  };

  /* --- behavior: fx --- */
  behaviors.fx = function (scope) {
    var doc = root.document;
    if (!doc || root.__kuiFxBound) return;
    root.__kuiFxBound = true;
    ` + tsEffectsInline() + `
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
    qsa(target, '[' + P + 'data], [data-' + P + 'data]').forEach(initReactiveScope);
    if (behaviors["copy"]) behaviors["copy"](target);
    if (behaviors["dismiss"]) behaviors["dismiss"](target);
    if (behaviors["drawer"]) behaviors["drawer"](target);
    if (behaviors["fx"]) behaviors["fx"](target);
    if (behaviors["lang"]) behaviors["lang"](target);
    if (behaviors["learning-progress"]) behaviors["learning-progress"](target);
    if (behaviors["modal"]) behaviors["modal"](target);
    if (behaviors["reader"]) behaviors["reader"](target);
    if (behaviors["reveal"]) behaviors["reveal"](target);
    if (behaviors["sidebar"]) behaviors["sidebar"](target);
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
/* assets/krewire.js */
(function () {
'use strict';
try {
var stored = localStorage.getItem('krewire-theme') || 'auto';
var mode = stored === 'auto'
? (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
: stored;
document.documentElement.dataset.theme = mode;
document.documentElement.classList.toggle('dark', mode === 'dark');
} catch (e) {}
window.krewireTheme = {
get: function () {
return document.documentElement.dataset.theme || (document.documentElement.classList.contains('dark') ? 'dark' : 'light');
},
set: function (mode) {
document.documentElement.dataset.theme = mode;
document.documentElement.classList.toggle('dark', mode === 'dark');
try {
localStorage.setItem('krewire-theme', mode);
} catch (e) {}
},
toggle: function () {
var cur = window.krewireTheme.get();
var nxt = cur === 'dark' ? 'light' : 'dark';
window.krewireTheme.set(nxt);
}
};
})();
function copyCmd(btn, text) {
  if (!btn) return;
  if (!text) {
    var term = btn.closest('.terminal');
    var code = term ? term.querySelector('.terminal-code, code') : null;
    text = (code ? code.innerText : '').trim();
  }
  if (!text) return;
  var orig = btn.innerText;
  function showCopied() {
    btn.innerText = '✓ Copied!';
    btn.classList.add('copied');
    setTimeout(function () {
      btn.innerText = orig;
      btn.classList.remove('copied');
    }, 2000);
  }
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(showCopied).catch(function () {
      fallbackCopy(text, showCopied);
    });
  } else {
    fallbackCopy(text, showCopied);
  }
}
function fallbackCopy(text, cb) {
  try {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.top = '-9999px';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    if (cb) cb();
  } catch (err) {}
}
window.copyCmd = copyCmd;
window.copyTerminal = copyCmd;
(function () {
'use strict';
function getDrawerElements(id) {
if (!id) return { drawer: null, backdrop: null, togglers: [] };
var drawer = document.getElementById(id) || document.querySelector('.' + id) || document.querySelector('[data-drawer="' + id + '"]');
var backdrop = document.getElementById(id + '-backdrop') || document.querySelector('[data-drawer-backdrop="' + id + '"]') || document.querySelector('.drawer-backdrop');
var togglers = document.querySelectorAll('[data-drawer-toggle="' + id + '"], [aria-controls="' + id + '"], #' + id + '-toggle');
return { drawer: drawer, backdrop: backdrop, togglers: togglers };
}
var drawerCtrl = {
open: function (id) {
var els = getDrawerElements(id);
if (!els.drawer) return;
els.drawer.classList.add('drawer-open');
els.drawer.classList.add('is-open');
els.drawer.setAttribute('aria-hidden', 'false');
if (els.backdrop) els.backdrop.classList.add('backdrop-open');
els.togglers.forEach(function (btn) {
btn.setAttribute('aria-expanded', 'true');
btn.classList.add('is-active');
});
document.body.classList.add('drawer-active');
},
close: function (id) {
var els = getDrawerElements(id);
if (!els.drawer) return;
els.drawer.classList.remove('drawer-open');
els.drawer.classList.remove('is-open');
els.drawer.setAttribute('aria-hidden', 'true');
if (els.backdrop) els.backdrop.classList.remove('backdrop-open');
els.togglers.forEach(function (btn) {
btn.setAttribute('aria-expanded', 'false');
btn.classList.remove('is-active');
});
document.body.classList.remove('drawer-active');
},
toggle: function (id) {
var els = getDrawerElements(id);
if (!els.drawer) return;
if (els.drawer.classList.contains('drawer-open') || els.drawer.classList.contains('is-open')) {
this.close(id);
} else {
this.open(id);
}
}
};
window.uiDrawer = drawerCtrl;
window.uiToggleDrawer = function (btn, id) {
if (!id && btn) {
id = btn.getAttribute('data-drawer-toggle') || btn.getAttribute('aria-controls');
}
if (id) {
window.uiDrawer.toggle(id);
}
};
window.uiCloseDrawer = function (id) {
if (id) {
window.uiDrawer.close(id);
}
};
function bindDrawerEvents() {
document.addEventListener('click', function (e) {
var toggleBtn = e.target.closest('[data-drawer-toggle], .nav-toggler, [aria-controls]');
if (toggleBtn) {
var id = toggleBtn.getAttribute('data-drawer-toggle') || toggleBtn.getAttribute('aria-controls');
if (id && (document.getElementById(id) || document.querySelector('.' + id))) {
e.preventDefault();
window.uiDrawer.toggle(id);
return;
}
}
var closeBtn = e.target.closest('[data-drawer-close]');
if (closeBtn) {
var id = closeBtn.getAttribute('data-drawer-close');
if (id) {
e.preventDefault();
window.uiDrawer.close(id);
return;
}
}
var backdrop = e.target.closest('[data-drawer-backdrop]');
if (backdrop) {
var id = backdrop.getAttribute('data-drawer-backdrop');
if (id) {
e.preventDefault();
window.uiDrawer.close(id);
return;
}
}
var drawerLink = e.target.closest('.drawer a');
if (drawerLink) {
var drawer = drawerLink.closest('.drawer');
if (drawer && drawer.id) {
window.uiDrawer.close(drawer.id);
}
}
});
document.addEventListener('keydown', function (e) {
if (e.key === 'Escape') {
document.querySelectorAll('.drawer.drawer-open').forEach(function (d) {
window.uiDrawer.close(d.id);
});
}
});
if (!window._krewireThemeBound) {
window._krewireThemeBound = true;
document.addEventListener('click', function (e) {
var btn = e.target && e.target.closest ? e.target.closest('[data-theme-toggle]') : null;
if (btn && window.krewireTheme && window.krewireTheme.toggle) {
e.preventDefault();
window.krewireTheme.toggle();
}
});
}
}
if (document.readyState === 'loading') {
document.addEventListener('DOMContentLoaded', bindDrawerEvents);
} else {
bindDrawerEvents();
}
})();
(function () {
'use strict';
var translations = {
  "en": {
    "audiences": {
      "badge": "Who Krewire Is For",
      "title": "Built for Independent Developers and Small Teams",
      "lead": "Adopt one workload at a time, next to the stack you already have. No full migration required.",
      "primary_badge": "Primary",
      "indie_title": "Independent developers",
      "indie_desc": "One language, one CLI, and one config file instead of a separate bundler, backend framework, docs generator, and deploy scripts.",
      "indie_uc1": "Publish a landing page or blog → site",
      "indie_uc2": "Publish product documentation → book",
      "indie_uc3": "Ship a small web app or API as one binary → app",
      "team_title": "Small engineering teams",
      "team_desc": "Shared conventions and lifecycle commands across services, so moving between them does not mean switching mental models.",
      "team_uc1": "Move slow work out of the request path → worker",
      "team_uc2": "Add a headless service next to an existing app → service",
      "team_uc3": "Deploy to a VPS with systemd → krew deploy",
      "secondary": "Also relevant to learners and educators, open-source maintainers, and organizations evaluating self-hostable tooling.",
      "cta": "All audiences & use cases →"
    },
    "cta": {
      "badge": "Ready to Build",
      "title": "Start Building with Krewire Today",
      "lead": "Start with a lightweight static site, scale to a web monolith, then to distributed cloud services — one repository, one CLI, one configuration.",
      "button": "Get Started — 5 Min →",
      "star": "Star on GitHub",
      "contribute": "Contribute →"
    },
    "docs_reader": {
      "toc_title": "Contents",
      "search_placeholder": "Filter chapters...",
      "copy_button": "Copy",
      "copied_button": "✓ Copied!",
      "prev_label": "Previous",
      "next_label": "Next"
    },
    "dsl": {
      "badge": "Component DSL",
      "title": "Write Pages as Clean .kiw Components",
      "lead": "The elegance of Svelte and Astro brought to Go. Frontmatter + HTML + scoped CSS in one intuitive file.",
      "f1_html": "<b>Scoped by Default:</b> Styles remain strictly isolated to the component.",
      "f2_html": "<b>Global CSS via <code class=\"code-inline\">:root</code>:</b> Theme tokens cascade cleanly across layouts.",
      "f3_html": "<b>Built into Krewire:</b> Compiled natively via <code class=\"code-inline\">pkg/kiw</code> with standard Go tooling.",
      "f4_html": "<b>Light & Dark Mode:</b> Native token switching via <code class=\"code-inline\">data-theme</code>.",
      "scoping_badge": "Scoping",
      "scoping_title": "Why Scoped CSS in Go?",
      "scoping_desc": "Every <code class=\"code-inline\">.kiw</code> component receives automatic <code class=\"code-inline\">data-kiw-component</code> scope hashing at build time. No CSS collisions, no naming gymnastics, zero runtime cost.",
      "cta_explore": "Explore DSL Syntax →",
      "cta_docs": "Read the Docs"
    },
    "ecosystem": {
      "badge": "Official Ecosystem",
      "title": "Unified Multi-Repo Architecture",
      "lead": "The Krewire digital SDLC platform is organized into focused, independent repositories that compose cleanly.",
      "core_badge": "Core Monorepo",
      "core_desc": "Modular Go packages (pkg/*), toolchain CLI (krew), WebAssembly web runtime, ORM, and autonomous AI agents.",
      "krew_badge": "AI Agent",
      "krew_desc": "Autonomous AI agent runtime: in-process embed, standalone CLI, HTTP/SSE transport, and MCP integration.",
      "cloud_badge": "Hybrid PaaS",
      "cloud_desc": "Self-hosted PaaS engine, multi-tenant cloud control plane, hermetic builder, and dynamic edge reverse proxy.",
      "auth_badge": "Enterprise Auth",
      "auth_desc": "Multi-tenant identity, Single Sign-On (OIDC/SAML2), MFA (TOTP), reset password, and hierarchical RBAC.",
      "dash_badge": "Virtual Workspace",
      "dash_desc": "AI-powered virtual workspace for integration, automation, sandboxed cloud runtimes, and collaborative engineering.",
      "internal_badge": "Docs Hub",
      "internal_desc": "Private documentation hub: architecture decision records, roadmaps, contributor guides, and research notes.",
      "portal_badge": "Portal Site",
      "portal_desc": "Official production website and documentation portal built with Krewire static site generation & .kiw DSL.",
      "community_badge": "Community",
      "community_desc": "Community portal for contributors, releases, guides, and sponsorships.",
      "ui_badge": "UI Library",
      "ui_desc": "Composable, zero-dependency .kiw component library and styling system (shadcn model for Go)."
    },
    "footer": {
      "products_title": "Products",
      "workloads_title": "8 Workloads",
      "docs_title": "Documentation",
      "ecosystem_title": "Ecosystem Platforms",
      "guides_title": "Architecture & Guides",
      "tagline_html": "One Ecosystem. Every Workload.<br>One CLI <code class=\"code-inline\">krew</code>, zero-config conventions.",
      "badge": "Compiled Go · Zero Bloat",
      "copyright_html": "© 2026 Krewire Team — Built with Krewire & .kiw DSL.",
      "project_title": "Project",
      "about": "About Krewire",
      "audiences": "Who It's For",
      "openness": "Openness & Self-Hosting",
      "services": "Core vs. Platform Services",
      "contribute": "Contribute",
      "impact": "Impact Report",
      "roadmap": "Maturity & Roadmap",
      "security": "Report a Security Issue"
    },
    "hero": {
      "eyebrow": "GO-FIRST SOFTWARE ENGINEERING ECOSYSTEM · v0.2.3",
      "title_html": "The Go-First Software Engineering Ecosystem. <br class=\"kui-hidden sm:kui-inline\"><span class=\"kui-text-primary\">One Ecosystem. Every Workload.</span>",
      "lead_html": "Krewire is an end-to-end <b class=\"text-fg dark:text-fg-dark\">digital SDLC platform and application ecosystem</b> in Go — spanning the entire software lifecycle from specification, autonomous AI agents, enterprise SSO &amp; RBAC, hybrid PaaS, virtual dev workspaces, to production server operations. Far beyond modular Go libraries, Krewire delivers a cohesive, unified platform driven by a single CLI <code class=\"code-inline\">krew</code>. Built on three immutable pillars: <b class=\"text-fg dark:text-fg-dark\">secure</b>, <b class=\"text-fg dark:text-fg-dark\">sustainable</b>, and <b class=\"text-fg dark:text-fg-dark\">scalable</b>.",
      "cta_start": "Get Started — 5 Min →",
      "cta_contribute": "Contribute →",
      "meta": "Go 1.27.1+ · Spec to Production · File-based routing · Scoped CSS · Progressive by design"
    },
    "matrix": {
      "badge": "Stack Comparison",
      "title": "Why Engineers Choose Krewire",
      "lead": "Compare the simplicity of an all-in-one Go toolchain against fragmented multi-language setups.",
      "th_dimension": "Architecture Dimension",
      "th_traditional": "Traditional Fragmented Stack",
      "th_krewire": "Krewire Unified Go",
      "row1_dim": "Toolchain & Runtime",
      "row1_trad": "2–3 Languages (Go + Node.js/TS + Python/HCL)",
      "row1_krewire": "100% Pure Go across all workloads",
      "row2_dim": "Package Management",
      "row2_trad": "go.mod + package.json + npm/pnpm trees",
      "row2_krewire": "Single go.mod (Pure Go Runtime)",
      "row3_dim": "Developer CLI",
      "row3_trad": "Multiple: Air + npm + Cobra + Terraform",
      "row3_krewire": "✓ One binary CLI: krew (kiw)",
      "row4_dim": "Configuration",
      "row4_trad": "Scattered (.air.toml, vite.config, tsconfig, Dockerfile)",
      "row4_krewire": "Zero-config conventions + go.work",
      "row5_dim": "Component Styling",
      "row5_trad": "Tailwind CLI / PostCSS bundler pipeline",
      "row5_krewire": "Native scoped .kiw components",
      "row6_dim": "Production Deployment",
      "row6_trad": "Heavy multi-stage Docker containers with Node layers",
      "row6_krewire": "Single self-contained Go binary or static assets"
    },
    "mission": {
      "badge": "Our Mission",
      "title": "Impact First. Sustainable by Design.",
      "statement": "Krewire's mission is to make it nearly free — in financial cost, operational burden, and cognitive effort — for anyone to build, own, and operate digital products that are secure, sustainable, and scalable.",
      "who_title": "Who it serves",
      "who_desc": "Independent developers and small engineering teams first. Learners and educators, open-source maintainers, and organizations benefit from the same open foundation.",
      "impact_title": "Impact is the measure",
      "impact_desc": "Success is long-term impact on how software is built, not revenue. The open-source core needs no account, license key, or Krewire-hosted service.",
      "sustain_title": "Sustainability serves the mission",
      "sustain_desc": "Optional platform services may be offered commercially in the future to fund maintenance. Not every service must be free — but the core tooling is never paywalled. No pricing is published today.",
      "vision": "Long-term aspiration: a single builder can still read, run, and afford what they built with Krewire a decade from now.",
      "cta_about": "About Krewire →"
    },
    "nav": {
      "products": "Products",
      "get_started": "Get Started",
      "workloads": "8 Workloads",
      "dsl": "Component DSL",
      "docs": "Documentation",
      "ecosystem": "Ecosystem",
      "view_all_products": "View all Core Products →",
      "view_all_workloads": "Explore all 8 Workloads →",
      "badge_ai": "AI",
      "badge_paas": "PaaS",
      "badge_id": "ID",
      "badge_host": "Host",
      "products_badge": "Core Platforms",
      "products_tagline": "One Ecosystem. Every Workload.",
      "view_ecosystem_map": "Architecture Map →",
      "workspace_desc": "Virtual workspaces & autonomous agents",
      "cloud_desc": "Hybrid PaaS control plane & zero-downtime",
      "auth_desc": "Multi-tenant SSO, MFA & OIDC identity",
      "contribute": "Contribute"
    },
    "pillars": {
      "badge": "Three Pillars",
      "title": "Secure. Sustainable. Scalable.",
      "lead": "Krewire is an end-to-end digital SDLC ecosystem — from the first line of the specification to running production. Every capability must pass all three pillars before it ships, and each claim traces to a spec, a test, or a gate.",
      "secure_title": "Secure",
      "secure_desc": "Security is a default, not a feature. A stdlib-first dependency graph, secure-by-default HTTP primitives, OWASP/CWE-aligned controls, secrets referenced — never stored — and WASM sandboxing keep the attack surface small and auditable.",
      "sustainable_title": "Sustainable",
      "sustainable_desc": "Software a single builder can still read, run, and afford a decade from now. Single static binaries with embedded assets, opt-in batteries that cost nothing when unused, boring proven parts, and no license fees — ever.",
      "scalable_title": "Scalable",
      "scalable_desc": "Growth is additive, not a rewrite. The progressive pipeline takes a product from static site to monolith to workers, services, and infra — each stage an opt-in, reversible battery, from a $5 VPS to hyperscale.",
      "pillar1_badge": "Pillar 01",
      "pillar2_badge": "Pillar 02",
      "pillar3_badge": "Pillar 03"
    },
    "pipeline": {
      "badge": "Progressive Pipeline",
      "title": "Additive Growth Without Rewrites (P0 → P6)",
      "lead": "Software should pay only for the complexity it needs today. Seamlessly evolve across 7 progressive stages within a single repository, driven by declarative configuration.",
      "p0_stage": "P0",
      "p0_title": "Static Content",
      "p0_desc": "Marketing sites, landing pages, and technical books with zero runtime cost and instant edge hosting.",
      "p1_stage": "P1",
      "p1_title": "Dynamic Islands",
      "p1_desc": "Hydrate interactive UI widgets with pure Go WebAssembly without Node.js or npm bloat.",
      "p2_stage": "P2",
      "p2_title": "Fullstack Monolith",
      "p2_desc": "Single Go binary combining HTTP routing, embedded templates, and lightweight database models.",
      "p3_stage": "P3",
      "p3_title": "Modular Monolith",
      "p3_desc": "Enforce clean domain boundaries across Workspace ⊃ Module ⊃ Domain ⊃ Service ⊃ Unit.",
      "p4_stage": "P4",
      "p4_title": "Headless Split",
      "p4_desc": "Decouple presentation from backend API services with typed schema contracts and gateway routing.",
      "p5_stage": "P5",
      "p5_title": "Services & Workers",
      "p5_desc": "Extract asynchronous job queues, scheduled recurring tasks, and dedicated service containers.",
      "p6_stage": "P6",
      "p6_title": "Distributed Mesh",
      "p6_desc": "Multi-tenant edge gateways, service discovery, resilient circuit breakers, and OpenTelemetry."
    },
    "playground": {
      "eyebrow": "KREWIRE UI · LIVE PREVIEW",
      "title": "Component Playground",
      "lead_html": "Every preview below is a real <code class=\"code-inline\">.kiw</code> component from <code class=\"code-inline\">github.com/krewire/ui</code>, rendered by <code class=\"code-inline\">krew build</code> for each variant and size. Toggle the options, compare the light and dark themes side by side, then copy the component source or the exact usage snippet. Nothing is fetched from the network.",
      "docs_link": "Component docs →",
      "noscript_html": "The live preview needs JavaScript. You can still open the static preview page linked from the component docs.",
      "button_desc": "Primary interactive element. Variants map to intent; sizes follow the sm / md / lg scale.",
      "badge_desc": "Compact status or category label in seven semantic colours and two sizes.",
      "input_desc": "Labelled text field with help text, validation error, and disabled states.",
      "card_desc": "Surface container with a title block and a body slot, in four emphasis variants.",
      "modal_desc": "Native dialog element. Press the button inside the preview to open it; Esc or the buttons close it.",
      "tabs_desc": "Accessible tab list. Click a tab inside the preview to move the active state.",
      "alert_desc": "Inline feedback banner for info, success, warning, and error messages."
    },
    "products": {
      "badge": "Krewire Ecosystem",
      "title": "The Krewire Ecosystem",
      "lead": "One unified architecture and digital SDLC ecosystem — from autonomous AI workspaces and enterprise IAM to hybrid PaaS and server management.",
      "workspace_title": "Krewire Dash",
      "workspace_badge": "AI-Powered",
      "workspace_desc": "Virtual workspace & autonomous integration engine. Web terminal, sandboxed runtimes, real-time code collaboration, and deep AI agent automation.",
      "workspace_feature1": "Browser-based interactive terminal & PTY",
      "workspace_feature2": "Sandboxed project workspaces & file explorer",
      "workspace_feature3": "Integrated Krew autonomous AI agents",
      "workspace_cta": "Learn Dash →",
      "cloud_title": "Krewire Cloud",
      "cloud_badge": "Hybrid PaaS",
      "cloud_desc": "Enterprise hybrid PaaS engine and multi-tenant control plane. Hermetic builds, declarative deployments, process supervision, and edge gateways.",
      "cloud_feature1": "Multi-tenant container & process management",
      "cloud_feature2": "Zero-downtime blue-green deployments",
      "cloud_feature3": "Real-time metrics, logs & health telemetry",
      "cloud_cta": "Learn Cloud →",
      "auth_title": "Krewire Auth",
      "auth_badge": "Identity & SSO",
      "auth_desc": "Centralized multi-tenant identity and access management. Single Sign-On (OIDC/SAML2), MFA (TOTP), session federation, and hierarchical RBAC.",
      "auth_feature1": "Single Sign-On across all subdomains",
      "auth_feature2": "TOTP two-factor authentication & recovery",
      "auth_feature3": "Tenant isolation & fine-grained RBAC",
      "auth_cta": "Learn Auth →",
      "status_dash": "Workspace & Studio",
      "status_cloud": "Hybrid PaaS",
      "status_auth": "Identity & SSO",
      "status_private": "Platform Service",
      "boundary_note": "The open-source core (krew CLI, domain libraries, tui, and ui) is 100% MIT-licensed and self-sufficient. Dash, Cloud, and Auth provide specialized platform capabilities for virtual workspaces, hybrid PaaS hosting, and enterprise IAM.",
      "boundary_cta": "Core vs. platform services →"
    },
    "steps": {
      "badge": "Developer Experience",
      "title": "From Zero to Production in 4 Commands",
      "lead": "No boilerplate scaffolding, no package manager wrestling, no hidden magic.",
      "s1_desc": "Install the standalone krew CLI tool via a single-line shell script or Go install.",
      "s2_desc": "Generate a production-ready project template for any workload in under one second.",
      "s3_desc": "Instant hot-reload local development server with file-based routing and scoped CSS updates.",
      "s4_desc": "Compile into a single static binary or static asset bundle and ship to GitHub Pages or Docker.",
      "s1_badge": "Install",
      "s2_badge": "Scaffold",
      "s3_badge": "Develop",
      "s4_badge": "Deploy"
    },
    "trust": {
      "label": "Unified Go Toolchain",
      "opensource": "Open Source · MIT · Self-Hostable",
      "workloads": "8 Progressive Workloads"
    },
    "why": {
      "badge": "Architecture & Philosophy",
      "title": "Go-First. Progressive. Zero Bloat.",
      "lead": "Built for engineers who value compilation speed, predictable deployments, and maintainable software architecture.",
      "w1_title": "Pure Go Toolchain",
      "w1_desc": "No Node.js, no npm dependencies, and no bundler configuration. Your entire application compiles with standard Go tooling into clean, self-contained binaries.",
      "w2_title": "Scoped .kiw Components",
      "w2_desc": "Combines YAML frontmatter, standard Go HTML templates, and scoped <style> blocks. CSS classes never leak outside their component boundary.",
      "w3_title": "Progressive Scaling",
      "w3_desc": "Start as a lightweight static site, grow into a fullstack web monolith, then seamlessly extract background workers and microservices — all within the same ecosystem.",
      "w4_title": "Enterprise Resilience",
      "w4_desc": "Engineered with production defaults: structured JSON logging, distributed tracing, health checks, circuit breakers, and graceful shutdown out of the box."
    },
    "workloads": {
      "badge": "Progressive Capacity",
      "title": "One Progressive Pipeline. Eight Workloads.",
      "lead": "Stop assembling disparate frameworks for web, CLI, background queues, and infra. Krewire provides unified ergonomics, shared configuration, and zero context switching.",
      "app_desc": "Fullstack web monolith — compile your web interface, HTTP routing, and API handlers into a single static Go binary.",
      "cli_desc": "Developer command-line tools & rich terminal interfaces powered by the lightweight TUI library with zero dependencies.",
      "site_desc": "High-performance static marketing sites, landing pages, and blogs built with the .kiw DSL and scoped CSS styling.",
      "book_desc": "Technical documentation, knowledge bases, and API references compiled with the native pkg/book engine.",
      "worker_desc": "Asynchronous background queues, scheduled recurring tasks, and durable workers with graceful shutdowns.",
      "service_desc": "Headless microservices, JSON REST APIs, and gRPC endpoints engineered for high concurrency and low latency.",
      "infra_desc": "Automated bare-metal and VPS provisioning, TLS certificate issuance, and zero-downtime blue-green deployments.",
      "gateway_desc": "Declarative reverse proxy fronting upstream services with per-route middleware, rate limiting, timeouts, and service-discovery balancing.",
      "app_badge": "Fullstack",
      "cli_badge": "Terminal",
      "site_badge": "SSG",
      "book_badge": "Publishing",
      "worker_badge": "Async",
      "service_badge": "Microservice",
      "infra_badge": "Cloud IaC",
      "gateway_badge": "Reverse Proxy",
      "docs_link": "Docs →"
    }
  },
  "id": {
    "audiences": {
      "badge": "Untuk Siapa Krewire",
      "title": "Dibuat untuk Pengembang Independen dan Tim Kecil",
      "lead": "Adopsi satu workload demi satu workload, berdampingan dengan stack yang sudah Anda miliki. Tanpa migrasi menyeluruh.",
      "primary_badge": "Utama",
      "indie_title": "Pengembang independen",
      "indie_desc": "Satu bahasa, satu CLI, dan satu berkas konfigurasi sebagai ganti bundler, framework backend, generator dokumentasi, dan skrip deploy yang terpisah-pisah.",
      "indie_uc1": "Terbitkan landing page atau blog → site",
      "indie_uc2": "Terbitkan dokumentasi produk → book",
      "indie_uc3": "Rilis aplikasi web kecil atau API sebagai satu binary → app",
      "team_title": "Tim engineering kecil",
      "team_desc": "Konvensi dan perintah siklus hidup yang sama di semua layanan, sehingga berpindah antar-layanan tidak berarti berganti model mental.",
      "team_uc1": "Pindahkan pekerjaan lambat keluar dari jalur request → worker",
      "team_uc2": "Tambahkan layanan headless di samping aplikasi yang ada → service",
      "team_uc3": "Deploy ke VPS dengan systemd → krew deploy",
      "secondary": "Juga relevan bagi pelajar dan pendidik, maintainer open-source, serta organisasi yang mengevaluasi tooling yang dapat di-host sendiri.",
      "cta": "Semua audiens & kasus penggunaan →"
    },
    "cta": {
      "badge": "Siap Membangun",
      "title": "Mulai Bangun dengan Krewire Hari Ini",
      "lead": "Mulai dari situs statis ringan, skalakan ke monolit web, lalu ke layanan cloud terdistribusi — satu repositori, satu CLI, satu konfigurasi.",
      "button": "Mulai Sekarang — 5 Menit →",
      "star": "Star di GitHub",
      "contribute": "Berkontribusi →"
    },
    "docs_reader": {
      "toc_title": "Daftar Isi",
      "search_placeholder": "Cari bab...",
      "copy_button": "Salin",
      "copied_button": "✓ Tersalin!",
      "prev_label": "Sebelumnya",
      "next_label": "Selanjutnya"
    },
    "dsl": {
      "badge": "DSL Komponen",
      "title": "Tulis Halaman sebagai Komponen .kiw yang Bersih",
      "lead": "Keanggunan Svelte dan Astro dihadirkan ke Go. Frontmatter + HTML + scoped CSS dalam satu berkas intuitif.",
      "f1_html": "<b>Terisolasi secara Bawaan:</b> Gaya tetap terisolasi ketat di dalam komponen.",
      "f2_html": "<b>CSS Global via <code class=\"code-inline\">:root</code>:</b> Token tema mengalir secara rapi di seluruh layout.",
      "f3_html": "<b>Bawaan dari Krewire:</b> Dikompilasi secara native melalui <code class=\"code-inline\">pkg/kiw</code> tanpa npm atau dependensi bundler eksternal.",
      "f4_html": "<b>Mode Terang & Gelap:</b> Pergantian token tema native melalui atribut <code class=\"code-inline\">data-theme</code>.",
      "scoping_badge": "Isolasi",
      "scoping_title": "Mengapa Scoped CSS di Go?",
      "scoping_desc": "Setiap komponen <code class=\"code-inline\">.kiw</code> menerima hashing scope <code class=\"code-inline\">data-kiw-component</code> otomatis saat build. Bebas tabrakan CSS, bebas penamaan rumit, tanpa biaya runtime.",
      "cta_explore": "Pelajari Sintaks DSL →",
      "cta_docs": "Baca Dokumentasi"
    },
    "ecosystem": {
      "badge": "Ekosistem Resmi",
      "title": "Arsitektur Multi-Repo Terpadu",
      "lead": "Platform SDLC digital Krewire diorganisasi ke dalam repositori independen terfokus yang terkomposisi bersih.",
      "core_badge": "Monorepo Inti",
      "core_desc": "Paket Go modular (pkg/*), toolchain CLI (krew), runtime web WebAssembly, ORM, dan agen AI otonom.",
      "krew_badge": "AI Agent",
      "krew_desc": "Runtime agent AI otonom: embed in-process, CLI standalone, transport HTTP/SSE, dan integrasi MCP.",
      "cloud_badge": "Hybrid PaaS",
      "cloud_desc": "Engine PaaS mandiri, control plane cloud multi-tenant, hermetic builder, dan dynamic edge reverse proxy.",
      "auth_badge": "Auth Enterprise",
      "auth_desc": "Identitas multi-tenant, Single Sign-On (OIDC/SAML2), MFA (TOTP), reset password, dan hierarki RBAC.",
      "dash_badge": "Virtual Workspace",
      "dash_desc": "Virtual workspace bertenaga AI untuk integrasi, otomatisasi, runtime cloud ter-sandbox, dan rekayasa kolaboratif.",
      "internal_badge": "Pusat Dokumen",
      "internal_desc": "Pusat dokumentasi privat: catatan keputusan arsitektur (ADR), roadmap, panduan kontributor, dan riset.",
      "portal_badge": "Situs Portal",
      "portal_desc": "Situs produksi resmi dan portal dokumentasi yang dibangun dengan static site generation Krewire & DSL .kiw.",
      "community_badge": "Komunitas",
      "community_desc": "Portal komunitas untuk kontributor, rilis, panduan, dan sponsorship.",
      "ui_badge": "Pustaka UI",
      "ui_desc": "Pustaka komponen .kiw zero-dependency dan sistem styling (model shadcn untuk Go)."
    },
    "footer": {
      "products_title": "Produk",
      "workloads_title": "8 Workload",
      "docs_title": "Dokumentasi",
      "ecosystem_title": "Platform Ekosistem",
      "guides_title": "Arsitektur & Panduan",
      "tagline_html": "One Ecosystem. Every Workload.<br>Satu CLI <code class=\"code-inline\">krew</code>, konvensi zero-config.",
      "badge": "Go Terkompilasi · Bebas Kembung",
      "copyright_html": "© 2026 Krewire Team — Dibangun dengan Krewire & DSL .kiw.",
      "project_title": "Proyek",
      "about": "Tentang Krewire",
      "audiences": "Untuk Siapa",
      "openness": "Keterbukaan & Self-Hosting",
      "services": "Inti vs. Layanan Platform",
      "contribute": "Berkontribusi",
      "impact": "Laporan Dampak",
      "roadmap": "Kematangan & Roadmap",
      "security": "Laporkan Masalah Keamanan"
    },
    "hero": {
      "eyebrow": "GO-FIRST SOFTWARE ENGINEERING ECOSYSTEM · v0.2.3",
      "title_html": "Ekosistem Rekayasa Perangkat Lunak Berbasis Go. <br class=\"kui-hidden sm:kui-inline\"><span class=\"kui-text-primary\">One Ecosystem. Every Workload.</span>",
      "lead_html": "Krewire adalah <b class=\"text-fg dark:text-fg-dark\">platform SDLC digital terpadu dan ekosistem aplikasi</b> berbasis Go — mencakup seluruh siklus pengembangan software dari spesifikasi, agen AI otonom, identitas SSO &amp; RBAC, hybrid PaaS, workspace virtual, hingga manajemen server produksi. Krewire bukan sekadar pustaka Go modular, melainkan ekosistem terpadu yang digerakkan oleh satu CLI <code class=\"code-inline\">krew</code>. Dibangun kokoh di atas tiga pilar: <b class=\"text-fg dark:text-fg-dark\">secure</b>, <b class=\"text-fg dark:text-fg-dark\">sustainable</b>, dan <b class=\"text-fg dark:text-fg-dark\">scalable</b>.",
      "cta_start": "Mulai Sekarang — 5 Menit →",
      "cta_contribute": "Berkontribusi →",
      "meta": "Go 1.27.1+ · Dari Spek ke Produksi · Routing Berbasis Berkas · Scoped CSS · Progresif secara Bawaan"
    },
    "matrix": {
      "badge": "Perbandingan Stack",
      "title": "Mengapa Engineer Memilih Krewire",
      "lead": "Bandingkan kesederhanaan toolchain Go terpadu all-in-one dengan tumpukan multi-bahasa yang terfragmentasi.",
      "th_dimension": "Dimensi Arsitektur",
      "th_traditional": "Stack Tradisional Terfragmentasi",
      "th_krewire": "Krewire Go Terpadu",
      "row1_dim": "Toolchain & Runtime",
      "row1_trad": "2–3 Bahasa (Go + Node.js/TS + Python/HCL)",
      "row1_krewire": "100% Go Murni di semua workload",
      "row2_dim": "Manajemen Paket",
      "row2_trad": "go.mod + package.json + pohon npm/pnpm",
      "row2_krewire": "Satu go.mod (Nol npm / Nol JS)",
      "row3_dim": "CLI Pengembang",
      "row3_trad": "Banyak tool: Air + npm + Cobra + Terraform",
      "row3_krewire": "✓ Satu binary CLI: krew (kiw)",
      "row4_dim": "Konfigurasi",
      "row4_trad": "Tersebar (.air.toml, vite.config, tsconfig, Dockerfile)",
      "row4_krewire": "Konvensi zero-config + go.work",
      "row5_dim": "Styling Komponen",
      "row5_trad": "Pipeline bundler Tailwind CLI / PostCSS",
      "row5_krewire": "Komponen .kiw terisolasi native",
      "row6_dim": "Deployment Produksi",
      "row6_trad": "Container Docker bertingkat berat dengan layer Node",
      "row6_krewire": "Binary Go mandiri tunggal atau aset statis"
    },
    "mission": {
      "badge": "Misi Kami",
      "title": "Dampak Lebih Dulu. Berkelanjutan Sejak Desain.",
      "statement": "Misi Krewire adalah membuatnya mendekati gratis — baik dalam biaya finansial, beban operasional, maupun beban kognitif — bagi siapa pun untuk membangun, memiliki, dan mengoperasikan produk digital yang aman, berkelanjutan, dan berskala besar.",
      "who_title": "Untuk siapa",
      "who_desc": "Pengembang independen dan tim engineering kecil lebih dulu. Pelajar dan pendidik, maintainer open-source, serta organisasi mendapat manfaat dari fondasi terbuka yang sama.",
      "impact_title": "Dampak adalah ukurannya",
      "impact_desc": "Keberhasilan diukur dari dampak jangka panjang pada cara perangkat lunak dibangun, bukan pendapatan. Inti open-source tidak memerlukan akun, kunci lisensi, ataupun layanan yang di-host Krewire.",
      "sustain_title": "Keberlanjutan melayani misi",
      "sustain_desc": "Layanan platform opsional mungkin ditawarkan secara komersial di masa depan untuk mendanai pemeliharaan. Tidak semua layanan harus gratis — tetapi tooling inti tidak pernah berbayar. Saat ini belum ada harga yang dipublikasikan.",
      "vision": "Aspirasi jangka panjang: satu pembangun masih dapat membaca, menjalankan, dan membiayai apa yang ia bangun dengan Krewire sepuluh tahun dari sekarang.",
      "cta_about": "Tentang Krewire →"
    },
    "nav": {
      "products": "Produk",
      "get_started": "Mulai Cepat",
      "workloads": "8 Workload",
      "dsl": "DSL Komponen",
      "docs": "Dokumentasi",
      "ecosystem": "Ekosistem",
      "view_all_products": "Lihat semua Produk Utama →",
      "view_all_workloads": "Jelajahi seluruh 8 Workload →",
      "badge_ai": "AI",
      "badge_paas": "PaaS",
      "badge_id": "ID",
      "badge_host": "Host",
      "products_badge": "Platform Utama",
      "products_tagline": "Satu Ekosistem. Semua Workload.",
      "view_ecosystem_map": "Peta Arsitektur →",
      "workspace_desc": "Workspace virtual & agen otonom",
      "cloud_desc": "Control plane hybrid PaaS & tanpa downtime",
      "auth_desc": "SSO multi-tenant, MFA & identitas OIDC",
      "contribute": "Kontribusi"
    },
    "pillars": {
      "badge": "Tiga Pilar",
      "title": "Secure. Sustainable. Scalable.",
      "lead": "Krewire adalah ekosistem SDLC digital end-to-end — dari baris pertama spesifikasi hingga sistem produksi yang berjalan. Setiap kapabilitas wajib lolos ketiga pilar sebelum dirilis, dan setiap klaim terlacak ke spek, pengujian, atau gerbang kualitas.",
      "secure_title": "Secure",
      "secure_desc": "Keamanan adalah bawaan, bukan sekadar fitur. Graf dependensi berbasis stdlib, primitif HTTP aman secara bawaan, kontrol selaras OWASP/CWE, kredensial hanya direferensikan — tidak pernah disimpan — serta sandboxing WASM menjaga permukaan serangan tetap minim dan teruji.",
      "sustainable_title": "Sustainable",
      "sustainable_desc": "Perangkat lunak yang dapat dibaca, dijalankan, dan dijangkau oleh satu pengembang bahkan satu dekade mendatang. Binary statis tunggal dengan aset tersemat, baterai opsional tanpa beban saat tak digunakan, komponen teruji yang stabil, dan bebas biaya lisensi — selamanya.",
      "scalable_title": "Scalable",
      "scalable_desc": "Pertumbuhan bersifat aditif, bukan penulisan ulang. Pipeline progresif membawa produk dari situs statis ke monolit hingga worker, service, dan infra — setiap tahap adalah modul opsional dan terbalikkan, dari VPS $5 hingga hyperscale.",
      "pillar1_badge": "Pilar 01",
      "pillar2_badge": "Pilar 02",
      "pillar3_badge": "Pilar 03"
    },
    "pipeline": {
      "badge": "Pipeline Progresif",
      "title": "Pertumbuhan Aditif Tanpa Penulisan Ulang (P0 → P6)",
      "lead": "Perangkat lunak hanya membayar kompleksitas yang dibutuhkannya hari ini. Berkembang secara mulus melalui 7 tahapan progresif dalam satu repositori yang digerakkan oleh konfigurasi deklaratif.",
      "p0_stage": "P0",
      "p0_title": "Konten Statis",
      "p0_desc": "Situs pemasaran, landing page, dan buku teknis tanpa biaya runtime dan siap rilis ke edge.",
      "p1_stage": "P1",
      "p1_title": "Island Dinamis",
      "p1_desc": "Hidrasi widget UI interaktif menggunakan WebAssembly Go murni tanpa Node.js atau npm.",
      "p2_stage": "P2",
      "p2_title": "Monolit Fullstack",
      "p2_desc": "Binary Go mandiri tunggal menggabungkan routing HTTP, template tersemat, dan model database ringan.",
      "p3_stage": "P3",
      "p3_title": "Monolit Modular",
      "p3_desc": "Menjaga batas domain yang bersih melintasi Workspace ⊃ Module ⊃ Domain ⊃ Service ⊃ Unit.",
      "p4_stage": "P4",
      "p4_title": "Pemisahan Headless",
      "p4_desc": "Pisahkan presentasi dari API backend dengan kontrak skema bertipe dan routing gateway.",
      "p5_stage": "P5",
      "p5_title": "Layanan & Worker",
      "p5_desc": "Ekstrak antrean pekerjaan asinkron, penjadwalan berkala, dan kontainer layanan khusus.",
      "p6_stage": "P6",
      "p6_title": "Mesh Terdistribusi",
      "p6_desc": "Gateway edge multi-tenant, service discovery, circuit breaker tangguh, dan OpenTelemetry."
    },
    "playground": {
      "eyebrow": "KREWIRE UI · PRATINJAU LANGSUNG",
      "title": "Playground Komponen",
      "lead_html": "Setiap pratinjau di bawah adalah komponen <code class=\"code-inline\">.kiw</code> asli dari <code class=\"code-inline\">github.com/krewire/ui</code> yang di-render oleh <code class=\"code-inline\">krew build</code> untuk setiap varian dan ukuran. Ganti opsi, bandingkan tema terang dan gelap berdampingan, lalu salin kode sumber komponen atau contoh penggunaannya. Tidak ada yang diambil dari jaringan.",
      "docs_link": "Dokumentasi komponen →",
      "noscript_html": "Pratinjau langsung membutuhkan JavaScript. Anda tetap dapat membuka halaman pratinjau statis yang ditautkan dari dokumentasi komponen.",
      "button_desc": "Elemen interaktif utama. Varian menunjukkan maksud aksi; ukuran mengikuti skala sm / md / lg.",
      "badge_desc": "Label status atau kategori ringkas dalam tujuh warna semantik dan dua ukuran.",
      "input_desc": "Kolom teks berlabel dengan teks bantuan, galat validasi, dan status nonaktif.",
      "card_desc": "Wadah permukaan dengan blok judul dan slot isi, dalam empat varian penekanan.",
      "modal_desc": "Elemen dialog native. Tekan tombol di dalam pratinjau untuk membukanya; Esc atau tombol di dalamnya menutupnya.",
      "tabs_desc": "Daftar tab yang aksesibel. Klik tab di dalam pratinjau untuk memindahkan status aktif.",
      "alert_desc": "Banner umpan balik untuk pesan info, sukses, peringatan, dan galat."
    },
    "products": {
      "badge": "Ekosistem Krewire",
      "title": "Ekosistem Krewire",
      "lead": "Satu arsitektur terpadu dan ekosistem SDLC digital — dari ruang kerja AI otonom dan IAM enterprise hingga hybrid PaaS dan manajemen server.",
      "workspace_title": "Krewire Dash",
      "workspace_badge": "Bertenaga AI",
      "workspace_desc": "Virtual workspace & mesin integrasi otonom. Terminal web, runtime dalam sandbox, kolaborasi kode real-time, dan otomatisasi agen AI mendalam.",
      "workspace_feature1": "Terminal interaktif berbasis peramban & PTY",
      "workspace_feature2": "Ruang kerja sandbox & penjelajah berkas",
      "workspace_feature3": "Agen AI otonom Krew terintegrasi",
      "workspace_cta": "Pelajari Dash →",
      "cloud_title": "Krewire Cloud",
      "cloud_badge": "PaaS Hibrida",
      "cloud_desc": "Engine hybrid PaaS enterprise dan control plane multi-tenant. Build hermetik, deployment deklaratif, supervisi proses, dan gateway edge.",
      "cloud_feature1": "Manajemen kontainer & proses multi-tenant",
      "cloud_feature2": "Deployment blue-green tanpa downtime",
      "cloud_feature3": "Telemetri metrik, log & kesehatan real-time",
      "cloud_cta": "Pelajari Cloud →",
      "auth_title": "Krewire Auth",
      "auth_badge": "Identitas & SSO",
      "auth_desc": "Manajemen identitas dan akses terpusat multi-tenant. Single Sign-On (OIDC/SAML2), MFA (TOTP), federasi sesi, dan RBAC hierarkis.",
      "auth_feature1": "Single Sign-On di seluruh subdomain",
      "auth_feature2": "Autentikasi dua faktor TOTP & pemulihan",
      "auth_feature3": "Isolasi tenant & RBAC berbutir halus",
      "auth_cta": "Pelajari Auth →",
      "status_dash": "Workspace & Studio",
      "status_cloud": "PaaS Hibrida",
      "status_auth": "Identitas & SSO",
      "status_private": "Layanan Platform",
      "boundary_note": "Core open-source (krew CLI, pustaka domain, tui, dan ui) berlisensi 100% MIT dan berdiri sendiri secara mandiri. Dash, Cloud, dan Auth menyediakan kapabilitas platform untuk virtual workspace, hosting PaaS hibrida, dan IAM enterprise.",
      "boundary_cta": "Inti vs. layanan platform →"
    },
    "steps": {
      "badge": "Pengalaman Pengembang",
      "title": "Dari Nol ke Produksi dalam 4 Perintah",
      "lead": "Tanpa boilerplate rumit, tanpa pergulatan package manager, tanpa magis tersembunyi.",
      "s1_desc": "Pasang tool CLI krew mandiri lewat skrip satu baris atau go install.",
      "s2_desc": "Buat template proyek siap produksi untuk workload apa pun dalam waktu kurang dari satu detik.",
      "s3_desc": "Server pengembangan lokal hot-reload instan dengan perutean berbasis berkas dan pembaruan scoped CSS.",
      "s4_desc": "Kompilasi ke binary statis tunggal atau bundle aset statis dan rilis ke GitHub Pages atau Docker.",
      "s1_badge": "Instal",
      "s2_badge": "Scaffold",
      "s3_badge": "Kembangkan",
      "s4_badge": "Deploy"
    },
    "trust": {
      "label": "Toolchain Go Terpadu",
      "opensource": "Open Source · MIT · Dapat Di-host Sendiri",
      "workloads": "8 Workload Progresif"
    },
    "why": {
      "badge": "Arsitektur & Filosofi",
      "title": "Go-First. Progresif. Bebas Kembung.",
      "lead": "Dibangun untuk para engineer yang menghargai kecepatan kompilasi, deployment terprediksi, dan arsitektur kode yang terawat.",
      "w1_title": "Toolchain Go Murni",
      "w1_desc": "Tanpa Node.js, tanpa dependensi npm, dan tanpa konfigurasi bundler. Seluruh aplikasi Anda dikompilasi dengan toolchain Go standar menjadi biner mandiri yang bersih.",
      "w2_title": "Komponen .kiw yang Terisolasi",
      "w2_desc": "Menggabungkan frontmatter YAML, template HTML Go standar, dan blok <style> terisolasi. Kelas CSS tidak pernah bocor ke luar batas komponen.",
      "w3_title": "Skalabilitas Progresif",
      "w3_desc": "Mulai sebagai situs statis ringan, berkembang menjadi monolit web fullstack, lalu ekstrak worker antrean dan layanan mikro tanpa repot — semuanya dalam satu ekosistem.",
      "w4_title": "Ketahanan Skala Enterprise",
      "w4_desc": "Dirancang dengan standar siap produksi: structured JSON logging, distributed tracing, health check, circuit breaker, dan graceful shutdown langsung tersedia."
    },
    "workloads": {
      "badge": "Kapasitas Progresif",
      "title": "Satu Pipeline Progresif. Delapan Workload.",
      "lead": "Berhenti merakit berbagai perkakas terpisah untuk web, CLI, antrean latar belakang, dan infra. Krewire menghadirkan ergonomi terpadu, konfigurasi bersama, dan tanpa peralihan konteks.",
      "app_desc": "Monolit web fullstack — kompilasi antarmuka web, routing HTTP, dan handler API menjadi satu binary statis Go mandiri.",
      "cli_desc": "Tool command-line pengembang & antarmuka terminal interaktif didukung pustaka TUI ringan tanpa dependensi luar.",
      "site_desc": "Situs pemasaran statis berkinerja tinggi, landing page, dan blog yang dibangun dengan DSL .kiw dan scoped CSS.",
      "book_desc": "Dokumentasi teknis, pusat panduan, dan referensi API yang dikompilasi menggunakan engine pkg/book bawaan.",
      "worker_desc": "Antrean background asinkron, penjadwalan tugas berkala, dan worker tangguh dengan penghentian anggun (graceful shutdown).",
      "service_desc": "Microservice headless, REST API JSON, dan endpoint gRPC yang dirancang untuk konkurensi tinggi dan latensi rendah.",
      "infra_desc": "Penyediaan otomatis bare-metal & VPS, penerbitan sertifikat TLS, dan deployment blue-green tanpa downtime.",
      "gateway_desc": "Reverse proxy deklaratif yang membentengi layanan upstream dengan middleware per rute, rate limiting, timeout, dan penyeimbangan service discovery.",
      "app_badge": "Fullstack",
      "cli_badge": "Terminal",
      "site_badge": "SSG",
      "book_badge": "Publikasi",
      "worker_badge": "Asinkron",
      "service_badge": "Microservice",
      "infra_badge": "IaC Cloud",
      "gateway_badge": "Reverse Proxy",
      "docs_link": "Dokumentasi →"
    }
  }
};
function getNestedValue(obj, keyPath) {
if (!obj || !keyPath) return null;
var parts = keyPath.split('.');
var curr = obj;
for (var i = 0; i < parts.length; i++) {
if (curr && typeof curr === 'object' && parts[i] in curr) {
curr = curr[parts[i]];
} else {
return null;
}
}
return curr;
}
function isDocsRoute(pathname) {
var p = pathname || (typeof window !== 'undefined' && window.location ? window.location.pathname : '');
return p.indexOf('/docs') !== -1 || p.startsWith('/en/docs') || p.startsWith('/id/docs');
}
function initI18n() {
var path = window.location.pathname;
var inDocs = isDocsRoute(path) || !!document.querySelector('.docs-reader, .chapter, #sidebar-toc');
var currentLang = 'en';
try {
if (inDocs) {
if (path.startsWith('/id/') || path === '/id') {
currentLang = 'id';
} else {
currentLang = 'en';
}
} else {
var saved = localStorage.getItem('krewire-lang');
if (saved === 'id' || saved === 'en') {
currentLang = saved;
} else if (navigator.language && navigator.language.toLowerCase().startsWith('id')) {
currentLang = 'id';
}
}
} catch (e) {}
function applyLanguage(lang) {
currentLang = (lang === 'id') ? 'id' : 'en';
document.documentElement.lang = currentLang;
try {
localStorage.setItem('krewire-lang', currentLang);
} catch (e) {}
document.querySelectorAll('.lang-switch .lang-code, [data-lang-toggle] .lang-code').forEach(function (el) {
el.textContent = currentLang.toUpperCase();
});
document.querySelectorAll('[data-i18n]').forEach(function (el) {
var key = el.getAttribute('data-i18n');
var val = getNestedValue(translations[currentLang], key) || getNestedValue(translations.en, key);
if (val) {
if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
el.setAttribute('placeholder', val);
} else {
el.textContent = val;
}
}
});
document.querySelectorAll('[data-i18n-html]').forEach(function (el) {
var key = el.getAttribute('data-i18n-html');
var val = getNestedValue(translations[currentLang], key) || getNestedValue(translations.en, key);
if (val) {
el.innerHTML = val;
}
});
try {
window.dispatchEvent(new CustomEvent('krewire:langchange', { detail: { lang: currentLang } }));
} catch (e) {}
}
window.krewireI18n = {
getLocale: function () { return currentLang; },
setLocale: function (l) { applyLanguage(l); },
toggle: function () {
applyLanguage(currentLang === 'en' ? 'id' : 'en');
},
t: function (key) {
return getNestedValue(translations[currentLang], key) || getNestedValue(translations.en, key) || '';
}
};
applyLanguage(currentLang);
if (!window._krewireLangBound) {
window._krewireLangBound = true;
document.addEventListener('click', function (e) {
var btn = e.target && e.target.closest ? e.target.closest('[data-lang-toggle], .lang-switch') : null;
if (btn) {
e.preventDefault();
var p = window.location.pathname;
var isDocs = isDocsRoute(p) || !!document.querySelector('.docs-reader, .chapter, #sidebar-toc');

if (isDocs) {
// Mechanism 2: Docs URL Path-based routing for markdown content
var isIdDocs = p.startsWith('/id/') || p === '/id';
var nextLang = isIdDocs ? 'en' : 'id';
try {
localStorage.setItem('krewire-lang', nextLang);
} catch (_) {}

var target;
if (nextLang === 'id') {
var clean = p.replace(/^\/en(\/|$)/, '/');
target = '/id' + (clean.startsWith('/') ? clean : '/' + clean);
} else {
target = p.replace(/^\/id(\/|$)/, '/') || '/docs';
}
var searchAndHash = (window.location.search || '') + (window.location.hash || '');
window.location.href = target + searchAndHash;
return;
}

// Mechanism 1: Landing / Site shell in-place DOM translation (<locale>.json)
var next = currentLang === 'en' ? 'id' : 'en';
applyLanguage(next);
}
});
}
}
if (document.readyState === 'loading') {
document.addEventListener('DOMContentLoaded', initI18n);
} else {
initI18n();
}
})();
;
(function () {
'use strict';
function getCopyText() {
if (window.krewireI18n && window.krewireI18n.t) {
return window.krewireI18n.t('docs_reader.copy_button') || 'Copy';
}
return 'Copy';
}
function getCopiedText() {
if (window.krewireI18n && window.krewireI18n.t) {
return window.krewireI18n.t('docs_reader.copied_button') || '✓ Copied!';
}
return '✓ Copied!';
}
function initCodeBlocks() {
document.querySelectorAll('.chapter pre, article pre, .docs-main pre').forEach(function (pre) {
if (pre.closest('.terminal') || pre.closest('.code-window') || pre.closest('.code-block-wrapper')) return;
if (pre.querySelector('.code-copy-btn')) return;

var wrapper = document.createElement('div');
wrapper.className = 'code-block-wrapper';
pre.parentNode.insertBefore(wrapper, pre);
wrapper.appendChild(pre);

var btn = document.createElement('button');
btn.className = 'code-copy-btn';
btn.setAttribute('type', 'button');
btn.setAttribute('aria-label', 'Copy code to clipboard');
btn.innerHTML = '<span class="copy-txt">' + getCopyText() + '</span>';
btn.addEventListener('click', function () {
var code = pre.querySelector('code');
var text = (code ? code.innerText : pre.innerText).replace(/\n$/, '');
function markCopied() {
btn.innerHTML = '<span class="copy-txt copied">' + getCopiedText() + '</span>';
setTimeout(function () {
btn.innerHTML = '<span class="copy-txt">' + getCopyText() + '</span>';
}, 2000);
}
if (navigator.clipboard && navigator.clipboard.writeText) {
navigator.clipboard.writeText(text).then(markCopied);
} else {
try {
var ta = document.createElement('textarea');
ta.value = text;
ta.style.position = 'fixed';
ta.style.opacity = '0';
document.body.appendChild(ta);
ta.select();
document.execCommand('copy');
document.body.removeChild(ta);
markCopied();
} catch (e) {}
}
});
wrapper.appendChild(btn);
});
}
function initHeadingAnchors() {
document.querySelectorAll('.chapter h2, .chapter h3').forEach(function (h) {
if (!h.id || h.querySelector('.anchor-link')) return;
var a = document.createElement('a');
a.className = 'anchor-link';
a.href = '#' + h.id;
a.innerHTML = '#';
a.setAttribute('aria-label', 'Permalink to ' + h.innerText);
a.style.marginLeft = '0.4rem';
a.style.color = 'var(--primary)';
a.style.textDecoration = 'none';
a.style.opacity = '0.35';
a.style.fontSize = '0.85em';
a.style.transition = 'opacity 0.15s ease';
h.addEventListener('mouseenter', function () { a.style.opacity = '1'; });
h.addEventListener('mouseleave', function () { a.style.opacity = '0.35'; });
h.appendChild(a);
});
}
function initKeyboardNav() {
document.addEventListener('keydown', function (e) {
var tag = (e.target && e.target.tagName) || '';
if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target.isContentEditable) return;
if (e.key === 'ArrowLeft') {
var prev = document.querySelector('nav.pager a.prev');
if (prev && prev.href) window.location.href = prev.href;
} else if (e.key === 'ArrowRight') {
var next = document.querySelector('nav.pager a.next');
if (next && next.href) window.location.href = next.href;
}
});
}
function initDocsLangSwitch() {
var path = window.location.pathname;
var isDocs = (typeof isDocsRoute === 'function' ? isDocsRoute(path) : path.indexOf('/docs') !== -1) || !!document.querySelector('.docs-reader, .chapter, #sidebar-toc');
if (!isDocs) {
return;
}

var isIndonesian = path.startsWith('/id/') || path === '/id';
var curLang = isIndonesian ? 'id' : 'en';

document.querySelectorAll('.lang-switch .lang-code, [data-lang-toggle] .lang-code').forEach(function (el) {
el.textContent = curLang.toUpperCase();
});

if (isIndonesian) {
document.querySelectorAll('.topbar nav .nav-links a, .sidebar-mobile-nav a').forEach(function (a) {
var href = a.getAttribute('href');
if (href && href.startsWith('/docs') && !href.startsWith('/id/')) {
a.setAttribute('href', '/id' + href);
}
});
}

var nav = document.querySelector('.topbar nav');
if (!nav || nav.querySelector('[data-lang-toggle], .lang-switch')) return;

var btn = document.createElement('button');
btn.type = 'button';
btn.className = 'lang-switch';
btn.setAttribute('data-lang-toggle', '');
btn.setAttribute('aria-label', 'Toggle language');
btn.setAttribute('title', 'Switch language (EN/ID)');
btn.innerHTML = '<span class="lang-icon" aria-hidden="true">🌐</span><span class="lang-code">' + curLang.toUpperCase() + '</span>';

var themeToggle = nav.querySelector('[data-theme-toggle]');
if (themeToggle && themeToggle.parentNode) {
themeToggle.parentNode.insertBefore(btn, themeToggle);
} else {
var actions = nav.querySelector('.topbar-actions');
if (actions) {
actions.appendChild(btn);
} else {
nav.appendChild(btn);
}
}
}
function initDocsReaderI18n() {
var title = document.querySelector('.sidebar-title');
if (title && !title.getAttribute('data-i18n')) {
title.setAttribute('data-i18n', 'docs_reader.toc_title');
}
var searchInput = document.getElementById('toc-search');
if (searchInput && !searchInput.getAttribute('data-i18n')) {
searchInput.setAttribute('data-i18n', 'docs_reader.search_placeholder');
}
if (window.krewireI18n && window.krewireI18n.setLocale) {
window.krewireI18n.setLocale(window.krewireI18n.getLocale());
}
window.addEventListener('krewire:langchange', function () {
document.querySelectorAll('.code-copy-btn .copy-txt:not(.copied)').forEach(function (span) {
span.textContent = getCopyText();
});
});
}
function initDocsSidebarDrawer() {
var sidebar = document.getElementById('sidebar');
var toggle = document.getElementById('sidebar-toggle');
var close = document.getElementById('sidebar-close');
var overlay = document.getElementById('sidebar-overlay');
function setOpen(open) {
document.documentElement.classList.toggle('sidebar-open', open);
if (toggle) toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
if (sidebar) sidebar.setAttribute('aria-hidden', open ? 'false' : 'true');
}
if (toggle && !toggle._docsDrawerBound) {
toggle._docsDrawerBound = true;
toggle.addEventListener('click', function (e) {
e.preventDefault();
setOpen(!document.documentElement.classList.contains('sidebar-open'));
});
}
if (close && !close._docsDrawerBound) {
close._docsDrawerBound = true;
close.addEventListener('click', function (e) {
e.preventDefault();
setOpen(false);
});
}
if (overlay && !overlay._docsDrawerBound) {
overlay._docsDrawerBound = true;
overlay.addEventListener('click', function (e) {
e.preventDefault();
setOpen(false);
});
}
if (!window._docsEscBound) {
window._docsEscBound = true;
document.addEventListener('keydown', function (e) {
if (e.key === 'Escape') setOpen(false);
});
}
if (sidebar && !sidebar._docsLinksBound) {
sidebar._docsLinksBound = true;
sidebar.querySelectorAll('a.toc-link, a.toc-sub').forEach(function (link) {
link.addEventListener('click', function () {
if (window.innerWidth < 1024) {
setOpen(false);
}
});
});
}
document.querySelectorAll('[data-group] .toc-toggle, [data-subgroup] .toc-toggle').forEach(function (btn) {
if (btn._docsGroupBound) return;
btn._docsGroupBound = true;
btn.addEventListener('click', function (e) {
e.preventDefault();
e.stopPropagation();
// Bind to the nearest group: a subgroup toggle must never toggle its
// parent chapter. closest() walks up, so the subgroup wins when present.
var g = btn.closest('[data-subgroup], [data-group]');
if (!g) return;
var open = g.classList.toggle('open');
btn.setAttribute('aria-expanded', open ? 'true' : 'false');
var link = g.querySelector('.toc-link, .toc-sub');
if (link) {
try {
localStorage.setItem('krewire-toc-' + link.getAttribute('href'), open ? '1' : '0');
} catch (_) {}
}
});
});
// Restore saved state and always reveal the active branch.
try {
document.querySelectorAll('[data-group], [data-subgroup]').forEach(function (g) {
var toggle = g.querySelector('.toc-toggle');
if (g.querySelector('.active')) {
g.classList.add('open');
g.classList.add('has-active');
if (toggle) toggle.setAttribute('aria-expanded', 'true');
return;
}
var link = g.querySelector('.toc-link, .toc-sub');
if (!link) return;
var v = localStorage.getItem('krewire-toc-' + link.getAttribute('href'));
if (v === '0') {
g.classList.remove('open');
if (toggle) toggle.setAttribute('aria-expanded', 'false');
} else if (v === '1') {
g.classList.add('open');
if (toggle) toggle.setAttribute('aria-expanded', 'true');
}
});
} catch (_) {}
var toggleAll = document.getElementById('toc-toggle-all');
if (toggleAll && !toggleAll._docsGroupBound) {
toggleAll._docsGroupBound = true;
toggleAll.addEventListener('click', function (e) {
e.preventDefault();
var groups = document.querySelectorAll('[data-group], [data-subgroup]');
var anyClosed = Array.from(groups).some(function (g) { return !g.classList.contains('open'); });
groups.forEach(function (g) {
g.classList.toggle('open', anyClosed);
var b = g.querySelector('.toc-toggle');
if (b) b.setAttribute('aria-expanded', anyClosed ? 'true' : 'false');
var link = g.querySelector('.toc-link, .toc-sub');
if (link) {
try {
localStorage.setItem('krewire-toc-' + link.getAttribute('href'), anyClosed ? '1' : '0');
} catch (_) {}
}
});
});
}
var searchInput = document.getElementById('toc-search');
var searchClear = document.getElementById('toc-search-clear');
var searchKbd = document.getElementById('toc-search-kbd');
var noResults = document.getElementById('toc-no-results');
if (searchInput) {
searchInput.addEventListener('input', function () {
var q = searchInput.value.trim().toLowerCase();
if (searchClear) searchClear.style.display = q ? 'inline-flex' : 'none';
if (searchKbd) searchKbd.style.display = q ? 'none' : '';
var matchCount = 0;
document.querySelectorAll('#sidebar-toc > *').forEach(function (el) {
if (!q) {
el.style.display = '';
el.querySelectorAll('.toc-sub').forEach(function (s) { s.style.display = ''; });
// Restore each subgroup independently from the chapter.
el.querySelectorAll('[data-subgroup]').forEach(function (sub) {
sub.style.display = '';
var subLink = sub.querySelector('.toc-sub');
var subHref = subLink ? subLink.getAttribute('href') : '';
var subSaved = subHref ? localStorage.getItem('krewire-toc-' + subHref) : null;
var subOpen = !!sub.querySelector('.active') || subSaved === '1' || (subSaved !== '0' && sub.classList.contains('open'));
sub.classList.toggle('open', subOpen);
var subToggle = sub.querySelector('.toc-toggle');
if (subToggle) subToggle.setAttribute('aria-expanded', subOpen ? 'true' : 'false');
});
if (el.hasAttribute('data-group')) {
var l = el.querySelector('.toc-link');
var href = l ? l.getAttribute('href') : '';
var v = href ? localStorage.getItem('krewire-toc-' + href) : null;
var hasActive = el.querySelector('.active');
var open = hasActive || v === '1' || (v !== '0' && el.classList.contains('open'));
el.classList.toggle('open', !!open);
var b = el.querySelector('.toc-toggle');
if (b) b.setAttribute('aria-expanded', open ? 'true' : 'false');
}
return;
}
if (el.hasAttribute('data-group')) {
var parentMatch = (el.querySelector('.toc-link') ? el.querySelector('.toc-link').textContent || '' : '').toLowerCase().indexOf(q) !== -1;
var subMatches = 0;
el.querySelectorAll('.toc-sub').forEach(function (s) {
var m = (s.textContent || '').toLowerCase().indexOf(q) !== -1;
s.style.display = (m || parentMatch) ? '' : 'none';
if (m) subMatches++;
});
// A matched nested item must reveal its subgroup, not just the chapter.
el.querySelectorAll('[data-subgroup]').forEach(function (sub) {
var hasVisibleChild = Array.prototype.some.call(sub.querySelectorAll('.toc-sub'), function (s) {
return s.style.display !== 'none';
});
var show = parentMatch || hasVisibleChild;
sub.style.display = show ? '' : 'none';
sub.classList.toggle('open', show);
var subToggle = sub.querySelector('.toc-toggle');
if (subToggle) subToggle.setAttribute('aria-expanded', show ? 'true' : 'false');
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
if (noResults) {
noResults.style.display = (q && matchCount === 0) ? 'block' : 'none';
}
});
if (searchClear) {
searchClear.addEventListener('click', function () {
searchInput.value = '';
searchInput.dispatchEvent(new Event('input'));
searchInput.focus();
});
}
document.addEventListener('keydown', function (e) {
var tag = (e.target && e.target.tagName) || '';
if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable)) return;
if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
e.preventDefault();
searchInput.focus();
searchInput.select();
}
});
searchInput.addEventListener('keydown', function (e) {
if (e.key === 'Escape') {
if (searchInput.value) {
searchInput.value = '';
searchInput.dispatchEvent(new Event('input'));
} else {
searchInput.blur();
}
}
});
}
}

function initNavDropdowns() {
  document.addEventListener('click', function(e) {
    var isInsideDropdown = e.target.closest('.dropdown-container');
    var isDropdownLink = e.target.closest('.dropdown-menu a');
    document.querySelectorAll('details.dropdown-container[open]').forEach(function(detail) {
      if (!isInsideDropdown || isDropdownLink) {
        detail.removeAttribute('open');
      }
    });
  });

  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      document.querySelectorAll('details.dropdown-container[open]').forEach(function(detail) {
        detail.removeAttribute('open');
      });
    }
  });

  window.toggleNavDropdown = function(el) {
    var container = el.closest('.dropdown-container');
    if (!container) return;
    if (container.tagName.toLowerCase() === 'details') {
      container.open = !container.open;
    } else {
      container.classList.toggle('is-open');
    }
  };
}

function initAll() {
initCodeBlocks();
initHeadingAnchors();
initKeyboardNav();
initDocsLangSwitch();
initDocsReaderI18n();
initDocsSidebarDrawer();
initNavDropdowns();
}
if (document.readyState === 'loading') {
document.addEventListener('DOMContentLoaded', initAll);
} else {
initAll();
}
})();

;
/* assets/ui-playground.js */
/* Krewire UI live preview playground — zero dependencies, no network.
 *
 * Two roles, both inert unless their markup is present:
 *
 * 1. Frame: inside a preview page (pages/ui/preview/<slug>.kiw, layout
 *    Preview) it forces the theme requested by ?theme=light|dark without
 *    touching the visitor's stored preference, shows the variant named in the
 *    URL hash (#variant=primary&size=md), and makes kui Tabs clickable.
 *
 * 2. Host: every element with [data-component-preview] (rendered by
 *    components/ComponentPreview.kiw or written by hand in a docs page) gets a
 *    light and a dark iframe of the matching preview page, toggle groups built
 *    from the variants that page actually contains, and copy buttons for the
 *    component source (/ui/source/<Name>.kiw.txt) and the usage snippet.
 *
 * The preview pages are generated by scripts/gen-ui-previews.py; every
 * variant is a real kui component rendered by `krew build`.
 */
(function () {
  'use strict';

  var root = document.documentElement;

  // ---------------------------------------------------------------- frame --
  var forcedTheme = new URLSearchParams(window.location.search).get('theme');

  function applyForcedTheme() {
    if (forcedTheme !== 'light' && forcedTheme !== 'dark') return;
    if (!document.querySelector('.pv-main') && document.readyState !== 'loading') return;
    root.dataset.theme = forcedTheme;
    root.classList.toggle('dark', forcedTheme === 'dark');
    root.style.colorScheme = forcedTheme;
  }

  function selectFromHash() {
    var wanted = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    var blocks = Array.prototype.slice.call(document.querySelectorAll('[data-pv]'));
    var match = blocks.filter(function (el) {
      var ok = true;
      wanted.forEach(function (value, key) {
        if (el.getAttribute('data-' + key) !== value) ok = false;
      });
      return ok;
    })[0] || document.querySelector('[data-pv][data-default]') || blocks[0];
    blocks.forEach(function (el) { el.classList.toggle('is-active', el === match); });
  }

  function initFrame() {
    applyForcedTheme();
    selectFromHash();
    root.classList.add('pv-ready');
    window.addEventListener('load', applyForcedTheme);
    window.addEventListener('hashchange', selectFromHash);
    document.addEventListener('click', function (e) {
      var tab = e.target && e.target.closest ? e.target.closest('.kiw-tab') : null;
      var list = tab && tab.closest('.kiw-tabs-list');
      if (!list) return;
      list.querySelectorAll('.kiw-tab').forEach(function (t) {
        var on = t === tab;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
      });
    });
  }

  // ----------------------------------------------------------------- host --
  var STRINGS = {
    en: {
      light: 'Light', dark: 'Dark', copySource: 'Copy .kiw Component', copyUsage: 'Copy Usage Example',
      copied: 'Copied!', failed: 'Copy failed', usage: 'Usage', open: 'Open in playground',
      loading: 'Loading preview…'
    },
    id: {
      light: 'Terang', dark: 'Gelap', copySource: 'Salin Komponen .kiw', copyUsage: 'Salin Contoh Penggunaan',
      copied: 'Tersalin!', failed: 'Gagal menyalin', usage: 'Penggunaan', open: 'Buka di playground',
      loading: 'Memuat pratinjau…'
    }
  };

  function strings() {
    // Docs pages carry their locale in <html lang>; site pages switch
    // language client-side and remember it in localStorage.
    var lang = (root.getAttribute('lang') || 'en').slice(0, 2);
    if (!/^\/(id\/)?docs(\/|$)/.test(window.location.pathname)) {
      try {
        var stored = localStorage.getItem('krewire-lang');
        if (stored && STRINGS[stored]) lang = stored;
      } catch (e) {}
    }
    return STRINGS[lang] || STRINGS.en;
  }

  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (text != null) node.textContent = text;
    return node;
  }

  function copyText(text, done) {
    function fallback() {
      var ta = el('textarea', { readonly: '', style: 'position:fixed;top:-1000px;opacity:0' });
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      done(ok);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, fallback);
    } else {
      fallback();
    }
  }

  function flash(btn, label, ok, t) {
    btn.textContent = ok ? '✓ ' + t.copied : t.failed;
    btn.classList.toggle('is-copied', ok);
    setTimeout(function () { btn.textContent = label; btn.classList.remove('is-copied'); }, 1800);
  }

  function hydrate(host) {
    if (host.getAttribute('data-cpv-ready')) return;
    host.setAttribute('data-cpv-ready', '1');
    var t = strings();
    var name = host.getAttribute('data-component-preview');
    var slug = host.getAttribute('data-slug') || name.toLowerCase();
    var base = (host.getAttribute('data-base') || '/').replace(/\/?$/, '/');
    var state = {};
    var axes = [];
    var source = null;

    host.classList.add('cpv');
    host.textContent = '';

    var controls = el('div', { class: 'cpv-controls', 'aria-label': name + ' variants' });
    var stages = el('div', { class: 'cpv-stages' });
    var frames = ['light', 'dark'].map(function (theme) {
      var fig = el('figure', { class: 'cpv-stage cpv-stage-' + theme });
      fig.appendChild(el('figcaption', { class: 'cpv-stage-label' }, theme === 'light' ? t.light : t.dark));
      var frame = el('iframe', {
        class: 'cpv-frame',
        src: base + 'ui/preview/' + slug + '?theme=' + theme,
        title: name + ' — ' + (theme === 'light' ? t.light : t.dark),
        loading: 'lazy'
      });
      fig.appendChild(frame);
      stages.appendChild(fig);
      return frame;
    });

    var actions = el('div', { class: 'cpv-actions' });
    var copySrc = el('button', { type: 'button', class: 'cpv-btn' }, t.copySource);
    var copyUse = el('button', { type, class: 'cpv-btn cpv-btn-primary' }, t.copyUsage);
    actions.appendChild(copySrc);
    actions.appendChild(copyUse);
    if (!document.querySelector('.cpv-page')) {
      actions.appendChild(el('a', { class: 'cpv-link', href: base + 'ui/playground#' + slug }, t.open + ' →'));
    }

    var codeWrap = el('div', { class: 'cpv-code' });
    codeWrap.appendChild(el('span', { class: 'cpv-code-label' }, t.usage));
    var pre = el('pre');
    var code = el('code', {}, t.loading);
    pre.appendChild(code);
    codeWrap.appendChild(pre);

    host.appendChild(controls);
    host.appendChild(stages);
    host.appendChild(actions);
    host.appendChild(codeWrap);

    function docOf(frame) {
      try { return frame.contentDocument; } catch (e) { return null; }
    }

    function matches(block) {
      return axes.every(function (a) { return block.getAttribute('data-' + a) === state[a]; });
    }

    function render() {
      frames.forEach(function (frame) {
        var doc = docOf(frame);
        if (!doc) return;
        var active = null;
        doc.querySelectorAll('[data-pv]').forEach(function (b) {
          var on = matches(b);
          b.classList.toggle('is-active', on);
          if (on) active = b;
        });
        if (frame === frames[0] && active) {
          var usage = active.querySelector('.pv-usage');
          code.textContent = usage ? usage.textContent : '';
        }
        resize(frame);
      });
      controls.querySelectorAll('button[data-axis]').forEach(function (b) {
        var on = state[b.getAttribute('data-axis')] === b.getAttribute('data-value');
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }

    function resize(frame) {
      var doc = docOf(frame);
      if (!doc || !doc.body) return;
      var h = Math.max(doc.documentElement.scrollHeight, doc.body.scrollHeight);
      frame.style.height = Math.max(h, 120) + 'px';
    }

    function buildControls(doc) {
      var grid = doc.querySelector('[data-pv-axes]');
      axes = grid ? grid.getAttribute('data-pv-axes').split(',').filter(Boolean) : [];
      var def = doc.querySelector('[data-pv][data-default]') || doc.querySelector('[data-pv]');
      axes.forEach(function (axis) {
        var values = [];
        doc.querySelectorAll('[data-pv]').forEach(function (b) {
          var v = b.getAttribute('data-' + axis);
          if (v && values.indexOf(v) < 0) values.push(v);
        });
        state[axis] = def ? def.getAttribute('data-' + axis) : values[0];
        if (values.length < 2) return;
        var group = el('div', { class: 'cpv-group', role: 'group', 'aria-label': axis });
        group.appendChild(el('span', { class: 'cpv-group-label' }, axis));
        values.forEach(function (v) {
          var b = el('button', { type: 'button', class: 'cpv-toggle', 'data-axis': axis, 'data-value': v, 'aria-pressed': 'false' }, v);
          b.addEventListener('click', function () { state[axis] = v; render(); });
          group.appendChild(b);
        });
        controls.appendChild(group);
      });
    }

    var loaded = 0;
    frames.forEach(function (frame) {
      frame.addEventListener('load', function () {
        loaded += 1;
        var doc = docOf(frame);
        if (doc && !axes.length && !controls.childNodes.length) buildControls(doc);
        render();
        // Re-measure once web fonts and late layout settle.
        setTimeout(function () { resize(frame); }, 250);
        if (loaded === frames.length) host.classList.add('is-loaded');
      });
    });

    var srcURL = base + 'ui/source/' + name + '.kiw.txt';
    function loadSource() {
      if (source !== null) return Promise.resolve(source);
      return fetch(srcURL).then(function (r) {
        if (!r.ok) throw new Error(String(r.status));
        return r.text();
      }).then(function (text) { source = text; return text; });
    }
    if (window.fetch) loadSource().catch(function () {});

    copyUse.addEventListener('click', function () {
      copyText(code.textContent, function (ok) { flash(copyUse, t.copyUsage, ok, t); });
    });
    copySrc.addEventListener('click', function () {
      if (source !== null) {
        copyText(source, function (ok) { flash(copySrc, t.copySource, ok, t); });
        return;
      }
      loadSource().then(function (text) {
        copyText(text, function (ok) { flash(copySrc, t.copySource, ok, t); });
      }, function () { flash(copySrc, t.copySource, false, t); });
    });
  }

  function initHosts() {
    document.querySelectorAll('[data-component-preview]').forEach(hydrate);
  }

  // ----------------------------------------------------------------- boot --
  applyForcedTheme();
  function boot() {
    if (document.querySelector('.pv-main')) {
      initFrame();
    } else {
      initHosts();
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();