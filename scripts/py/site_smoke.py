#!/usr/bin/env python3
"""Deterministic build, route, link, and search smoke tests for the docs.krewire.com manuscript.

Usage:
  scripts/py/site_smoke.py                      # copy the checkout to a temp dir, `krew build`, check
  scripts/py/site_smoke.py --build-dir DIR      # check an existing build output
  scripts/py/site_smoke.py --determinism        # also build twice and compare normalized outputs
  scripts/py/site_smoke.py --update-manifest    # rewrite tests/site/manifest.json after review
  scripts/py/site_smoke.py --content-only       # only lint content/ (no build)

Checks (minimal dependency):
  content  frontmatter title/description, duplicate routes, missing/orphan translations,
           broken internal Markdown links and images
  routes   every documentation page of every locale is generated; route and asset manifest
           matches tests/site/manifest.json
  links    every internal href/src resolves like nginx try_files ($uri $uri.html $uri/index.html),
           every #fragment exists in its target, versioned assets carry their sha256 prefix
  search   docs search indexes have unique ids, resolvable paths and anchors, full page coverage,
           and answer exact, partial, punctuation-heavy, empty, and no-result queries correctly
Exit status is non-zero when any check fails; every failure is printed as one diagnostic line.
"""
import argparse
import hashlib
import html
import html.parser
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MANIFEST = os.path.join(ROOT, "tests", "site", "manifest.json")
SITE = "https://docs.krewire.com"
LOCALES = {"en": "", "id": "/id"}
STATIC_ROUTES = []
NGINX_CONF = os.path.join(ROOT, "docker", "nginx.docs.conf")
# Accepted, documented deviations. Each entry is (check, substring of the diagnostic, reason).
# Anything not listed fails the run, so new regressions are never hidden.
KNOWN_ISSUES = []


class Report:
    def __init__(self):
        self.errors, self.known = [], []

    def error(self, check, msg):
        for kcheck, needle, reason in KNOWN_ISSUES:
            if kcheck == check and needle in msg:
                if (needle, reason) not in self.known:
                    self.known.append((needle, reason))
                return
        self.errors.append(f"[{check}] {msg}")

    def ok(self):
        return not self.errors


# ── content lint ────────────────────────────────────────────────────────────

def frontmatter(text):
    if not text.startswith("---"):
        return None
    parts = text.split("---", 2)
    if len(parts) < 3:
        return None
    fm = {}
    for line in parts[1].splitlines():
        k, sep, v = line.partition(":")
        if sep and not line.startswith((" ", "-")):
            fm[k.strip()] = v.strip().strip("\"'")
    return fm


def clean_route(rel):
    """content-relative doc path -> clean route suffix ('' for the root index)."""
    parts = rel[:-3].split("/")
    out = [re.sub(r"^\d+-", "", p) for p in parts]
    if out[-1] == "index":
        out = out[:-1]
    return "/".join(out)


def doc_files(content_dir, locale):
    base = os.path.join(content_dir, locale, "docs")
    files = []
    for dirpath, _, names in os.walk(base):
        for n in names:
            if n.endswith(".md"):
                files.append(os.path.relpath(os.path.join(dirpath, n), base).replace(os.sep, "/"))
    return sorted(files)


KREW_COMMANDS = os.path.join(ROOT, "tests", "site", "krew-commands.txt")
KREW_LINE = re.compile(r"^\s*(?:\$\s+)?krew\s+([a-z][a-z-]*)")


def known_krew_commands():
    with open(KREW_COMMANDS, encoding="utf-8") as f:
        return {l.strip() for l in f if l.strip() and not l.startswith("#")}


MD_LINK = re.compile(r"(!?)\[[^\]]*\]\((/[^)\s#?]*)(?:[?#][^)\s]*)?\)")


def lint_content(content_dir, public_dir, rep):
    routes = {}
    files = {}
    for locale in LOCALES:
        files[locale] = doc_files(content_dir, locale)
        seen = {}
        for rel in files[locale]:
            path = os.path.join(content_dir, locale, "docs", rel)
            with open(path, encoding="utf-8") as f:
                text = f.read()
            fm = frontmatter(text)
            where = f"content/{locale}/docs/{rel}"
            if fm is None:
                rep.error("content", f"{where}: missing or malformed frontmatter (expected --- title/description ---)")
            else:
                for key in ("title", "description"):
                    if not fm.get(key):
                        rep.error("content", f"{where}: frontmatter lacks a non-empty {key}")
            route = clean_route(rel)
            if route in seen:
                rep.error("content", f"{where}: duplicate route /{route} (also produced by {seen[route]})")
            seen[route] = rel
        routes[locale] = set(seen)
    en, idl = set(files["en"]), set(files["id"])
    for rel in sorted(en - idl):
        rep.error("content", f"content/en/docs/{rel}: missing Indonesian translation content/id/docs/{rel}")
    for rel in sorted(idl - en):
        rep.error("content", f"content/id/docs/{rel}: orphan translation without content/en/docs/{rel}")

    commands = known_krew_commands()
    for locale in LOCALES:
        for rel in files[locale]:
            in_code, shell = False, False
            with open(os.path.join(content_dir, locale, "docs", rel), encoding="utf-8") as f:
                for n, line in enumerate(f, 1):
                    if line.startswith("```"):
                        in_code = not in_code
                        shell = in_code and line[3:].strip() in ("bash", "sh", "shell", "console", "zsh", "")
                        continue
                    m = KREW_LINE.match(line) if in_code and shell else None
                    if m and m.group(1) not in commands:
                        rep.error("content", f"content/{locale}/docs/{rel}:{n}: stale command `krew {m.group(1)}` (not a krew command in tests/site/krew-commands.txt)")

    known = {"/" + r if r else "" for r in routes["en"]}
    for locale, prefix in LOCALES.items():
        for rel in files[locale]:
            with open(os.path.join(content_dir, locale, "docs", rel), encoding="utf-8") as f:
                text = re.sub(r"```.*?```", "", f.read(), flags=re.S)
            for img, target in MD_LINK.findall(text):
                where = f"content/{locale}/docs/{rel}"
                if img or target.startswith(("/images/", "/assets/")):
                    if not os.path.exists(os.path.join(public_dir, target.lstrip("/"))):
                        rep.error("content", f"{where}: missing asset {target}")
                    continue
                suffix = re.sub(r"^/id(?=/|$)", "", target).rstrip("/")
                if suffix not in known:
                    rep.error("content", f"{where}: broken internal link {target}")
    return routes


# ── build output ────────────────────────────────────────────────────────────

class PageParser(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.refs, self.ids, self.meta = [], set(), {}

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        for key in ("id", "name"):
            if a.get(key):
                self.ids.add(a[key])
        for key in ("href", "src"):
            if a.get(key):
                self.refs.append((tag, key, a[key]))
        if tag == "link" and a.get("rel") == "canonical":
            self.meta["canonical"] = a.get("href")
        if tag == "meta" and a.get("property") == "og:url":
            self.meta["og:url"] = a.get("content")


def resolve(build, path):
    """nginx try_files $uri $uri.html $uri/index.html; returns the file path or None."""
    rel = path.lstrip("/")
    for cand in (rel, rel + ".html", os.path.join(rel, "index.html")):
        full = os.path.join(build, cand) if cand else None
        if full and os.path.isfile(full):
            return full
    if rel == "":
        return os.path.join(build, "index.html") if os.path.isfile(os.path.join(build, "index.html")) else None
    return None


def route_of(build, html_file):
    rel = os.path.relpath(html_file, build).replace(os.sep, "/")[:-5]
    if rel == "index":
        return "/"
    if rel.endswith("/index"):
        rel = rel[: -len("/index")]
    return "/" + rel


def scan_pages(build):
    pages = {}
    for dirpath, _, names in os.walk(build):
        for n in names:
            if n.endswith(".html"):
                full = os.path.join(dirpath, n)
                p = PageParser()
                with open(full, encoding="utf-8", errors="replace") as f:
                    p.feed(f.read())
                pages[full] = p
    return pages


def check_routes(build, routes, pages, rep):
    generated = {route_of(build, f) for f in pages}
    expected = set(STATIC_ROUTES)
    for locale, prefix in LOCALES.items():
        for r in routes[locale]:
            expected.add((prefix + ("/" + r if r else "")) or "/")
    for r in sorted(expected - generated):
        rep.error("routes", f"expected route {r} was not generated")
    return generated


def manifest_of(build, generated):
    assets = []
    for dirpath, _, names in os.walk(build):
        for n in names:
            if not n.endswith(".html"):
                assets.append(os.path.relpath(os.path.join(dirpath, n), build).replace(os.sep, "/"))
    return {"routes": sorted(generated), "assets": sorted(assets)}


def check_manifest(manifest, rep, update):
    if update:
        os.makedirs(os.path.dirname(MANIFEST), exist_ok=True)
        with open(MANIFEST, "w") as f:
            json.dump(manifest, f, indent=1)
            f.write("\n")
        print(f"wrote {os.path.relpath(MANIFEST, ROOT)}")
        return
    try:
        with open(MANIFEST) as f:
            golden = json.load(f)
    except FileNotFoundError:
        rep.error("manifest", "tests/site/manifest.json is missing; run with --update-manifest")
        return
    for kind in ("routes", "assets"):
        want, got = set(golden[kind]), set(manifest[kind])
        for x in sorted(want - got):
            rep.error("manifest", f"{kind[:-1]} {x} disappeared from the build")
        for x in sorted(got - want):
            rep.error("manifest", f"new {kind[:-1]} {x} is not in tests/site/manifest.json (review, then --update-manifest)")


def check_links(build, pages, rep):
    ids_by_file = {f: p.ids for f, p in pages.items()}
    sha_cache = {}
    broken = 0
    for f, p in sorted(pages.items()):
        page = os.path.relpath(f, build)
        route = route_of(build, f)
        for key in ("canonical", "og:url"):
            v = p.meta.get(key)
            if v and v.rstrip("/") != (SITE + route).rstrip("/"):
                rep.error("links", f"{page}: {key} {v} does not match route {route}")
        for tag, attr, ref in p.refs:
            if ref.startswith(("http:", "https:", "mailto:", "tel:", "data:", "javascript:", "//")):
                continue
            target, _, frag = ref.partition("#")
            target, _, query = target.partition("?")
            if not target:  # same-page fragment
                tfile = f
            elif not target.startswith("/"):
                continue  # relative references are not used by the generator
            else:
                tfile = resolve(build, target)
                if tfile is None:
                    broken += 1
                    rep.error("links", f"{page}: <{tag} {attr}=\"{ref}\"> does not resolve")
                    continue
            if frag and tfile.endswith(".html") and frag not in ids_by_file.get(tfile, set()):
                rep.error("links", f"{page}: fragment #{frag} not found in {os.path.relpath(tfile, build)}")
            m = re.search(r"(?:^|&)v=([0-9a-f]+)", query)
            if m:
                if tfile not in sha_cache:
                    with open(tfile, "rb") as fh:
                        sha_cache[tfile] = hashlib.sha256(fh.read()).hexdigest()
                if not sha_cache[tfile].startswith(m.group(1)):
                    rep.error("links", f"{page}: {ref} version does not match the content hash of {os.path.relpath(tfile, build)}")


def tokens(s):
    return [t for t in re.split(r"[^0-9a-zÀ-￿]+", s.lower()) if t]


def search(index, query, limit=5):
    """Reference matcher for the generated index: every query token must prefix-match a
    token, title word, or heading word of an entry. Page-level entries rank first."""
    q = tokens(query)
    if not q:
        return []
    hits = []
    for e in index["docs"]:
        words = set(e.get("tokens", [])) | set(tokens(e.get("title", ""))) | {w for h in e.get("headings", []) for w in tokens(h)}
        title = set(tokens(e.get("title", "")))
        if all(any(w.startswith(t) for w in words) for t in q):
            score = sum(3 for t in q if any(w.startswith(t) for w in title)) + (2 if "#" not in e["path"] else 0)
            hits.append((-score, e["path"], e))
    hits.sort(key=lambda h: (h[0], h[1]))
    return [h[2] for h in hits[:limit]]


SEARCH_CASES = [
    # (locale, kind, query, expected top path or None for no results)
    ("en", "exact", "quickstart", "/getting-started/quickstart"),
    ("en", "partial", "quickst", "/getting-started/quickstart"),
    ("en", "punctuation", "**MCP-server**?!", "/getting-started/mcp-server"),
    ("en", "empty", "   ", None),
    ("en", "no-result", "zzqqxxjj", None),
    ("id", "exact", "instalasi", "/id/getting-started/installation"),
    ("id", "partial", "lisens", ("/id/overview/licensing", "/id/guides/open-core-and-licensing")),
    ("id", "no-result", "zzqqxxjj", None),
]


def check_search(build, routes, rep):
    for locale, prefix in LOCALES.items():
        path = os.path.join(build, prefix.lstrip("/"), "search-index.json")
        if not os.path.isfile(path):
            rep.error("search", f"{os.path.relpath(path, build)} is missing")
            continue
        with open(path) as f:
            index = json.load(f)
        ids = [e["id"] for e in index["docs"]]
        if len(ids) != len(set(ids)):
            rep.error("search", f"{locale}: duplicate search entry ids")
        pages = {e["path"] for e in index["docs"] if "#" not in e["path"]}
        expected = {prefix + ("/" + r if r else "") for r in routes[locale]}
        for r in sorted(expected - pages - {prefix}):
            rep.error("search", f"{locale}: page {r} is not in the search index")
        anchors = {}
        for e in index["docs"]:
            target, _, frag = e["path"].partition("#")
            f = resolve(build, target)
            if f is None:
                rep.error("search", f"{locale}: entry {e['path']} does not resolve to a page")
                continue
            if frag:
                if f not in anchors:
                    p = PageParser()
                    p.feed(open(f, encoding="utf-8").read())
                    anchors[f] = p.ids
                if frag not in anchors[f]:
                    rep.error("search", f"{locale}: entry {e['path']} points to a missing anchor")
        for loc, kind, query, want in SEARCH_CASES:
            if loc != locale:
                continue
            got = search(index, query)
            if want is None:
                if got:
                    rep.error("search", f"{locale} {kind} query {query!r} returned {got[0]['path']}, want no results")
                continue
            wants = want if isinstance(want, tuple) else (want,)
            if not got or got[0]["path"] not in wants:
                rep.error("search", f"{locale} {kind} query {query!r} top result {got[0]['path'] if got else None}, want {wants}")
                continue
            f = resolve(build, got[0]["path"])
            if f is None or got[0]["title"] not in html.unescape(open(f, encoding="utf-8").read()):
                rep.error("search", f"{locale} {kind} query {query!r}: selecting the result does not open the matching document")


# ── build orchestration ─────────────────────────────────────────────────────

def clean_copy(dest):
    """Copy tracked and untracked-but-not-ignored files (a clean checkout of the worktree)."""
    out = subprocess.run(["git", "-C", ROOT, "ls-files", "-z", "-co", "--exclude-standard"], check=True, capture_output=True).stdout
    for rel in filter(None, out.decode().split("\0")):
        src = os.path.join(ROOT, rel)
        if os.path.isfile(src):
            os.makedirs(os.path.dirname(os.path.join(dest, rel)), exist_ok=True)
            shutil.copy2(src, os.path.join(dest, rel))


def krew_build(work):
    # `krew build --target book` builds a single locale; run once per locale so both
    # `/` (en) and `/id/` (id) are built without triggering binary detection on cmd/.
    clean_copy(work)
    cmds = [
        ["krew", "build", "--target", "book"],
        ["krew", "build", "--target", "book", "--input", "content/id/docs", "--output", ".krewire/build/id", "--base", "/id/"],
    ]
    for cmd in cmds:
        r = subprocess.run(cmd, cwd=work, capture_output=True, text=True)
        if r.returncode != 0:
            sys.exit(f"✗ {' '.join(cmd)} failed:\n{r.stdout[-2000:]}\n{r.stderr[-2000:]}")
    return os.path.join(work, ".krewire", "build")


def normalized_digest(build):
    h = hashlib.sha256()
    for dirpath, _, names in sorted(os.walk(build)):
        for n in sorted(names):
            full = os.path.join(dirpath, n)
            data = open(full, "rb").read()
            if n == "search-index.json":
                d = json.loads(data)
                d.pop("generated_at", None)
                data = json.dumps(d, sort_keys=True).encode()
            h.update(os.path.relpath(full, build).encode() + b"\0" + data)
    return h.hexdigest()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--build-dir")
    ap.add_argument("--content", default=os.path.join(ROOT, "content"))
    ap.add_argument("--public", default=os.path.join(ROOT, "public"))
    ap.add_argument("--determinism", action="store_true")
    ap.add_argument("--update-manifest", action="store_true")
    ap.add_argument("--content-only", action="store_true")
    a = ap.parse_args()

    rep = Report()
    routes = lint_content(a.content, a.public, rep)
    tmp = None
    if not a.content_only:
        build = a.build_dir
        if not build:
            tmp = tempfile.mkdtemp(prefix="krewire-site-")
            build = krew_build(os.path.join(tmp, "a"))
            print(f"▶ built clean checkout in {build}")
        pages = scan_pages(build)
        generated = check_routes(build, routes, pages, rep)
        check_manifest(manifest_of(build, generated), rep, a.update_manifest)
        check_links(build, pages, rep)
        check_search(build, routes, rep)
        if a.determinism:
            other = krew_build(os.path.join(tmp or tempfile.mkdtemp(prefix="krewire-site-"), "b"))
            if normalized_digest(build) != normalized_digest(other):
                rep.error("determinism", "two clean builds differ after normalizing search-index generated_at")
        print(f"▶ checked {len(pages)} pages, {len(generated)} routes")
    if tmp:
        shutil.rmtree(tmp, ignore_errors=True)
    for needle, reason in rep.known:
        print(f"  ⚠ known issue: {needle} ({reason})")
    for e in rep.errors:
        print("  ✗ " + e)
    if not rep.ok():
        sys.exit(f"✗ site smoke failed with {len(rep.errors)} diagnostics")
    print("✓ site smoke passed")


if __name__ == "__main__":
    main()
