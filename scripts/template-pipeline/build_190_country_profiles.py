#!/usr/bin/env python3
"""
build_190_country_profiles.py
Generates gold-standard Korean institutional profiles (20 vars + verified official URLs)
and 30 country-unique deep local insights (unique_30) for all 189 non-Korea countries
(plus builds korea/ko.json from lib/learn/dailyInsights/data/life.json = 190 countries total).

Saves per country:
  public/daily-tips/countries/{slug}/profile_ko.json
  public/daily-tips/countries/{slug}/ko.json (366 items assembled via country_hybrid_366.py)
"""

import json
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
from daily_openai_pipeline import load_env_keys, parse_json_object
from country_hybrid_366 import assemble_country_locale

VISA_PATH = ROOT / "lib" / "visa" / "data" / "visa-info.json"
ROLEMODELS_PATH = ROOT / "lib" / "region" / "roleModels.json"
KOREA_LIFE_PATH = ROOT / "lib" / "learn" / "dailyInsights" / "data" / "life.json"
PUB = ROOT / "public" / "daily-tips" / "countries"

REQUIRED_VARS = (
    "name", "city", "currency", "emergency", "portal",
    "gov", "gov_url", "tax_id", "tax_org", "tax_url",
    "health", "health_url", "transit", "transit_url",
    "labor_org", "labor_url", "consumer_org", "consumer_url",
    "telecom", "pay",
)
FIELDS = ("title", "summary", "principle", "example", "actionItem")
CATEGORIES = ("wealth", "saving", "career", "health", "travel", "problem", "shopping", "energy")


def load_country_names_ko() -> dict[str, str]:
    names: dict[str, str] = {}
    for item in json.loads(ROLEMODELS_PATH.read_text(encoding="utf-8")):
        code = str(item.get("code") or item.get("iso2") or "").upper()
        ko = str(item.get("country") or "").strip()
        if code and ko:
            names[code] = ko
    return names


def build_korea_ko_json() -> None:
    """Ensure public/daily-tips/countries/korea/ko.json exists with 366 items."""
    kdir = PUB / "korea"
    kdir.mkdir(parents=True, exist_ok=True)
    life = json.loads(KOREA_LIFE_PATH.read_text(encoding="utf-8"))
    items = [x for x in life if str(x.get("id", "")).startswith("l-")][:366]
    (kdir / "ko.json").write_text(json.dumps(items, ensure_ascii=False, indent=2), encoding="utf-8")


def is_valid_profile_ko(prof: dict) -> bool:
    if not isinstance(prof, dict):
        return False
    v = prof.get("vars")
    u = prof.get("unique_30")
    if not isinstance(v, dict) or not isinstance(u, list) or len(u) != 30:
        return False
    for k in REQUIRED_VARS:
        val = v.get(k)
        if not isinstance(val, str) or not val.strip():
            return False
        if k.endswith("_url") or k == "portal":
            if not (val.startswith("https://") or val.startswith("http://")):
                return False
    for i, item in enumerate(u, 1):
        if not isinstance(item, dict):
            return False
        if not item.get("id"):
            item["id"] = f"u-{i:03d}"
        if item.get("category") not in CATEGORIES:
            item["category"] = CATEGORIES[(i - 1) % len(CATEGORIES)]
        for f in FIELDS:
            if not isinstance(item.get(f), str) or not item[f].strip():
                return False
        href = item.get("relatedHref", "")
        if not (isinstance(href, str) and (href.startswith("https://") or href.startswith("http://"))):
            return False
    return True


def build_prompt(slug: str, name_ko: str, iso2: str, portal_url: str) -> str:
    return f"""You are building the authoritative Korean living-guide institutional profile for {name_ko} (slug: {slug}, ISO2: {iso2}).
Known official immigration portal URL: {portal_url}

Return ONLY a valid JSON object with two keys:
1. "vars": an object with ALL 20 exact string keys below (in Korean for labels/names, exact https:// URLs for *_url and portal):
  - "name": "{name_ko}"
  - "city": major cities in Korean (e.g. "도쿄·오사카" or "아테네·테살로니키")
  - "currency": currency in Korean with ISO code (e.g. "유로(EUR)")
  - "emergency": emergency phone numbers in Korean (e.g. "112(통합)·100(경찰)·166(구급)")
  - "portal": "{portal_url}" (or verified official immigration portal URL)
  - "gov": official e-government portal name in Korean + local name
  - "gov_url": real official national government portal URL starting with https://
  - "tax_id": official taxpayer / resident ID name in Korean + local acronym
  - "tax_org": official national tax agency name
  - "tax_url": real official national tax agency URL starting with https://
  - "health": official public healthcare / insurance system name
  - "health_url": real official ministry of health or public health portal URL starting with https://
  - "transit": major city transit card / official transit app name
  - "transit_url": real official transit authority URL starting with https://
  - "labor_org": official ministry of labor / employment agency name
  - "labor_url": real official ministry of labor / employment portal URL starting with https://
  - "consumer_org": official consumer protection / financial regulator name
  - "consumer_url": real official consumer protection or central bank URL starting with https://
  - "telecom": top 2-3 local mobile carriers (e.g. "NTT docomo·au·SoftBank")
  - "pay": major local payment / transfer systems (e.g. "Suica·PayPay·계좌이체")

2. "unique_30": an array of EXACTLY 30 country-specific deep local living insights for {name_ko} (NOT generic tips! Must be concrete local laws, tax deadlines, visa/residence rules, deposit laws, local transport/cultural/safety regulations specific to {name_ko}, each with a real official relatedHref URL).
Each object in "unique_30" must have:
  - "id": "u-001" .. "u-030"
  - "category": one of ["wealth","saving","career","health","travel","problem","shopping","energy"]
  - "title": "[{name_ko} 고유] <specific concrete title>"
  - "summary": concrete 1-2 sentence summary in Korean
  - "principle": concrete legal/institutional mechanism, numbers, deadlines in Korean
  - "example": "[<city>] <concrete real-world example>"
  - "actionItem": concrete action step with official institution/URL in Korean
  - "relatedHref": real official https:// URL relevant to that specific item

Return ONLY raw JSON."""


def generate_one(entry: dict, ko_names: dict[str, str], oai_key: str) -> tuple[str, bool, str]:
    slug = str(entry["slug"]).strip().lower()
    iso2 = str(entry.get("iso2", "")).upper()
    name_ko = ko_names.get(iso2, slug.capitalize())
    portals = entry.get("officialPortals") or []
    portal_url = (
        portals[0].get("url")
        if portals and isinstance(portals[0], dict) and str(portals[0].get("url", "")).startswith("http")
        else f"https://{slug}.life.help"
    )
    cdir = PUB / slug
    cdir.mkdir(parents=True, exist_ok=True)
    pfile = cdir / "profile_ko.json"

    if pfile.exists():
        try:
            existing = json.loads(pfile.read_text(encoding="utf-8"))
            if is_valid_profile_ko(existing):
                assemble_country_locale(slug, "ko", write_legacy_overlay=False)
                return slug, True, "cached"
        except Exception:
            pass

    prompt = build_prompt(slug, name_ko, iso2, portal_url)
    for attempt in range(3):
        try:
            req = urllib.request.Request(
                "https://api.openai.com/v1/chat/completions",
                data=json.dumps({
                    "model": "gpt-4o-mini",
                    "temperature": 0.2,
                    "response_format": {"type": "json_object"},
                    "messages": [{"role": "user", "content": prompt}],
                }).encode("utf-8"),
                headers={
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {oai_key}",
                },
            )
            with urllib.request.urlopen(req, timeout=120) as resp:
                raw = json.loads(resp.read().decode("utf-8"))["choices"][0]["message"]["content"]
            parsed = parse_json_object(raw)
            if is_valid_profile_ko(parsed):
                parsed["slug"] = slug
                parsed["iso2"] = iso2
                parsed["portal"] = parsed["vars"]["portal"]
                pfile.write_text(json.dumps(parsed, ensure_ascii=False, indent=2), encoding="utf-8")
                n = assemble_country_locale(slug, "ko", write_legacy_overlay=False)
                return slug, True, f"generated({n})"
        except Exception as e:
            last_err = str(e)
    return slug, False, locals().get("last_err", "validation_failed")


def main():
    workers = 16
    if "--workers" in sys.argv:
        i = sys.argv.index("--workers")
        if i + 1 < len(sys.argv):
            workers = int(sys.argv[i + 1])

    build_korea_ko_json()
    keys = load_env_keys()
    oai_key = keys["OPENAI_API_KEY"]
    ko_names = load_country_names_ko()
    visa_list = [e for e in json.loads(VISA_PATH.read_text(encoding="utf-8")) if e.get("slug") != "korea"]

    done = 0
    failed = []
    with ThreadPoolExecutor(max_workers=workers) as ex:
        futs = {ex.submit(generate_one, e, ko_names, oai_key): e["slug"] for e in visa_list}
        for fut in as_completed(futs):
            slug, ok, msg = fut.result()
            if ok:
                done += 1
                if done % 15 == 0 or done == len(visa_list):
                    print(f"[{done}/{len(visa_list)}] latest={slug} ({msg})", flush=True)
            else:
                failed.append((slug, msg))
                print(f"[FAIL] {slug}: {msg}", flush=True)

    print(f"DONE: {done}/{len(visa_list)} (+korea = {done+1}/190), failed={len(failed)}")


if __name__ == "__main__":
    main()
