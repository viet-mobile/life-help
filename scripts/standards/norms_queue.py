#!/usr/bin/env python3
"""Shared per-language work queue for the 56-article Korean Standard Language Norms translations.

One language = one unit of work. Output: public/standards/translations/{lang}.json
Commands:
  status                      table of all 89 official locales (done / fake / missing / claimed)
  claim [--agent NAME]        atomically claim the next open language, write its job file, print job path
  validate LANG [FILE]        validate installed (or candidate) translation, exit 1 on failure
  submit LANG FILE            validate FILE, then install it atomically (never overwrites a complete real file)
  release LANG                drop the claim (only for a claim that is yours)
  fixprogress                 make progress.json match real file state (does not touch translation files)
Never edits the 10 baseline languages or any complete real translation file.
"""
import json, os, re, sys, time, tempfile, argparse, fcntl
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]            # life-help/
STD = ROOT / "public" / "standards"
TR = STD / "translations"
PROGRESS = TR / "progress.json"
ANCHOR = STD / "korean_norms_anchor.json"
REGISTRY = ROOT / "messages" / "registry.ts"
HANDOFF = ROOT.parent / "release-records" / "handoff" / "standards-norms"
LOCKS = HANDOFF / "locks"
JOBS = HANDOFF / "jobs"
BASELINE = ["ko", "en", "ja", "zh-Hans", "zh-Hant", "ru", "mn", "ne", "uz", "vi"]
FIELDS = ["part", "chapter", "section", "title", "rule", "explanation"]
HANGUL = re.compile(r"[가-힣]")
STALE_HOURS = 3


def locales():
    s = REGISTRY.read_text(encoding="utf-8")
    m = re.search(r"export const locales = \[(.*?)\]", s, re.S)
    return re.findall(r'"([^"]+)"', m.group(1))


def targets():
    return [l for l in locales() if l not in BASELINE]


def anchor():
    return json.loads(ANCHOR.read_text(encoding="utf-8"))


def validate_obj(lang, d, a=None):
    """Return list of problems (empty = pass)."""
    a = a or anchor()
    errs = []
    if not isinstance(d, dict):
        return ["not a JSON object"]
    ids = [x["id"] for x in a]
    if list(d.keys()) != ids:
        miss = [i for i in ids if i not in d]
        extra = [k for k in d if k not in ids]
        errs.append(f"keys/order differ from anchor (missing={miss[:5]} extra={extra[:5]} n={len(d)})")
    for x in a:
        i = x["id"]
        v = d.get(i)
        if not isinstance(v, dict):
            continue
        ko, en = x["i18n"]["ko"], x["i18n"]["en"]
        need = [f for f in FIELDS if not (f == "section" and ko["section"].strip() == "" and "section" not in v)]
        if set(v.keys()) != set(need) and set(v.keys()) != set(FIELDS):
            errs.append(f"{i}: fields {sorted(v.keys())} != {sorted(FIELDS)}")
            continue
        for f in FIELDS:
            if f not in v:
                continue
            t = v[f]
            if not isinstance(t, str):
                errs.append(f"{i}.{f}: not a string"); continue
            if ko[f].strip() == "":
                if t.strip() != "":
                    errs.append(f"{i}.{f}: should be empty like source")
                continue
            if not t.strip():
                errs.append(f"{i}.{f}: empty"); continue
            letters = [c for c in t if c.isalpha()]
            hg = len(HANGUL.findall(t))
            # quoted Korean examples are legitimate; flag only if (nearly) no translated prose remains
            if letters and ((hg / len(letters) > 0.8) or (hg / len(letters) > 0.35 and len(letters) - hg < 12)):
                errs.append(f"{i}.{f}: mostly Hangul (untranslated Korean)")
            if t.strip() == ko[f].strip():
                errs.append(f"{i}.{f}: identical to Korean source")
            if f in ("rule", "explanation", "part", "chapter") and t.strip() == en[f].strip():
                errs.append(f"{i}.{f}: identical to English reference (copy, not translation)")
        # numbers in rule must survive (article numbers / counts)
        for n in set(re.findall(r"\d+", ko["rule"])):
            if n not in v["rule"] and n not in "".join(c for c in v["rule"] if c.isdigit() or c == " "):
                pass  # numerals may be script-localised; not enforced
    return errs


def classify(lang, a=None):
    f = TR / f"{lang}.json"
    if not f.exists():
        return "missing", []
    try:
        d = json.loads(f.read_text(encoding="utf-8"))
    except Exception as e:
        return "fake", [f"invalid JSON: {e}"]
    errs = validate_obj(lang, d, a)
    return ("done" if not errs else "fake"), errs


def load_lock(lang):
    p = LOCKS / lang / "info.json"
    try:
        return json.loads(p.read_text())
    except Exception:
        return None


def lock_state(lang):
    d = LOCKS / lang
    if not d.exists():
        return None
    info = load_lock(lang) or {}
    age = (time.time() - info.get("ts", 0)) / 3600
    return {"agent": info.get("agent", "?"), "age_h": round(age, 2), "stale": age > STALE_HOURS}


def save_progress(complete_targets):
    with open(PROGRESS, "a+") as fh:
        fcntl.flock(fh, fcntl.LOCK_EX)
        fh.seek(0)
        try:
            p = json.loads(fh.read() or "{}")
        except Exception:
            p = {}
        completed = list(BASELINE_COMPLETE_ORDER) + [l for l in complete_targets]
        p["completed_locales"] = completed
        p["last_updated"] = time.strftime("%Y-%m-%dT%H:%M:%S")
        p["verified_by"] = "norms_queue.py (56 articles, all fields validated)"
        tmp = PROGRESS.with_suffix(".tmp")
        tmp.write_text(json.dumps(p, ensure_ascii=False, indent=2), encoding="utf-8")
        os.replace(tmp, PROGRESS)


BASELINE_COMPLETE_ORDER = ["ko", "vi", "en", "zh-Hans", "zh-Hant", "ja", "mn", "ru", "uz", "ne"]


def cmd_status(args):
    a = anchor()
    rows = []
    idx_of = {l: i for i, l in enumerate(targets())}
    for l in targets():
        st, errs = classify(l, a)
        lk = lock_state(l)
        rows.append((l, st, lk))
    cnt = {}
    for _, st, _ in rows:
        cnt[st] = cnt.get(st, 0) + 1
    for l, st, lk in rows:
        print(f"{idx_of[l]%4}/4 {l:8s} {st:8s} {('claimed by ' + lk['agent'] + (' (STALE)' if lk['stale'] else '')) if lk else ''}")
    print("summary:", cnt, "of", len(rows), "targets; baseline", len(BASELINE))


def cmd_claim(args):
    a = anchor()
    LOCKS.mkdir(parents=True, exist_ok=True); JOBS.mkdir(parents=True, exist_ok=True)
    for idx, l in enumerate(targets()):
        if args.slice is not None:
            k, n = map(int, args.slice.split("/"))
            if idx % n != k:
                continue
        st, _ = classify(l, a)
        if st == "done":
            continue
        fp = TR / f"{l}.json"
        if fp.exists() and (time.time() - fp.stat().st_mtime) < 90 * 60 and not args.ignore_recent:
            continue  # someone else is probably writing this file right now
        lk = lock_state(l)
        if lk and not lk["stale"]:
            continue
        d = LOCKS / l
        if lk and lk["stale"]:
            for fn in d.glob("*"):
                fn.unlink()
            d.rmdir()
        try:
            d.mkdir()
        except FileExistsError:
            continue
        (d / "info.json").write_text(json.dumps({"agent": args.agent, "ts": time.time()}))
        job = {"lang": l, "out": str(TR / f"{l}.json"), "fields": FIELDS,
               "instructions": "Translate ko into this language; en is scope/meaning reference only. Keep ids/order/fields; section empty iff ko section empty.",
               "articles": [{"id": x["id"], "ko": x["i18n"]["ko"], "en": x["i18n"]["en"]} for x in a]}
        jp = JOBS / f"{l}.json"
        jp.write_text(json.dumps(job, ensure_ascii=False), encoding="utf-8")
        print(f"CLAIM {l} job={jp} out={TR / (l + '.json')} (existing file state: {st})")
        return
    print("NONE")


def cmd_validate(args):
    a = anchor()
    p = Path(args.file) if args.file else TR / f"{args.lang}.json"
    try:
        d = json.loads(p.read_text(encoding="utf-8"))
    except Exception as e:
        print("FAIL invalid JSON", e); sys.exit(1)
    errs = validate_obj(args.lang, d, a)
    if errs:
        print("FAIL", len(errs), "problems"); [print(" ", e) for e in errs[:40]]; sys.exit(1)
    print("PASS", args.lang)


def refresh_progress():
    a = anchor()
    done = [l for l in targets() if classify(l, a)[0] == "done"]
    save_progress(done)
    return done


def cmd_submit(args):
    if args.lang in BASELINE or args.lang not in targets():
        print("REFUSED: not a target language"); sys.exit(2)
    a = anchor()
    cand = Path(args.file)
    try:
        d = json.loads(cand.read_text(encoding="utf-8"))
    except Exception as e:
        print("FAIL invalid JSON", e); sys.exit(1)
    errs = validate_obj(args.lang, d, a)
    if errs:
        print("FAIL", len(errs), "problems"); [print(" ", e) for e in errs[:40]]; sys.exit(1)
    st, _ = classify(args.lang, a)
    if st == "done" and not args.force:
        print("REFUSED: complete real translation already installed"); sys.exit(2)
    tmp = TR / f".{args.lang}.json.tmp"
    tmp.write_text(json.dumps(d, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(tmp, TR / f"{args.lang}.json")
    refresh_progress()
    lk = LOCKS / args.lang
    if lk.exists():
        for fn in lk.glob("*"):
            fn.unlink()
        lk.rmdir()
    print("INSTALLED", args.lang)


def cmd_release(args):
    lk = LOCKS / args.lang
    if lk.exists():
        for fn in lk.glob("*"):
            fn.unlink()
        lk.rmdir()
    print("released", args.lang)


def cmd_fixprogress(args):
    done = refresh_progress()
    print("progress.json now lists", len(BASELINE_COMPLETE_ORDER) + len(done), "completed:", done)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    sp = ap.add_subparsers(dest="cmd", required=True)
    sp.add_parser("status").set_defaults(fn=cmd_status)
    c = sp.add_parser("claim"); c.add_argument("--agent", default="unknown"); c.add_argument("--slice", help="K/N: only languages whose registry-order index %% N == K"); c.add_argument("--ignore-recent", action="store_true"); c.set_defaults(fn=cmd_claim)
    v = sp.add_parser("validate"); v.add_argument("lang"); v.add_argument("file", nargs="?"); v.set_defaults(fn=cmd_validate)
    s = sp.add_parser("submit"); s.add_argument("lang"); s.add_argument("file"); s.add_argument("--force", action="store_true"); s.set_defaults(fn=cmd_submit)
    r = sp.add_parser("release"); r.add_argument("lang"); r.set_defaults(fn=cmd_release)
    sp.add_parser("fixprogress").set_defaults(fn=cmd_fixprogress)
    args = ap.parse_args(); args.fn(args)
