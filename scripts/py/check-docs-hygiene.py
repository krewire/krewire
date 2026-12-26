#!/usr/bin/env python3
"""Verify krewire docs content stays free of legacy imports, syntax, and stale symbols."""

import pathlib
import re
import sys

CONTENT_ROOT = pathlib.Path(__file__).resolve().parents[2] / "apps" / "docs" / "content"

CHECKS = [
    ("legacy-import", re.compile(r"github\.com/krewire/krewire/(?!issues/|blob/)[a-zA-Z0-9_/-]+")),
    ("legacy-kiw-syntax", re.compile(r"\{#if\b|\{#each\b|\{:else\b|\{/if\}|\{/each\}")),
    ("legacy-internal-path", re.compile(r"internal/(?:handlers|models|repositories|services|jobs|middleware)\b")),
    ("legacy-kiw-cli", re.compile(r"\bkiw\.pkg\.json\b|\bkiw (?:build|dev)\b|data-kiw-")),
    (
        "stale-go-symbol",
        re.compile(
            r"\b(?:orm\.BaseModel|migrate\.RegisterGo|DropTableIfExists|auth\.JWTConfig"
            r"|SafeClientConfig|SecurityHeadersMiddleware|CSRFConfig)\b|\*orm\.(?:DB|Query)\b|`orm\.DB`"
        ),
    ),
    ("escaped-eof-fence", re.compile(r"```\\n")),
    (
        "competitor-name",
        re.compile(r"\b(?:Laravel|Eloquent|Next\.js|Tailwind(?: CSS)?|PostCSS|Webpack|Prisma|Astro|Django)\b", re.IGNORECASE),
    ),
]


def main() -> int:
    errors: list[str] = []

    en_files = sorted(p.relative_to(CONTENT_ROOT / "en") for p in (CONTENT_ROOT / "en").rglob("*.md"))
    id_files = sorted(p.relative_to(CONTENT_ROOT / "id") for p in (CONTENT_ROOT / "id").rglob("*.md"))
    if en_files != id_files:
        for rel in sorted(set(en_files) - set(id_files)):
            errors.append(f"parity: missing id translation for {rel}")
        for rel in sorted(set(id_files) - set(en_files)):
            errors.append(f"parity: missing en translation for {rel}")

    for md in sorted(CONTENT_ROOT.rglob("*.md")):
        rel = md.relative_to(CONTENT_ROOT)
        text = md.read_text(encoding="utf-8")
        for line_no, line in enumerate(text.splitlines(), 1):
            for name, pat in CHECKS:
                for m in pat.finditer(line):
                    errors.append(f"{rel}:{line_no}: [{name}] {m.group(0)}")

    if errors:
        for err in errors:
            print(err, file=sys.stderr)
        print(f"FAIL: {len(errors)} documentation hygiene issue(s) found.", file=sys.stderr)
        return 1

    print(f"PASS: checked {len(en_files) + len(id_files)} docs files with 0 hygiene issues.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
