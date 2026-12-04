#!/usr/bin/python3
"""Split each country's ko.json (366 items) into 12 source chunks the workers translate."""
import json, os
from common import *
for c in COUNTRIES:
    items = json.load(open(f"{PUB}/{c}/ko.json", encoding="utf-8"))
    assert len(items) == 366, (c, len(items))
    os.makedirs(f"{WORK}/src/{c}", exist_ok=True)
    for n in range(NCHUNKS):
        part = items[n * CHUNK:(n + 1) * CHUNK]
        slim = {it["id"]: {k: it[k] for k in FIELDS} for it in part}
        json.dump(slim, open(src_path(c, n), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("src chunks:", len(COUNTRIES) * NCHUNKS)
