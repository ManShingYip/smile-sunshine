"""Extract translatable strings from every page into i18n-src/<page>.zh-HK.json.

The extraction must match what js/i18n.js does at runtime, or a key will never
be found and the string will silently stay English:

* every text node whose whitespace-collapsed, trimmed value is non-empty
* attributes: placeholder, alt, title, aria-label
* nothing inside script/style/noscript/textarea/code/pre
* the browser sees decoded entities, so ``&amp;`` must become ``&`` here too

Existing translations are preserved; new keys are added with an empty value so
a translator only has to fill the blanks.

    python tools/extract_strings.py            # update the skeletons
    python tools/extract_strings.py --check    # report untranslated keys only
"""

import argparse
import html.parser
import json
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "i18n-src"
LANG = "zh-HK"

TRANSLATABLE_ATTRS = ("placeholder", "alt", "title", "aria-label")
SKIP_TAGS = {"script", "style", "noscript", "textarea", "code", "pre"}
SKIP_TEXT = {"Smile & Sunshine"}

LETTER = re.compile(r"[A-Za-z\u4e00-\u9fff]")

# Data, not UI copy. Translating these corrupts product codes and prices.
NOT_COPY = [
    re.compile(r"^HK\$\s?[\d,.]+$"),          # HK$299.00
    re.compile(r"^\d+([.,]\d+)?$"),            # 12  3.5
    re.compile(r"^[A-Z]{2,}[0-9]*$"),          # TOY001  STAFF001  SALES2024
    re.compile(r"^\d{4}-\d{2}-\d{2}.*$"),      # 2026-11-29
    re.compile(r"^[A-Za-z0-9_-]+@[A-Za-z0-9.-]+$"),  # e-mail addresses
]


def is_copy(text: str) -> bool:
    if not text or not LETTER.search(text):
        return False
    return not any(pattern.match(text) for pattern in NOT_COPY)


def normalize(text: str) -> str:
    return re.sub(r"\s+", " ", text or "").strip()


class Extractor(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.keys = []

    def _skipping(self) -> bool:
        return any(tag in SKIP_TAGS for tag in self.stack)

    def handle_starttag(self, tag, attrs):
        if self._skipping():
            return
        for name, value in attrs:
            if name in TRANSLATABLE_ATTRS and value:
                candidate = normalize(value)
                if is_copy(candidate):
                    self.keys.append(candidate)
        if tag not in ("br", "img", "input", "meta", "link", "hr", "source"):
            self.stack.append(tag)

    def handle_startendtag(self, tag, attrs):
        if self._skipping():
            return
        for name, value in attrs:
            if name in TRANSLATABLE_ATTRS and value:
                candidate = normalize(value)
                if is_copy(candidate):
                    self.keys.append(candidate)

    def handle_endtag(self, tag):
        if tag in self.stack:
            while self.stack:
                if self.stack.pop() == tag:
                    break

    def handle_data(self, data):
        if self._skipping():
            return
        candidate = normalize(data)
        if candidate in SKIP_TEXT or not is_copy(candidate):
            return
        self.keys.append(candidate)


def extract(page: pathlib.Path):
    parser = Extractor()
    parser.feed(page.read_text(encoding="utf-8"))
    parser.close()

    seen = set()
    ordered = []
    for key in parser.keys:
        if key not in seen:
            seen.add(key)
            ordered.append(key)
    return ordered


def main() -> int:
    argp = argparse.ArgumentParser()
    argp.add_argument("--check", action="store_true", help="only report gaps")
    args = argp.parse_args()

    pages = sorted(p for p in ROOT.rglob("*.html") if "docs" not in p.parts)
    OUT_DIR.mkdir(exist_ok=True)

    # Keys already covered by a shared table must not be duplicated per page:
    # they would sit there empty and fail the completeness check forever.
    shared = set()
    for table in OUT_DIR.glob(f"_*.{LANG}.json"):
        shared.update(json.loads(table.read_text(encoding="utf-8")))
    # build_lang_pack moves these into the shared table, so a page file must
    # not carry its own empty copy.
    try:
        from build_lang_pack import COMMON  # same directory
        shared.update(COMMON)
    except ImportError:
        pass

    total_keys = 0
    total_missing = 0
    report = []

    for page in pages:
        name = page.stem
        if name.startswith("_"):
            continue  # hand-maintained tables (JS-generated copy) are not extracted
        target = OUT_DIR / f"{name}.{LANG}.json"
        existing = {}
        if target.exists():
            existing = json.loads(target.read_text(encoding="utf-8"))

        keys = [key for key in extract(page) if key not in shared]
        merged = {key: existing.get(key, "") for key in keys}

        missing = [key for key in keys if not merged[key]]
        stale = [key for key in existing if key not in set(keys)]

        total_keys += len(keys)
        total_missing += len(missing)
        report.append((name, len(keys), len(missing), len(stale)))

        if not args.check and (missing or stale or not target.exists()):
            target.write_text(
                json.dumps(merged, ensure_ascii=False, indent=2, sort_keys=True) + "\n",
                encoding="utf-8",
                newline="\n",
            )

    report.sort(key=lambda row: -row[2])
    print(f"{'page':28} {'keys':>5} {'todo':>5} {'stale':>6}")
    for name, keys, missing, stale in report:
        flag = "  <-- needs work" if missing else ""
        print(f"{name:28} {keys:5} {missing:5} {stale:6}{flag}")

    print(f"\ntotal keys: {total_keys}   untranslated: {total_missing}   pages: {len(pages)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
