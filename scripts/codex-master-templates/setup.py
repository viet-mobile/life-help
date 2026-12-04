#!/usr/bin/python3
"""Split ko_336.json into 21 compact source chunks (id -> 5 fields)."""
import json, os
from common import *
os.makedirs(f"{WORK}/src", exist_ok=True)
items = src_items(); assert len(items) == 336, len(items)
for n in range(NCHUNKS):
    part = {it["id"]: {f: it[f] for f in FIELDS} for it in items[n*CHUNK:(n+1)*CHUNK]}
    json.dump(part, open(src_path(n), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print("setup OK", NCHUNKS, "chunks")
