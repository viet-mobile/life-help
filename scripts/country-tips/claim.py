#!/usr/bin/python3
"""claim.py [--lang L] [--country C]  -> prints 'CLAIM country locale n srcpath outpath' or 'NONE'.   claim.py --release country locale n"""
import os, sys, time
from common import *
LOCK_TTL = 25 * 60
def free(c, l, n):
    if os.path.exists(ok_path(c, l, n)): return False
    lk = lock_path(c, l, n)
    if os.path.exists(lk) and time.time() - os.path.getmtime(lk) < LOCK_TTL: return False
    return True
def take(c, l, n):
    lk = lock_path(c, l, n)
    os.makedirs(os.path.dirname(lk), exist_ok=True)
    try:
        if os.path.exists(lk): os.remove(lk)
        fd = os.open(lk, os.O_CREAT | os.O_EXCL | os.O_WRONLY); os.close(fd); return True
    except FileExistsError:
        return False
a = sys.argv[1:]
if a and a[0] == "--peek":   # NONE when nothing is claimable (no lock is taken)
    for l in locales():
        for c in COUNTRIES:
            for n in range(NCHUNKS):
                if free(c, l, n): print("MORE"); sys.exit(0)
    print("NONE"); sys.exit(0)
if a and a[0] == "--release":
    try: os.remove(lock_path(a[1], a[2], int(a[3])))
    except FileNotFoundError: pass
    sys.exit(0)
lang = a[a.index("--lang") + 1] if "--lang" in a else None
country = a[a.index("--country") + 1] if "--country" in a else None
for l in ([lang] if lang else locales()):
    for c in ([country] if country else COUNTRIES):
        if os.path.exists(final_path(c, l)) and all(os.path.exists(ok_path(c, l, n)) for n in range(NCHUNKS)): continue
        for n in range(NCHUNKS):
            if free(c, l, n) and take(c, l, n):
                sp = src_path(c, n)
                print(f"CLAIM {c} {l} {n} {sp} {out_path(c, l, n)}")
                print(open(sp, encoding="utf-8").read().strip())
                sys.exit(0)
print("NONE")
