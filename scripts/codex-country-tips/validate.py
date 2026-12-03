#!/usr/bin/env python3
"""Validate a translated 15-item chunk and assemble final 366-key file when all 25 chunks pass."""
import json
import os
import re
import sys
from common import FIELDS, NCHUNKS, SCRIPT_CHECKS, final_path, lock_path, ok_path, out_path, src_path


def main():
    if len(sys.argv) < 4:
        print("Usage: validate.py <country> <locale> <chunk_num>", file=sys.stderr)
        sys.exit(2)
    c, l, n = sys.argv[1], sys.argv[2], int(sys.argv[3])
    sp = src_path(c, n)
    op = out_path(c, l, n)
    if not os.path.exists(op):
        print(f"FAIL: missing output {op}")
        sys.exit(1)

    src_items = json.load(open(sp, encoding="utf-8"))
    try:
        out_data = json.load(open(op, encoding="utf-8"))
    except Exception as e:
        print(f"FAIL: invalid JSON ({e})")
        sys.exit(1)

    if not isinstance(out_data, dict):
        print("FAIL: output must be a JSON object mapping id -> {title, summary, principle, example, actionItem}")
        sys.exit(1)

    errors = []
    for item in src_items:
        iid = item["id"]
        v = out_data.get(iid)
        if not isinstance(v, dict):
            errors.append(f"missing {iid}")
            continue
        for f in FIELDS:
            val = v.get(f)
            if not isinstance(val, str) or not val.strip():
                errors.append(f"{iid}.{f} empty")
                continue
            if re.search(r"[가-힣]", val):
                errors.append(f"{iid}.{f} contains Hangul")
            src_urls = re.findall(r"https?://[^\s)\]]+", item.get(f, ""))
            dst_urls = re.findall(r"https?://[^\s)\]]+", val)
            if src_urls != dst_urls:
                errors.append(f"{iid}.{f} URL mismatch")
        if l in SCRIPT_CHECKS:
            pat, sname = SCRIPT_CHECKS[l]
            if not re.search(pat, str(v.get("title", "")) + str(v.get("summary", ""))):
                errors.append(f"{iid} missing {sname} script (wrong language for locale={l})")

    if errors:
        print("FAIL: " + "; ".join(errors[:10]))
        sys.exit(1)

    open(ok_path(c, l, n), "w", encoding="utf-8").write("OK\n")
    lp = lock_path(c, l, n)
    if os.path.exists(lp):
        os.remove(lp)

    # Check if all 25 chunks are complete -> assemble final 366-key file
    if all(os.path.exists(ok_path(c, l, k)) for k in range(NCHUNKS)):
        merged = {}
        for k in range(NCHUNKS):
            merged.update(json.load(open(out_path(c, l, k), encoding="utf-8")))
        if len(merged) != 366:
            print(f"FAIL: assembled count={len(merged)} != 366")
            sys.exit(1)
        fp = final_path(c, l)
        tmp = f"{fp}.tmp.{os.getpid()}"
        os.makedirs(os.path.dirname(fp), exist_ok=True)
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(merged, f, ensure_ascii=False, indent=2)
        os.replace(tmp, fp)
        print(f"OK + ASSEMBLED {c}/{l}.json (366/366)")
    else:
        print(f"OK {c} {l} {n:02d}")


if __name__ == "__main__":
    main()
