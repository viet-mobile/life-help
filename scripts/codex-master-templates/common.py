"""Shared paths/rules for the stage-1 master-template queue (336 templates x 88 locales), worked by Codex (Deck)."""
import json, os, re, subprocess, sys
ROOT = "/Users/juboklee/life-project/life-help"
WORK = f"{ROOT}/scratch/codex-master-templates"
TPL = f"{ROOT}/public/daily-tips/templates"
SRC = f"{TPL}/ko_336.json"
CHUNK = 16                      # 336 -> 21 chunks of 16
NCHUNKS = 21
FIELDS = ("title", "summary", "principle", "example", "actionItem")
PH = re.compile(r"\{[a-z_]+\}")
HANGUL = re.compile(r"[가-힣]")
sys.path.insert(0, f"{ROOT}/scripts")
from daily_openai_pipeline import SCRIPT_CHECKS  # same script checks as translate_master_templates.py
FIRST = ["en", "zh-Hans", "zh-Hant", "ja", "vi", "th", "id", "ms", "tl", "es", "pt", "fr", "de", "ru"]

def locales():
    src = open(f"{ROOT}/messages/registry.ts", encoding="utf-8").read()
    m = re.search(r"export const locales\s*=\s*\[(.*?)\]", src, re.S)
    allv = [l for l in re.findall(r'"([A-Za-z-]+)"', m.group(1)) if l != "ko"]
    return [l for l in FIRST if l in allv] + [l for l in allv if l not in FIRST]

def src_items(): return json.load(open(SRC, encoding="utf-8"))
def chunk_ids(n): return [it["id"] for it in src_items()[n*CHUNK:(n+1)*CHUNK]]
def src_path(n): return f"{WORK}/src/c{n:02d}.json"
def out_path(l, n): return f"{WORK}/out/{l}/c{n:02d}.json"
def ok_path(l, n): return f"{WORK}/out/{l}/c{n:02d}.ok"
def lock_path(l, n): return f"{WORK}/claims/{l}/c{n:02d}.lock"
def pub_path(l): return f"{TPL}/{l}.json"

def item_error(l, s, o):
    """None if o is a valid translation of template s into locale l (same rules as translate_master_templates.py)."""
    if not isinstance(o, dict) or set(o) != set(FIELDS): return f"fields must be exactly {FIELDS}"
    for f in FIELDS:
        v = o[f]
        if not isinstance(v, str) or not v.strip(): return f"{f}: empty"
        if HANGUL.search(v): return f"{f}: Hangul left"
        if sorted(PH.findall(s[f])) != sorted(PH.findall(v)):
            return f"{f}: placeholders differ (need {sorted(PH.findall(s[f]))}, got {sorted(PH.findall(v))})"
        if v.strip() == s[f].strip(): return f"{f}: identical to source"
    pat = SCRIPT_CHECKS.get(l)
    if pat and not re.search(pat, f"{o['title']} {o['summary']}"): return f"title/summary not in {l} script"
    return None

def published(l):
    try: return json.load(open(pub_path(l), encoding="utf-8"))
    except Exception: return {}

def chunk_done_in_pub(l, n, pub=None):
    pub = published(l) if pub is None else pub
    smap = {it["id"]: it for it in src_items()}
    return all(item_error(l, smap[i], pub.get(i)) is None for i in chunk_ids(n))

def api_job_running():
    """The API-based translate_master_templates.py holds results in memory and rewrites every locale file at exit; never merge while it runs."""
    return subprocess.run(["pgrep", "-f", "translate_master_templates.py"], capture_output=True).returncode == 0
