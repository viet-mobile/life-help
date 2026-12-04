#!/usr/bin/python3
"""merge.py [locale ...] -> merge validated chunks into public/daily-tips/templates/<locale>.json (all locales if none given).
Keeps every already-valid published item; only fills/overwrites invalid or missing ones. Refuses while the API job runs."""
import fcntl, json, os, sys
from common import *
if api_job_running(): print("SKIP: translate_master_templates.py still running"); sys.exit(0)
os.makedirs(WORK, exist_ok=True)
lk = open(f"{WORK}/merge.lock", "w"); fcntl.flock(lk, fcntl.LOCK_EX)
items = src_items(); smap = {it["id"]: it for it in items}
for l in (sys.argv[1:] or locales()):
    pub = published(l); added = 0
    for n in range(NCHUNKS):
        if not os.path.exists(ok_path(l, n)): continue
        for k, v in json.load(open(out_path(l, n), encoding="utf-8")).items():
            if item_error(l, smap[k], pub.get(k)) is not None and item_error(l, smap[k], v) is None:
                pub[k] = {f: v[f].strip() for f in FIELDS}; added += 1
    if not added: continue
    ordered = {it["id"]: pub[it["id"]] for it in items if it["id"] in pub}
    tmp = pub_path(l) + ".tmp"
    json.dump(ordered, open(tmp, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    os.replace(tmp, pub_path(l))
    print(f"merged {l}: +{added} -> {len(ordered)}/336")
