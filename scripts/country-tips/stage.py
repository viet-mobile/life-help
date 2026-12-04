#!/usr/bin/python3
"""stage.py add <outpath>   : append pipe-separated lines (id|title|summary|principle|example|actionItem) from stdin to <outpath>.stage
   stage.py build <outpath> : convert <outpath>.stage into compact JSON at <outpath> and remove the stage file"""
import json, os, sys
from common import FIELDS
mode, p = sys.argv[1], sys.argv[2]
st = p + ".stage"
os.makedirs(os.path.dirname(p), exist_ok=True)
if mode == "add":
    data = sys.stdin.read().strip("\n")
    with open(st, "a", encoding="utf-8") as f:
        f.write(data + "\n")
elif mode == "reset":
    if os.path.exists(st): os.remove(st)
else:
    d = dict()
    for ln in open(st, encoding="utf-8").read().strip().split("\n"):
        a = ln.split("|")
        if len(a) != 6: sys.exit("bad line: " + ln[:60])
        d[a[0]] = dict(zip(FIELDS, a[1:]))
    open(p, "w", encoding="utf-8").write(json.dumps(d, ensure_ascii=False, separators=(",", ":")))
    os.remove(st)
