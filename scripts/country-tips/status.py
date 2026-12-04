#!/usr/bin/python3
import os
from common import *
L = locales(); total = len(L) * len(COUNTRIES) * NCHUNKS
done = sum(os.path.exists(ok_path(c, l, n)) for l in L for c in COUNTRIES for n in range(NCHUNKS))
files = sum(os.path.exists(final_path(c, l)) for l in L for c in COUNTRIES)
print(f"chunks {done}/{total}  files {files}/{len(L) * len(COUNTRIES)}  languages {len(L)}")
