#!/usr/bin/env python3
"""
claim.py — Unified $0-API Codex work-queue claimer for Gold v2 Architecture.
Priority order:
  1. tpl__{lang}__c{0..2}: Translate 166 institutional master templates (tpl-101..tpl-266) into 88 languages ONCE.
  2. ko_v2__{slug}: Upgrade each country's profile_ko.json to 120 factual vars + unique_100 (preserving 20 vars + u-001..u-030).
  3. prof__{slug}__{lang}: Translate missing factual vars + unique items into profiles/{lang}.json (preserving existing translations).

Usage:
  /usr/bin/python3 claim.py --peek
  /usr/bin/python3 claim.py <worker_id>
"""

import fcntl
import json
import re
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
sys.path.insert(0, str(ROOT / "scripts" / "template-pipeline"))
from daily_openai_pipeline import load_locales
from schema_120_vars import CORE_20_VARS, FACTUAL_100_VARS

PUB = ROOT / "public" / "daily-tips" / "countries"
TPL_DIR = ROOT / "public" / "daily-tips" / "templates"
TPL_266_DIR = ROOT / "public" / "daily-tips" / "templates_266"
VISA_PATH = ROOT / "lib" / "visa" / "data" / "visa-info.json"
SCRATCH = ROOT / "scratch" / "hybrid-claude-tips"
CLAIMS_DIR = SCRATCH / "claims"
WORK_DIR = SCRATCH / "work"
LOCK_TTL = 5 * 60

FIELDS = ("title", "summary", "principle", "example", "actionItem")
TEXT_VARS_20 = (
    "name", "city", "currency", "emergency",
    "gov", "tax_id", "tax_org", "health", "transit",
    "labor_org", "consumer_org", "telecom", "pay",
)
PLACEHOLDER_RE = re.compile(r"\{[a-z_]+\}")
SCRIPT_NOTES = {
    "pa": "CRITICAL: Write Punjabi strictly in Gurmukhi script (ਪੰਜਾਬੀ, U+0A00-U+0A7F). NEVER use Shahmukhi/Arabic.",
    "kn": "CRITICAL: Write Kannada strictly in Kannada script (ಕನ್ನಡ, U+0C80-U+0CFF).",
}


def next_task(now: float, peek: bool, worker_id: str, lang_names: dict[str, str]) -> str:
    raw_locales, _ = load_locales()
    target_locales = [l for l in raw_locales if l != "ko"]
    ko_266 = json.loads((TPL_DIR / "ko_266.json").read_text(encoding="utf-8"))
    inst_items = [x for x in ko_266 if x.get("tier") == "institutional"]

    # Priority 1: Master 166 institutional templates (3 chunks of ~56 items per language)
    chunks = [inst_items[0:56], inst_items[56:112], inst_items[112:166]]
    for lang in target_locales:
        tfile = TPL_266_DIR / f"{lang}.json"
        ex = json.loads(tfile.read_text(encoding="utf-8")) if tfile.exists() else {}
        for ci, batch in enumerate(chunks):
            missing = [it for it in batch if it["id"] not in ex]
            if not missing:
                continue
            key = f"tpl__{lang}__c{ci}"
            cp = CLAIMS_DIR / f"{key}.lock"
            if cp.exists() and (now - cp.stat().st_mtime < LOCK_TTL):
                continue
            if peek:
                return key
            cp.write_text(f"{worker_id} {int(now)}\n", encoding="utf-8")
            payload = {
                "task_type": "tpl",
                "key": key,
                "lang": lang,
                "lang_name": lang_names.get(lang, lang),
                "script_note": SCRIPT_NOTES.get(lang, f"Write strictly in {lang_names.get(lang, lang)}. Preserve ALL {{placeholder}} tokens verbatim. Zero Hangul."),
                "items": {
                    it["id"]: {
                        "placeholders": {f: PLACEHOLDER_RE.findall(it[f]) for f in FIELDS},
                        **{f: it[f] for f in FIELDS},
                    }
                    for it in missing
                },
            }
            (WORK_DIR / f"{key}.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
            return key

    visa_slugs = [e["slug"] for e in json.loads(VISA_PATH.read_text(encoding="utf-8")) if e.get("slug") != "korea"]

    # Priority 2: Upgrade country profile_ko.json to 120 factual vars + unique_100 (Korean authoring)
    for slug in visa_slugs:
        pfile = PUB / slug / "profile_ko.json"
        if not pfile.exists():
            continue
        pk = json.loads(pfile.read_text(encoding="utf-8"))
        has_100_vars = all(k in pk.get("vars", {}) for k in FACTUAL_100_VARS)
        has_100_u = isinstance(pk.get("unique_100"), list) and len(pk["unique_100"]) >= 100
        if has_100_vars and has_100_u:
            continue
        key = f"ko_v2__{slug}"
        cp = CLAIMS_DIR / f"{key}.lock"
        if cp.exists() and (now - cp.stat().st_mtime < LOCK_TTL):
            continue
        if peek:
            return key
        cp.write_text(f"{worker_id} {int(now)}\n", encoding="utf-8")
        payload = {
            "task_type": "ko_v2",
            "key": key,
            "slug": slug,
            "existing_vars": pk.get("vars", {}),
            "missing_vars_schema": {k: desc for k, desc in FACTUAL_100_VARS.items() if k not in pk.get("vars", {})},
            "existing_unique_count": len(pk.get("unique_100") or pk.get("unique_30") or []),
            "need_unique_ids": [f"u-{i:03d}" for i in range(len(pk.get("unique_100") or pk.get("unique_30") or []) + 1, 101)],
        }
        (WORK_DIR / f"{key}.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
        return key

    # Priority 3: Translate country profiles (120 vars + unique_100, preserving existing translations)
    for slug in visa_slugs:
        pfile = PUB / slug / "profile_ko.json"
        if not pfile.exists():
            continue
        pk = json.loads(pfile.read_text(encoding="utf-8"))
        pdir = PUB / slug / "profiles"
        is_v2_ko = isinstance(pk.get("unique_100"), list) and len(pk["unique_100"]) >= 100
        u_src = pk["unique_100"][:100] if is_v2_ko else pk.get("unique_30", [])[:30]
        needed_vars = list(TEXT_VARS_20) + ([k for k in FACTUAL_100_VARS] if is_v2_ko else [])

        for lang in target_locales:
            lp = pdir / f"{lang}.json"
            ex = json.loads(lp.read_text(encoding="utf-8")) if lp.exists() else {}
            ex_vars = ex.get("vars", {})
            ex_u = ex.get("unique_100") or ex.get("unique_30") or {}
            miss_vars = {k: pk["vars"][k] for k in needed_vars if k not in ex_vars and k in pk.get("vars", {})}
            miss_u = {u["id"]: {f: u[f] for f in FIELDS} for u in u_src if u["id"] not in ex_u}
            if not miss_vars and not miss_u:
                continue
            key = f"prof__{slug}__{lang}"
            cp = CLAIMS_DIR / f"{key}.lock"
            if cp.exists() and (now - cp.stat().st_mtime < LOCK_TTL):
                continue
            if peek:
                return key
            cp.write_text(f"{worker_id} {int(now)}\n", encoding="utf-8")
            payload = {
                "task_type": "prof",
                "key": key,
                "slug": slug,
                "lang": lang,
                "lang_name": lang_names.get(lang, lang),
                "script_note": SCRIPT_NOTES.get(lang, f"Write strictly in {lang_names.get(lang, lang)}. Zero Hangul."),
                "vars": miss_vars,
                "unique": miss_u,
            }
            (WORK_DIR / f"{key}.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
            return key

    return "NONE"


def main():
    CLAIMS_DIR.mkdir(parents=True, exist_ok=True)
    WORK_DIR.mkdir(parents=True, exist_ok=True)
    _, lang_names = load_locales()
    peek = "--peek" in sys.argv
    worker_id = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("--") else "d"
    with open(SCRATCH / "queue.lock", "w") as lf:
        fcntl.flock(lf, fcntl.LOCK_EX)
        print(next_task(time.time(), peek, worker_id, lang_names))


if __name__ == "__main__":
    main()
