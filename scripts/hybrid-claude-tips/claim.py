#!/usr/bin/env python3
"""
claim.py — Atomic work-queue claimer for Claude subscription CLI workers ($0 API cost).
Prioritizes nearly-complete countries (e.g. 85-87/88 missing pa/kn) first, then remaining pairs.

Usage:
  /usr/bin/python3 claim.py --peek
  /usr/bin/python3 claim.py <worker_id>
"""

import fcntl
import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
from daily_openai_pipeline import load_locales

PUB = ROOT / "public" / "daily-tips" / "countries"
VISA_PATH = ROOT / "lib" / "visa" / "data" / "visa-info.json"
SCRATCH = ROOT / "scratch" / "hybrid-claude-tips"
CLAIMS_DIR = SCRATCH / "claims"
WORK_DIR = SCRATCH / "work"
LOCK_TTL = 4 * 60  # 4 minutes: hybrid profile takes ~1 min; reclaim orphaned locks fast

TEXT_VARS = (
    "name", "city", "currency", "emergency",
    "gov", "tax_id", "tax_org", "health", "transit",
    "labor_org", "consumer_org", "telecom", "pay",
)
FIELDS = ("title", "summary", "principle", "example", "actionItem")

SCRIPT_NOTES = {
    "pa": "CRITICAL: Write Punjabi strictly in Gurmukhi script (ਪੰਜਾਬੀ, U+0A00-U+0A7F). NEVER use Shahmukhi/Arabic script.",
    "kn": "CRITICAL: Write Kannada strictly in Kannada script (ಕನ್ನಡ, U+0C80-U+0CFF).",
}


def build_pending_queue() -> list[tuple[int, str, str]]:
    raw_locales, _ = load_locales()
    target_locales = [l for l in raw_locales if l != "ko"]
    visa_slugs = [e["slug"] for e in json.loads(VISA_PATH.read_text(encoding="utf-8")) if e.get("slug") != "korea"]
    buckets: list[tuple[int, str, str]] = []
    for slug in visa_slugs:
        p_ko = PUB / slug / "profile_ko.json"
        if not p_ko.exists():
            continue
        pdir = PUB / slug / "profiles"
        done_set = {p.stem for p in pdir.glob("*.json") if p.stat().st_size > 200} if pdir.exists() else set()
        miss = [l for l in target_locales if l not in done_set]
        if not miss:
            continue
        # Prioritize countries closest to 88/88 first (highest done_count first)
        prio = -len(done_set)
        for lang in miss:
            buckets.append((prio, slug, lang))
    buckets.sort(key=lambda x: (x[0], x[1], x[2]))
    return buckets


def main():
    CLAIMS_DIR.mkdir(parents=True, exist_ok=True)
    WORK_DIR.mkdir(parents=True, exist_ok=True)
    _, lang_names = load_locales()

    peek = "--peek" in sys.argv
    worker_id = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("--") else "w1"
    now = time.time()

    lock_file = SCRATCH / "queue.lock"
    with open(lock_file, "w") as lf:
        fcntl.flock(lf, fcntl.LOCK_EX)
        for _, slug, lang in build_pending_queue():
            out_path = PUB / slug / "profiles" / f"{lang}.json"
            if out_path.exists() and out_path.stat().st_size > 200:
                continue
            claim_path = CLAIMS_DIR / f"{slug}__{lang}.lock"
            if claim_path.exists():
                if now - claim_path.stat().st_mtime < LOCK_TTL:
                    continue
            if peek:
                print(f"{slug}__{lang}")
                return
            claim_path.write_text(f"{worker_id} {int(now)}\n", encoding="utf-8")
            ko_prof = json.loads((PUB / slug / "profile_ko.json").read_text(encoding="utf-8"))
            payload = {
                "slug": slug,
                "lang": lang,
                "lang_name": lang_names.get(lang, lang),
                "script_note": SCRIPT_NOTES.get(lang, f"Write strictly in {lang_names.get(lang, lang)} native script. Zero Korean Hangul."),
                "vars": {k: ko_prof["vars"][k] for k in TEXT_VARS},
                "unique_30": {u["id"]: {f: u[f] for f in FIELDS} for u in ko_prof["unique_30"][:30]},
            }
            work_path = WORK_DIR / f"{slug}__{lang}.json"
            work_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
            print(f"{slug}__{lang}")
            return
        print("NONE")


if __name__ == "__main__":
    main()
