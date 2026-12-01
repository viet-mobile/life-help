#!/usr/bin/env python3
"""Per-language work queue: translate the English glosses shown under Korean situational-dialogue text.
Source: scripts/dialogues/dlg_source.json (476 items: key, ko, en, kind). Output per language: public/dialogue-i18n/{lang}.json  {key: text}.
Commands: status | claim --agent N [--slice K/N] | validate LANG [FILE] | submit LANG FILE | release LANG
ko and en are not targets (ko is the source, en already exists in code)."""
import json, os, re, sys, time, argparse
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
SRC = json.loads((ROOT / "scripts/dialogues/dlg_source.json").read_text(encoding="utf-8"))
OUT = ROOT / "public" / "dialogue-i18n"
H = ROOT.parent / "release-records" / "handoff" / "dialogue-i18n"
LOCKS, JOBS = H / "locks", H / "jobs"
HANGUL = re.compile(r"[가-힣]")
STALE_HOURS = 3

def targets():
    s = (ROOT / "messages/registry.ts").read_text(encoding="utf-8")
    m = re.search(r"export const locales = \[(.*?)\]", s, re.S)
    return [l for l in re.findall(r'"([^"]+)"', m.group(1)) if l not in ("ko", "en")]

def validate_obj(d):
    if not isinstance(d, dict): return ["not an object"]
    keys = [x["key"] for x in SRC]
    errs = []
    if list(d.keys()) != keys:
        errs.append(f"keys differ: missing={[k for k in keys if k not in d][:5]} extra={[k for k in d if k not in keys][:5]} n={len(d)}")
    for x in SRC:
        t = d.get(x["key"])
        if t is None: continue
        if not isinstance(t, str) or not t.strip(): errs.append(f"{x['key']}: empty"); continue
        letters = [c for c in t if c.isalpha()]
        if letters and len(HANGUL.findall(t)) / len(letters) > 0.35: errs.append(f"{x['key']}: Hangul left")
        if t.strip() == x["ko"].strip(): errs.append(f"{x['key']}: identical to Korean")
        if t.strip() == x["en"].strip() and len(x["en"].split()) > 3: errs.append(f"{x['key']}: identical to English (not translated)")
    return errs

def state(l):
    f = OUT / f"{l}.json"
    if not f.exists(): return "missing"
    try: return "done" if not validate_obj(json.loads(f.read_text(encoding="utf-8"))) else "fake"
    except Exception: return "fake"

def lock_state(l):
    p = LOCKS / l / "info.json"
    if not (LOCKS / l).exists(): return None
    try: i = json.loads(p.read_text())
    except Exception: i = {}
    age = (time.time() - i.get("ts", 0)) / 3600
    return {"agent": i.get("agent", "?"), "stale": age > STALE_HOURS}

def rmlock(l):
    d = LOCKS / l
    if d.exists():
        for f in d.glob("*"): f.unlink()
        d.rmdir()

def cmd_status(a):
    cnt = {}
    for i, l in enumerate(targets()):
        st = state(l); lk = lock_state(l); cnt[st] = cnt.get(st, 0) + 1
        print(f"{i%4}/4 {l:8s} {st:8s} {('claimed by ' + lk['agent']) if lk else ''}")
    print("summary:", cnt, "of", len(targets()))

def cmd_claim(a):
    LOCKS.mkdir(parents=True, exist_ok=True); JOBS.mkdir(parents=True, exist_ok=True); OUT.mkdir(parents=True, exist_ok=True)
    for i, l in enumerate(targets()):
        if a.slice:
            k, n = map(int, a.slice.split("/"))
            if i % n != k: continue
        if state(l) == "done": continue
        fp = OUT / f"{l}.json"
        if fp.exists() and time.time() - fp.stat().st_mtime < 90 * 60: continue
        lk = lock_state(l)
        if lk and not lk["stale"]: continue
        if lk: rmlock(l)
        try: (LOCKS / l).mkdir()
        except FileExistsError: continue
        (LOCKS / l / "info.json").write_text(json.dumps({"agent": a.agent, "ts": time.time()}))
        jp = JOBS / f"{l}.json"
        jp.write_text(json.dumps({"lang": l, "out": str(fp), "instructions": "Translate each item's ko context into natural spoken/written language; en is the meaning reference. Output {key: translation} with all keys in order.", "items": SRC}, ensure_ascii=False), encoding="utf-8")
        print(f"CLAIM {l} job={jp} out={fp}"); return
    print("NONE")

def cmd_validate(a):
    p = Path(a.file) if a.file else OUT / f"{a.lang}.json"
    try: d = json.loads(p.read_text(encoding="utf-8"))
    except Exception as e: print("FAIL invalid JSON", e); sys.exit(1)
    e = validate_obj(d)
    if e: print("FAIL", len(e)); [print(" ", x) for x in e[:30]]; sys.exit(1)
    print("PASS", a.lang)

def cmd_submit(a):
    if a.lang not in targets(): print("REFUSED: not a target"); sys.exit(2)
    try: d = json.loads(Path(a.file).read_text(encoding="utf-8"))
    except Exception as e: print("FAIL invalid JSON", e); sys.exit(1)
    e = validate_obj(d)
    if e: print("FAIL", len(e)); [print(" ", x) for x in e[:30]]; sys.exit(1)
    if state(a.lang) == "done" and not a.force: print("REFUSED: complete translation already installed"); sys.exit(2)
    OUT.mkdir(parents=True, exist_ok=True)
    tmp = OUT / f".{a.lang}.tmp"; tmp.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8"); os.replace(tmp, OUT / f"{a.lang}.json")
    rmlock(a.lang); print("INSTALLED", a.lang)

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); sp = ap.add_subparsers(dest="c", required=True)
    sp.add_parser("status").set_defaults(f=cmd_status)
    c = sp.add_parser("claim"); c.add_argument("--agent", default="?"); c.add_argument("--slice"); c.set_defaults(f=cmd_claim)
    v = sp.add_parser("validate"); v.add_argument("lang"); v.add_argument("file", nargs="?"); v.set_defaults(f=cmd_validate)
    s = sp.add_parser("submit"); s.add_argument("lang"); s.add_argument("file"); s.add_argument("--force", action="store_true"); s.set_defaults(f=cmd_submit)
    r = sp.add_parser("release"); r.add_argument("lang"); r.set_defaults(f=lambda a: (rmlock(a.lang), print("released", a.lang)))
    x = ap.parse_args(); x.f(x)
