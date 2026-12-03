#!/usr/bin/env python3
"""
translate_country_profiles.py
Translates each country's Korean hybrid profile (public/daily-tips/countries/{slug}/profile_ko.json)
into all 88 target languages -> public/daily-tips/countries/{slug}/profiles/{locale}.json.

Translates ONLY:
  - Translatable vars (name, city, currency, emergency, gov, tax_id, tax_org, health, transit, labor_org, consumer_org, telecom, pay)
    while copying URLs verbatim (portal, gov_url, tax_url, health_url, transit_url, labor_url, consumer_url).
  - unique_30 (30 country-specific items: title, summary, principle, example, actionItem).

Uses 5:1 dual-provider routing (Anthropic / OpenAI) with fallback, no-Hangul check, and SCRIPT_CHECKS.
Usage:
  /usr/bin/python3 scripts/template-pipeline/translate_country_profiles.py [--workers 16] [--slugs us,japan]
"""

from __future__ import annotations

import json
import re
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
from daily_openai_pipeline import OPENAI_LOCALES, SCRIPT_CHECKS, load_env_keys, load_locales, parse_json_object

PUB = ROOT / "public" / "daily-tips" / "countries"
VISA_PATH = ROOT / "lib" / "visa" / "data" / "visa-info.json"
FIELDS = ("title", "summary", "principle", "example", "actionItem")
URL_VARS = ("portal", "gov_url", "tax_url", "health_url", "transit_url", "labor_url", "consumer_url")
TEXT_VARS = (
    "name", "city", "currency", "emergency",
    "gov", "tax_id", "tax_org", "health", "transit",
    "labor_org", "consumer_org", "telecom", "pay",
)


def is_valid_locale_profile(lang: str, ko_prof: dict, dst: dict) -> bool:
    if not isinstance(dst, dict):
        return False
    dv = dst.get("vars")
    du = dst.get("unique_30")
    if not isinstance(dv, dict) or not isinstance(du, dict):
        return False
    for k in TEXT_VARS:
        val = dv.get(k)
        if not isinstance(val, str) or not val.strip() or re.search(r"[가-힣]", val):
            return False
    pat = SCRIPT_CHECKS.get(lang)
    for u in ko_prof["unique_30"][:30]:
        uid = u["id"]
        d_item = du.get(uid)
        if not isinstance(d_item, dict):
            return False
        for f in FIELDS:
            val = d_item.get(f)
            if not isinstance(val, str) or not val.strip() or re.search(r"[가-힣]", val):
                return False
        if pat and not re.search(pat, f"{d_item.get('title', '')} {d_item.get('summary', '')}"):
            return False
    return True


def build_prompt(lang: str, lang_name: str, text_vars: dict, unique_payload: dict) -> str:
    return (
        f"Translate the country institutional variables and 30 country-specific living tips from Korean into '{lang_name}' (locale: {lang}).\n"
        "RULES:\n"
        "- Preserve proper nouns, official acronyms, phone numbers, and URLs accurately.\n"
        "- Zero Korean Hangul characters may remain in the output.\n"
        "- Return ONLY valid JSON with exact structure: {\"vars\": {...}, \"unique_30\": {\"u-001\": {\"title\":..., \"summary\":..., \"principle\":..., \"example\":..., \"actionItem\":...}, ...}}\n\n"
        + json.dumps({"vars": text_vars, "unique_30": unique_payload}, ensure_ascii=False, separators=(",", ":"))
    )


def call_openai(api_key: str, prompt: str, model: str = "gpt-4o-mini") -> dict:
    req = urllib.request.Request(
        "https://api.openai.com/v1/chat/completions",
        data=json.dumps({
            "model": model,
            "temperature": 0.1,
            "response_format": {"type": "json_object"},
            "messages": [{"role": "user", "content": prompt}],
        }).encode("utf-8"),
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {api_key}"},
    )
    with urllib.request.urlopen(req, timeout=120) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    return parse_json_object(data["choices"][0]["message"]["content"])


def call_anthropic(api_key: str, prompt: str, model: str = "claude-haiku-5-5") -> dict:
    body = {"model": model, "max_tokens": 16000, "messages": [{"role": "user", "content": prompt}]}
    req = urllib.request.Request(
        "https://api.anthropic.com/v1/messages",
        data=json.dumps(body).encode("utf-8"),
        headers={"Content-Type": "application/json", "x-api-key": api_key, "anthropic-version": "2023-06-01"},
    )
    with urllib.request.urlopen(req, timeout=120) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    text_blocks = [b["text"] for b in data.get("content", []) if isinstance(b, dict) and b.get("type") == "text" and "text" in b]
    if not text_blocks:
        raise ValueError(f"No text block in Anthropic response: {data.get('content', [])[:1]}")
    return parse_json_object("\n".join(text_blocks))


def translate_chunk(lang: str, lang_name: str, prompt: str, keys: dict) -> dict | None:
    ant_key = keys.get("ANTHROPIC_API_KEY", "")
    oai_key = keys.get("OPENAI_API_KEY", "")
    use_oai_first = not ant_key

    for attempt in range(3):
        try:
            if attempt == 2 and oai_key:
                return call_openai(oai_key, prompt, model="gpt-4o-mini")
            elif (use_oai_first and attempt == 0) or (attempt == 1 and oai_key and not ant_key):
                return call_openai(oai_key, prompt, model="gpt-4o-mini")
            else:
                return call_anthropic(ant_key, prompt) if ant_key else call_openai(oai_key, prompt)
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 529):
                time.sleep(min(30, (2 ** attempt) * 4))
            continue
        except Exception:
            time.sleep(1.0)
            continue
    return None


def translate_pair(slug: str, lang: str, lang_name: str, ko_prof: dict, keys: dict) -> tuple[str, str, bool]:
    pdir = PUB / slug / "profiles"
    pdir.mkdir(parents=True, exist_ok=True)
    out_file = pdir / f"{lang}.json"

    if out_file.exists():
        try:
            ex = json.loads(out_file.read_text(encoding="utf-8"))
            if is_valid_locale_profile(lang, ko_prof, ex):
                return slug, lang, True
        except Exception:
            pass

    text_vars = {k: ko_prof["vars"][k] for k in TEXT_VARS}
    u_list = ko_prof["unique_30"][:30]
    u_part1 = {u["id"]: {f: u[f] for f in FIELDS} for u in u_list[:15]}
    u_part2 = {u["id"]: {f: u[f] for f in FIELDS} for u in u_list[15:30]}

    p1 = build_prompt(lang, lang_name, text_vars, u_part1)
    p2 = (
        f"Translate these 15 country-specific living tips from Korean into '{lang_name}' (locale: {lang}).\n"
        "RULES:\n"
        "- Preserve proper nouns, official acronyms, phone numbers, and URLs accurately.\n"
        "- Zero Korean Hangul characters may remain in the output.\n"
        "- Return ONLY valid JSON with exact structure: {\"unique_30\": {\"u-016\": {\"title\":..., \"summary\":..., \"principle\":..., \"example\":..., \"actionItem\":...}, ...}}\n\n"
        + json.dumps({"unique_30": u_part2}, ensure_ascii=False, separators=(",", ":"))
    )

    out1 = translate_chunk(lang, lang_name, p1, keys)
    out2 = translate_chunk(lang, lang_name, p2, keys)
    if not isinstance(out1, dict) or not isinstance(out2, dict):
        return slug, lang, False

    combined = {
        "vars": out1.get("vars", {}),
        "unique_30": {**(out1.get("unique_30") or {}), **(out2.get("unique_30") or {})},
    }
    if is_valid_locale_profile(lang, ko_prof, combined):
        merged_vars = {k: combined["vars"][k].strip() for k in TEXT_VARS}
        for uk in URL_VARS:
            merged_vars[uk] = ko_prof["vars"][uk]
        clean_unique = {
            u["id"]: {f: combined["unique_30"][u["id"]][f].strip() for f in FIELDS}
            for u in u_list
        }
        out_file.write_text(
            json.dumps({"vars": merged_vars, "unique_30": clean_unique}, ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8",
        )
        return slug, lang, True

    return slug, lang, False


def main():
    workers = 16
    if "--workers" in sys.argv:
        i = sys.argv.index("--workers")
        if i + 1 < len(sys.argv):
            workers = int(sys.argv[i + 1])

    slug_filter = None
    if "--slugs" in sys.argv:
        i = sys.argv.index("--slugs")
        if i + 1 < len(sys.argv):
            slug_filter = {s.strip().lower() for s in sys.argv[i + 1].split(",") if s.strip()}

    keys = load_env_keys()
    target_locales, lang_names = load_locales()
    visa_list = [e["slug"] for e in json.loads(VISA_PATH.read_text(encoding="utf-8")) if e.get("slug") != "korea"]
    if slug_filter:
        visa_list = [s for s in visa_list if s in slug_filter]

    tasks = []
    for slug in visa_list:
        p_ko_file = PUB / slug / "profile_ko.json"
        if not p_ko_file.exists():
            continue
        ko_prof = json.loads(p_ko_file.read_text(encoding="utf-8"))
        for lang in target_locales:
            out_f = PUB / slug / "profiles" / f"{lang}.json"
            if out_f.exists() and out_f.stat().st_size > 200:
                continue
            tasks.append((slug, lang, lang_names.get(lang, lang), ko_prof))

    print(f"Pending country-locale profiles: {len(tasks)}", flush=True)
    done = 0
    failed = 0
    with ThreadPoolExecutor(max_workers=workers) as ex:
        futs = [ex.submit(translate_country_profiles_task := (lambda t: translate_pair(*t, keys)), t) for t in tasks]
        for fut in as_completed(futs):
            _, _, ok = fut.result()
            if ok:
                done += 1
            else:
                failed += 1
            if (done + failed) % 50 == 0 or (done + failed) == len(tasks):
                print(f"Progress: {done + failed}/{len(tasks)} (ok={done}, fail={failed})", flush=True)


if __name__ == "__main__":
    main()
