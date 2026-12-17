#!/usr/bin/env python3
"""
validate.py — Validate & atomically merge a completed host-country role-models chunk.

Usage:
  /usr/bin/python3 validate.py <key>
"""

import fcntl
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
RM_COUNTRIES_DIR = ROOT / "public" / "rolemodels-data" / "countries"
SCRATCH = ROOT / "scratch" / "hybrid-rolemodels"
WORK_DIR = SCRATCH / "work"
OUT_DIR = SCRATCH / "out"
CLAIMS_DIR = SCRATCH / "claims"

HANGUL_RE = re.compile(r"[\uac00-\ud7a3]")
SCRIPT_CHECKS = {
    "pa": re.compile(r"[\u0A00-\u0A7F]"),
    "kn": re.compile(r"[\u0C80-\u0CFF]"),
}


def validate_person(p: dict, label: str, require_no_hangul: bool, script_re=None) -> list[str]:
    errs = []
    if not isinstance(p, dict):
        return [f"{label} is not an object"]
    for f in ("name", "role", "story"):
        val = p.get(f)
        if not isinstance(val, str) or not val.strip():
            errs.append(f"{label}.{f} missing or empty")
            continue
        if require_no_hangul and HANGUL_RE.search(val):
            errs.append(f"{label}.{f} contains Korean Hangul")
        if script_re and f in ("role", "story") and not script_re.search(val):
            errs.append(f"{label}.{f} missing required target script")
    return errs


def main():
    if len(sys.argv) < 2:
        print("Usage: validate.py <key>")
        sys.exit(1)
    key = sys.argv[1]
    wp = WORK_DIR / f"{key}.json"
    op = OUT_DIR / f"{key}.json"
    if not wp.exists():
        print(f"ERR {key}: missing work file {wp}")
        sys.exit(1)
    if not op.exists():
        print(f"ERR {key}: missing out file {op}")
        sys.exit(1)

    work = json.loads(wp.read_text(encoding="utf-8"))
    out = json.loads(op.read_text(encoding="utf-8"))
    if not isinstance(out, list):
        print(f"ERR {key}: output must be a JSON array")
        sys.exit(1)

    task_type = work["task_type"]
    slug = work["slug"]
    errs: list[str] = []

    if task_type == "rm_tr":
        lang = work["lang"]
        script_re = SCRIPT_CHECKS.get(lang)
        expected = {e["code"]: e for e in work["entries"]}
        got_by_code = {e.get("code"): e for e in out if isinstance(e, dict) and e.get("code")}
        missing = [c for c in expected if c not in got_by_code]
        if missing:
            errs.append(f"missing codes ({len(missing)}): {missing[:5]}")
        for code, src in expected.items():
            if code not in got_by_code:
                continue
            row = got_by_code[code]
            for g in ("male", "female"):
                if g in src:
                    if g not in row:
                        errs.append(f"{code}.{g} missing")
                    else:
                        errs.extend(validate_person(row[g], f"{code}.{g}", True, script_re))
        if errs:
            print(f"ERR {key}: " + "; ".join(errs[:10]))
            sys.exit(1)

        with open(SCRATCH / "merge.lock", "w") as lf:
            fcntl.flock(lf, fcntl.LOCK_EX)
            cdir = RM_COUNTRIES_DIR / slug
            cdir.mkdir(parents=True, exist_ok=True)
            ko_items = json.loads((cdir / "ko.json").read_text(encoding="utf-8"))
            lp = cdir / f"{lang}.json"
            cur = {x["code"]: x for x in json.loads(lp.read_text(encoding="utf-8"))} if lp.exists() else {}
            for code, row in got_by_code.items():
                if code in expected:
                    clean = {"code": code}
                    for g in ("male", "female"):
                        if g in expected[code] and g in row:
                            clean[g] = {f: row[g][f].strip() for f in ("name", "role", "story")}
                    cur[code] = clean
            ordered = [cur[it["code"]] for it in ko_items if it["code"] in cur]
            lp.write_text(json.dumps(ordered, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    elif task_type == "rm_ko":
        host_code = work.get("host_code", "")
        valid_codes = {o["code"] for o in work["origins"]}
        if len(out) < 5:
            errs.append(f"too few entries ({len(out)}); expected >= 5")
        seen = set()
        clean_list = []
        for idx, row in enumerate(out):
            if not isinstance(row, dict) or not row.get("code"):
                errs.append(f"row[{idx}] missing code")
                continue
            c = row["code"]
            if c == host_code or c not in valid_codes:
                errs.append(f"row[{idx}] invalid code {c}")
                continue
            if c in seen:
                errs.append(f"duplicate code {c}")
                continue
            seen.add(c)
            if "male" not in row and "female" not in row:
                errs.append(f"{c}: must have male or female")
                continue
            clean = {"code": c}
            for g in ("male", "female"):
                if g in row and row[g] is not None:
                    e = validate_person(row[g], f"{c}.{g}", False, None)
                    errs.extend(e)
                    if not e:
                        clean[g] = {f: row[g][f].strip() for f in ("name", "role", "story")}
            clean_list.append(clean)
        if errs:
            print(f"ERR {key}: " + "; ".join(errs[:10]))
            sys.exit(1)

        with open(SCRATCH / "merge.lock", "w") as lf:
            fcntl.flock(lf, fcntl.LOCK_EX)
            cdir = RM_COUNTRIES_DIR / slug
            cdir.mkdir(parents=True, exist_ok=True)
            (cdir / "ko.json").write_text(json.dumps(clean_list, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    else:
        print(f"ERR {key}: unknown task_type {task_type}")
        sys.exit(1)

    cp = CLAIMS_DIR / f"{key}.lock"
    if cp.exists():
        cp.unlink()
    print(f"OK {key}")


if __name__ == "__main__":
    main()
