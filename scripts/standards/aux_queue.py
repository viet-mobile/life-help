#!/usr/bin/env python3
"""Queue for aux translations (clk list only). claim --agent N | status | submit LANG FILE | release LANG.
Skips languages marked by deck (locks/aux-{lang}.deck) and never touches deck-owned languages."""
import json, os, sys, time, argparse
import aux_common as c, validate_aux
src = validate_aux.src
LOCKS = c.HANDOFF / "locks"; JOBS = c.HANDOFF / "aux-jobs"; MINE = c.HANDOFF / "aux-locks"
def state(l):
    f = c.AUX / f"{l}.json"
    if not f.exists(): return "missing"
    return "done" if not validate_aux.run(l) else "fake"
def lk(l):
    p = MINE / l / "info.json"
    if not (MINE / l).exists(): return None
    try: i = json.loads(p.read_text())
    except Exception: i = {}
    return {"agent": i.get("agent", "?"), "stale": (time.time() - i.get("ts", 0)) > 3 * 3600}
def rm(l):
    d = MINE / l
    if d.exists():
        for f in d.glob("*"): f.unlink()
        d.rmdir()
def status(a):
    cnt = {}
    for l in c.split()["clk"]:
        s = state(l); x = lk(l); cnt[s] = cnt.get(s, 0) + 1
        print(f"{l:8s} {s:8s} {('claimed by ' + x['agent']) if x else ''}")
    print("summary:", cnt, "of", len(c.split()["clk"]))
def claim(a):
    MINE.mkdir(parents=True, exist_ok=True); JOBS.mkdir(parents=True, exist_ok=True); c.AUX.mkdir(parents=True, exist_ok=True)
    for l in c.split()["clk"]:
        if state(l) == "done": continue
        if (LOCKS / f"aux-{l}.deck").exists(): continue
        f = c.AUX / f"{l}.json"
        if f.exists() and time.time() - f.stat().st_mtime < 90 * 60: continue
        x = lk(l)
        if x and not x["stale"]: continue
        if x: rm(l)
        try: (MINE / l).mkdir()
        except FileExistsError: continue
        (MINE / l / "info.json").write_text(json.dumps({"agent": a.agent, "ts": time.time()}))
        jp = JOBS / f"{l}.json"
        jp.write_text(json.dumps({"lang": l, "out": str(f), "instructions": "Output {key: translation} for every item, same order. ko is authoritative; en is a meaning reference (empty when none). Keep Korean example words, jamo, ~, numbering, quotes. Never copy English or Korean as the whole value.", "items": src}, ensure_ascii=False), encoding="utf-8")
        print(f"CLAIM {l} job={jp} out={f}"); return
    print("NONE")
def submit(a):
    if a.lang not in c.split()["clk"]: print("REFUSED: not a clk language"); sys.exit(2)
    e = validate_aux.run(a.lang, a.file)
    if e: print("FAIL", len(e)); [print(" ", x) for x in e[:30]]; sys.exit(1)
    if state(a.lang) == "done" and not a.force: print("REFUSED: already installed"); sys.exit(2)
    d = json.loads(open(a.file, encoding="utf-8").read())
    out = {"wordMeanings": {}, "noteTranslations": {}, "examples": {}}
    # installed file keeps the flat validated map under _flat for validation plus the structured view used by the UI
    for k, v in d.items():
        if k.startswith("w:"): out["wordMeanings"][k[2:]] = v
        elif k.startswith("n:"): out["noteTranslations"][k[2:]] = v
        else:
            _, aid, bi, f = k.split(":", 3); out["examples"].setdefault(aid, {}).setdefault(bi, {})[f] = v
    tmp = c.AUX / f".{a.lang}.tmp"; tmp.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8"); os.replace(tmp, c.AUX / f"{a.lang}.json")
    rm(a.lang); print("INSTALLED", a.lang)
if __name__ == "__main__":
    ap = argparse.ArgumentParser(); sp = ap.add_subparsers(dest="c", required=True)
    sp.add_parser("status").set_defaults(f=status)
    p = sp.add_parser("claim"); p.add_argument("--agent", default="?"); p.set_defaults(f=claim)
    p = sp.add_parser("submit"); p.add_argument("lang"); p.add_argument("file"); p.add_argument("--force", action="store_true"); p.set_defaults(f=submit)
    p = sp.add_parser("release"); p.add_argument("lang"); p.set_defaults(f=lambda a: (rm(a.lang), print("released", a.lang)))
    x = ap.parse_args(); x.f(x)
