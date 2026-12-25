"""Checks the online store guide against the store starter of krewire/krewire.

The starter is read from ../krewire, or from KREWIRE_DIR. The checks that need
it are skipped when that checkout has no templates/new/store yet.
"""
import os
import re
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CORE = os.environ.get("KREWIRE_DIR") or os.path.join(os.path.dirname(ROOT), "krewire")
STARTER = os.path.join(CORE, "templates", "new", "store")
GUIDE = {loc: os.path.join(ROOT, "apps", "docs", "content", loc, "docs", "10-guides", "08-build-an-online-store.md") for loc in ("en", "id")}


def read(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


def tree(path, suffixes):
    return "\n".join(read(os.path.join(d, n)) for d, _, names in sorted(os.walk(path)) for n in sorted(names) if n.endswith(suffixes))


def blocks(text):
    return re.findall(r"^```(\w*)\n(.*?)^```$", text, re.S | re.M)


class GuideText(unittest.TestCase):
    def test_code_is_identical_in_both_languages(self):
        self.assertEqual(blocks(read(GUIDE["en"])), blocks(read(GUIDE["id"])))

    def test_unreleased_state_is_stated_first(self):
        for loc, notice in (("en", "**Not released yet.**"), ("id", "**Belum dirilis.**")):
            self.assertIn(notice, read(GUIDE[loc]).split("\n## ")[0], loc)


@unittest.skipUnless(os.path.isdir(STARTER), f"no store starter in {CORE}")
class GuideMatchesStarter(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.guide = read(GUIDE["en"])
        cls.starter = tree(STARTER, (".tmpl", ".html", ".json", ".md"))

    def test_variables_exist(self):
        names = set(re.findall(r"`([A-Z]+(?:_[A-Z]+)*)(?:=[^`]*)?`", self.guide))
        for lang, body in blocks(self.guide):
            if lang == "bash":
                names |= set(re.findall(r"^([A-Z]+(?:_[A-Z]+)*)=(?:<[^>]*>|[^\s$]+)$", body, re.M))
        self.assertIn("PAYMENT_MODE", names)
        for name in sorted(names):
            self.assertTrue(f'"{name}"' in self.starter, f"{name} is not read by the starter")

    def test_routes_exist(self):
        patterns = [re.compile(re.sub(r"\\\{[^}]*\\\}", "[^/ ]+", re.escape(p)) + "$")
                    for p in re.findall(r'"(?:GET|PUT|POST) (/[^"]*)"', self.starter)]
        used = set(re.findall(r"localhost:8080(/(?:admin|dev|orders|products|checkout|healthz|webhooks)[\w/$-]*)", self.guide))
        self.assertGreater(len(used), 5)
        for route in sorted(used):
            self.assertTrue(any(p.match(route) for p in patterns), f"{route} is not a route of the starter")

    def test_go_names_exist(self):
        imports, used = {}, set()
        for lang, body in blocks(self.guide):
            if lang == "go":
                imports.update({p.rsplit("/", 1)[-1]: p for p in re.findall(r'"github\.com/krewire/krewire/([^"]+)"', body)})
                used |= set(re.findall(r"\b([a-z]+)\.([A-Z]\w+)", body))
        for pkg, name in sorted(used):
            if pkg in imports:
                source = tree(os.path.join(CORE, *imports[pkg].split("/")), (".go",))
                found = re.search(rf"^(?:func (?:\([^)]*\) )?|type |const |var |\t){name}\b", source, re.M)
                self.assertTrue(found, f"{pkg}.{name} does not exist in krewire/krewire")
        for name in ("seedPage", "MemoryBackends", "mail.SMTPEncryptionSTARTTLS", "func (s *Shops) Add("):
            self.assertTrue(name in self.starter, f"{name} is not in the starter")


if __name__ == "__main__":
    unittest.main()
