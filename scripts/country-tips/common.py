import json, os, re, glob
ROOT = "/Users/juboklee/life-project/life-help"
WORK = f"{ROOT}/scratch/country-tips"
PUB = f"{ROOT}/public/daily-tips/countries"
BASE_COUNTRIES = [
    "japan", "taiwan", "vietnam", "philippines", "thailand",
    "indonesia", "russia", "china", "us",
    "poland", "turkiye", "czechia", "hungary", "ireland",
]

def _load_countries():
    extra_file = f"{WORK}/extra_countries.json"
    extra = []
    if os.path.exists(extra_file):
        try:
            extra = [c for c in json.load(open(extra_file, encoding="utf-8")) if isinstance(c, str)]
        except Exception:
            extra = []
    seen = set(BASE_COUNTRIES)
    return BASE_COUNTRIES + [c for c in extra if c not in seen and not seen.add(c)]

COUNTRIES = _load_countries()
CHUNK = 31          # 366 items -> 12 chunks (11 x 31 + 25)
NCHUNKS = 12
FIELDS = ["title", "summary", "principle", "example", "actionItem"]
# home-market languages first, then the registry order (ko is the source and is skipped)
FIRST = ["en", "zh-Hans", "zh-Hant", "ja", "vi", "th", "id", "ms", "tl", "es", "pt", "fr", "de", "ru"]

def locales():
    src = open(f"{ROOT}/messages/registry.ts", encoding="utf-8").read()
    m = re.search(r"export const locales\s*=\s*\[(.*?)\]", src, re.S)
    allv = re.findall(r'"([A-Za-z-]+)"', m.group(1))
    allv = [l for l in allv if l != "ko"]
    return [l for l in FIRST if l in allv] + [l for l in allv if l not in FIRST]

def src_path(c, n): return f"{WORK}/src/{c}/c{n:02d}.json"
def out_path(c, l, n): return f"{WORK}/out/{c}/{l}/c{n:02d}.json"
def ok_path(c, l, n): return f"{WORK}/out/{c}/{l}/c{n:02d}.ok"
def lock_path(c, l, n): return f"{WORK}/claims/{c}/{l}/c{n:02d}.lock"
def final_path(c, l): return f"{PUB}/{c}/{l}.json"
