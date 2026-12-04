#!/usr/bin/python3
"""claim.py -> 'CLAIM <country> <locale> <part> <outpath>' + compact Korean JSON, or 'NONE'.
claim.py --peek -> MORE/NONE.   claim.py --release <country> <locale> <part>"""
import json, os, sys, time
from common import *
LOCK_TTL = 25 * 60
def free(c, l, p):
    if os.path.exists(ok_path(c, l, p)): return False
    lk = lock_path(c, l, p)
    return not (os.path.exists(lk) and time.time() - os.path.getmtime(lk) < LOCK_TTL)
def take(c, l, p):
    lk = lock_path(c, l, p); os.makedirs(os.path.dirname(lk), exist_ok=True)
    try:
        if os.path.exists(lk): os.remove(lk)
        os.close(os.open(lk, os.O_CREAT | os.O_EXCL | os.O_WRONLY)); return True
    except FileExistsError: return False
a = sys.argv[1:]
if os.path.exists(f"{WORK}/CLOSED") and not (a and a[0] == "--release"):
    print("NONE"); sys.exit(0)   # 2026-12-04: v1-only queue retired (Gold v2 structure); use the v2 queue
if a and a[0] == "--release":
    try: os.remove(lock_path(a[1], a[2], a[3]))
    except FileNotFoundError: pass
    sys.exit(0)
peek = bool(a and a[0] == "--peek")
for c in countries():
    kp = ko_prof(c)
    for l in locales():
        if pub_valid(c, l, kp): continue
        for p in PARTS:
            if free(c, l, p):
                if peek: print("MORE"); sys.exit(0)
                if take(c, l, p):
                    os.makedirs(os.path.dirname(out_path(c, l, p)), exist_ok=True)
                    print(f"CLAIM {c} {l} {p} {out_path(c, l, p)}")
                    print(json.dumps(part_src(kp, p), ensure_ascii=False, separators=(",", ":")))
                    sys.exit(0)
print("NONE")
