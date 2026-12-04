#!/usr/bin/python3
"""claim.py [--lang L] -> 'CLAIM <locale> <n> <srcpath> <outpath>' + compact Korean JSON, or 'NONE'.
claim.py --peek -> MORE/NONE.   claim.py --release <locale> <n>"""
import os, sys, time
from common import *
LOCK_TTL = 25 * 60
def free(l, n, pub):
    if os.path.exists(ok_path(l, n)) or chunk_done_in_pub(l, n, pub): return False
    lk = lock_path(l, n)
    return not (os.path.exists(lk) and time.time() - os.path.getmtime(lk) < LOCK_TTL)
def take(l, n):
    lk = lock_path(l, n); os.makedirs(os.path.dirname(lk), exist_ok=True)
    try:
        if os.path.exists(lk): os.remove(lk)
        os.close(os.open(lk, os.O_CREAT | os.O_EXCL | os.O_WRONLY)); return True
    except FileExistsError: return False
a = sys.argv[1:]
if a and a[0] == "--release":
    try: os.remove(lock_path(a[1], int(a[2])))
    except FileNotFoundError: pass
    sys.exit(0)
peek = bool(a and a[0] == "--peek")
lang = a[a.index("--lang") + 1] if "--lang" in a else None
for l in ([lang] if lang else locales()):
    pub = published(l)
    for n in range(NCHUNKS):
        if free(l, n, pub):
            if peek: print("MORE"); sys.exit(0)
            if take(l, n):
                os.makedirs(os.path.dirname(out_path(l, n)), exist_ok=True)
                print(f"CLAIM {l} {n} {src_path(n)} {out_path(l, n)}")
                print(open(src_path(n), encoding="utf-8").read().strip())
                sys.exit(0)
print("NONE")
