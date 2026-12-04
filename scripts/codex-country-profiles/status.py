#!/usr/bin/python3
import os, glob
from common import *
cs = countries(); L = locales(); done = 0; full = 0
for c in cs:
    kp = ko_prof(c); n = sum(pub_valid(c, l, kp) for l in L); done += n; full += n == len(L)
mine = len(glob.glob(f"{WORK}/out/*/*/b.ok"))
print(f"stage3 profiles: {done}/{len(cs)*len(L)} pairs valid, {full}/{len(cs)} countries complete; Codex finished parts b: {mine}")
