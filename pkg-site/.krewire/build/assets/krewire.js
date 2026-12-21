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

  api.init = function (scope) {
    var target = scope || root.document;
    if (behaviors["copy"]) behaviors["copy"](target);
    if (behaviors["drawer"]) behaviors["drawer"](target);
    if (behaviors["fx"]) behaviors["fx"](target);
    if (behaviors["lang"]) behaviors["lang"](target);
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