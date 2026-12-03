#!/usr/bin/env python3
"""
validate.py — Validates Claude CLI worker output in scratch/hybrid-claude-tips/out/{slug}__{lang}.json
and atomically writes public/daily-tips/countries/{slug}/profiles/{lang}.json.

Usage:
  /usr/bin/python3 validate.py <slug>__<lang>
"""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / "scripts" / "template-pipeline"))
from translate_country_profiles import FIELDS, TEXT_VARS, URL_VARS, is_valid_locale_profile

PUB = ROOT / "public" / "daily-tips" / "countries"
SCRATCH = ROOT / "scratch" / "hybrid-claude-tips"
OUT_DIR = SCRATCH / "out"
CLAIMS_DIR = SCRATCH / "claims"


def main():
    if len(sys.argv) < 2 or "__" not in sys.argv[1]:
        print("ERR: pass <slug>__<lang>")
        sys.exit(1)
    slug, lang = sys.argv[1].split("__", 1)
    out_file = OUT_DIR / f"{slug}__{lang}.json"
    if not out_file.exists():
        print(f"ERR: missing {out_file}")
        sys.exit(1)

    ko_prof = json.loads((PUB / slug / "profile_ko.json").read_text(encoding="utf-8"))
    try:
        cand = json.loads(out_file.read_text(encoding="utf-8"))
    except Exception as e:
        print(f"ERR: invalid JSON: {e}")
        sys.exit(1)

    if not is_valid_locale_profile(lang, ko_prof, cand):
        print(f"ERR: validation failed for {slug}__{lang} (check script/Hangul/30 items/13 vars)")
        sys.exit(1)

    merged_vars = {k: cand["vars"][k].strip() for k in TEXT_VARS}
    for uk in URL_VARS:
        merged_vars[uk] = ko_prof["vars"][uk]
    clean_unique = {
        u["id"]: {f: cand["unique_30"][u["id"]][f].strip() for f in FIELDS}
        for u in ko_prof["unique_30"][:30]
    }
    dest_dir = PUB / slug / "profiles"
    dest_dir.mkdir(parents=True, exist_ok=True)
    dest = dest_dir / f"{lang}.json"
    dest.write_text(
        json.dumps({"vars": merged_vars, "unique_30": clean_unique}, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    claim_lock = CLAIMS_DIR / f"{slug}__{lang}.lock"
    if claim_lock.exists():
        claim_lock.unlink()
    print(f"OK {slug}__{lang}")


if __name__ == "__main__":
    main()
