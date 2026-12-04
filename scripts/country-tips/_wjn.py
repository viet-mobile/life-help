import json,sys,ast,os
# usage: _wjn.py <outpath> <id-prefix> <rows1> [rows2 ...]  (rows files are deleted after a successful write)
out,pre,srcs=sys.argv[1],sys.argv[2],sys.argv[3:]
txt="".join(open(s,encoding="utf-8").read() for s in srcs)
rows=ast.literal_eval("["+txt+"]")
F=["title","summary","principle","example","actionItem"]
d=dict((pre+r[0],dict(zip(F,r[1:]))) for r in rows)
os.makedirs(os.path.dirname(out),exist_ok=True)
open(out,"w",encoding="utf-8").write(json.dumps(d,ensure_ascii=False,separators=(",",":")))
for s in srcs: os.remove(s)
