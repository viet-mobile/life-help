"""Stage-3 queue for Codex (Deck): translate each country's hybrid profile (13 text vars + 30 unique items) into 88 locales.
Works the country list BACKWARDS so it meets the API job (translate_country_profiles.py, which goes forwards) in the middle.
Output is the same file the API job writes: public/daily-tips/countries/<slug>/profiles/<locale>.json (the API job skips valid files)."""
import json, os, re, sys
ROOT = "/Users/juboklee/life-project/life-help"
WORK = f"{ROOT}/scratch/codex-country-profiles"
PUB = f"{ROOT}/public/daily-tips/countries"
VISA = f"{ROOT}/lib/visa/data/visa-info.json"
FIELDS = ("title", "summary", "principle", "example", "actionItem")
URL_VARS = ("portal", "gov_url", "tax_url", "health_url", "transit_url", "labor_url", "consumer_url")
TEXT_VARS = ("name", "city", "currency", "emergency", "gov", "tax_id", "tax_org", "health", "transit",
             "labor_org", "consumer_org", "telecom", "pay")
HANGUL = re.compile(r"[가-힣]")
URL = re.compile(r"https?://[^\s)\"'<>가-힣]+")
sys.path.insert(0, f"{ROOT}/scripts")
from daily_openai_pipeline import SCRIPT_CHECKS, load_locales

def locales(): return [l for l in load_locales()[0] if l != "ko"]
def countries():
    """Reverse of the API job's order (visa-info.json order, korea excluded)."""
    s = [e["slug"] for e in json.load(open(VISA, encoding="utf-8")) if e.get("slug") != "korea"]
    return [c for c in reversed(s) if os.path.exists(f"{PUB}/{c}/profile_ko.json")]
def ko_prof(c): return json.load(open(f"{PUB}/{c}/profile_ko.json", encoding="utf-8"))
def pub_path(c, l): return f"{PUB}/{c}/profiles/{l}.json"
def out_path(c, l, p): return f"{WORK}/out/{c}/{l}/{p}.json"
def ok_path(c, l, p): return f"{WORK}/out/{c}/{l}/{p}.ok"
def lock_path(c, l, p): return f"{WORK}/claims/{c}/{l}/{p}.lock"
PARTS = ("a", "b")   # a = 13 vars + u-items 1..15, b = u-items 16..30

def part_src(kp, p):
    items = kp["unique_30"][:30]
    sel = items[:15] if p == "a" else items[15:30]
    d = {"unique_30": {u["id"]: {f: u[f] for f in FIELDS} for u in sel}}
    if p == "a": d = {"vars": {k: kp["vars"][k] for k in TEXT_VARS}, **d}
    return d

def text_error(l, s, v, where):
    if not isinstance(v, str) or not v.strip(): return f"{where}: empty"
    if HANGUL.search(v): return f"{where}: Hangul left"
    return None

def item_error(l, s, o, uid):
    if not isinstance(o, dict) or set(o) != set(FIELDS): return f"{uid}: fields must be exactly {FIELDS}"
    for f in FIELDS:
        e = text_error(l, s[f], o[f], f"{uid}.{f}")
        if e: return e
    joined = " ".join(o[f] for f in FIELDS)
    for u in URL.findall(" ".join(s[f] for f in FIELDS)):
        if u.rstrip(".,") not in joined: return f"{uid}: URL lost: {u}"
    for num in set(re.findall(r"(?<![\d,.])(?:11[0-9]|9[0-9]{2,4}|1[0-9]{3,4}|10[0-9]{2,3})(?![\d,.])", s["example"] + s["actionItem"])):
        if num not in joined: return f"{uid}: number {num} lost"
    pat = SCRIPT_CHECKS.get(l)
    if pat and not re.search(pat, f"{o['title']} {o['summary']}"): return f"{uid}: title/summary not in {l} script"
    return None

def pub_valid(c, l, kp=None):
    """Same acceptance rule as the API job's is_valid_locale_profile (so either side's file counts as done)."""
    try: d = json.load(open(pub_path(c, l), encoding="utf-8"))
    except Exception: return False
    kp = kp or ko_prof(c)
    dv, du = d.get("vars"), d.get("unique_30")
    if not isinstance(dv, dict) or not isinstance(du, dict): return False
    for k in TEXT_VARS:
        v = dv.get(k)
        if not isinstance(v, str) or not v.strip() or HANGUL.search(v): return False
    pat = SCRIPT_CHECKS.get(l)
    for u in kp["unique_30"][:30]:
        it = du.get(u["id"])
        if not isinstance(it, dict): return False
        for f in FIELDS:
            v = it.get(f)
            if not isinstance(v, str) or not v.strip() or HANGUL.search(v): return False
        if pat and not re.search(pat, f"{it.get('title','')} {it.get('summary','')}"): return False
    return True
