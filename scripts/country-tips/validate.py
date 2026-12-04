#!/usr/bin/python3
"""validate.py country locale n  -> OK / FAIL reason. On OK writes the .ok marker and assembles the final file when all 12 chunks are OK."""
import json, os, re, sys
from common import *
c, l, n = sys.argv[1], sys.argv[2], int(sys.argv[3])
def fail(msg):
    print("FAIL", msg); sys.exit(1)
src = json.load(open(src_path(c, n), encoding="utf-8"))
try: out = json.load(open(out_path(c, l, n), encoding="utf-8"))
except Exception as e: fail(f"unreadable json: {e}")
if not isinstance(out, dict): fail("not an object")
if list(out) != list(src): fail(f"keys differ: missing {sorted(set(src)-set(out))[:3]} extra {sorted(set(out)-set(src))[:3]}")
hangul = re.compile(r"[가-힣]")
url = re.compile(r"https?://[^\s)\"'<>\uac00-\ud7a3]+")
for k, s in src.items():
    o = out[k]
    if not isinstance(o, dict) or set(o) != set(FIELDS): fail(f"{k}: fields must be exactly {FIELDS}")
    for f in FIELDS:
        v = o[f]
        if not isinstance(v, str) or not v.strip(): fail(f"{k}.{f}: empty")
        if v.strip() == s[f].strip() and l != "ko": fail(f"{k}.{f}: identical to the Korean source")
        h = len(hangul.findall(v))
        if h > max(6, 0.04 * len(v)): fail(f"{k}.{f}: Korean text left ({h} Hangul chars)")
    for u in url.findall(" ".join([s["example"], s["actionItem"], s["summary"], s["principle"]])):
        if u.rstrip(".,") not in " ".join(o[f] for f in FIELDS): fail(f"{k}: URL lost: {u}")
    # emergency / hotline numbers (3-5 digit standalone codes) must survive
    for num in set(re.findall(r"(?<![\d,.])(?:11[0-9]|9[0-9]{2,4}|1[0-9]{3,4}|10[0-9]{2,3})(?![\d,.])", s["example"] + s["actionItem"])):
        if num not in " ".join(o[f] for f in FIELDS): fail(f"{k}: number {num} lost")
open(ok_path(c, l, n), "w").write("ok")
try: os.remove(lock_path(c, l, n))
except FileNotFoundError: pass
if all(os.path.exists(ok_path(c, l, i)) for i in range(NCHUNKS)):
    merged = {}
    for i in range(NCHUNKS): merged.update(json.load(open(out_path(c, l, i), encoding="utf-8")))
    assert len(merged) == 366
    os.makedirs(os.path.dirname(final_path(c, l)), exist_ok=True)
    tmp = final_path(c, l) + ".tmp"
    json.dump(merged, open(tmp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    os.replace(tmp, final_path(c, l))
    print("OK assembled", final_path(c, l)); sys.exit(0)
print("OK")
