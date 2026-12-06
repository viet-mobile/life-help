#!/usr/bin/env python3
"""
daily_openai_pipeline.py
Overnight automated 55-question authoring + 89-language dual-provider translation pipeline.
Budget-aware workload split (5:1 ratio):
  - Anthropic (claude-haiku-5-5): ~83% (73/88 non-ko locales) — $200 budget
  - OpenAI (gpt-4o-mini): ~17% (15/88 non-ko locales) — $40 budget
Includes automatic cross-provider fallback if either provider errors or hits quota.
Uses ANTHROPIC_API_KEY and OPENAI_API_KEY from .env.local (zero dependency on Gemini credits).
Usage:
  /usr/bin/python3 scripts/daily_openai_pipeline.py [YYYYMMDD ...]
If no dates are given, runs for today (KST) — generating source_55/110 if missing,
then translating into all 89 languages.
"""

import json
import os
import re
import subprocess
import sys
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
QUESTIONS_DIR = BASE_DIR / "questions" / "daily"
LEARN_DIR = BASE_DIR / "lib" / "learn" / "content" / "daily"
ENV_FILE = BASE_DIR / ".env.local"

# 15 languages (~17% of 88 non-ko) assigned to OpenAI ($40 budget);
# remaining 73 languages (~83%) assigned to Anthropic ($200 budget) -> 5:1 ratio.
OPENAI_LOCALES = {
    "en", "es", "fr", "de", "pt", "it", "nl", "pl", "tr", "ru", "uk", "id", "ms", "tl", "sv"
}

SCRIPT_CHECKS = {
    "my": r"[\u1000-\u109f]", "th": r"[\u0e00-\u0e7f]", "km": r"[\u1780-\u17ff]",
    "hi": r"[\u0900-\u097f]", "ne": r"[\u0900-\u097f]", "mr": r"[\u0900-\u097f]",
    "bn": r"[\u0980-\u09ff]", "as": r"[\u0980-\u09ff]", "pa": r"[\u0a00-\u0a7f]",
    "gu": r"[\u0a80-\u0aff]", "ta": r"[\u0b80-\u0bff]", "te": r"[\u0c00-\u0c7f]",
    "kn": r"[\u0c80-\u0cff]", "ml": r"[\u0d00-\u0d7f]", "si": r"[\u0d80-\u0dff]",
    "ar": r"[\u0600-\u06ff]", "arz": r"[\u0600-\u06ff]", "fa": r"[\u0600-\u06ff]",
    "ur": r"[\u0600-\u06ff]", "ps": r"[\u0600-\u06ff]", "sd": r"[\u0600-\u06ff]",
    "he": r"[\u0590-\u05ff]", "am": r"[\u1200-\u137f]", "ka": r"[\u10a0-\u10ff]",
    "el": r"[\u0370-\u03ff]", "ru": r"[\u0400-\u04ff]", "uk": r"[\u0400-\u04ff]",
    "bg": r"[\u0400-\u04ff]", "mn": r"[\u0400-\u04ff]", "kk": r"[\u0400-\u04ff]",
    "tg": r"[\u0400-\u04ff]", "mk": r"[\u0400-\u04ff]", "ja": r"[\u3040-\u30ff]",
    "zh-Hans": r"[\u4e00-\u9fff]", "zh-Hant": r"[\u4e00-\u9fff]", "yue": r"[\u4e00-\u9fff]",
}

def is_item_valid(lang: str, src_it: dict, dst_it: dict) -> bool:
    if not isinstance(dst_it, dict):
        return False
    q = str(dst_it.get("question", "")).strip()
    t = str(dst_it.get("title", "")).strip()
    exp = str(dst_it.get("explanation", "")).strip()
    if not (q and t and exp):
        return False
    if q == str(src_it.get("question", "")).strip():
        return False
    pat = SCRIPT_CHECKS.get(lang)
    if pat and not re.search(pat, f"{t} {q}"):
        return False
    return True

def load_env_keys() -> dict[str, str]:
    keys = {}
    if ENV_FILE.exists():
        for line in ENV_FILE.read_text(encoding="utf-8").splitlines():
            if "=" in line and not line.strip().startswith("#"):
                k, v = line.strip().split("=", 1)
                keys[k] = v.strip().strip('"').strip("'")
    for k in ("OPENAI_API_KEY", "ANTHROPIC_API_KEY"):
        if os.environ.get(k):
            keys[k] = os.environ[k]
    return keys

def load_locales() -> tuple[list[str], dict[str, str]]:
    reg = (BASE_DIR / "messages" / "registry.ts").read_text(encoding="utf-8")
    m = re.search(r"export const locales = \[(.*?)\] as const;", reg, re.S)
    locales = re.findall(r'"([^"]+)"', m.group(1)) if m else ["ko", "en"]
    names = {}
    for m2 in re.finditer(r'\{\s*code:\s*"([^"]+)",\s*name:\s*"([^"]+)",\s*nativeName:\s*"([^"]+)"', reg):
        names[m2.group(1)] = f"{m2.group(3)} / {m2.group(2)}"
    return locales, names

def build_translation_prompt(lang: str, lang_name: str, items_payload: dict) -> str:
    return (
        f"Translate these educational daily thinking questions from Korean into '{lang_name}' (locale: {lang}).\n"
        "Rules:\n"
        "- Translate 'title', 'concept', 'question', 'options' (array of strings, exact same length), "
        "'hints' (array of strings, exact same length), and 'explanation'.\n"
        "- Preserve ALL KaTeX/LaTeX math expressions ($...$, $$...$$), numbers, units, and brackets like [G01 ...].\n"
        "- For English-subject questions, keep quoted English sentences inside the question intact while translating instructions.\n"
        "- Return ONLY a valid JSON object mapping each item id to its translated object.\n\n"
        + json.dumps(items_payload, ensure_ascii=False)
    )

def parse_json_object(text: str) -> dict:
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start != -1 and end > start:
        cleaned = cleaned[start : end + 1]
    try:
        return json.loads(cleaned, strict=False)
    except json.JSONDecodeError:
        # Fix unescaped LaTeX backslashes (e.g., \frac, \times, \alpha) inside JSON strings
        fixed = re.sub(r'\\(?!["\\/bfnrtu])', r"\\\\", cleaned)
        return json.loads(fixed, strict=False)

_PROVIDER_DEAD = {"openai": False, "anthropic": False}

def _log_provider_err(provider: str, err: Exception):
    msg = str(err)
    if isinstance(err, urllib.error.HTTPError):
        try:
            body = err.read().decode("utf-8", errors="replace")[:240]
        except Exception:
            body = ""
        msg = f"HTTP {err.code} {body}"
        if err.code in (401, 402, 403, 404) or (err.code == 429 and "insufficient_quota" in body):
            _PROVIDER_DEAD[provider] = True
    print(f"  [WARN] {provider} API error: {msg}", file=sys.stderr)

def call_openai(api_key: str, lang: str, lang_name: str, items_payload: dict) -> dict:
    if not api_key or _PROVIDER_DEAD["openai"]:
        return {}
    prompt = build_translation_prompt(lang, lang_name, items_payload)
    for attempt in range(4):
        try:
            req = urllib.request.Request(
                "https://api.openai.com/v1/chat/completions",
                data=json.dumps({
                    "model": "gpt-4o-mini",
                    "temperature": 0.2,
                    "response_format": {"type": "json_object"},
                    "messages": [{"role": "user", "content": prompt}],
                }).encode("utf-8"),
                headers={"Content-Type": "application/json", "Authorization": f"Bearer {api_key}"},
            )
            with urllib.request.urlopen(req, timeout=75) as r:
                data = json.load(r)
            return parse_json_object(data["choices"][0]["message"]["content"])
        except Exception as e:
            if isinstance(e, urllib.error.HTTPError) and e.code in (400, 401, 402, 403, 404):
                _log_provider_err("openai", e)
                return {}
            if attempt == 3 or _PROVIDER_DEAD["openai"]:
                _log_provider_err("openai", e)
                return {}
    return {}

def call_anthropic(api_key: str, lang: str, lang_name: str, items_payload: dict) -> dict:
    if not api_key or _PROVIDER_DEAD["anthropic"]:
        return {}
    prompt = build_translation_prompt(lang, lang_name, items_payload)
    for attempt in range(4):
        try:
            req = urllib.request.Request(
                "https://api.anthropic.com/v1/messages",
                data=json.dumps({
                    "model": "claude-haiku-5-5",
                    "max_tokens": 16384,
                    "messages": [{"role": "user", "content": prompt}],
                }).encode("utf-8"),
                headers={
                    "x-api-key": api_key,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json",
                },
            )
            with urllib.request.urlopen(req, timeout=75) as r:
                data = json.load(r)
            text = "".join(b.get("text", "") for b in data.get("content", []) if b.get("type") == "text")
            return parse_json_object(text)
        except Exception as e:
            if isinstance(e, urllib.error.HTTPError) and e.code in (400, 401, 402, 403, 404):
                _log_provider_err("anthropic", e)
                return {}
            if attempt == 3 or _PROVIDER_DEAD["anthropic"]:
                _log_provider_err("anthropic", e)
                return {}
    return {}

def translate_chunk(keys: dict[str, str], lang: str, lang_name: str, items_payload: dict) -> dict:
    use_openai_first = lang in OPENAI_LOCALES
    primary = call_openai if use_openai_first else call_anthropic
    secondary = call_anthropic if use_openai_first else call_openai
    pkey = keys.get("OPENAI_API_KEY" if use_openai_first else "ANTHROPIC_API_KEY", "")
    skey = keys.get("ANTHROPIC_API_KEY" if use_openai_first else "OPENAI_API_KEY", "")

    merged: dict[str, dict] = {}
    pending = dict(items_payload)
    for fn, k in ((primary, pkey), (secondary, skey), (secondary, skey)):
        if not pending or not k:
            continue
        out = fn(k, lang, lang_name, pending)
        if isinstance(out, dict):
            still_missing = {}
            for item_id, src_it in pending.items():
                cand = out.get(item_id)
                if is_item_valid(lang, src_it, cand):
                    merged[item_id] = cand
                else:
                    still_missing[item_id] = src_it
            pending = still_missing
        if not pending:
            break
    return merged

def translate_date(date_str: str, keys: dict[str, str], locales: list[str], lang_names: dict[str, str], workers: int = 20):
    date_dir = QUESTIONS_DIR / date_str
    src_file = date_dir / "source_110.json"
    if not src_file.exists():
        src_file = date_dir / "source_55.json"
    if not src_file.exists():
        print(f"[{date_str}] Generating source questions via daily_thinking_author.py...")
        sub_env = dict(os.environ)
        sub_env.update({k: v for k, v in keys.items() if v})
        subprocess.run(["/usr/bin/python3", str(BASE_DIR / "scripts" / "daily_thinking_author.py"), date_str], check=True, env=sub_env)
        src_file = date_dir / "source_110.json" if (date_dir / "source_110.json").exists() else (date_dir / "source_55.json")

    source_items = json.loads(src_file.read_text(encoding="utf-8"))
    learn_date_dir = LEARN_DIR / f"{date_str}_all"
    learn_date_dir.mkdir(parents=True, exist_ok=True)

    # Save ko directly
    ko_dir = date_dir / "ko"
    ko_dir.mkdir(parents=True, exist_ok=True)
    (ko_dir / f"{date_str}.json").write_text(json.dumps(source_items, ensure_ascii=False, indent=2), encoding="utf-8")
    (learn_date_dir / "ko.json").write_text(json.dumps(source_items, ensure_ascii=False, indent=2), encoding="utf-8")

    # Determine which languages/items need translation or repair
    existing_by_lang: dict[str, dict[str, dict]] = {}
    missing_by_lang: dict[str, list[dict]] = {}
    for lang in locales:
        if lang == "ko":
            continue
        out_file = date_dir / lang / f"{date_str}.json"
        existing_map: dict[str, dict] = {}
        if out_file.exists():
            try:
                existing = json.loads(out_file.read_text(encoding="utf-8"))
                if isinstance(existing, list):
                    for ex_it in existing:
                        if isinstance(ex_it, dict) and ex_it.get("id"):
                            existing_map[ex_it["id"]] = ex_it
            except Exception:
                pass
        missing_items = [
            it for it in source_items
            if not is_item_valid(lang, it, existing_map.get(it["id"], {}))
        ]
        if missing_items:
            existing_by_lang[lang] = existing_map
            missing_by_lang[lang] = missing_items

    todo_langs = list(missing_by_lang.keys())
    openai_count = sum(1 for l in todo_langs if l in OPENAI_LOCALES)
    anthropic_count = len(todo_langs) - openai_count
    total_missing = sum(len(v) for v in missing_by_lang.values())
    print(f"[{date_str}] Source items: {len(source_items)}, todo_langs: {len(todo_langs)} ({total_missing} items; Anthropic: {anthropic_count}, OpenAI: {openai_count})")
    if not todo_langs:
        return

    # Build chunks per language (4 missing items per chunk for reliable JSON output)
    chunks_by_lang: dict[str, dict[str, dict]] = {lang: dict(existing_by_lang[lang]) for lang in todo_langs}
    tasks = []
    for lang in todo_langs:
        missing_items = missing_by_lang[lang]
        for i in range(0, len(missing_items), 4):
            batch = missing_items[i : i + 4]
            payload = {
                it["id"]: {
                    "title": it.get("title", ""),
                    "concept": it.get("concept", ""),
                    "question": it.get("question", ""),
                    "options": it.get("options", []),
                    "hints": it.get("hints", []),
                    "explanation": it.get("explanation", ""),
                }
                for it in batch
            }
            tasks.append((lang, payload))

    with ThreadPoolExecutor(max_workers=workers) as ex:
        futs = {ex.submit(translate_chunk, keys, lang, lang_names.get(lang, lang), payload): (lang, payload) for lang, payload in tasks}
        done = 0
        for fut in as_completed(futs):
            lang, payload = futs[fut]
            out = fut.result()
            if isinstance(out, dict):
                for k, v in out.items():
                    if isinstance(v, dict):
                        chunks_by_lang[lang][k] = v
            done += 1
            if done % 100 == 0 or done == len(tasks):
                print(f"  [{date_str}] {done}/{len(tasks)} chunks")

    completed_langs = 0
    incomplete_langs = []
    for lang in todo_langs:
        tr_map = chunks_by_lang[lang]
        localized = []
        valid_cnt = 0
        for it in source_items:
            loc = dict(it)
            tr = tr_map.get(it["id"], {})
            for f in ("title", "concept", "question", "explanation"):
                if isinstance(tr.get(f), str) and tr[f].strip():
                    loc[f] = tr[f].strip()
            for arr_f in ("options", "hints"):
                if isinstance(tr.get(arr_f), list) and len(tr[arr_f]) == len(it.get(arr_f, [])):
                    loc[arr_f] = [str(x) for x in tr[arr_f]]
            if is_item_valid(lang, it, loc):
                valid_cnt += 1
            localized.append(loc)
        if valid_cnt == 0:
            incomplete_langs.append((lang, 0))
            continue
        if valid_cnt < len(source_items):
            incomplete_langs.append((lang, valid_cnt))
        else:
            completed_langs += 1
        lang_dir = date_dir / lang
        lang_dir.mkdir(parents=True, exist_ok=True)
        (lang_dir / f"{date_str}.json").write_text(json.dumps(localized, ensure_ascii=False, indent=2), encoding="utf-8")
        (learn_date_dir / f"{lang}.json").write_text(json.dumps(localized, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"[{date_str}] Translated {completed_langs}/{len(todo_langs)} languages completely! (incomplete/failed: {len(incomplete_langs)})")
    if incomplete_langs:
        print(f"[{date_str}] Incomplete sample: {incomplete_langs[:10]}", file=sys.stderr)

def main():
    keys = load_env_keys()
    if not keys.get("OPENAI_API_KEY") and not keys.get("ANTHROPIC_API_KEY"):
        raise RuntimeError("Neither OPENAI_API_KEY nor ANTHROPIC_API_KEY found in environment or .env.local")
    locales, lang_names = load_locales()
    dates = sys.argv[1:] if len(sys.argv) > 1 else [datetime.now().strftime("%Y%m%d")]
    for d in dates:
        translate_date(d, keys, locales, lang_names)

if __name__ == "__main__":
    main()
