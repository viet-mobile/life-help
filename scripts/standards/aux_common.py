"""Shared helpers for the aux (examples/tables/word meanings/notes) translation pipeline."""
import json, re
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
STD = ROOT / "public" / "standards"
AUX = STD / "aux"
HANDOFF = ROOT.parent / "release-records" / "handoff" / "standards-norms"
EXISTING = ["ko", "vi", "en", "ja", "zh-Hans", "zh-Hant"]
HANGUL = re.compile(r"[가-힣]")

def locales():
    s = (ROOT / "messages/registry.ts").read_text(encoding="utf-8")
    m = re.search(r"export const locales = \[(.*?)\]", s, re.S)
    return re.findall(r'"([^"]+)"', m.group(1))

def split():
    """83 targets: priority base mn ru uz ne -> clk; rest in registry order, even index -> clk, odd -> deck."""
    base = ["mn", "ru", "uz", "ne"]
    rest = [l for l in locales() if l not in EXISTING and l not in base]
    clk = base + [l for i, l in enumerate(rest) if i % 2 == 0]
    deck = [l for i, l in enumerate(rest) if i % 2 == 1]
    return {"clk": clk, "deck": deck}

def build_source():
    """Flat ordered item list: w:<word>, n:<note>, x:<articleId>:<blockIdx>:<field>."""
    a = json.loads((STD / "korean_norms_anchor.json").read_text(encoding="utf-8"))
    wm = json.loads((STD / "word_meanings.json").read_text(encoding="utf-8"))
    nt = json.loads((STD / "note_translations.json").read_text(encoding="utf-8"))
    items = []
    for w, v in wm.items():
        items.append({"key": "w:" + w, "kind": "word meaning (translate only the meaning; the word stays Korean)", "ko": v["ko"], "en": v["en"]})
    for n, v in nt.items():
        items.append({"key": "n:" + n, "kind": "table note (translate the prose; keep Korean example fragments, ~, numbering, quotes)", "ko": n, "en": v["en"]})
    seen = {}
    for x in a:
        for i, b in enumerate(x.get("structuredExamples") or []):
            if b["type"] == "table":
                for f, val in (("caption", b["caption"]),):
                    items.append({"key": f"x:{x['id']}:{i}:caption", "kind": "table caption", "ko": val, "en": ""})
                for j, h in enumerate(b["headers"]):
                    if re.search(r"[가-힣]{2,}", h):
                        items.append({"key": f"x:{x['id']}:{i}:h{j}", "kind": "table column header", "ko": h, "en": ""})
            elif b["type"] == "text":
                items.append({"key": f"x:{x['id']}:{i}:content", "kind": "rule sentence under examples (translate prose; keep Korean letters/words quoted)", "ko": b["content"], "en": ""})
    return items

def validate_obj(d, src):
    if not isinstance(d, dict): return ["not an object"]
    if all(k in d for k in ("wordMeanings", "noteTranslations", "examples")):
        flat = {}
        flat.update({"w:" + k: v for k, v in d["wordMeanings"].items()})
        flat.update({"n:" + k: v for k, v in d["noteTranslations"].items()})
        for aid, blocks in d["examples"].items():
            for bi, fields in blocks.items():
                for field, value in fields.items(): flat[f"x:{aid}:{bi}:{field}"] = value
        d = flat
    keys = [x["key"] for x in src]
    errs = []
    if list(d.keys()) != keys:
        errs.append(f"keys differ: missing={[k for k in keys if k not in d][:5]} extra={[k for k in d if k not in keys][:5]} n={len(d)}")
    for x in src:
        t = d.get(x["key"])
        if t is None: continue
        if not isinstance(t, str) or not t.strip(): errs.append(f"{x['key']}: empty"); continue
        letters = [c for c in t if c.isalpha()]
        hg = len(HANGUL.findall(t))
        if letters and (hg / len(letters) > 0.8 or (hg / len(letters) > 0.35 and len(letters) - hg < 4)):
            errs.append(f"{x['key']}: Hangul left")
        if t.strip() == x["ko"].strip(): errs.append(f"{x['key']}: identical to Korean")
        if x["en"] and t.strip() == x["en"].strip() and len(x["en"].split()) > 3: errs.append(f"{x['key']}: identical to English")
    return errs
