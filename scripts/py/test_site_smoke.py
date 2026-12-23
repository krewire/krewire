"""Invalid-content fixtures must produce actionable diagnostics (run: python3 -m unittest discover -s scripts/py)."""
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import site_smoke as s  # noqa: E402

GOOD = "---\ntitle: \"T\"\ndescription: \"D\"\n---\n# T\n"


def write(root, rel, text):
    p = os.path.join(root, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8") as f:
        f.write(text)


class ContentLint(unittest.TestCase):
    def lint(self, files):
        with tempfile.TemporaryDirectory() as d:
            for rel, text in files.items():
                write(d, rel, text)
            os.makedirs(os.path.join(d, "public"), exist_ok=True)
            rep = s.Report()
            s.lint_content(os.path.join(d, "content"), os.path.join(d, "public"), rep)
            return "\n".join(rep.errors)

    def base(self):
        return {"content/en/docs/00-index.md": GOOD, "content/id/docs/00-index.md": GOOD}

    def test_clean_tree_has_no_diagnostics(self):
        self.assertEqual(self.lint(self.base()), "")

    def test_missing_frontmatter(self):
        f = self.base() | {"content/en/docs/01-a.md": "# no frontmatter", "content/id/docs/01-a.md": GOOD}
        self.assertIn("content/en/docs/01-a.md: missing or malformed frontmatter", self.lint(f))

    def test_malformed_frontmatter_fields(self):
        f = self.base() | {"content/en/docs/01-a.md": "---\ntitle: \"\"\n---\nx", "content/id/docs/01-a.md": GOOD}
        out = self.lint(f)
        self.assertIn("lacks a non-empty title", out)
        self.assertIn("lacks a non-empty description", out)

    def test_duplicate_route(self):
        f = self.base() | {"content/en/docs/01-a.md": GOOD, "content/en/docs/02-a.md": GOOD,
                           "content/id/docs/01-a.md": GOOD, "content/id/docs/02-a.md": GOOD}
        self.assertIn("duplicate route /a", self.lint(f))

    def test_missing_and_orphan_translation(self):
        f = self.base() | {"content/en/docs/01-a.md": GOOD, "content/id/docs/02-b.md": GOOD}
        out = self.lint(f)
        self.assertIn("missing Indonesian translation content/id/docs/01-a.md", out)
        self.assertIn("orphan translation without content/en/docs/02-b.md", out)

    def test_broken_link_and_missing_asset(self):
        body = GOOD + "See [x](/nope) and ![img](/images/missing.png).\n```\n[ignored](/in-code)\n```\n"
        f = self.base() | {"content/en/docs/01-a.md": body, "content/id/docs/01-a.md": GOOD}
        out = self.lint(f)
        self.assertIn("broken internal link /nope", out)
        self.assertIn("missing asset /images/missing.png", out)
        self.assertNotIn("in-code", out)


    def test_stale_krew_command(self):
        body = GOOD + "```bash\nkrew build\nkrew teleport --now\n```\n```text\nkrew v0.2.3\n```\n"
        f = self.base() | {"content/en/docs/01-a.md": body, "content/id/docs/01-a.md": GOOD}
        out = self.lint(f)
        self.assertIn("stale command `krew teleport`", out)
        self.assertNotIn("krew build`", out)
        self.assertNotIn("krew v`", out)


class OutputChecks(unittest.TestCase):
    def test_links_assets_and_fragments(self):
        with tempfile.TemporaryDirectory() as b:
            write(b, "assets/a.css", "body{}")
            write(b, "x.html", '<h2 id="here">x</h2>')
            write(b, "index.html", '<link rel="canonical" href="https://docs.krewire.com/">'
                  '<link href="/assets/a.css?v=deadbeef"><a href="/x#here">ok</a>'
                  '<a href="/x#gone">bad frag</a><a href="/missing">bad</a><img src="/img/none.png">')
            rep = s.Report()
            s.check_links(b, s.scan_pages(b), rep)
            out = "\n".join(rep.errors)
            self.assertIn('href="/missing"> does not resolve', out)
            self.assertIn('src="/img/none.png"> does not resolve', out)
            self.assertIn("fragment #gone not found", out)
            self.assertIn("version does not match the content hash", out)
            self.assertNotIn("#here", out)

    def test_missing_route_is_reported(self):
        with tempfile.TemporaryDirectory() as b:
            write(b, "index.html", "")
            rep = s.Report()
            s.check_routes(b, {"en": {"a"}, "id": {"a"}}, s.scan_pages(b), rep)
            out = "\n".join(rep.errors)
            self.assertIn("expected route /a was not generated", out)
            self.assertIn("expected route /id/a was not generated", out)

    def test_reference_search(self):
        idx = {"docs": [{"id": "1", "path": "/q", "title": "Quickstart", "tokens": ["quickstart"], "headings": []},
                        {"id": "2", "path": "/q#install", "title": "Install", "tokens": ["quickstart", "install"], "headings": []}]}
        self.assertEqual(s.search(idx, "quick")[0]["path"], "/q")
        self.assertEqual(s.search(idx, "  ?!  "), [])
        self.assertEqual(s.search(idx, "nothing"), [])


if __name__ == "__main__":
    unittest.main()
