#!/usr/bin/python3
"""validate.py <locale> <n> -> OK / FAIL reason. On OK writes the .ok marker, then merges into public/daily-tips/templates/<locale>.json
unless the API job translate_master_templates.py is still running (then merge later with merge.py)."""
import json, os, sys
from common import *
l, n = sys.argv[1], int(sys.argv[2])
def fail(m): print("FAIL", m); sys.exit(1)
src = json.load(open(src_path(n), encoding="utf-8"))
try: out = json.load(open(out_path(l, n), encoding="utf-8"))
except Exception as e: fail(f"unreadable json: {e}")
if not isinstance(out, dict): fail("not an object")
if list(out) != list(src): fail(f"keys differ: missing {sorted(set(src)-set(out))[:3]} extra {sorted(set(out)-set(src))[:3]}")
for k, s in src.items():
    e = item_error(l, s, out[k])
    if e: fail(f"{k}: {e}")
open(ok_path(l, n), "w").write("ok")
try: os.remove(lock_path(l, n))
except FileNotFoundError: pass
if api_job_running(): print("OK (merge deferred)"); sys.exit(0)
import subprocess
r = subprocess.run(["/usr/bin/python3", os.path.join(os.path.dirname(os.path.abspath(__file__)), "merge.py"), l], capture_output=True, text=True)
print("OK", r.stdout.strip())
