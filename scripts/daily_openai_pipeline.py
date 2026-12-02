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
    return json.loads(cleaned)

def call_openai(api_key: str, lang: str, lang_name: str, items_payload: dict) -> dict:
    if not api_key:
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
        except Exception:
            if attempt == 3:
                return {}
    return {}

def call_anthropic(api_key: str, lang: str, lang_name: str, items_payload: dict) -> dict:
    if not api_key:
        return {}
    prompt = build_translation_prompt(lang, lang_name, items_payload)
    for attempt in range(4):
        try:
            req = urllib.request.Request(
                "https://api.anthropic.com/v1/messages",
                data=json.dumps({
                    "model": "claude-haiku-5-5",
                    "max_tokens": 8192,
                    "temperature": 0.2,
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
        except Exception:
            if attempt == 3:
                return {}
    return {}

def translate_chunk(keys: dict[str, str], lang: str, lang_name: str, items_payload: dict) -> dict:
    use_openai_first = lang in OPENAI_LOCALES
    if use_openai_first:
        res = call_openai(keys.get("OPENAI_API_KEY", ""), lang, lang_name, items_payload)
        if not res:
            res = call_anthropic(keys.get("ANTHROPIC_API_KEY", ""), lang, lang_name, items_payload)
        return res
    res = call_anthropic(keys.get("ANTHROPIC_API_KEY", ""), lang, lang_name, items_payload)
    if not res:
        res = call_openai(keys.get("OPENAI_API_KEY", ""), lang, lang_name, items_payload)
    return res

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

    # Determine which languages need translation
    todo_langs = []
    for lang in locales:
        if lang == "ko":
            continue
        out_file = date_dir / lang / f"{date_str}.json"
        if out_file.exists():
            try:
                existing = json.loads(out_file.read_text(encoding="utf-8"))
                if len(existing) == len(source_items) and existing[0].get("question") != source_items[0].get("question"):
                    continue
            except Exception:
                pass
        todo_langs.append(lang)

    openai_count = sum(1 for l in todo_langs if l in OPENAI_LOCALES)
    anthropic_count = len(todo_langs) - openai_count
    print(f"[{date_str}] Source items: {len(source_items)}, todo_langs: {len(todo_langs)} (Anthropic: {anthropic_count}, OpenAI: {openai_count})")
    if not todo_langs:
        return

    # Build chunks per language (12 items per chunk)
    chunks_by_lang: dict[str, dict[str, dict]] = {lang: {} for lang in todo_langs}
    tasks = []
    for lang in todo_langs:
        for i in range(0, len(source_items), 12):
            batch = source_items[i : i + 12]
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

    for lang in todo_langs:
        tr_map = chunks_by_lang[lang]
        localized = []
        for it in source_items:
            loc = dict(it)
            tr = tr_map.get(it["id"], {})
            for f in ("title", "concept", "question", "explanation"):
                if isinstance(tr.get(f), str) and tr[f].strip():
                    loc[f] = tr[f].strip()
            for arr_f in ("options", "hints"):
                if isinstance(tr.get(arr_f), list) and len(tr[arr_f]) == len(it.get(arr_f, [])):
                    loc[arr_f] = [str(x) for x in tr[arr_f]]
            localized.append(loc)
        lang_dir = date_dir / lang
        lang_dir.mkdir(parents=True, exist_ok=True)
        (lang_dir / f"{date_str}.json").write_text(json.dumps(localized, ensure_ascii=False, indent=2), encoding="utf-8")
        (learn_date_dir / f"{lang}.json").write_text(json.dumps(localized, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"[{date_str}] Completed {len(todo_langs)} languages!")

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
