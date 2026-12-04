#!/usr/bin/python3
"""validate.py <country> <locale> <part> -> OK / FAIL reason. On OK writes the .ok marker; when parts a+b are both OK,
assembles public/.../profiles/<locale>.json (URL vars copied verbatim) unless a valid file already exists."""
import json, os, sys
from common import *
c, l, p = sys.argv[1:4]
def fail(m): print("FAIL", m); sys.exit(1)
kp = ko_prof(c); src = part_src(kp, p)
try: out = json.load(open(out_path(c, l, p), encoding="utf-8"))
except Exception as e: fail(f"unreadable json: {e}")
if not isinstance(out, dict) or set(out) != set(src): fail(f"top-level keys must be {sorted(src)}")
if p == "a":
    if not isinstance(out["vars"], dict) or set(out["vars"]) != set(TEXT_VARS): fail(f"vars keys must be exactly {TEXT_VARS}")
    for k in TEXT_VARS:
        e = text_error(l, src["vars"][k], out["vars"][k], f"vars.{k}")
        if e: fail(e)
    if not any(ch.isdigit() for ch in out["vars"]["emergency"]) and any(ch.isdigit() for ch in src["vars"]["emergency"]): fail("vars.emergency: numbers lost")
su, ou = src["unique_30"], out["unique_30"]
if not isinstance(ou, dict) or list(ou) != list(su): fail(f"unique_30 ids differ: missing {sorted(set(su)-set(ou or {}))[:3]}")
for uid, s in su.items():
    e = item_error(l, s, ou[uid], uid)
    if e: fail(e)
open(ok_path(c, l, p), "w").write("ok")
try: os.remove(lock_path(c, l, p))
except FileNotFoundError: pass
if not all(os.path.exists(ok_path(c, l, q)) for q in PARTS): print("OK"); sys.exit(0)
if pub_valid(c, l, kp): print("OK (already published by the other side)"); sys.exit(0)
A = json.load(open(out_path(c, l, "a"), encoding="utf-8")); B = json.load(open(out_path(c, l, "b"), encoding="utf-8"))
vars_ = {k: A["vars"][k].strip() for k in TEXT_VARS}
for k in URL_VARS: vars_[k] = kp["vars"][k]
uni = {**A["unique_30"], **B["unique_30"]}
uni = {u["id"]: {f: uni[u["id"]][f].strip() for f in FIELDS} for u in kp["unique_30"][:30]}
os.makedirs(os.path.dirname(pub_path(c, l)), exist_ok=True)
tmp = pub_path(c, l) + ".codex.tmp"
json.dump({"vars": vars_, "unique_30": uni}, open(tmp, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
os.replace(tmp, pub_path(c, l))
print("OK assembled", pub_path(c, l))
