#!/usr/bin/env python3
"""
validate.py — Unified validator for Gold v2 Codex queue tasks:
  - tpl__{lang}__c{0..2} -> merges into public/daily-tips/templates_266/{lang}.json
  - ko_v2__{slug} -> merges 120 factual vars + unique_100 into profile_ko.json and re-assembles ko.json (366 items)
  - prof__{slug}__{lang} -> merges translated vars + unique items into profiles/{lang}.json
"""

import fcntl
import json
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
sys.path.insert(0, str(ROOT / "scripts" / "template-pipeline"))
sys.path.insert(0, str(Path(__file__).resolve().parent))
from daily_openai_pipeline import SCRIPT_CHECKS
from schema_120_vars import ALL_120_VARS, URL_VARS
from country_hybrid_366 import assemble_country_locale
from dedup_cache import update_cache_from_translation

PUB = ROOT / "public" / "daily-tips" / "countries"
TPL_DIR = ROOT / "public" / "daily-tips" / "templates"
TPL_266_DIR = ROOT / "public" / "daily-tips" / "templates_266"
SCRATCH = ROOT / "scratch" / "hybrid-claude-tips"
WORK_DIR = SCRATCH / "work"
OUT_DIR = SCRATCH / "out"
CLAIMS_DIR = SCRATCH / "claims"
FIELDS = ("title", "summary", "principle", "example", "actionItem")
PLACEHOLDER_RE = re.compile(r"\{[a-z_]+\}")
CATEGORIES = ("wealth", "saving", "career", "health", "travel", "problem", "shopping", "energy")


def check_lang_text(lang: str, item: dict) -> bool:
    for f in FIELDS:
        v = item.get(f)
        if not isinstance(v, str) or not v.strip() or re.search(r"[가-힣]", v):
            return False
    pat = SCRIPT_CHECKS.get(lang)
    if pat and not re.search(pat, f"{item.get('title', '')} {item.get('summary', '')}"):
        return False
    return True


def _norm_tpl(s: str) -> str:
    s = re.sub(r"\{[^}]+\}", "", s or "")
    return re.sub(r"[\s\[\]\(\)（）【】·.,:;!?\"'-]+", " ", s).strip().lower()


def validate_tpl(key: str, work: dict, cand: dict) -> None:
    lang = work["lang"]
    ko_266 = json.loads((TPL_DIR / "ko_266.json").read_text(encoding="utf-8"))
    ko_map = {x["id"]: x for x in ko_266}
    tfile = TPL_266_DIR / f"{lang}.json"
    ex = json.loads(tfile.read_text(encoding="utf-8")) if tfile.exists() else {}

    for tid, src in work["items"].items():
        d = cand.get(tid)
        if not isinstance(d, dict) or not check_lang_text(lang, d):
            raise ValueError(f"Invalid template translation for {tid}")
        for f in FIELDS:
            if sorted(PLACEHOLDER_RE.findall(ko_map[tid][f])) != sorted(PLACEHOLDER_RE.findall(d[f])):
                raise ValueError(f"Placeholder mismatch in {tid}.{f}")
        if "【】" in d["title"]:
            raise ValueError(f"Empty brackets in {tid}.title")
        ex[tid] = {f: d[f].strip() for f in FIELDS}

    # Reject generic boilerplate repeated > 2 times across templates
    from collections import Counter
    tc = Counter(_norm_tpl(v.get("title", "")) for v in ex.values())
    sc = Counter(_norm_tpl(v.get("summary", "")) for v in ex.values())
    for tid in work["items"]:
        if tc[_norm_tpl(ex[tid]["title"])] > 2 or sc[_norm_tpl(ex[tid]["summary"])] > 2:
            raise ValueError(f"Boilerplate/duplicate template detected for {tid}")

    ordered = {x["id"]: ex[x["id"]] for x in ko_266 if x["id"] in ex}
    tfile.write_text(json.dumps(ordered, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def validate_ko_v2(key: str, work: dict, cand: dict) -> None:
    slug = work["slug"]
    pfile = PUB / slug / "profile_ko.json"
    pk = json.loads(pfile.read_text(encoding="utf-8"))
    merged_vars = {**pk.get("vars", {}), **(cand.get("vars") or {})}
    for k in ALL_120_VARS:
        val = merged_vars.get(k, "")
        if not isinstance(val, str) or not val.strip():
            raise ValueError(f"Missing var {k}")
        if k in URL_VARS and not (val.startswith("https://") or val.startswith("http://")):
            raise ValueError(f"Invalid URL var {k}: {val}")

    base_u = list(pk.get("unique_100") or pk.get("unique_30") or [])
    by_id = {u["id"]: u for u in base_u}
    for item in cand.get("unique_items", []):
        uid = item.get("id")
        if not uid:
            continue
        if item.get("category") not in CATEGORIES:
            item["category"] = "problem"
        for f in FIELDS:
            if not isinstance(item.get(f), str) or not item[f].strip():
                raise ValueError(f"Missing {f} in {uid}")
        href = item.get("relatedHref", "")
        if not (isinstance(href, str) and href.startswith("http")):
            item["relatedHref"] = merged_vars["gov_url"]
        by_id[uid] = item

    full_u = [by_id[f"u-{i:03d}"] for i in range(1, 101) if f"u-{i:03d}" in by_id]
    if len(full_u) < 100:
        raise ValueError(f"Expected 100 unique items, got {len(full_u)}")

    pk["vars"] = merged_vars
    pk["unique_100"] = full_u
    pfile.write_text(json.dumps(pk, ensure_ascii=False, indent=2), encoding="utf-8")
    assemble_country_locale(slug, "ko", write_legacy_overlay=False)


def validate_prof(key: str, work: dict, cand: dict) -> None:
    slug, lang = work["slug"], work["lang"]
    pk = json.loads((PUB / slug / "profile_ko.json").read_text(encoding="utf-8"))
    lp = PUB / slug / "profiles" / f"{lang}.json"
    lp.parent.mkdir(parents=True, exist_ok=True)
    lock_path = lp.parent / f".{lang}.lock"
    with open(lock_path, "w") as lf:
        fcntl.flock(lf, fcntl.LOCK_EX)
        ex = json.loads(lp.read_text(encoding="utf-8")) if lp.exists() else {}

        merged_vars = {**ex.get("vars", {}), **(work.get("cached_vars") or {})}
        for k in work.get("vars", {}):
            val = (cand.get("vars") or {}).get(k, "")
            if not isinstance(val, str) or not val.strip() or re.search(r"[가-힣]", val):
                raise ValueError(f"Invalid var {k}")
            merged_vars[k] = val.strip()
        for uk in URL_VARS:
            if uk in pk.get("vars", {}):
                merged_vars[uk] = pk["vars"][uk]

        merged_u = {**(ex.get("unique_100") or ex.get("unique_30") or {})}
        cached_u = work.get("cached_u_fields") or {}
        for uid, hit_fields in cached_u.items():
            if uid not in work.get("unique", {}) and isinstance(hit_fields, dict) and check_lang_text(lang, hit_fields):
                merged_u[uid] = {f: hit_fields[f].strip() for f in FIELDS}

        for uid, req_fields in work.get("unique", {}).items():
            d = (cand.get("unique") or {}).get(uid)
            if not isinstance(d, dict):
                raise ValueError(f"Invalid unique item {uid}")
            combined = {**(cached_u.get(uid) or {}), **{f: d[f].strip() for f in req_fields if isinstance(d.get(f), str)}}
            if not check_lang_text(lang, combined):
                raise ValueError(f"Invalid unique item {uid}")
            merged_u[uid] = {f: combined[f].strip() for f in FIELDS}

        out_obj = {"vars": merged_vars}
        if len(merged_u) >= 100:
            out_obj["unique_100"] = merged_u
        else:
            out_obj["unique_30"] = merged_u
        tmp = lp.parent / f".{lang}.{os.getpid()}.tmp"
        tmp.write_text(json.dumps(out_obj, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        os.replace(tmp, lp)

    ko_u_map = {u["id"]: u for u in (pk.get("unique_100") or pk.get("unique_30") or []) if isinstance(u, dict) and u.get("id")}
    update_cache_from_translation(lang, pk.get("vars", {}), cand.get("vars") or {}, ko_u_map, cand.get("unique") or {})


def main():
    if len(sys.argv) < 2:
        print("ERR: missing key")
        sys.exit(1)
    key = sys.argv[1]
    wfile = WORK_DIR / f"{key}.json"
    ofile = OUT_DIR / f"{key}.json"
    if not wfile.exists() or not ofile.exists():
        print(f"ERR: missing work/out file for {key}")
        sys.exit(1)
    try:
        work = json.loads(wfile.read_text(encoding="utf-8"))
        cand = json.loads(ofile.read_text(encoding="utf-8"))
        ttype = work["task_type"]
        if ttype == "tpl":
            validate_tpl(key, work, cand)
        elif ttype == "ko_v2":
            validate_ko_v2(key, work, cand)
        elif ttype == "prof":
            validate_prof(key, work, cand)
        else:
            raise ValueError(f"Unknown task_type: {ttype}")
    except Exception as e:
        print(f"ERR {key}: {e}")
        sys.exit(1)

    cp = CLAIMS_DIR / f"{key}.lock"
    if cp.exists():
        cp.unlink()
    print(f"OK {key}")


if __name__ == "__main__":
    main()
