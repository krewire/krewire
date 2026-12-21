// Static-host 404 fallback: resolve clean URLs to their sibling .html file.
// Compiled to 404-redirect.js during `krew build`.
(function () {
  const path = window.location.pathname;
  const search = window.location.search;
  const hash = window.location.hash;
  if (path.endsWith(".html")) return;
  if (path.endsWith("/")) {
    const withoutSlash = path.slice(0, -1);
    window.location.href = withoutSlash + ".html" + search + hash;
    return;
  }
  window.location.href = path + ".html" + search + hash;
})();
