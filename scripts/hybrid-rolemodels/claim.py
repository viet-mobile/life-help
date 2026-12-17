#!/usr/bin/env python3
"""
claim.py — Work-queue claimer for 189 Host-Country Role Models DB.

Priority order:
  1. rm_tr__{slug}__{lang}__c{i}: Translate existing host-country ko.json into all 88 non-ko locales.
  2. rm_ko__{slug}: Author verified real-world foreign male/female role models ko.json for each host country.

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
sys.path.insert(0, str(ROOT / "scripts" / "hybrid-claude-tips"))
from daily_openai_pipeline import load_locales

VISA_PATH = ROOT / "lib" / "visa" / "data" / "visa-info.json"
RM_GLOBAL_KO = ROOT / "public" / "rolemodels-data" / "ko.json"
RM_COUNTRIES_DIR = ROOT / "public" / "rolemodels-data" / "countries"
SCRATCH = ROOT / "scratch" / "hybrid-rolemodels"
CLAIMS_DIR = SCRATCH / "claims"
WORK_DIR = SCRATCH / "work"
LOCK_TTL = 5 * 60
TR_CHUNK_SIZE = 40

SCRIPT_NOTES = {
    "pa": "CRITICAL: Write Punjabi strictly in Gurmukhi script (ਪੰਜਾਬੀ, U+0A00-U+0A7F). NEVER use Shahmukhi/Arabic.",
    "kn": "CRITICAL: Write Kannada strictly in Kannada script (ಕನ್ನಡ, U+0C80-U+0CFF).",
}


def next_task(now: float, peek: bool, worker_id: str, lang_names: dict[str, str], target_locales: list[str]) -> str:
    visa_list = json.loads(VISA_PATH.read_text(encoding="utf-8"))
    non_kr = [e for e in visa_list if e.get("slug") and e.get("slug") != "korea"]

    # Priority 1: Translate missing locales for hosts that already have ko.json
    for entry in non_kr:
        slug = entry["slug"]
        ko_path = RM_COUNTRIES_DIR / slug / "ko.json"
        if not ko_path.exists():
            continue
        ko_items = json.loads(ko_path.read_text(encoding="utf-8"))
        if not ko_items:
            continue

        for lang in target_locales:
            lp = RM_COUNTRIES_DIR / slug / f"{lang}.json"
            ex_items = json.loads(lp.read_text(encoding="utf-8")) if lp.exists() else []
            ex_by_code = {x["code"]: x for x in ex_items if isinstance(x, dict) and "code" in x}
            missing = [it for it in ko_items if it["code"] not in ex_by_code]
            if not missing:
                continue

            for ci in range(0, len(missing), TR_CHUNK_SIZE):
                batch = missing[ci : ci + TR_CHUNK_SIZE]
                key = f"rm_tr__{slug}__{lang}__c{ci // TR_CHUNK_SIZE}"
                cp = CLAIMS_DIR / f"{key}.lock"
                if cp.exists() and (now - cp.stat().st_mtime < LOCK_TTL):
                    continue
                if peek:
                    return key
                cp.write_text(f"{worker_id} {int(now)}\n", encoding="utf-8")
                payload = {
                    "task_type": "rm_tr",
                    "key": key,
                    "slug": slug,
                    "lang": lang,
                    "lang_name": lang_names.get(lang, lang),
                    "script_note": SCRIPT_NOTES.get(
                        lang,
                        f"Write strictly in {lang_names.get(lang, lang)}. Romanize/localize person names into target script/English as appropriate. Zero Hangul [가-힣].",
                    ),
                    "entries": batch,
                }
                (WORK_DIR / f"{key}.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
                return key

    # Priority 2: Author ko.json for remaining host countries
    global_origins = json.loads(RM_GLOBAL_KO.read_text(encoding="utf-8"))
    origin_list = [{"code": x["code"], "country_ko": x["country"]} for x in global_origins]

    for entry in non_kr:
        slug = entry["slug"]
        ko_path = RM_COUNTRIES_DIR / slug / "ko.json"
        if ko_path.exists():
            continue
        key = f"rm_ko__{slug}"
        cp = CLAIMS_DIR / f"{key}.lock"
        if cp.exists() and (now - cp.stat().st_mtime < LOCK_TTL):
            continue
        if peek:
            return key
        cp.write_text(f"{worker_id} {int(now)}\n", encoding="utf-8")
        payload = {
            "task_type": "rm_ko",
            "key": key,
            "slug": slug,
            "host_name_ko": entry.get("name", slug),
            "host_name_en": entry.get("nameEn", slug),
            "host_code": entry.get("countryCode", ""),
            "origins": [o for o in origin_list if o["code"] != entry.get("countryCode", "")],
            "vetting_rules": [
                "Each entry: {code, male?: {name, role, story}, female?: {name, role, story}}.",
                "Select ONLY real-world, verifiable notable figures born in or from `code` who immigrated to / built their career or succeeded in `host_name_en`.",
                "NEVER fabricate people. Only include origin countries (`code`) where genuine, verifiable immigrant/diaspora figures in `host_name_en` exist (aim for broad coverage across all 189 origin countries where real figures exist).",
                "STRICTLY EXCLUDE: transgender, homosexual/gay/lesbian, politicians (current/former elected/appointed), religious leaders/clergy, criminals, anyone in major public scandals/controversies, or marital infidelity.",
                "Prefer respected scientists, doctors, engineers, educators, artists, musicians, writers, athletes, entrepreneurs, or humanitarian contributors.",
                "Write `role` and `story` in natural, respectful Korean (~2-3 sentences for story). For `name`, write `한국어 음차 (원어/영문 표기)` or standard Korean format matching existing ko.json.",
            ],
        }
        (WORK_DIR / f"{key}.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
        return key

    return "NONE"


def main():
    if "--help" in sys.argv or "-h" in sys.argv:
        print(__doc__.strip())
        return
    CLAIMS_DIR.mkdir(parents=True, exist_ok=True)
    WORK_DIR.mkdir(parents=True, exist_ok=True)
    raw_locales, lang_names = load_locales()
    target_locales = [l for l in raw_locales if l != "ko"]
    peek = "--peek" in sys.argv
    worker_id = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("--") else "r"
    with open(SCRATCH / "queue.lock", "w") as lf:
        fcntl.flock(lf, fcntl.LOCK_EX)
        print(next_task(time.time(), peek, worker_id, lang_names, target_locales))


if __name__ == "__main__":
    main()
