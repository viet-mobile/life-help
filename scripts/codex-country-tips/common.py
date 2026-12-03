import json
import os
import re

ROOT = "/Users/juboklee/life-project/life-help"
WORK = f"{ROOT}/scratch/codex-country-tips"
PUB = f"{ROOT}/public/daily-tips/countries"
BASE_COUNTRIES = [
    "uk",
    "deutsch",
    "france",
    "espania",
    "italia",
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
CHUNK = 15          # 366 items -> 25 chunks (24 x 15 + 6)
NCHUNKS = 25
FIELDS = ["title", "summary", "principle", "example", "actionItem"]
FIRST = ["en", "zh-Hans", "zh-Hant", "ja", "vi", "th", "id", "ms", "tl", "es", "pt", "fr", "de", "ru"]


def locales():
    src = open(f"{ROOT}/messages/registry.ts", encoding="utf-8").read()
    m = re.search(r"export const locales\s*=\s*\[(.*?)\]", src, re.S)
    allv = re.findall(r'"([A-Za-z-]+)"', m.group(1))
    allv = [l for l in allv if l != "ko"]
    return [l for l in FIRST if l in allv] + [l for l in allv if l not in FIRST]


def locale_names() -> dict[str, str]:
    src = open(f"{ROOT}/messages/registry.ts", encoding="utf-8").read()
    return {
        code: f"{name} / {native}"
        for code, name, native in re.findall(
            r'\{\s*code:\s*"([^"]+)"\s*,\s*name:\s*"([^"]+)"\s*,\s*nativeName:\s*"([^"]+)"',
            src,
        )
    }


SCRIPT_CHECKS = {
    "my": (r"[\u1000-\u109f]", "Myanmar"),
    "th": (r"[\u0e00-\u0e7f]", "Thai"),
    "km": (r"[\u1780-\u17ff]", "Khmer"),
    "hi": (r"[\u0900-\u097f]", "Devanagari"),
    "ne": (r"[\u0900-\u097f]", "Devanagari"),
    "mr": (r"[\u0900-\u097f]", "Devanagari"),
    "bn": (r"[\u0980-\u09ff]", "Bengali"),
    "as": (r"[\u0980-\u09ff]", "Bengali/Assamese"),
    "pa": (r"[\u0a00-\u0a7f]", "Gurmukhi"),
    "gu": (r"[\u0a80-\u0aff]", "Gujarati"),
    "ta": (r"[\u0b80-\u0bff]", "Tamil"),
    "te": (r"[\u0c00-\u0c7f]", "Telugu"),
    "kn": (r"[\u0c80-\u0cff]", "Kannada"),
    "ml": (r"[\u0d00-\u0d7f]", "Malayalam"),
    "si": (r"[\u0d80-\u0dff]", "Sinhala"),
    "ar": (r"[\u0600-\u06ff]", "Arabic"),
    "arz": (r"[\u0600-\u06ff]", "Arabic"),
    "fa": (r"[\u0600-\u06ff]", "Arabic/Persian"),
    "ur": (r"[\u0600-\u06ff]", "Arabic/Urdu"),
    "ps": (r"[\u0600-\u06ff]", "Arabic/Pashto"),
    "sd": (r"[\u0600-\u06ff]", "Arabic/Sindhi"),
    "he": (r"[\u0590-\u05ff]", "Hebrew"),
    "am": (r"[\u1200-\u137f]", "Ethiopic"),
    "ka": (r"[\u10a0-\u10ff]", "Georgian"),
    "el": (r"[\u0370-\u03ff]", "Greek"),
    "ru": (r"[\u0400-\u04ff]", "Cyrillic"),
    "uk": (r"[\u0400-\u04ff]", "Cyrillic"),
    "bg": (r"[\u0400-\u04ff]", "Cyrillic"),
    "mn": (r"[\u0400-\u04ff]", "Cyrillic"),
    "kk": (r"[\u0400-\u04ff]", "Cyrillic"),
    "tg": (r"[\u0400-\u04ff]", "Cyrillic"),
    "mk": (r"[\u0400-\u04ff]", "Cyrillic"),
    "ja": (r"[\u3040-\u30ff]", "Japanese Kana"),
    "zh-Hans": (r"[\u4e00-\u9fff]", "CJK"),
    "zh-Hant": (r"[\u4e00-\u9fff]", "CJK"),
    "yue": (r"[\u4e00-\u9fff]", "CJK"),
}


def src_path(c, n):
    return f"{WORK}/src/{c}/c{n:02d}.json"


def out_path(c, l, n):
    return f"{WORK}/out/{c}/{l}/c{n:02d}.json"


def ok_path(c, l, n):
    return f"{WORK}/out/{c}/{l}/c{n:02d}.ok"


def lock_path(c, l, n):
    return f"{WORK}/claims/{c}/{l}/c{n:02d}.lock"


def final_path(c, l):
    return f"{PUB}/{c}/{l}.json"
