#!/usr/bin/env python3
"""Complete missing 190-country role-model translations with the OpenAI API.

Existing translated rows are retained. Each locale is written to the public
directory only after all 190 country records pass structural and language checks.
Intermediate country chunks are resumable under release-records/.../out-190.
"""
from __future__ import annotations

import argparse
import concurrent.futures
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

APP = Path(__file__).resolve().parents[2]
PROJECT = APP.parent
HANDOFF = PROJECT / "release-records/handoff/chatgpt/translate/rolemodels-i18n"
SOURCE_FILE = HANDOFF / "source-190-ko.json"
ENGLISH_FILE = APP / "lib/region/roleModels_en.json"
PUBLIC = APP / "public/rolemodels-data"
WORK = HANDOFF / "out-190"
REGISTRY = APP / "messages/registry.ts"
MODEL = "gpt-5.4-mini"
CHUNK_SIZE = 20


def read_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def load_key() -> str:
    key = os.environ.get("OPENAI_API_KEY", "").strip()
    if key:
        return key
    env_file = APP / ".env.local"
    for line in env_file.read_text(encoding="utf-8").splitlines():
        if line.startswith("OPENAI_API_KEY="):
            key = line.split("=", 1)[1].strip().strip('"').strip("'")
            if key:
                return key
    raise RuntimeError("OPENAI_API_KEY is not configured")


def read_locales() -> tuple[list[str], dict[str, str]]:
    text = REGISTRY.read_text(encoding="utf-8")
    block = text.split("export const locales = [", 1)[1].split("] as const", 1)[0]
    locales = re.findall(r'"([^"\n]+)"', block)
    names = {
        code: name
        for code, name in re.findall(r'\{\s*code:\s*"([^"]+)"\s*,\s*name:\s*"([^"]+)"', text)
    }
    if len(locales) != 89:
        raise RuntimeError(f"Expected 89 registered locales, found {len(locales)}")
    return locales, names


def hangul_ratio(value: str) -> float:
    letters = [ch for ch in value if ch.isalpha()]
    if not letters:
        return 0.0
    return sum("\uac00" <= ch <= "\ud7a3" for ch in letters) / len(letters)


def prose_fields(row: dict) -> list[str]:
    return [row.get("country", ""), row.get("male", {}).get("role", ""),
            row.get("male", {}).get("story", ""), row.get("female", {}).get("role", ""),
            row.get("female", {}).get("story", "")]


def needs_translation(row: dict, source: dict, english: dict, locale: str) -> bool:
    for field in ("country",):
        value = row.get(field)
        if not isinstance(value, str) or not value.strip() or value == source.get(field) or hangul_ratio(value) > 0:
            return True
    for gender in ("male", "female"):
        for field in ("role", "story"):
            value = row.get(gender, {}).get(field)
            if not isinstance(value, str) or not value.strip():
                return True
            if value == source[gender][field] or hangul_ratio(value) > 0:
                return True
            if locale != "en" and value == english.get(gender, {}).get(field):
                return True
    return False


def api_translate(locale: str, language_name: str, records: list[dict], english_by_code: dict, api_key: str, repair_round: int = 0) -> list[dict]:
    payload = []
    for row in records:
        en = english_by_code[row["code"]]
        payload.append({
            "code": row["code"], "ko_country": row["country"],
            "ko_male": {"name": row["male"]["name"], "role": row["male"]["role"], "story": row["male"]["story"]},
            "ko_female": {"name": row["female"]["name"], "role": row["female"]["role"], "story": row["female"]["story"]},
            "en_country": en.get("country", ""),
            "en_male": {"role": en["male"]["role"], "story": en["male"]["story"]},
            "en_female": {"role": en["female"]["role"], "story": en["female"]["story"]},
        })
    prompt = (
        f"Translate these role-model records into {language_name} (locale {locale}). Korean is authoritative; English is only a reference. "
        "Translate every country name, role, and story fully and accurately. Preserve every fact, qualification, relationship, chronology, "
        "and number. Do not add, omit, summarize, or embellish claims. Proper names are identity labels: retain the source romanization "
        "or transliteration in the name fields exactly as supplied. Keep each code unchanged. Return exactly one output for every input record, "
        "in the same order, and no additional countries. Each output is shaped as {code,country,male:{name,role,story},female:{name,role,story}}. "
        "Copy the code and both source names verbatim; translate only country, role and story. Use fluent, standard written language. "
        "Country names are translatable prose, not personal names: do not copy them in Korean. For every country, use its common name in the target language. "
        "Do not leave a role or story identical to its English reference; translate it into the target language, including job titles and ordinary loanwords where a natural equivalent exists. "
        "Do not infer personal attributes beyond the source.\n\n"
        + json.dumps(payload, ensure_ascii=False)
    )
    if repair_round:
        prompt = (f"Correction pass {repair_round}: carefully translate every country, role, and story. A prior draft left one or more fields in Korean; "
                  "do not repeat Korean text in any country, role, or story.\n\n" + prompt)
    codes = [record["code"] for record in records]
    properties = {
        "code": {"type": "string", "enum": codes},
        "country": {"type": "string"},
        "male": {"type": "object", "properties": {"name": {"type": "string"}, "role": {"type": "string"}, "story": {"type": "string"}}, "required": ["name", "role", "story"], "additionalProperties": False},
        "female": {"type": "object", "properties": {"name": {"type": "string"}, "role": {"type": "string"}, "story": {"type": "string"}}, "required": ["name", "role", "story"], "additionalProperties": False},
    }
    schema = {"type": "object", "properties": {"items": {"type": "array", "items": {"type": "object", "properties": properties, "required": ["code", "country", "male", "female"], "additionalProperties": False}, "minItems": len(records), "maxItems": len(records)}}, "required": ["items"], "additionalProperties": False}
    body = json.dumps({
        "model": MODEL,
        "max_completion_tokens": 20000,
        "reasoning_effort": "low",
        "response_format": {"type": "json_schema", "json_schema": {"name": "translated_rolemodels", "strict": True, "schema": schema}},
        "messages": [{"role": "user", "content": prompt}],
    }, ensure_ascii=False).encode("utf-8")
    request = urllib.request.Request(
        "https://api.openai.com/v1/chat/completions", data=body,
        headers={"Authorization": "Bearer " + api_key, "Content-Type": "application/json"},
    )
    last_error = "unknown API error"
    for attempt in range(7):
        try:
            with urllib.request.urlopen(request, timeout=240) as response:
                result = json.load(response)
            raw = result["choices"][0]["message"]["content"]
            parsed = json.loads(raw)
            items = parsed.get("items") if isinstance(parsed, dict) else None
            if not isinstance(items, list) or len(items) != len(records):
                count = len(items) if isinstance(items, list) else "non-list"
                raise ValueError(f"response item count mismatch: expected {len(records)}, got {count}")
            expected = [record["code"] for record in records]
            if [item.get("code") for item in items] != expected:
                raise ValueError("response country order/code mismatch")
            invalid = []
            for item, source in zip(items, records):
                bad = False
                if not isinstance(item.get("country"), str) or not item["country"].strip():
                    bad = True
                elif item["country"] == source["country"] or hangul_ratio(item["country"]) > 0:
                    bad = True
                for gender in ("male", "female"):
                    item.setdefault(gender, {})["name"] = source[gender]["name"]
                    for field in ("role", "story"):
                        value = item.get(gender, {}).get(field)
                        if not isinstance(value, str) or not value.strip():
                            raise ValueError(f"empty {source['code']}.{gender}.{field}")
                        if value == source[gender][field] or hangul_ratio(value) > 0:
                            bad = True
                        if locale != "en" and value == english_by_code[source["code"]][gender][field]:
                            bad = True
                if bad:
                    invalid.append(source)
            if invalid:
                if repair_round >= 4:
                    raise ValueError("untranslated source text remains in: " + ",".join(row["code"] for row in invalid))
                repaired = api_translate(locale, language_name, invalid, english_by_code, api_key, repair_round + 1)
                repaired_by_code = {row["code"]: row for row in repaired}
                items = [repaired_by_code.get(row["code"], item) for row, item in zip(records, items)]
            return items
        except urllib.error.HTTPError as error:
            detail = error.read().decode("utf-8", errors="replace")[:500]
            last_error = f"HTTP {error.code}: {detail}"
            if error.code not in (408, 409, 429, 500, 502, 503, 504):
                raise RuntimeError(last_error) from error
        except Exception as error:
            last_error = f"{type(error).__name__}: {error}"
        print(f"RETRY {locale} {attempt + 1}/7: {last_error}", file=sys.stderr, flush=True)
        time.sleep(min(2 ** attempt, 60))
    raise RuntimeError(f"API translation failed for {locale}: {last_error}")


def validate_complete(locale: str, source: list[dict], rows: list[dict], english_by_code: dict) -> None:
    if len(rows) != 190:
        raise ValueError(f"{locale}: expected 190 records, got {len(rows)}")
    source_codes = [row["code"] for row in source]
    if [row.get("code") for row in rows] != source_codes:
        raise ValueError(f"{locale}: country codes/order differ from source")
    for row, src in zip(rows, source):
        if not isinstance(row.get("country"), str) or not row["country"].strip():
            raise ValueError(f"{locale}: {row['code']} missing country name")
        if row["country"] == src["country"] or hangul_ratio(row["country"]) > 0:
            raise ValueError(f"{locale}: untranslated country name at {row['code']}")
        for gender in ("male", "female"):
            person = row.get(gender)
            if not isinstance(person, dict):
                raise ValueError(f"{locale}: {row['code']} missing {gender}")
            for field in ("name", "role", "story"):
                value = person.get(field)
                if not isinstance(value, str) or not value.strip():
                    raise ValueError(f"{locale}: empty {row['code']}.{gender}.{field}")
                if field in ("role", "story"):
                    if value == src[gender][field] or hangul_ratio(value) > 0:
                        raise ValueError(f"{locale}: untranslated Korean at {row['code']}.{gender}.{field}")
                    if locale != "en" and value == english_by_code[row["code"]][gender][field]:
                        raise ValueError(f"{locale}: untranslated English at {row['code']}.{gender}.{field}")


def atomic_json(path: Path, obj) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_suffix(path.suffix + ".tmp")
    temp.write_text(json.dumps(obj, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    os.replace(temp, path)


def translate_locale(locale: str, language_name: str, source: list[dict], english_by_code: dict, api_key: str) -> str:
    target_path = PUBLIC / f"{locale}.json"
    existing = read_json(target_path) if target_path.exists() else []
    by_code = {row.get("code"): row for row in existing if isinstance(row, dict) and row.get("code")}
    work_dir = WORK / locale
    work_dir.mkdir(parents=True, exist_ok=True)
    completed = 0
    for chunk_number, start in enumerate(range(0, len(source), CHUNK_SIZE), 1):
        chunk_source = source[start:start + CHUNK_SIZE]
        checkpoint = work_dir / f"c{chunk_number:02d}.json"
        saved = read_json(checkpoint) if checkpoint.exists() else []
        saved_by_code = {row["code"]: row for row in saved if isinstance(row, dict) and row.get("code")}
        if [row.get("code") for row in saved] != [row["code"] for row in chunk_source]:
            saved_by_code = {}
        assembled = []
        todo = []
        for original in chunk_source:
            row = saved_by_code.get(original["code"]) or by_code.get(original["code"])
            if row and not needs_translation(row, original, english_by_code[original["code"]], locale):
                assembled.append({
                    "code": original["code"], "country": row["country"],
                    "male": {"name": row["male"]["name"], "role": row["male"]["role"], "story": row["male"]["story"]},
                    "female": {"name": row["female"]["name"], "role": row["female"]["role"], "story": row["female"]["story"]},
                })
            else:
                todo.append(original)
        if todo:
            translated = api_translate(locale, language_name, todo, english_by_code, api_key)
            assembled_by_code = {row["code"]: row for row in assembled}
            assembled_by_code.update({row["code"]: row for row in translated})
            assembled = [assembled_by_code[original["code"]] for original in chunk_source]
        else:
            assembled_by_code = {row["code"]: row for row in assembled}
            assembled = [assembled_by_code[original["code"]] for original in chunk_source]
        atomic_json(checkpoint, assembled)
        completed += len(todo)

    all_rows = []
    for chunk_number, start in enumerate(range(0, len(source), CHUNK_SIZE), 1):
        all_rows.extend(read_json(WORK / locale / f"c{chunk_number:02d}.json"))
    validate_complete(locale, source, all_rows, english_by_code)
    atomic_json(target_path, all_rows)
    return f"{locale}: 190 countries validated; translated {completed} rows"


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--workers", type=int, default=3)
    parser.add_argument("--langs", help="comma-separated locale subset for controlled runs")
    args = parser.parse_args()
    if not 1 <= args.workers <= 3:
        parser.error("workers must be between 1 and 3")
    source = read_json(SOURCE_FILE)
    english = read_json(ENGLISH_FILE)
    source_codes = [row["code"] for row in source]
    if len(source) != 190 or [row["code"] for row in english] != source_codes:
        raise RuntimeError("Korean/English anchors must both have the same 190-country order")
    english_by_code = {row["code"]: row for row in english}
    locales, language_names = read_locales()
    selected = [locale for locale in locales if locale not in ("ko", "en")]
    if args.langs:
        allowed = set(args.langs.split(","))
        selected = [locale for locale in selected if locale in allowed]
    api_key = load_key()
    jobs = []
    for locale in selected:
        dest = PUBLIC / f"{locale}.json"
        if dest.exists():
            existing = read_json(dest)
            if len(existing) == 190:
                try:
                    validate_complete(locale, source, existing, english_by_code)
                    continue
                except ValueError:
                    pass
        jobs.append(locale)
    WORK.mkdir(parents=True, exist_ok=True)
    errors = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
        futures = {
            pool.submit(translate_locale, locale, language_names.get(locale, locale), source, english_by_code, api_key): locale
            for locale in jobs
        }
        for future in concurrent.futures.as_completed(futures):
            locale = futures[future]
            try:
                result = future.result()
                print(result, flush=True)
            except Exception as error:
                errors.append((locale, f"{type(error).__name__}: {error}"))
                print(f"FAILED {locale}: {type(error).__name__}: {error}", flush=True)
    if errors:
        print(f"FAILED_LOCALES {len(errors)}: " + ", ".join(locale for locale, _ in errors), flush=True)
        return 2
    print(f"COMPLETE {len(jobs)} updated locales; complete anchors left untouched", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
