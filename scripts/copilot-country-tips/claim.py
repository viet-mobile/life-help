#!/usr/bin/env python3
"""Atomic work-queue claimer for Copilot (파) 15-item country-tips translation."""
import json
import os
import sys
import time
from common import COUNTRIES, NCHUNKS, final_path, locale_names, lock_path, locales, ok_path, out_path, src_path

LOCK_TTL = 1800  # 30 minutes


def is_final_done(c, l):
    p = final_path(c, l)
    if not os.path.exists(p):
        return False
    try:
        d = json.load(open(p, encoding="utf-8"))
        return isinstance(d, dict) and len(d) == 366
    except Exception:
        return False


def is_stale(lp):
    try:
        return (time.time() - os.path.getmtime(lp)) > LOCK_TTL
    except Exception:
        return False


def main():
    args = sys.argv[1:]
    if len(args) >= 4 and args[0] == "--release":
        c, l, n = args[1], args[2], int(args[3])
        lp = lock_path(c, l, n)
        if os.path.exists(lp):
            os.remove(lp)
        print(f"RELEASED {c} {l} {n:02d}")
        return

    peek = "--peek" in args
    locs = locales()
    lnames = locale_names()
    for c in COUNTRIES:
        for l in locs:
            if is_final_done(c, l):
                continue
            for n in range(NCHUNKS):
                if os.path.exists(ok_path(c, l, n)):
                    continue
                lp = lock_path(c, l, n)
                if os.path.exists(lp):
                    if is_stale(lp):
                        try:
                            os.remove(lp)
                        except FileNotFoundError:
                            pass
                    else:
                        continue
                if peek:
                    print(f"{c} {l} {n:02d}")
                    return
                os.makedirs(os.path.dirname(lp), exist_ok=True)
                try:
                    fd = os.open(lp, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
                    os.write(fd, f"{os.getpid()} {time.time()}\n".encode())
                    os.close(fd)
                except FileExistsError:
                    continue
                os.makedirs(os.path.dirname(out_path(c, l, n)), exist_ok=True)
                sp = src_path(c, n)
                lname = lnames.get(l, l)
                print(f"{c} {l} {n:02d} {sp} {out_path(c, l, n)}  # TARGET_LANGUAGE={lname}")
                print(open(sp, encoding="utf-8").read().strip())
                return
    print("NONE")


if __name__ == "__main__":
    main()
