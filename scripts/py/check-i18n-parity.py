#!/usr/bin/env python3
"""
Verify 1:1 documentation file parity and semantic structure between English (`en`)
and Indonesian (`id`) in content/<locale>/docs.
"""

import os
import re
import sys

LINK = re.compile(r"\]\((/[^)\s]*)\)")


def structure(text):
    """Language-independent structure: heading levels, fenced code blocks (language
    and line count), tables, internal link targets, and frontmatter tags, in order."""
    tags = []
    body = text
    if text.startswith("---"):
        parts = text.split("---", 2)
        if len(parts) >= 3:
            fm, body = parts[1], parts[2]
            in_tags = False
            for line in fm.splitlines():
                if line.startswith("tags:"):
                    in_tags = True
                elif in_tags and line.strip().startswith("- "):
                    tags.append(line.strip()[2:].strip().strip("\"'"))
                elif line and not line.startswith(" "):
                    in_tags = False
    seq, links, in_code, code_lines = [], [], False, 0
    for line in body.splitlines():
        if line.startswith("```"):
            if in_code:
                seq.append(f"code({lang},{code_lines} lines)")
                in_code = False
            else:
                in_code, lang, code_lines = True, line[3:].strip() or "plain", 0
            continue
        if in_code:
            code_lines += 1
            continue
        m = re.match(r"^(#{1,6}) ", line)
        if m:
            seq.append(f"h{len(m.group(1))}")
        if re.match(r"^\|[-: |]+\|\s*$", line):
            seq.append("table")
        for target in LINK.findall(line):
            links.append(re.sub(r"^/id(?=/|$)", "", target.split("#", 1)[0]) or "/")
    return {"tags": sorted(tags), "sequence": seq, "links": sorted(links)}

def parse_frontmatter(text):
    data = {}
    if text.startswith("---"):
        parts = text.split("---", 2)
        if len(parts) >= 3:
            fm = parts[1]
            for line in fm.splitlines():
                line = line.strip()
                if line.startswith("title:"):
                    data["title"] = line[len("title:"):].strip().strip("\"'")
                elif line.startswith("description:"):
                    data["description"] = line[len("description:"):].strip().strip("\"'")
    return data

def main():
    repo_root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    en_dir = os.path.join(repo_root, "apps", "docs", "content", "en", "docs")
    id_dir = os.path.join(repo_root, "apps", "docs", "content", "id", "docs")

    if not os.path.isdir(en_dir) or not os.path.isdir(id_dir):
        print(f"ERROR: directories not found: {en_dir} or {id_dir}", file=sys.stderr)
        sys.exit(1)

    en_files = set()
    for root, _, files in os.walk(en_dir):
        for f in files:
            if f.endswith(".md"):
                en_files.add(os.path.relpath(os.path.join(root, f), en_dir))

    id_files = set()
    for root, _, files in os.walk(id_dir):
        for f in files:
            if f.endswith(".md"):
                id_files.add(os.path.relpath(os.path.join(root, f), id_dir))

    missing_in_id = en_files - id_files
    missing_in_en = id_files - en_files

    if missing_in_id:
        print(f"ERROR: Missing in Indonesian (id): {sorted(missing_in_id)}", file=sys.stderr)
    if missing_in_en:
        print(f"ERROR: Missing in English (en): {sorted(missing_in_en)}", file=sys.stderr)

    if missing_in_id or missing_in_en:
        sys.exit(1)

    # Check for identical untranslated files and frontmatter integrity
    untranslated = []
    frontmatter_errors = []

    for rel in sorted(en_files):
        en_path = os.path.join(en_dir, rel)
        id_path = os.path.join(id_dir, rel)
        with open(en_path, "r", encoding="utf-8") as fe, open(id_path, "r", encoding="utf-8") as fi:
            en_text = fe.read().strip()
            id_text = fi.read().strip()

            if en_text == id_text:
                untranslated.append(rel)

            en_fm = parse_frontmatter(en_text)
            id_fm = parse_frontmatter(id_text)

            if not en_fm.get("title") or not id_fm.get("title"):
                frontmatter_errors.append(f"{rel}: missing title in frontmatter")
            if not en_fm.get("description") or not id_fm.get("description"):
                frontmatter_errors.append(f"{rel}: missing description in frontmatter")

    structural = []
    for rel in sorted(en_files):
        with open(os.path.join(en_dir, rel), encoding="utf-8") as fe, open(os.path.join(id_dir, rel), encoding="utf-8") as fi:
            a, b = structure(fe.read()), structure(fi.read())
        for key in ("tags", "sequence", "links"):
            if a[key] != b[key]:
                if key == "sequence":
                    i = next((i for i, (x, y) in enumerate(zip(a[key], b[key])) if x != y), min(len(a[key]), len(b[key])))
                    detail = f"first difference at element {i + 1}: en={a[key][i:i + 3]} id={b[key][i:i + 3]}"
                else:
                    detail = f"en-only={sorted(set(a[key]) - set(b[key]))} id-only={sorted(set(b[key]) - set(a[key]))}"
                structural.append(f"{rel}: {key} differ ({detail})")
    if structural:
        print(f"ERROR: {len(structural)} EN/ID structural parity mismatches (headings, code blocks, tables, links, tags):", file=sys.stderr)
        for e in structural:
            print(f" - {e}", file=sys.stderr)
        sys.exit(1)

    if untranslated:
        print(f"WARNING: The following {len(untranslated)} files are identical to English (untranslated):", file=sys.stderr)
        for u in untranslated:
            print(f" - {u}", file=sys.stderr)
        sys.exit(1)

    if frontmatter_errors:
        print(f"ERROR: Frontmatter metadata errors in {len(frontmatter_errors)} files:", file=sys.stderr)
        for e in frontmatter_errors[:10]:
            print(f" - {e}", file=sys.stderr)
        sys.exit(1)

    print(f"SUCCESS: 1:1 bilingual documentation parity (files, frontmatter, structure, code blocks, links, tags) verified across all {len(en_files)} documents!")

if __name__ == "__main__":
    main()
