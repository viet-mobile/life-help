#!/usr/bin/env python3
"""
dedup_cache.py — Per-language deduplication cache for Gold v2 Codex translation queue.
Reuses already-translated identical Korean variable values and unique_100 fields across
all 190 countries so Codex never translates the same Korean string twice in the same language.
"""

import fcntl
import json
import os
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
PUB = ROOT / "public" / "daily-tips" / "countries"
CACHE_DIR = ROOT / "scratch" / "hybrid-claude-tips" / "cache"
FIELDS = ("title", "summary", "principle", "example", "actionItem")


def _has_hangul(text: str) -> bool:
    return bool(re.search(r"[가-힣]", text or ""))


def _is_valid_tr(text: str) -> bool:
    return isinstance(text, str) and bool(text.strip()) and not _has_hangul(text)


def load_cache(lang: str) -> dict:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    cfile = CACHE_DIR / f"{lang}.json"
    if cfile.exists():
        try:
            data = json.loads(cfile.read_text(encoding="utf-8"))
            if isinstance(data, dict) and "vars" in data and "fields" in data:
                return data
        except Exception:
            pass

    # Bootstrap cache from existing translated profiles for this language
    var_cache: dict[str, str] = {}
    field_cache: dict[str, str] = {}
    if PUB.exists():
        for pdir in PUB.iterdir():
            if not pdir.is_dir():
                continue
            ko_file = pdir / "profile_ko.json"
            tr_file = pdir / "profiles" / f"{lang}.json"
            if not ko_file.exists() or not tr_file.exists():
                continue
            try:
                pk = json.loads(ko_file.read_text(encoding="utf-8"))
                tr = json.loads(tr_file.read_text(encoding="utf-8"))
            except Exception:
                continue

            ko_vars = pk.get("vars", {})
            tr_vars = tr.get("vars", {})
            for k, kv in ko_vars.items():
                tv = tr_vars.get(k)
                if isinstance(kv, str) and _has_hangul(kv) and _is_valid_tr(tv):
                    var_cache[f"{k}\t{kv.strip()}"] = tv.strip()

            ko_u = {u["id"]: u for u in (pk.get("unique_100") or pk.get("unique_30") or []) if isinstance(u, dict) and u.get("id")}
            tr_u = tr.get("unique_100") or tr.get("unique_30") or {}
            if isinstance(tr_u, dict):
                for uid, t_item in tr_u.items():
                    k_item = ko_u.get(uid)
                    if not k_item or not isinstance(t_item, dict):
                        continue
                    for f in FIELDS:
                        kf = k_item.get(f, "")
                        tf = t_item.get(f, "")
                        if isinstance(kf, str) and _has_hangul(kf) and _is_valid_tr(tf):
                            field_cache[kf.strip()] = tf.strip()

    data = {"vars": var_cache, "fields": field_cache}
    cfile.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return data


def save_cache(lang: str, data: dict) -> None:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    cfile = CACHE_DIR / f"{lang}.json"
    tmp = CACHE_DIR / f".{lang}.{os.getpid()}.tmp"
    tmp.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    os.replace(tmp, cfile)


def update_cache_from_translation(lang: str, ko_vars: dict, tr_vars: dict, ko_u: dict, tr_u: dict) -> None:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    with open(CACHE_DIR / f".{lang}.lock", "w") as lf:
        fcntl.flock(lf, fcntl.LOCK_EX)
        data = load_cache(lang)
        changed = False
        for k, tv in tr_vars.items():
            kv = ko_vars.get(k, "")
            if isinstance(kv, str) and _has_hangul(kv) and _is_valid_tr(tv):
                ck = f"{k}\t{kv.strip()}"
                if ck not in data["vars"]:
                    data["vars"][ck] = tv.strip()
                    changed = True
        for uid, t_item in tr_u.items():
            k_item = ko_u.get(uid, {})
            if not isinstance(t_item, dict) or not isinstance(k_item, dict):
                continue
            for f in FIELDS:
                kf = k_item.get(f, "")
                tf = t_item.get(f, "")
                if isinstance(kf, str) and _has_hangul(kf) and _is_valid_tr(tf):
                    if kf.strip() not in data["fields"]:
                        data["fields"][kf.strip()] = tf.strip()
                        changed = True
        if changed:
            save_cache(lang, data)
