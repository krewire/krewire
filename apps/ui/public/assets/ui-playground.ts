/* Krewire UI live preview widget — zero dependencies, CSP-safe.
 *
 * 1. Frame (/web/preview/<slug>): applies ?theme=light|dark, shows active
 *    variant from hash, and exposes a clean postMessage/direct theme switcher.
 * 2. Host ([data-component-preview]): single clean preview stage with:
 *    - View mode tabs: Preview (default) | Code | Split (left Preview, right Code)
 *    - Theme toggle button: Light / Dark (re-themes the live stage instantly)
 *    - Responsive viewport switcher: Desktop (100%) | Tablet (768px) | Mobile (375px)
 *    - Variant & size toggle controls
 *    - Code viewer (Usage | .kiw Source) with Copy button
 */
(function () {
  'use strict';

  var root = document.documentElement;
  var forcedTheme = new URLSearchParams(window.location.search).get('theme');

  function setFrameTheme(theme) {
    if (theme !== 'light' && theme !== 'dark') return;
    root.dataset.theme = theme;
    root.classList.toggle('dark', theme === 'dark');
    root.style.colorScheme = theme;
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
    if (forcedTheme === 'light' || forcedTheme === 'dark') {
      setFrameTheme(forcedTheme);
    }
    selectFromHash();
    root.classList.add('pv-ready');
    window.addEventListener('load', function () {
      if (forcedTheme === 'light' || forcedTheme === 'dark') setFrameTheme(forcedTheme);
    });
    window.addEventListener('hashchange', selectFromHash);
    document.addEventListener('click', function (e) {
      var tab = e.target && e.target.closest ? e.target.closest('.tab') : null;
      var list = tab && tab.closest('.tabs-list');
      if (!list) return;
      list.querySelectorAll('.tab').forEach(function (t) {
        var on = t === tab;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
      });
    });
  }

  var STRINGS = {
    en: {
      preview: 'Preview', code: 'Code', split: 'Split',
      desktop: 'Desktop', tablet: 'Tablet', mobile: 'Mobile',
      light: '☀ Light', dark: '☾ Dark',
      usage: 'Usage', source: '.kiw Source',
      copy: 'Copy', copied: 'Copied!', failed: 'Failed',
      loading: 'Loading…'
    },
    id: {
      preview: 'Preview', code: 'Code', split: 'Split',
      desktop: 'Desktop', tablet: 'Tablet', mobile: 'Mobile',
      light: '☀ Terang', dark: '☾ Gelap',
      usage: 'Penggunaan', source: 'Sumber .kiw',
      copy: 'Salin', copied: 'Tersalin!', failed: 'Gagal',
      loading: 'Memuat…'
    }
  };

  function strings() {
    var lang = (root.getAttribute('lang') || 'en').slice(0, 2);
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
    setTimeout(function () { btn.textContent = label; btn.classList.remove('is-copied'); }, 1600);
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
    var mode = 'preview';
    var viewport = 'desktop';
    var previewTheme = root.classList.contains('dark') || root.dataset.theme === 'dark' ? 'dark' : 'light';
    var codeView = 'usage';
    var usageText = '';
    var sourceText = null;

    host.classList.add('cpv');
    host.setAttribute('data-mode', mode);
    host.setAttribute('data-viewport', viewport);
    host.setAttribute('data-preview-theme', previewTheme);
    host.textContent = '';

    // Toolbar
    var toolbar = el('div', { class: 'cpv-toolbar' });
    var modeGroup = el('div', { class: 'cpv-seg', role: 'tablist', 'aria-label': name + ' view mode' });
    var modeButtons = [
      ['preview', t.preview],
      ['code', t.code],
      ['split', t.split]
    ].map(function (pair) {
      var b = el('button', {
        'type': 'button',
        class: 'cpv-tab',
        role: 'tab',
        'data-mode-btn': pair[0],
        'aria-selected': pair[0] === mode ? 'true' : 'false'
      }, pair[1]);
      b.addEventListener('click', function () {
        mode = pair[0];
        host.setAttribute('data-mode', mode);
        modeButtons.forEach(function (mb) {
          mb.setAttribute('aria-selected', mb.getAttribute('data-mode-btn') === mode ? 'true' : 'false');
        });
        resize();
      });
      modeGroup.appendChild(b);
      return b;
    });

    var right = el('div', { class: 'cpv-toolbar-right' });
    var vpGroup = el('div', { class: 'cpv-seg', role: 'group', 'aria-label': 'Viewport size' });
    var vpWidths = { desktop: '100%', tablet: '768px', mobile: '375px' };
    var vpBadge = el('span', { class: 'cpv-vp-badge' }, vpWidths[viewport]);
    var vpButtons = [
      ['desktop', t.desktop],
      ['tablet', t.tablet],
      ['mobile', t.mobile]
    ].map(function (pair) {
      var b = el('button', {
        'type': 'button',
        class: 'cpv-vp',
        'data-vp-btn': pair[0],
        'aria-pressed': pair[0] === viewport ? 'true' : 'false'
      }, pair[1]);
      b.addEventListener('click', function () {
        viewport = pair[0];
        host.setAttribute('data-viewport', viewport);
        vpBadge.textContent = vpWidths[viewport];
        vpButtons.forEach(function (vb) {
          vb.setAttribute('aria-pressed', vb.getAttribute('data-vp-btn') === viewport ? 'true' : 'false');
        });
        setTimeout(resize, 240);
      });
      vpGroup.appendChild(b);
      return b;
    });

    var themeBtn = el('button', {
      'type': 'button',
      class: 'cpv-theme-btn',
      'aria-label': 'Toggle preview theme'
    }, previewTheme === 'dark' ? t.dark : t.light);

    right.appendChild(vpGroup);
    right.appendChild(vpBadge);
    right.appendChild(themeBtn);
    toolbar.appendChild(modeGroup);
    toolbar.appendChild(right);

    // Variant controls
    var controls = el('div', { class: 'cpv-controls', 'aria-label': name + ' variants' });

    // Workspace: single clean Preview frame + Code panel
    var workspace = el('div', { class: 'cpv-workspace' });
    var stageWrap = el('div', { class: 'cpv-stage-wrap' });
    var vpShell = el('div', { class: 'cpv-viewport-shell' });
    var frame = el('iframe', {
      class: 'cpv-frame',
      src: base + 'web/preview/' + slug + '?theme=' + previewTheme,
      title: name + ' live preview',
      loading: 'eager'
    });
    vpShell.appendChild(frame);
    stageWrap.appendChild(vpShell);

    var codeWrap = el('div', { class: 'cpv-code-wrap' });
    var codeHead = el('div', { class: 'cpv-code-head' });
    var codeTabs = el('div', { class: 'cpv-code-tabs' });
    var btnUsage = el('button', { 'type': 'button', class: 'cpv-code-tab', 'aria-pressed': 'true' }, t.usage);
    var btnSource = el('button', { 'type': 'button', class: 'cpv-code-tab', 'aria-pressed': 'false' }, t.source);
    codeTabs.appendChild(btnUsage);
    codeTabs.appendChild(btnSource);

    var copyBtn = el('button', { 'type': 'button', class: 'cpv-copy-btn' }, t.copy);
    codeHead.appendChild(codeTabs);
    codeHead.appendChild(copyBtn);

    var pre = el('pre', { class: 'cpv-code-pre' });
    var codeEl = el('code', {}, t.loading);
    pre.appendChild(codeEl);
    codeWrap.appendChild(codeHead);
    codeWrap.appendChild(pre);

    workspace.appendChild(stageWrap);
    workspace.appendChild(codeWrap);

    host.appendChild(toolbar);
    host.appendChild(controls);
    host.appendChild(workspace);

    function docOf() {
      try { return frame.contentDocument; } catch (e) { return null; }
    }

    function applyTheme() {
      host.setAttribute('data-preview-theme', previewTheme);
      themeBtn.textContent = previewTheme === 'dark' ? t.dark : t.light;
      var doc = docOf();
      if (doc && doc.documentElement) {
        doc.documentElement.dataset.theme = previewTheme;
        doc.documentElement.classList.toggle('dark', previewTheme === 'dark');
        doc.documentElement.style.colorScheme = previewTheme;
      }
    }

    themeBtn.addEventListener('click', function () {
      previewTheme = previewTheme === 'dark' ? 'light' : 'dark';
      applyTheme();
    });

    function matches(block) {
      return axes.every(function (a) { return block.getAttribute('data-' + a) === state[a]; });
    }

    function loadSource() {
      if (sourceText !== null) return Promise.resolve(sourceText);
      var srcURL = base + 'registry/' + slug + '.json';
      return fetch(srcURL).then(function (r) {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      }).then(function (item) {
        var file = item && Array.isArray(item.files) ? item.files[0] : null;
        var text = file && typeof file.content === 'string' ? file.content : '';
        if (!text) throw new Error('missing');
        sourceText = text;
        return text;
      });
    }

    function updateCode() {
      btnUsage.setAttribute('aria-pressed', codeView === 'usage' ? 'true' : 'false');
      btnSource.setAttribute('aria-pressed', codeView === 'source' ? 'true' : 'false');
      if (codeView === 'usage') {
        codeEl.textContent = usageText || t.loading;
      } else if (sourceText !== null) {
        codeEl.textContent = sourceText;
      } else {
        codeEl.textContent = t.loading;
        loadSource().then(function (txt) {
          if (codeView === 'source') codeEl.textContent = txt;
        }, function () {
          if (codeView === 'source') codeEl.textContent = 'Source unavailable.';
        });
      }
    }

    btnUsage.addEventListener('click', function () { codeView = 'usage'; updateCode(); });
    btnSource.addEventListener('click', function () { codeView = 'source'; updateCode(); });
    copyBtn.addEventListener('click', function () {
      var getText = codeView === 'source' ? loadSource() : Promise.resolve(usageText);
      getText.then(function (txt) {
        copyText(txt, function (ok) { flash(copyBtn, t.copy, ok, t); });
      }, function () {
        flash(copyBtn, t.copy, false, t);
      });
    });

    function resize() {
      var doc = docOf();
      if (!doc || !doc.body) return;
      var stage = doc.querySelector('.pv.is-active .pv-stage') || doc.querySelector('.pv-main');
      var h = stage ? Math.ceil(stage.getBoundingClientRect().height + 40) : Math.max(doc.documentElement.scrollHeight, doc.body.scrollHeight);
      if (slug === 'modal') h = Math.max(h, 300);
      frame.style.height = Math.max(h, 160) + 'px';
    }

    function render() {
      var doc = docOf();
      if (doc) {
        var active = null;
        doc.querySelectorAll('[data-pv]').forEach(function (b) {
          var on = matches(b);
          b.classList.toggle('is-active', on);
          if (on) active = b;
        });
        if (active) {
          var usage = active.querySelector('.pv-usage');
          usageText = usage ? usage.textContent.trim() : '';
          if (codeView === 'usage') updateCode();
        }
        resize();
      }
      controls.querySelectorAll('button[data-axis]').forEach(function (b) {
        var on = state[b.getAttribute('data-axis')] === b.getAttribute('data-value');
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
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
          var b = el('button', { 'type': 'button', class: 'cpv-toggle', 'data-axis': axis, 'data-value': v, 'aria-pressed': 'false' }, v);
          b.addEventListener('click', function () { state[axis] = v; render(); });
          group.appendChild(b);
        });
        controls.appendChild(group);
      });
    }

    frame.addEventListener('load', function () {
      var doc = docOf();
      if (doc && !axes.length && !controls.childNodes.length) buildControls(doc);
      applyTheme();
      render();
      setTimeout(resize, 200);
      host.classList.add('is-loaded');
    });
  }

  function init() {
    initFrame();
    document.querySelectorAll('[data-component-preview]').forEach(hydrate);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
