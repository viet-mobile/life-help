#!/usr/bin/env python3
"""
translate_master_templates.py
Translates the 336 master living-guide templates (ko_336.json) ONCE into all 88 target locales:
  public/daily-tips/templates/{locale}.json
Preserves all {placeholder} tokens verbatim and enforces SCRIPT_CHECKS + no Hangul.
Uses 5:1 dual-provider routing (Anthropic claude-haiku-5-5 + OpenAI gpt-4o-mini) with fallback.
"""

import json
import os
import re
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
from daily_openai_pipeline import OPENAI_LOCALES, SCRIPT_CHECKS, load_env_keys, load_locales, parse_json_object

TPL_DIR = ROOT / "public" / "daily-tips" / "templates"
FIELDS = ("title", "summary", "principle", "example", "actionItem")
PLACEHOLDER_RE = re.compile(r"\{[a-z_]+\}")


def is_valid_tpl_item(lang: str, src_it: dict, dst_it: dict) -> bool:
    if not isinstance(dst_it, dict):
        return False
    for f in FIELDS:
        val = dst_it.get(f)
        if not isinstance(val, str) or not val.strip():
            return False
        if re.search(r"[가-힣]", val):
            return False
        src_ph = sorted(PLACEHOLDER_RE.findall(src_it.get(f, "")))
        dst_ph = sorted(PLACEHOLDER_RE.findall(val))
        if src_ph != dst_ph:
            return False
    pat = SCRIPT_CHECKS.get(lang)
    if pat and not re.search(pat, f"{dst_it.get('title', '')} {dst_it.get('summary', '')}"):
        return False
    return True


def build_prompt(lang: str, lang_name: str, payload: dict) -> str:
    return (
        f"Translate these 16 living-guide templates from Korean into '{lang_name}' (locale: {lang}).\n"
        "CRITICAL RULES:\n"
        "- Preserve ALL curly-brace placeholders EXACTLY as written, without translating or altering them: "
        "{name}, {city}, {currency}, {emergency}, {portal}, {gov}, {gov_url}, {tax_id}, {tax_org}, {tax_url}, {health}, {health_url}, {transit}, {transit_url}, {labor_org}, {labor_url}, {consumer_org}, {consumer_url}, {telecom}, {pay}.\n"
        "- Keep [{{name}} ...] or [{{city}}] brackets intact, translating only the Korean words inside/outside.\n"
        "- Zero Korean Hangul may remain in the output.\n"
        "- Return ONLY a valid JSON object mapping each id to {title, summary, principle, example, actionItem}.\n\n"
        + json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    )


def call_anthropic(api_key: str, prompt: str, model: str = "claude-haiku-5-5") -> dict:
    if not api_key:
        return {}
    for attempt in range(4):
        try:
            body: dict = {
                "model": model,
                "max_tokens": 16000,
                "messages": [{"role": "user", "content": prompt}],
            }
            if model == "claude-haiku-5-5":
                body["temperature"] = 0.1
            req = urllib.request.Request(
                "https://api.anthropic.com/v1/messages",
                data=json.dumps(body).encode("utf-8"),
                headers={
                    "x-api-key": api_key,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json",
                },
            )
            with urllib.request.urlopen(req, timeout=90) as r:
                data = json.load(r)
            txt = "".join(b.get("text", "") for b in data.get("content", []) if b.get("type") == "text")
            return parse_json_object(txt)
        except Exception:
            if attempt == 3:
                return {}
    return {}


def call_openai(api_key: str, prompt: str) -> dict:
    if not api_key:
        return {}
    for attempt in range(4):
        try:
            req = urllib.request.Request(
                "https://api.openai.com/v1/chat/completions",
                data=json.dumps({
                    "model": "gpt-4o-mini",
                    "temperature": 0.1,
                    "response_format": {"type": "json_object"},
                    "messages": [{"role": "user", "content": prompt}],
                }).encode("utf-8"),
                headers={"Content-Type": "application/json", "Authorization": f"Bearer {api_key}"},
            )
            with urllib.request.urlopen(req, timeout=90) as r:
                data = json.load(r)
            return parse_json_object(data["choices"][0]["message"]["content"])
        except Exception:
            if attempt == 3:
                return {}
    return {}


def translate_batch(keys: dict[str, str], lang: str, lang_name: str, batch: dict[str, dict]) -> dict[str, dict]:
    use_openai = lang in OPENAI_LOCALES
    primary = call_openai if use_openai else call_anthropic
    secondary = call_anthropic if use_openai else call_openai
    pkey = keys.get("OPENAI_API_KEY" if use_openai else "ANTHROPIC_API_KEY", "")
    skey = keys.get("ANTHROPIC_API_KEY" if use_openai else "OPENAI_API_KEY", "")

    merged: dict[str, dict] = {}
    pending = dict(batch)
    attempts = [
        (primary, pkey, None),
        (secondary, skey, None),
        (call_anthropic, keys.get("ANTHROPIC_API_KEY", ""), "claude-sonnet-5-5"),
    ]
    for fn, k, mdl in attempts:
        if not pending or not k:
            continue
        out = fn(k, build_prompt(lang, lang_name, pending), mdl) if mdl else fn(k, build_prompt(lang, lang_name, pending))
        if isinstance(out, dict):
            still = {}
            for tid, src_it in pending.items():
                cand = out.get(tid)
                if is_valid_tpl_item(lang, src_it, cand):
                    merged[tid] = {f: cand[f].strip() for f in FIELDS}
                else:
                    still[tid] = src_it
            pending = still
        if not pending:
            break
    return merged


def main():
    keys = load_env_keys()
    locales, lang_names = load_locales()
    src_items = json.loads((TPL_DIR / "ko_336.json").read_text(encoding="utf-8"))
    src_map = {it["id"]: it for it in src_items}

    tasks = []
    existing_by_lang: dict[str, dict[str, dict]] = {}
    for lang in locales:
        if lang == "ko":
            continue
        out_file = TPL_DIR / f"{lang}.json"
        ex_map = {}
        if out_file.exists():
            try:
                ex_map = json.loads(out_file.read_text(encoding="utf-8"))
            except Exception:
                ex_map = {}
        missing = [it for it in src_items if not is_valid_tpl_item(lang, it, ex_map.get(it["id"], {}))]
        if missing:
            existing_by_lang[lang] = ex_map
            for i in range(0, len(missing), 4):
                chunk = {it["id"]: {f: it[f] for f in FIELDS} for it in missing[i : i + 4]}
                tasks.append((lang, chunk))

    print(f"Master templates: {len(src_items)} items, langs needing work: {len(existing_by_lang)}, chunks: {len(tasks)}", flush=True)
    if not tasks:
        return

    with ThreadPoolExecutor(max_workers=24) as ex:
        futs = {ex.submit(translate_batch, keys, lang, lang_names.get(lang, lang), chunk): lang for lang, chunk in tasks}
        done = 0
        for fut in as_completed(futs):
            lang = futs[fut]
            res = fut.result()
            existing_by_lang[lang].update(res)
            done += 1
            if done % 100 == 0 or done == len(tasks):
                print(f"  templates: {done}/{len(tasks)} chunks", flush=True)

    complete = 0
    for lang, tmap in existing_by_lang.items():
        ordered = {it["id"]: tmap[it["id"]] for it in src_items if it["id"] in tmap}
        (TPL_DIR / f"{lang}.json").write_text(json.dumps(ordered, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        if len(ordered) == len(src_items):
            complete += 1
    print(f"Master templates complete: {complete}/{len(existing_by_lang)} updated languages reached 336/336!", flush=True)


if __name__ == "__main__":
    main()
