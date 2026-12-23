/* KrewireTS Scoped Reactive & FX Runtime (powered by @krewire/ui/runtime) */
(function (root) {
  'use strict';
  var P = "";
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
    if (obj.__krwProxy) return obj;
    var deps = new Map();
    var proxy = new Proxy(obj, {
      get: function (target, key, receiver) {
        if (key === '__krwProxy') return true;
        if (key === '__krwRaw') return target;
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
    if (el !== scope.__krwRoot && hasAttr(el, 'data')) return; // nested scope handled separately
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
    scope.__krwRoot = el;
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
    el.__krwScope = scope;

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

  /* --- directive: show --- */
  directives.push(function (el, scope) {
    var expr = getAttr(el, 'show');
    if (expr === null) return;
    var initial = el.style.display === 'none' ? '' : el.style.display;
    createEffect(function () {
      var val = Boolean(evalExpr(expr, scope, { $el: el }));
      el.style.display = val ? initial : 'none';
    });
  });

  /* --- directive: text --- */
  directives.push(function (el, scope) {
    var expr = getAttr(el, 'text');
    if (expr === null) return;
    createEffect(function () {
      var val = evalExpr(expr, scope, { $el: el });
      el.textContent = val == null ? '' : String(val);
    });
  });

  /* --- directive: html --- */
  directives.push(function (el, scope) {
    var expr = getAttr(el, 'html');
    if (expr === null) return;
    createEffect(function () {
      var val = evalExpr(expr, scope, { $el: el });
      el.innerHTML = val == null ? '' : String(val);
    });
  });

  /* --- directive: effect --- */
  directives.push(function (el, scope) {
    var expr = getAttr(el, 'effect');
    if (expr === null) return;
    createEffect(function () {
      evalExpr(expr, scope, { $el: el });
    });
  });

  /* --- directive: bind --- */
  directives.push(function (el, scope) {
    Array.prototype.slice.call(el.attributes).forEach(function (attr) {
      var name = attr.name;
      var targetAttr = null;
      if (name.indexOf(P + 'bind:') === 0) targetAttr = name.slice((P + 'bind:').length);
      else if (name.indexOf('data-' + P + 'bind:') === 0) targetAttr = name.slice(('data-' + P + 'bind:').length);
      else if (name.charAt(0) === ':' && name.length > 1) targetAttr = name.slice(1);
      if (!targetAttr) return;
      var expr = attr.value;
      var baseClasses = targetAttr === 'class' ? el.className : '';
      createEffect(function () {
        var val = evalExpr(expr, scope, { $el: el });
        if (targetAttr === 'class') {
          if (typeof val === 'string') {
            el.className = (baseClasses ? baseClasses + ' ' : '') + val;
          } else if (val && typeof val === 'object') {
            Object.keys(val).forEach(function (cls) {
              cls.split(/\s+/).filter(Boolean).forEach(function (c) { el.classList.toggle(c, Boolean(val[cls])); });
            });
          }
        } else if (targetAttr === 'style' && val && typeof val === 'object') {
          Object.keys(val).forEach(function (k) { el.style[k] = val[k]; });
        } else if (val === false || val === null || val === undefined) {
          el.removeAttribute(targetAttr);
        } else {
          el.setAttribute(targetAttr, val === true ? '' : String(val));
        }
      });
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

  /* --- directive: model --- */
  directives.push(function (el, scope) {
    Array.prototype.slice.call(el.attributes).forEach(function (attr) {
      var name = attr.name;
      var rest = null;
      if (name === P + 'model' || name.indexOf(P + 'model.') === 0) rest = name.slice((P + 'model').length);
      else if (name === 'data-' + P + 'model' || name.indexOf('data-' + P + 'model.') === 0) rest = name.slice(('data-' + P + 'model').length);
      if (rest === null) return;
      var mods = rest ? rest.slice(1).split('.') : [];
      var prop = attr.value.trim();
      var isCheckbox = el.type === 'checkbox';
      var isRadio = el.type === 'radio';
      createEffect(function () {
        var val = evalExpr(prop, scope);
        if (isCheckbox) el.checked = Boolean(val);
        else if (isRadio) el.checked = String(val) === el.value;
        else el.value = val == null ? '' : String(val);
      });
      var evtName = (el.tagName === 'SELECT' || isCheckbox || isRadio) ? 'change' : 'input';
      el.addEventListener(evtName, function () {
        var v = isCheckbox ? el.checked : el.value;
        if (mods.indexOf('trim') !== -1 && typeof v === 'string') v = v.trim();
        if (mods.indexOf('number') !== -1 && v !== '') v = Number(v);
        evalExpr(prop + ' = __krwV', scope, { __krwV: v });
      });
    });
  });

  /* --- directive: if --- */
  directives.push(function (el, scope) {
    var expr = getAttr(el, 'if');
    if (expr === null || el.tagName !== 'TEMPLATE') return;
    var mounted = null;
    var anchor = root.document.createComment('if');
    el.parentNode.insertBefore(anchor, el.nextSibling);
    createEffect(function () {
      var show = Boolean(evalExpr(expr, scope));
      if (show && !mounted) {
        var frag = el.content.cloneNode(true);
        mounted = Array.prototype.slice.call(frag.childNodes);
        anchor.parentNode.insertBefore(frag, anchor);
        mounted.forEach(function (n) { if (n.nodeType === 1) walkScope(n, scope); });
      } else if (!show && mounted) {
        mounted.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
        mounted = null;
      }
    });
  });

  /* --- directive: for --- */
  directives.push(function (el, scope) {
    var expr = getAttr(el, 'for');
    if (expr === null || el.tagName !== 'TEMPLATE') return;
    var m = expr.match(/^\s*(?:\(([^,]+),\s*([^)]+)\)|([a-zA-Z_$][\w$]*))\s+in\s+(.+)\s*$/);
    if (!m) return;
    var itemVar = (m[1] || m[3]).trim();
    var idxVar = m[2] ? m[2].trim() : '$index';
    var listExpr = m[4].trim();
    var anchor = root.document.createComment('for');
    el.parentNode.insertBefore(anchor, el.nextSibling);
    var nodes = [];
    createEffect(function () {
      nodes.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
      nodes = [];
      var items = evalExpr(listExpr, scope) || [];
      if (typeof items === 'number') {
        var arr = [];
        for (var n = 0; n < items; n++) arr.push(n + 1);
        items = arr;
      }
      Array.prototype.forEach.call(items, function (item, idx) {
        var childScope = Object.create(scope);
        childScope[itemVar] = item;
        childScope[idxVar] = idx;
        var frag = el.content.cloneNode(true);
        var children = Array.prototype.slice.call(frag.childNodes);
        anchor.parentNode.insertBefore(frag, anchor);
        children.forEach(function (ch) {
          nodes.push(ch);
          if (ch.nodeType === 1) walkScope(ch, childScope);
        });
      });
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
  function copyFallback(text, done) {
    try {
      var ta = root.document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      ta.style.opacity = '0';
      root.document.body.appendChild(ta);
      ta.focus();
      ta.select();
      if (root.document.execCommand('copy')) done();
      root.document.body.removeChild(ta);
    } catch (e) {}
  }
  function copyText(text, btn) {
    if (!text) return;
    var done = function () {
      if (!btn) return;
      var orig = btn.getAttribute('data-' + P + 'copy-label') || btn.textContent;
      btn.setAttribute('data-' + P + 'copy-label', orig);
      btn.setAttribute('data-copied', 'true');
      btn.classList.add('copied');
      btn.textContent = btn.getAttribute('data-' + P + 'copied-text') || 'Copied';
      root.setTimeout(function () {
        btn.removeAttribute('data-copied');
        btn.classList.remove('copied');
        btn.textContent = orig;
      }, 1800);
    };
    if (root.navigator && root.navigator.clipboard && root.navigator.clipboard.writeText && root.isSecureContext !== false) {
      root.navigator.clipboard.writeText(text).then(done).catch(function () {
        copyFallback(text, done);
      });
    } else {
      copyFallback(text, done);
    }
  }
  function resolveCopyValue(btn) {
    var scopedSel = btn.getAttribute('data-' + P + 'copy-target') || btn.getAttribute(P + 'copy-target');
    if (scopedSel) {
      var host = btn.closest('.code-window, .terminal, [data-' + P + 'component]') || btn.parentElement;
      var scopedEl = host ? host.querySelector(scopedSel) : null;
      if (scopedEl) {
        return (scopedEl.innerText || scopedEl.textContent || '').replace(/\n$/, '').trim();
      }
    }
    var val = btn.getAttribute('data-' + P + 'copy') || btn.getAttribute(P + 'copy');
    if (!val) return '';
    if (val.charAt(0) === '#' || val.charAt(0) === '.') {
      var target = root.document.querySelector(val);
      return target ? (target.innerText || target.textContent || '').replace(/\n$/, '').trim() : '';
    }
    return val;
  }
  behaviors.copy = function (scope) {
    qsa(scope, '[data-' + P + 'copy], [' + P + 'copy], [data-' + P + 'copy-target], [' + P + 'copy-target]').forEach(function (btn) {
      if (bound(btn, 'copy')) return;
      btn.addEventListener('click', function () {
        copyText(resolveCopyValue(btn), btn);
      });
    });
  };
  api.copy = function (text) { copyText(text, null); };


  /* --- behavior: tabs --- */
  behaviors.tabs = function (scope) {
    qsa(scope, '[data-' + P + 'tabs], [' + P + 'tabs]').forEach(function (group) {
      if (bound(group, 'tabs')) return;
      var tabs = qsa(group, '[data-' + P + 'tab], [' + P + 'tab]');
      function activate(tab) {
        var targetId = tab.getAttribute('data-' + P + 'tab') || tab.getAttribute(P + 'tab');
        tabs.forEach(function (t) {
          var active = t === tab;
          t.setAttribute('aria-selected', active ? 'true' : 'false');
          t.setAttribute('data-state', active ? 'active' : 'inactive');
          var pid = t.getAttribute('data-' + P + 'tab') || t.getAttribute(P + 'tab');
          var panel = pid ? root.document.getElementById(pid) : null;
          if (panel) {
            panel.hidden = !active;
            panel.setAttribute('data-state', active ? 'open' : 'closed');
          }
        });
        if (targetId) {
          var el = root.document.getElementById(targetId);
          if (el) el.hidden = false;
        }
      }
      tabs.forEach(function (t, idx) {
        t.addEventListener('click', function () { activate(t); });
        t.addEventListener('keydown', function (e) {
          if (e.key === 'ArrowRight') { e.preventDefault(); var n = tabs[(idx + 1) % tabs.length]; n.focus(); activate(n); }
          if (e.key === 'ArrowLeft') { e.preventDefault(); var p = tabs[(idx - 1 + tabs.length) % tabs.length]; p.focus(); activate(p); }
        });
      });
    });
  };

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
    if (!root.__krwEscModal) {
      root.__krwEscModal = true;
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
    if (!root.__krwEscDrawer) {
      root.__krwEscDrawer = true;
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
    if (!root.__krwDropdownDoc) {
      root.__krwDropdownDoc = true;
      root.document.addEventListener('click', function (e) {
        qsa(root.document, '[data-' + P + 'dropdown-menu][data-state="open"], [' + P + 'dropdown-menu][data-state="open"]').forEach(function (m) {
          m.setAttribute('data-state', 'closed');
          m.classList.add(P + 'hidden');
        });
        qsa(root.document, 'details.dropdown[open], details[data-' + P + 'component="Dropdown"][open]').forEach(function (d) {
          if (!e || !e.target || !d.contains(e.target)) {
            d.removeAttribute('open');
          }
        });
      });
      root.document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          qsa(root.document, '[data-' + P + 'dropdown-menu][data-state="open"], [' + P + 'dropdown-menu][data-state="open"]').forEach(function (m) {
            m.setAttribute('data-state', 'closed');
            m.classList.add(P + 'hidden');
          });
          qsa(root.document, 'details.dropdown[open], details[data-' + P + 'component="Dropdown"][open]').forEach(function (d) {
            d.removeAttribute('open');
          });
        }
      });
    }
  };

  /* --- behavior: toast --- */
  function ensureToaster() {
    var box = root.document.querySelector('[data-' + P + 'toaster], .' + P + 'toaster');
    if (!box) {
      box = root.document.createElement('div');
      box.className = P + 'toaster';
      box.setAttribute('role', 'status');
      box.setAttribute('aria-live', 'polite');
      root.document.body.appendChild(box);
    }
    return box;
  }
  api.toast = function (message, opts) {
    opts = opts || {};
    var variant = opts.variant || 'info';
    var duration = typeof opts.duration === 'number' ? opts.duration : 3600;
    var box = ensureToaster();
    var item = root.document.createElement('div');
    item.className = P + 'toast-item ' + P + 'toast-item-' + variant;
    var text = root.document.createElement('span');
    text.textContent = String(message);
    item.appendChild(text);
    var closeBtn = root.document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Dismiss notification');
    closeBtn.className = P + 'copy-btn';
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', function () { item.remove(); });
    item.appendChild(closeBtn);
    box.appendChild(item);
    if (duration > 0) {
      root.setTimeout(function () { if (item.parentNode) item.remove(); }, duration);
    }
    return item;
  };
  behaviors.toast = function (scope) {
    qsa(scope, '[data-' + P + 'toast-trigger]').forEach(function (btn) {
      if (bound(btn, 'toast-trigger')) return;
      btn.addEventListener('click', function () {
        var msg = btn.getAttribute('data-' + P + 'toast-trigger') || 'Done';
        var variant = btn.getAttribute('data-' + P + 'toast-variant') || 'info';
        api.toast(msg, { variant: variant });
      });
    });
  };

  /* --- behavior: command-palette --- */
  behaviors['command-palette'] = function (scope) {
    var doc = root.document;
    var palette = doc.querySelector('[data-' + P + 'command-palette], .' + P + 'command-backdrop');
    if (!palette) return;
    function setPalette(open) {
      palette.hidden = !open;
      palette.classList.toggle(P + 'hidden', !open);
      palette.setAttribute('data-state', open ? 'open' : 'closed');
      if (open) {
        var inp = palette.querySelector('input');
        if (inp) root.setTimeout(function () { inp.focus(); inp.select(); }, 20);
      }
    }
    qsa(scope, '[data-' + P + 'command-open], [data-' + P + 'search-trigger]').forEach(function (btn) {
      if (bound(btn, 'command-open')) return;
      btn.addEventListener('click', function (e) { e.preventDefault(); setPalette(true); });
    });
    if (!bound(palette, 'command-palette')) {
      palette.addEventListener('click', function (e) {
        if (e.target === palette) setPalette(false);
      });
      var inp = palette.querySelector('input');
      if (inp) {
        inp.addEventListener('input', function () {
          var q = inp.value.trim().toLowerCase();
          qsa(palette, '.' + P + 'command-item').forEach(function (item) {
            var match = !q || (item.textContent || '').toLowerCase().indexOf(q) !== -1;
            item.style.display = match ? '' : 'none';
          });
        });
      }
    }
    if (!doc.__krwCmdKBound) {
      doc.__krwCmdKBound = true;
      doc.addEventListener('keydown', function (e) {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
          e.preventDefault();
          setPalette(palette.hidden || palette.classList.contains(P + 'hidden'));
        } else if (e.key === 'Escape' && !palette.hidden) {
          setPalette(false);
        }
      });
    }
  };

  /* --- behavior: collapse --- */
  behaviors.collapse = function (scope) {
    qsa(scope, '[data-' + P + 'collapse], [' + P + 'collapse]').forEach(function (btn) {
      if (bound(btn, 'collapse')) return;
      btn.addEventListener('click', function () {
        var target = root.document.querySelector(btn.getAttribute('data-' + P + 'collapse') || btn.getAttribute(P + 'collapse'));
        if (!target) return;
        var open = target.getAttribute('data-state') !== 'open';
        target.setAttribute('data-state', open ? 'open' : 'closed');
        target.classList.toggle(P + 'hidden', !open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });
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

  /* --- behavior: transition --- */
  function splitClasses(s) {
    return (s || '').trim().split(/\s+/).filter(Boolean);
  }
  function runTransition(el, phase, opts) {
    if (!el) return Promise.resolve();
    opts = opts || {};
    var duration = Number(opts.duration || el.getAttribute('data-' + P + 'duration') || 260);
    var baseCls = splitClasses(opts.base || el.getAttribute('data-' + P + phase) || (P + phase));
    var fromCls = splitClasses(opts.from || el.getAttribute('data-' + P + phase + '-from') || (P + phase + '-from'));
    var toCls = splitClasses(opts.to || el.getAttribute('data-' + P + phase + '-to') || (P + phase + '-to'));
    if (phase === 'enter') {
      el.classList.remove(P + 'hidden', 'hidden');
      if (el.style.display === 'none') el.style.display = '';
    }
    baseCls.concat(fromCls).forEach(function (c) { el.classList.add(c); });
    void el.offsetWidth;
    return new Promise(function (resolve) {
      root.requestAnimationFrame(function () {
        fromCls.forEach(function (c) { el.classList.remove(c); });
        toCls.forEach(function (c) { el.classList.add(c); });
        var done = false;
        function finish() {
          if (done) return;
          done = true;
          baseCls.concat(toCls).forEach(function (c) { el.classList.remove(c); });
          if (phase === 'leave') el.classList.add(P + 'hidden');
          if (opts.onDone) opts.onDone(el);
          resolve(el);
        }
        el.addEventListener('transitionend', finish, { once: true });
        root.setTimeout(finish, duration + 40);
      });
    });
  }
  behaviors.transition = function () {};
  api.enter = function (el, opts) {
    var node = typeof el === 'string' ? root.document.querySelector(el) : el;
    return runTransition(node, 'enter', opts);
  };
  api.leave = function (el, opts) {
    var node = typeof el === 'string' ? root.document.querySelector(el) : el;
    return runTransition(node, 'leave', opts);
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
    if (!root.__krwRevealObs) {
      root.__krwRevealObs = new root.IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          var el = entry.target;
          var once = (el.getAttribute('data-' + P + 'once') || el.getAttribute(P + 'once') || 'true') !== 'false';
          if (entry.isIntersecting) {
            showEl(el);
            if (once) root.__krwRevealObs.unobserve(el);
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
        if (!once) root.__krwRevealObs.observe(el);
      } else {
        root.__krwRevealObs.observe(el);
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
    if (sectionLinks.length > 0 && !doc._krwSectionsBound) {
      doc._krwSectionsBound = true;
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

  /* --- behavior: password-toggle --- */
  behaviors['password-toggle'] = function (scope) {
    qsa(scope, '[data-' + P + 'toggle-password]').forEach(function (btn) {
      if (bound(btn, 'password-toggle')) return;
      btn.addEventListener('click', function () {
        var wrap = btn.closest('.' + P + 'password-wrap');
        var inp = wrap ? wrap.querySelector('input') : null;
        if (!inp) return;
        var show = inp.type === 'password';
        inp.type = show ? 'text' : 'password';
        btn.setAttribute('aria-pressed', show ? 'true' : 'false');
      });
    });
  };

  /* --- behavior: fx --- */
  behaviors.fx = function (scope) {
    var doc = root.document;
    if (!doc || root.__krwFxBound) return;
    root.__krwFxBound = true;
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
    if (!doc._krwReaderEscBound) {
      doc._krwReaderEscBound = true;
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

    (function () {
      var saved = null;
      try { saved = root.localStorage.getItem('krewire-theme'); } catch (_) {}
      if (saved === 'dark' || saved === 'light') {
        doc.documentElement.setAttribute('data-theme', saved);
        doc.documentElement.classList.toggle('dark', saved === 'dark');
        doc.documentElement.style.colorScheme = saved;
      }
    })();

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
        doc.documentElement.classList.toggle('dark', next === 'dark');
        doc.documentElement.style.colorScheme = next;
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

    if (!doc._krwTocRestored) {
      doc._krwTocRestored = true;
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
      if (!doc._krwSearchHotkeyBound) {
        doc._krwSearchHotkeyBound = true;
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

  /* --- visual effects (@krewire/ui/runtime) --- */
/**
 * Computes pointer spotlight coordinates and subtle 3D tilt angles
 * relative to a card bounding rect.
 */
function computeCardPointerMetrics(
  clientX,
  clientY,
  rect,
  maxTiltDeg = 2.5,
) {
  const width = rect.width || 1;
  const height = rect.height || 1;
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  const nx = (x / width) * 2 - 1;
  const ny = (y / height) * 2 - 1;
  const rx = Math.max(-maxTiltDeg, Math.min(maxTiltDeg, -ny * maxTiltDeg));
  const ry = Math.max(-maxTiltDeg, Math.min(maxTiltDeg, nx * maxTiltDeg));
  return {
    x: Math.round(x * 10) / 10 || 0,
    y: Math.round(y * 10) / 10 || 0,
    rx: Math.round(rx * 100) / 100 || 0,
    ry: Math.round(ry * 100) / 100 || 0,
  };
}

/** Smooth cubic ease-out for telemetry counters. */
function easeOutCubic(progress) {
  const t = Math.max(0, Math.min(1, progress));
  return 1 - Math.pow(1 - t, 3);
}
/**
 * Initializes card spotlight/3D tilt tracking, magnetic button hover,
 * and button press pulse feedback.
 */
function initPointerEffects(
  doc,
  opts,
) {
  const { prefix, maxTilt, reduced } = opts;
  const win = doc.defaultView ?? globalThis;

  const cardSelector = `.${prefix}card, .${prefix}metric-card, .${prefix}stat, .${prefix}stat-card, .${prefix}chapter-card, .${prefix}learning-guide, .${prefix}glow-card, [data-${prefix}fx="spotlight"]`;
  const magneticSelector = `.${prefix}btn-primary, .${prefix}btn-secondary, .${prefix}btn-sso, .${prefix}btn-cyber, [data-${prefix}fx="magnetic"]`;

  let rafId = 0;
  let lastCard = null;

  const onPointerMove = (e) => {
    const target = e.target ;
    if (!target || typeof target.closest !== "function") return;

    const card = target.closest(cardSelector) ;
    if (card) {
      if (lastCard && lastCard !== card) {
        lastCard.style.removeProperty("--rx");
        lastCard.style.removeProperty("--ry");
      }
      lastCard = card;
      if (rafId) win.cancelAnimationFrame?.(rafId);
      const cx = e.clientX;
      const cy = e.clientY;
      const apply = () => {
        const metrics = computeCardPointerMetrics(
          cx,
          cy,
          card.getBoundingClientRect(),
          reduced ? 0 : maxTilt,
        );
        card.style.setProperty("--mx", `${metrics.x}px`);
        card.style.setProperty("--my", `${metrics.y}px`);
        if (!reduced) {
          card.style.setProperty("--rx", `${metrics.rx}deg`);
          card.style.setProperty("--ry", `${metrics.ry}deg`);
        }
      };
      if (typeof win.requestAnimationFrame === "function") {
        rafId = win.requestAnimationFrame(apply);
      } else {
        apply();
      }
    } else if (lastCard) {
      lastCard.style.removeProperty("--rx");
      lastCard.style.removeProperty("--ry");
      lastCard = null;
    }

    const mag = target.closest(magneticSelector) ;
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
    const target = e.target ;
    if (!target || typeof target.closest !== "function") return;
    const card = target.closest(cardSelector) ;
    if (card && !card.contains(e.relatedTarget )) {
      card.style.removeProperty("--rx");
      card.style.removeProperty("--ry");
    }
    const mag = target.closest(magneticSelector) ;
    if (mag && !mag.contains(e.relatedTarget )) {
      mag.style.removeProperty("--mag-x");
      mag.style.removeProperty("--mag-y");
    }
  };

  const onPointerDown = (e) => {
    if (reduced) return;
    const target = e.target ;
    if (!target || typeof target.closest !== "function") return;
    const btn = target.closest(`.${prefix}btn, .${prefix}btn-cyber`) ;
    if (!btn) return;
    btn.setAttribute(`data-${prefix}pulse`, "1");
    win.setTimeout?.(() => btn.removeAttribute(`data-${prefix}pulse`), 320);
  };

  doc.addEventListener("pointermove", onPointerMove, { passive: true });
  doc.addEventListener("pointerout", onPointerOut, { passive: true });
  doc.addEventListener("pointerdown", onPointerDown, { passive: true });

  return () => {
    if (rafId) win.cancelAnimationFrame?.(rafId);
    doc.removeEventListener("pointermove", onPointerMove);
    doc.removeEventListener("pointerout", onPointerOut);
    doc.removeEventListener("pointerdown", onPointerDown);
  };
}
/**
 * Tracks scroll offset to toggle [data-<prefix>scrolled="true"] on headers.
 */
function initNavbarScroll(
  doc,
  opts,
) {
  const { prefix } = opts;
  const win = doc.defaultView ?? globalThis;

  const onScroll = () => {
    const scrolled = (win.scrollY ?? doc.documentElement?.scrollTop ?? 0) > 12;
    doc.querySelectorAll(`header.${prefix}navbar, header.${prefix}topbar, header.${prefix}top-bar, header.navbar, header.top-bar`).forEach((el) => {
      if (scrolled) {
        el.setAttribute(`data-${prefix}scrolled`, "true");
      } else {
        el.removeAttribute(`data-${prefix}scrolled`);
      }
    });
  };

  win.addEventListener?.("scroll", onScroll, { passive: true });
  onScroll();

  return () => {
    win.removeEventListener?.("scroll", onScroll);
  };
}
/**
 * Animates numeric counters matching [data-<prefix>count] when scrolled into view.
 */
function initTelemetryCounters(
  doc,
  opts,
) {
  const { prefix, reduced } = opts;
  const win = doc.defaultView ?? globalThis;

  if (reduced || typeof win.IntersectionObserver !== "function") {
    return () => {};
  }

  const counters = doc.querySelectorAll(`[data-${prefix}count]`);
  if (counters.length === 0) {
    return () => {};
  }

  const obs = new win.IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target ;
      const targetVal = Number(el.getAttribute(`data-${prefix}count`) || 0);
      if (!Number.isFinite(targetVal) || targetVal <= 0) return;
      obs.unobserve(el);
      const suffix = el.getAttribute(`data-${prefix}count-suffix`) || "";
      const start = win.performance?.now?.() ?? Date.now();
      const duration = 680;
      const step = (now) => {
        const elapsed = (now || Date.now()) - start;
        const eased = easeOutCubic(elapsed / duration);
        el.textContent = `${Math.round(targetVal * eased)}${suffix}`;
        if (elapsed < duration) win.requestAnimationFrame?.(step);
      };
      win.requestAnimationFrame?.(step);
    });
  }, { threshold: 0.2 });

  counters.forEach((c) => obs.observe(c));

  return () => {
    obs.disconnect();
  };
}
/**
 * Initializes futuristic HUD preloaders matching [data-<prefix>preloader],
 * [data-preloader], .<prefix>preloader, or .preloader.
 */
function initPreloader(
  doc = globalThis.document,
  opts = {},
) {
  if (!doc || typeof doc.querySelector !== "function") {
    return () => {};
  }

  const prefix = opts.prefix ?? "";
  const win = doc.defaultView ?? globalThis;
  const reduced =
    opts.reduced ??
    (typeof win?.matchMedia === "function" &&
      win.matchMedia("(prefers-reduced-motion: reduce)").matches);

  const el = doc.querySelector(
    `[data-${prefix}preloader], [data-preloader], .${prefix}preloader, .preloader`,
  ) ;
  if (!el) return () => {};

  const onceMode =
    el.getAttribute(`data-${prefix}preloader-once`) ??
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
        return () => {};
      }
      win.sessionStorage?.setItem(storageKey, "1");
    } catch {
      // Ignore storage access errors in private contexts.
    }
  }

  const fillEl = el.querySelector(
    `.${prefix}preloader-bar-fill, .preloader-bar-fill`,
  ) ;
  const pctEl = el.querySelector(
    `[data-${prefix}preloader-pct], [data-preloader-pct], .${prefix}preloader-pct, .preloader-pct`,
  ) ;
  const statusEl = el.querySelector(
    `[data-${prefix}preloader-status], [data-preloader-status], .${prefix}preloader-status, .preloader-status`,
  ) ;

  const delayAttr = Number(
    el.getAttribute(`data-${prefix}preloader-delay`) ??
      el.getAttribute("data-preloader-delay") ??
      opts.delayMs ??
      250,
  );
  const delayMs = Number.isFinite(delayAttr) && delayAttr >= 0 ? delayAttr : 250;
  const minMsAttr = Number(
    el.getAttribute(`data-${prefix}preloader-min-ms`) ??
      el.getAttribute("data-preloader-min-ms") ??
      0,
  );
  const timeoutAttr = Number(
    el.getAttribute(`data-${prefix}preloader-timeout`) ??
      el.getAttribute("data-preloader-timeout") ??
      3500,
  );
  const minMs = reduced ? 0 : Number.isFinite(minMsAttr) && minMsAttr >= 0 ? minMsAttr : 0;
  const maxWait = Number.isFinite(timeoutAttr) && timeoutAttr > 0 ? timeoutAttr : 3500;
  const startedAt = Date.now();

  let pct = 18;
  let shown = false;
  let finished = false;
  let tick;
  let timers = [];

  if (doc.readyState === "complete") {
    hideNow();
    return () => {};
  }

  const render = (nextPct, label) => {
    pct = Math.max(0, Math.min(100, Math.round(nextPct)));
    fillEl?.style?.setProperty("--preloader-progress", `${pct}%`);
    if (pctEl) pctEl.textContent = `${pct}%`;
    if (statusEl && label) statusEl.textContent = label;
  };

  const reveal = () => {
    if (finished || shown) return;
    shown = true;
    el.classList.remove("is-hidden");
    el.setAttribute("aria-hidden", "false");
    render(18, statusEl?.textContent || "INITIALIZING");
    tick = win.setInterval?.(() => {
      if (finished) return;
      if (pct < 84) {
        const next = pct + Math.max(2, (88 - pct) * 0.18);
        render(next, next >= 55 ? "SYNCING MODULES" : "INITIALIZING");
      }
    }, 110);
  };

  if (delayMs > 0) {
    hideNow();
    const showTimer = win.setTimeout?.(reveal, delayMs);
    if (typeof showTimer === "number") timers.push(showTimer);
  } else {
    reveal();
  }

  const dismiss = () => {
    if (finished) return;
    finished = true;
    if (tick !== undefined) win.clearInterval?.(tick);
    if (!shown) {
      hideNow();
      return;
    }
    render(100, "SYSTEM READY");
    el.classList.add("is-leaving");
    const exitDelay = reduced ? 60 : 380;
    const hideTimer = win.setTimeout?.(() => {
      hideNow();
    }, exitDelay);
    if (typeof hideTimer === "number") timers.push(hideTimer);
  };

  const scheduleDismiss = () => {
    if (finished) return;
    const elapsed = Date.now() - startedAt;
    const wait = Math.max(0, minMs - elapsed);
    if (wait === 0) {
      dismiss();
      return;
    }
    const t = win.setTimeout?.(dismiss, wait);
    if (typeof t === "number") timers.push(t);
  };

  const failsafe = win.setTimeout?.(dismiss, maxWait);
  if (typeof failsafe === "number") timers.push(failsafe);

  const onLoad = () => scheduleDismiss();
  if (doc.readyState === "complete") {
    scheduleDismiss();
  } else {
    win.addEventListener?.("load", onLoad, { once: true });
  }

  return () => {
    finished = true;
    if (tick !== undefined) win.clearInterval?.(tick);
    timers.forEach((t) => win.clearTimeout?.(t));
    timers = [];
    win.removeEventListener?.("load", onLoad);
  };
}
/**
 * Initializes futuristic Krewire UI interactive visual effects:
 * - Cursor spotlight & 3D tilt on cards
 * - Magnetic pull & glow tracking on primary/secondary buttons
 * - Button press pulse feedback
 * - Navbar scroll state ([data-<prefix>scrolled="true"])
 * - Telemetry counter animation for [data-<prefix>count]
 * - Futuristic HUD preloader ([data-<prefix>preloader] / .preloader)
 */
function initVisualEffects(
  doc = globalThis.document,
  opts = {},
) {
  if (!doc || typeof doc.addEventListener !== "function") {
    return () => {};
  }

  const prefix = opts.prefix ?? "";
  const maxTilt = opts.maxTiltDeg ?? 2.5;
  const respectReduced = opts.respectReducedMotion !== false;
  const win = doc.defaultView ?? globalThis;
  const reduced =
    respectReduced &&
    typeof win?.matchMedia === "function" &&
    win.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const disposePointer = initPointerEffects(doc, { prefix, maxTilt, reduced });
  const disposeNavbar = initNavbarScroll(doc, { prefix });
  const disposeCounters = initTelemetryCounters(doc, { prefix, reduced });
  const disposePreloader = initPreloader(doc, { prefix, reduced });

  return () => {
    disposePreloader();
    disposeCounters();
    disposeNavbar();
    disposePointer();
  };
}

  api.init = function (scope) {
    var target = scope || root.document;
    qsa(target, '[' + P + 'data], [data-' + P + 'data]').forEach(initReactiveScope);
    if (behaviors["collapse"]) behaviors["collapse"](target);
    if (behaviors["command-palette"]) behaviors["command-palette"](target);
    if (behaviors["copy"]) behaviors["copy"](target);
    if (behaviors["dismiss"]) behaviors["dismiss"](target);
    if (behaviors["drawer"]) behaviors["drawer"](target);
    if (behaviors["dropdown"]) behaviors["dropdown"](target);
    if (behaviors["fx"]) behaviors["fx"](target);
    if (behaviors["lang"]) behaviors["lang"](target);
    if (behaviors["learning-progress"]) behaviors["learning-progress"](target);
    if (behaviors["modal"]) behaviors["modal"](target);
    if (behaviors["password-toggle"]) behaviors["password-toggle"](target);
    if (behaviors["reader"]) behaviors["reader"](target);
    if (behaviors["reveal"]) behaviors["reveal"](target);
    if (behaviors["sidebar"]) behaviors["sidebar"](target);
    if (behaviors["tabs"]) behaviors["tabs"](target);
    if (behaviors["theme"]) behaviors["theme"](target);
    if (behaviors["toast"]) behaviors["toast"](target);
    if (behaviors["toggle"]) behaviors["toggle"](target);
    if (behaviors["transition"]) behaviors["transition"](target);
  };

  function boot() {
    api.init(root.document);
    if (root.MutationObserver && root.document.body && !root.__krwObserver) {
      root.__krwObserver = true;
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
  if (root.document.readyState === 'loading') {
    root.document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(typeof window !== 'undefined' ? window : globalThis);
