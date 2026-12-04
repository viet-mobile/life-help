import json,sys,ast
out,pre,src=sys.argv[1],sys.argv[2],sys.argv[3]
rows=ast.literal_eval("["+open(src,encoding="utf-8").read()+"]")
F=["title","summary","principle","example","actionItem"]
d=dict((pre+r[0],dict(zip(F,r[1:]))) for r in rows)
open(out,"w",encoding="utf-8").write(json.dumps(d,ensure_ascii=False,separators=(",",":")))
