#!/usr/bin/env python3
"""Gemini API translator for the aux (examples/tables/word meanings/notes) pipeline.
Usage: aux_api_translate.py [--langs a,b,c] [--workers 4] [--model gemini-2.5-flash]
Skips languages whose aux/{lang}.json already validates. Installs only after validate_aux passes.
Reads GEMINI_API_KEY from .env.local (never printed)."""
import json, os, re, sys, time, argparse, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor, as_completed
import aux_common as c, validate_aux

ROOT = c.ROOT
SRC = validate_aux.src
CHUNK = 50
NAMES = {}

def load_key(name="GEMINI_API_KEY"):
    if os.environ.get(name): return os.environ[name]
    for f in (ROOT / ".env.local", ROOT / ".dev.vars"):
        if f.exists():
            for l in f.read_text(encoding="utf-8").splitlines():
                if l.startswith(name + "="):
                    return l.split("=", 1)[1].strip().strip('"').strip("'")
    sys.exit(name + " missing")

PROVIDER = "gemini"
KEY = None

def call(model, prompt, tries=6):
    if PROVIDER == "anthropic":
        url, body = "https://api.anthropic.com/v1/messages", json.dumps({"model": model, "max_tokens": 16000, "messages": [{"role": "user", "content": prompt}]}).encode()
        hdr = {"Content-Type": "application/json", "x-api-key": KEY, "anthropic-version": "2023-06-01"}
        ext = lambda j: "".join(b.get("text", "") for b in j["content"])
    elif PROVIDER == "openai":
        url, body = "https://api.openai.com/v1/chat/completions", json.dumps({"model": model, "response_format": {"type": "json_object"}, "messages": [{"role": "user", "content": prompt}]}).encode()
        hdr = {"Content-Type": "application/json", "Authorization": "Bearer " + KEY}
        ext = lambda j: j["choices"][0]["message"]["content"]
    else:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        body = json.dumps({"contents": [{"parts": [{"text": prompt}]}], "generationConfig": {"temperature": 0.2, "responseMimeType": "application/json"}}).encode()
        hdr = {"Content-Type": "application/json", "x-goog-api-key": KEY}
        ext = lambda j: j["candidates"][0]["content"]["parts"][0]["text"]
    for t in range(tries):
        req = urllib.request.Request(url, data=body, headers=hdr)
        try:
            with urllib.request.urlopen(req, timeout=300) as r:
                j = json.load(r)
            txt = ext(j)
            m = re.search(r"\{.*\}", txt, re.S)
            return m.group(0) if (PROVIDER == "anthropic" and m) else txt
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 529): time.sleep(8 * (t + 1)); continue
            raise RuntimeError(f"HTTP {e.code}")
        except Exception:
            time.sleep(5 * (t + 1))
    raise RuntimeError("API failed")

def _call_gemini_legacy(model, prompt, tries=6):
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    body = json.dumps({
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.2, "responseMimeType": "application/json"},
    }).encode()
    for t in range(tries):
        req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json", "x-goog-api-key": KEY})
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                j = json.load(r)
            return j["candidates"][0]["content"]["parts"][0]["text"]
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 503): time.sleep(8 * (t + 1)); continue
            raise RuntimeError(f"HTTP {e.code}")
        except Exception:
            time.sleep(5 * (t + 1))
    raise RuntimeError("API failed")

def translate_chunk(model, lang, items):
    payload = [{"key": x["key"], "kind": x["kind"], "ko": x["ko"], "en": x["en"]} for x in items]
    prompt = (
        f"Translate Korean language-norm teaching material into the language with locale code '{lang}'.\n"
        "Korean (ko) is authoritative; en is a meaning reference (may be empty).\n"
        "Rules: translate only prose/meanings. Keep Korean example words, jamo, pronunciation notations, '~', numbering like '1.' '2.', quotes and brackets in the same places. "
        "Never leave the whole value in Korean or English. Use he/she style dual-gender wording for an unspecified person; no gender guessing. "
        "Return ONLY a JSON object mapping every input key to its translated string, same keys, no extras.\n\n"
        + json.dumps(payload, ensure_ascii=False)
    )
    last = None
    for _ in range(5):
        try:
            out = json.loads(call(model, prompt))
            if isinstance(out, list):
                m = {}
                for e in out:
                    if isinstance(e, dict):
                        if "key" in e and len(e) == 2: m[e["key"]] = [v for k, v in e.items() if k != "key"][0]
                        else: m.update(e)
                out = m
            miss = [x["key"] for x in items if not isinstance(out.get(x["key"]), str) or not out[x["key"]].strip()]
            if not miss: return {x["key"]: out[x["key"]] for x in items}
            last = f"missing {len(miss)}"
        except Exception as e:
            last = str(e)
    raise RuntimeError(f"{lang} chunk failed: {last}")

def build(d):
    out = {"wordMeanings": {}, "noteTranslations": {}, "examples": {}}
    for k, v in d.items():
        if k.startswith("w:"): out["wordMeanings"][k[2:]] = v
        elif k.startswith("n:"): out["noteTranslations"][k[2:]] = v
        else:
            _, aid, bi, f = k.split(":", 3); out["examples"].setdefault(aid, {}).setdefault(bi, {})[f] = v
    return out

def finish(model, lang, flat):
    flat = {x["key"]: flat[x["key"]] for x in SRC}
    tmp = c.AUX / f".{lang}.api.json"
    tmp.write_text(json.dumps(flat, ensure_ascii=False), encoding="utf-8")
    errs = validate_aux.run(lang, str(tmp))
    if errs:
        bad = {":".join(e.split(":")[:-1]) if e.count(":") else e for e in errs}
        bad = {e.rsplit(": ", 1)[0] for e in errs if ": " in e}
        redo = [x for x in SRC if x["key"] in bad]
        for i in range(0, len(redo), 25): flat.update(translate_chunk(model, lang, redo[i:i + 25]))
        tmp.write_text(json.dumps(flat, ensure_ascii=False), encoding="utf-8")
        errs = validate_aux.run(lang, str(tmp))
    if errs: return f"FAIL {len(errs)}: {errs[:3]}"
    dest = c.AUX / f"{lang}.json"
    if dest.exists() and not validate_aux.run(lang): tmp.unlink(); return "SKIP already valid"
    t2 = c.AUX / f".{lang}.tmp"
    t2.write_text(json.dumps(build(flat), ensure_ascii=False, indent=1), encoding="utf-8")
    os.replace(t2, dest); tmp.unlink()
    return "INSTALLED"

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--langs"); ap.add_argument("--workers", type=int, default=16); ap.add_argument("--model"); ap.add_argument("--provider", default="gemini", choices=["gemini","anthropic","openai"]); ap.add_argument("--shard", help="K/N: only languages with index%N==K")
    a = ap.parse_args()
    c.AUX.mkdir(parents=True, exist_ok=True)
    PROVIDER = a.provider
    KEY = load_key({"gemini": "GEMINI_API_KEY", "anthropic": "ANTHROPIC_API_KEY", "openai": "OPENAI_API_KEY"}[PROVIDER])
    a.model = a.model or {"gemini": "gemini-3.8-flash", "anthropic": "claude-sonnet-5-5", "openai": "gpt-5"}[PROVIDER]
    allt = c.split()["clk"] + c.split()["deck"]
    langs = a.langs.split(",") if a.langs else allt
    if a.shard:
        k, n = map(int, a.shard.split("/")); langs = [l for i, l in enumerate(langs) if i % n == k]
    todo = [l for l in langs if validate_aux.run(l)]
    print("todo", len(todo), flush=True)
    chunks = [SRC[i:i + CHUNK] for i in range(0, len(SRC), CHUNK)]
    res = {l: {} for l in todo}; left = {l: len(chunks) for l in todo}; failed = set()
    def job(l, ch):
        return l, translate_chunk(a.model, l, ch)
    with ThreadPoolExecutor(a.workers) as ex:
        fs = [ex.submit(job, l, ch) for l in todo for ch in chunks]
        for f in as_completed(fs):
            try:
                l, r = f.result()
            except Exception as e:
                m = re.match(r"(\S+) chunk", str(e)); l = m.group(1) if m else None
                print("ERROR", e, flush=True)
                if l: failed.add(l)
                continue
            res[l].update(r); left[l] -= 1
            if left[l] == 0 and l not in failed:
                print(l, finish(a.model, l, res[l]), flush=True)
    for l in failed: print("INCOMPLETE", l, flush=True)
