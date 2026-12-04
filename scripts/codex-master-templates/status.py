#!/usr/bin/python3
"""status.py -> per-locale valid templates in the published file, plus validated-but-unmerged chunks."""
import os
from common import *
items = src_items(); tot = 0; full = 0; pend = 0
for l in locales():
    pub = published(l)
    v = sum(1 for it in items if item_error(l, it, pub.get(it["id"])) is None)
    p = sum(1 for n in range(NCHUNKS) if os.path.exists(ok_path(l, n)) and not chunk_done_in_pub(l, n, pub))
    tot += v; full += v == 336; pend += p
print(f"stage1 templates: {tot}/{336*len(locales())} valid items, {full}/{len(locales())} locales complete, {pend} validated chunks awaiting merge"
      + (" (API job running: merge deferred)" if api_job_running() else ""))
