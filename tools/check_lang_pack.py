"""Validate the zh-HK language pack before it is packaged.

Checks, per page:

1. key parity   — the JSON has exactly the strings the extractor finds
                  (a key that does not exist silently stays English forever)
2. completeness — no empty translation left behind
3. no artefacts — no markdown fences, JSON braces, or "TRANSLATE THIS" leftovers
4. vocabulary   — mainland/Taiwan variants that must not appear in a HK site
5. passthrough  — a value identical to its key is only allowed for data
                  (product names, codes, measurements)

    python tools/check_lang_pack.py
"""

import json
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

import extract_strings  # noqa: E402

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "i18n-src"
LANG = "zh-HK"

# Vocabulary that immediately marks a non-HK translation.
FORBIDDEN = {
    "购物车": "購物車",
    "登录": "登入",
    "登录名": "登入名稱",
    "订单": "訂單",
    "心愿单": "願望清單",
    "邮箱": "電郵",
    "保存": "儲存",
    "添加": "加入",
    "默认": "預設",
    "视频": "影片",
    "质量": "品質",
    "信息": "資料",
    "服务器": "伺服器",
    "网络": "網絡",
    "软件": "軟件",
}

# A translation identical to the source is legitimate for data, not for prose.
# Exact matches: product names, a demo person, currency codes.
PASSTHROUGH_EXACT = {
    "PayPal",
    "HK$",
    "-HK$",
    "Teddy Bear",
    "Rabbit Plush",
    "Puppy Plush",
    "Kitten Plush",
    "Dinosaur Plush",
    "Classic Teddy Bear",
    "Creative Block Set",
    "Robot",
    "Smart Robot",
    "Zhang Xiao Ming",
}

# Substring markers: brand, IDs, measurements, address.
PASSTHROUGH_MARKERS = (
    "Smile & Sunshine",
    "TOY0",
    "STAFF",
    "SALES2024",
    "30cm",
    "500g",
    "Baptist University Road",
)


# "Teddy Bear - $200": a product name glued to its price. Anchored, so a real
# sentence that merely mentions an amount is still expected to be translated.
PRICE_LABEL = re.compile(r"^[\w &'’\-]+ - \$\d+$")

# "20cm", "35cm · +$50": measurements, identical in both languages.
MEASURE = re.compile(r"^\d+cm(\s·.*)?$")

shared_keys = set()


def is_passthrough(key: str) -> bool:
    text = key.strip()
    if text in PASSTHROUGH_EXACT or PRICE_LABEL.match(text) or MEASURE.match(text):
        return True
    return any(marker in key for marker in PASSTHROUGH_MARKERS)


def collect_shared_keys() -> set:
    keys = set()
    for table in SRC.glob(f"_*.{LANG}.json"):
        keys.update(json.loads(table.read_text(encoding="utf-8")))
    try:
        from build_lang_pack import COMMON
        keys.update(COMMON)
    except ImportError:
        pass
    return keys


def main() -> int:
    global shared_keys
    shared_keys = collect_shared_keys()
    pages = sorted(p for p in ROOT.rglob("*.html") if "docs" not in p.parts)

    # The extractor strips every COMMON key out of the per-page tables, so each
    # one MUST live in a shared table or it silently disappears from the pack.
    # This happened once: the navbar lost 首頁/瀏覽玩具/購物車 in production.
    table_keys = set()
    for table in SRC.glob(f"_*.{LANG}.json"):
        table_keys.update(json.loads(table.read_text(encoding="utf-8")))
    try:
        from build_lang_pack import COMMON
        orphaned_common = [key for key in COMMON if key not in table_keys]
    except ImportError:
        orphaned_common = []
    problems = []
    total = 0
    filled = 0

    for page in pages:
        source = SRC / f"{page.stem}.{LANG}.json"
        if not source.exists():
            problems.append((page.stem, "-", "no language file"))
            continue

        table = json.loads(source.read_text(encoding="utf-8"))
        # Mirror the extractor: keys covered by a shared table or by the
        # COMMON set are intentionally absent from the per-page file.
        expected = [key for key in extract_strings.extract(page) if key not in shared_keys]

        expected_set = set(expected)
        missing_keys = [key for key in expected if key not in table]
        # A page may still carry a key that has since moved to the shared
        # table; that is not stale, just redundant.
        extra_keys = [
            key for key in table
            if key not in expected_set and key not in shared_keys
        ]

        for key in missing_keys:
            problems.append((page.stem, key[:60], "key missing from JSON"))
        for key in extra_keys:
            problems.append((page.stem, key[:60], "key no longer on the page"))

        for key, value in table.items():
            total += 1
            if not value.strip():
                problems.append((page.stem, key[:60], "empty translation"))
                continue
            filled += 1

            if "```" in value or value.strip().startswith("{") or "TRANSLATE" in value.upper():
                problems.append((page.stem, key[:60], "looks like a raw model reply"))

            for bad, good in FORBIDDEN.items():
                if bad in value:
                    problems.append((page.stem, key[:60], f"uses {bad!r}, prefer {good!r}"))

            if value.strip() == key.strip() and not is_passthrough(key):
                problems.append((page.stem, key[:60], "untranslated (value equals key)"))

    # Shared tables are not tied to one page, so validate them separately.
    for shared in sorted(SRC.glob(f"_*.{LANG}.json")):
        table = json.loads(shared.read_text(encoding="utf-8"))
        for key, value in table.items():
            total += 1
            if not value.strip():
                problems.append((shared.stem, key[:60], "empty translation"))
                continue
            filled += 1
            for bad, good in FORBIDDEN.items():
                if bad in value:
                    problems.append((shared.stem, key[:60], f"uses {bad!r}, prefer {good!r}"))

    # Same English string on two pages but two different translations is the
    # classic failure mode of translating pages in parallel. Report it, but do
    # not fail the build: some words legitimately differ by context.
    seen = {}
    for page in pages:
        source = SRC / f"{page.stem}.{LANG}.json"
        if not source.exists():
            continue
        for key, value in json.loads(source.read_text(encoding="utf-8")).items():
            if value.strip():
                seen.setdefault(key, {}).setdefault(value, []).append(page.stem)

    conflicts = {key: values for key, values in seen.items() if len(values) > 1}

    for key in orphaned_common:
        problems.append(("_common", key[:60], "COMMON key missing from every shared table"))

    print(f"pages: {len(pages)}   keys: {total}   translated: {filled}")
    if conflicts:
        print(f"\ninconsistent across pages: {len(conflicts)}")
        for key, values in sorted(conflicts.items())[:15]:
            rendered = " | ".join(f"{v} ({', '.join(pages[:3])})" for v, pages in values.items())
            print(f"  {key[:48]:48} {rendered[:80]}")
    if problems:
        print(f"\nproblems: {len(problems)}\n")
        for page, key, why in problems[:80]:
            print(f"  {page:22} {why:38} {key}")
        if len(problems) > 80:
            print(f"  … and {len(problems) - 80} more")
        return 1

    print("all checks passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
