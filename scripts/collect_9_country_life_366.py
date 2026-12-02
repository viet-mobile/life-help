#!/usr/bin/env python3
"""
collect_9_country_life_366.py
Collects 366 country-specific living info items (Korean master) for 9 countries:
  japan, taiwan, vietnam, philippines, thailand, indonesia, russia, china, us
Saves to:
  public/daily-tips/countries/{country}/ko.json
Each file has 366 DailyInsight-compatible items (ids: {country}-l-001 .. {country}-l-366).
Uses ANTHROPIC_API_KEY (claude-haiku-5-5) with OpenAI fallback.
"""

import json
import os
import re
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
OUT_ROOT = BASE_DIR / "public" / "daily-tips" / "countries"
ENV_FILE = BASE_DIR / ".env.local"

COUNTRIES = [
    ("japan", "일본 (Japan)", "https://www.moj.go.jp"),
    ("taiwan", "대만 (Taiwan)", "https://www.immigration.gov.tw"),
    ("vietnam", "베트남 (Vietnam)", "https://dichvucong.gov.vn"),
    ("philippines", "필리핀 (Philippines)", "https://immigration.gov.ph"),
    ("thailand", "태국 (Thailand)", "https://www.immigration.go.th"),
    ("indonesia", "인도네시아 (Indonesia)", "https://www.imigrasi.go.id"),
    ("russia", "러시아 (Russia)", "https://www.gosuslugi.ru"),
    ("china", "중국 (China)", "https://www.nia.gov.cn"),
    ("us", "미국 (United States)", "https://www.usa.gov"),
]

THEMES = [
    ("wealth", "세금·연말정산·은행계좌·해외송금·연금·투자"),
    ("saving", "주거비·공과금·통신요금·교통패스·식비·할인혜택"),
    ("career", "취업비자·노동법·최저임금·근로계약·퇴직·창업"),
    ("health", "건강보험·병원진료·응급실·약국·예방접종·정신건강"),
    ("travel", "대중교통·운전면허·공항·국내이동·비자연장·출입국"),
    ("problem", "체류등록·분실신고·소비자분쟁·임대차분쟁·긴급전화·대사관"),
    ("shopping", "전자결제·온라인쇼핑·환불규정·관세·대형마트·중고거래"),
    ("energy", "전기·가스·수도·분리수거·냉난방절약·재난대비"),
]

ITEMS_PER_BATCH = 12
TOTAL_BATCHES = 32  # 32 * 12 = 384 -> slice to 366


def load_keys() -> dict[str, str]:
    keys = {}
    if ENV_FILE.exists():
        for line in ENV_FILE.read_text(encoding="utf-8").splitlines():
            if "=" in line and not line.strip().startswith("#"):
                k, v = line.strip().split("=", 1)
                keys[k] = v.strip().strip('"').strip("'")
    for k in ("ANTHROPIC_API_KEY", "OPENAI_API_KEY"):
        if os.environ.get(k):
            keys[k] = os.environ[k]
    return keys


def parse_json_array(text: str) -> list[dict]:
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    start = cleaned.find("[")
    end = cleaned.rfind("]")
    if start != -1 and end != -1:
        cleaned = cleaned[start : end + 1]
    data = json.loads(cleaned)
    return data if isinstance(data, list) else []


def call_anthropic(api_key: str, prompt: str) -> list[dict]:
    if not api_key:
        return []
    for attempt in range(4):
        try:
            req = urllib.request.Request(
                "https://api.anthropic.com/v1/messages",
                data=json.dumps({
                    "model": "claude-haiku-5-5",
                    "max_tokens": 8192,
                    "temperature": 0.4,
                    "messages": [{"role": "user", "content": prompt}],
                }).encode("utf-8"),
                headers={
                    "x-api-key": api_key,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json",
                },
            )
            with urllib.request.urlopen(req, timeout=90) as r:
                data = json.load(r)
            txt = "".join(b.get("text", "") for b in data.get("content", []) if b.get("type") == "text")
            arr = parse_json_array(txt)
            if arr:
                return arr
        except Exception:
            if attempt == 3:
                return []
    return []


def call_openai(api_key: str, prompt: str) -> list[dict]:
    if not api_key:
        return []
    for attempt in range(3):
        try:
            req = urllib.request.Request(
                "https://api.openai.com/v1/chat/completions",
                data=json.dumps({
                    "model": "gpt-4o-mini",
                    "temperature": 0.4,
                    "messages": [{"role": "user", "content": prompt}],
                }).encode("utf-8"),
                headers={"Content-Type": "application/json", "Authorization": f"Bearer {api_key}"},
            )
            with urllib.request.urlopen(req, timeout=90) as r:
                data = json.load(r)
            arr = parse_json_array(data["choices"][0]["message"]["content"])
            if arr:
                return arr
        except Exception:
            if attempt == 2:
                return []
    return []


def generate_batch(keys: dict[str, str], slug: str, name_ko: str, portal: str, batch_idx: int) -> list[dict]:
    cat1, focus1 = THEMES[batch_idx % len(THEMES)]
    cat2, focus2 = THEMES[(batch_idx + 1) % len(THEMES)]
    prompt = (
        f"당신은 {name_ko} 현지 거주 외국인·이주민·유학생을 위한 실전 생활정보 에디터입니다.\n"
        f"{name_ko}에서 실제로 겪는 행정, 금융, 주거, 교통, 의료, 노동, 세금, 안전, 생활 규정에 관한 "
        f"고유하고 실용적인 생활정보 {ITEMS_PER_BATCH}개를 한국어로 작성하세요. (배치 #{batch_idx + 1}/{TOTAL_BATCHES})\n"
        f"이번 배치의 주요 주제: [{cat1}: {focus1}] 및 [{cat2}: {focus2}] (서로 겹치지 않는 구체적 제도·기관·수치·앱·신고번호 포함)\n\n"
        "각 항목은 반드시 다음 JSON 객체 형식의 배열로만 출력하세요 (마크다운 설명 없이 JSON 배열만):\n"
        "[\n"
        "  {\n"
        f'    "category": "{cat1}" 또는 "{cat2}",\n'
        '    "title": "구체적인 제목 (20~40자)",\n'
        '    "summary": "핵심 요약 1~2문장",\n'
        '    "principle": "제도/규정/핵심 기준과 구체적 수치 또는 절차 설명",\n'
        '    "example": "실제 현지 사례, 앱/제도명, 긴급번호 또는 공식 포털 안내",\n'
        '    "actionItem": "오늘 바로 실천할 수 있는 구체적 행동 1가지",\n'
        f'    "relatedHref": "{portal} 또는 해당 주제 공식 정부/기관 URL"\n'
        "  }\n"
        "]"
    )
    items = call_anthropic(keys.get("ANTHROPIC_API_KEY", ""), prompt)
    if not items:
        items = call_openai(keys.get("OPENAI_API_KEY", ""), prompt)
    valid = []
    valid_cats = {t[0] for t in THEMES}
    for it in items:
        if not isinstance(it, dict):
            continue
        title = str(it.get("title", "")).strip()
        summary = str(it.get("summary", "")).strip()
        principle = str(it.get("principle", "")).strip()
        example = str(it.get("example", "")).strip()
        action = str(it.get("actionItem", "")).strip()
        if not (title and summary and principle and example and action):
            continue
        cat = str(it.get("category", cat1)).strip()
        if cat not in valid_cats:
            cat = cat1
        href = str(it.get("relatedHref", portal)).strip() or portal
        if not href.startswith("http"):
            href = portal
        valid.append({
            "category": cat,
            "title": title,
            "summary": summary,
            "principle": principle,
            "example": example,
            "actionItem": action,
            "relatedHref": href,
        })
    return valid


def collect_country(keys: dict[str, str], slug: str, name_ko: str, portal: str, workers: int = 24):
    out_dir = OUT_ROOT / slug
    out_dir.mkdir(parents=True, exist_ok=True)
    out_file = out_dir / "ko.json"
    collected: list[dict] = []
    seen_titles: set[str] = set()
    if out_file.exists():
        try:
            existing = json.loads(out_file.read_text(encoding="utf-8"))
            if isinstance(existing, list):
                if len(existing) == 366:
                    print(f"[{slug}] Already has 366 items, skipping.", flush=True)
                    return
                for it in existing:
                    if isinstance(it, dict) and it.get("title") and it["title"] not in seen_titles:
                        seen_titles.add(it["title"])
                        collected.append(it)
                print(f"[{slug}] Resuming from {len(collected)} existing items...", flush=True)
        except Exception:
            pass

    needed_batches = max(0, ((366 - len(collected)) + ITEMS_PER_BATCH - 1) // ITEMS_PER_BATCH + 2)
    with ThreadPoolExecutor(max_workers=workers) as ex:
        futs = [ex.submit(generate_batch, keys, slug, name_ko, portal, i) for i in range(needed_batches)]
        for fut in as_completed(futs):
            for it in fut.result():
                if it["title"] not in seen_titles:
                    seen_titles.add(it["title"])
                    collected.append(it)

    # Top up if under 366 due to deduplication or transient failures
    extra_idx = needed_batches
    while len(collected) < 366 and extra_idx < needed_batches + 40:
        batch_needed = min(6, ((366 - len(collected)) + ITEMS_PER_BATCH - 1) // ITEMS_PER_BATCH + 1)
        with ThreadPoolExecutor(max_workers=batch_needed) as ex:
            futs = [ex.submit(generate_batch, keys, slug, name_ko, portal, extra_idx + j) for j in range(batch_needed)]
            for fut in as_completed(futs):
                for it in fut.result():
                    if it["title"] not in seen_titles:
                        seen_titles.add(it["title"])
                        collected.append(it)
        extra_idx += batch_needed

    final_items = []
    for idx, it in enumerate(collected[:366], start=1):
        final_items.append({
            "id": f"{slug}-l-{idx:03d}",
            "category": it["category"],
            "title": it["title"],
            "summary": it["summary"],
            "principle": it["principle"],
            "example": it["example"],
            "actionItem": it["actionItem"],
            "relatedHref": it["relatedHref"],
            "dayOfYear": idx,
        })

    out_file.write_text(json.dumps(final_items, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[{slug}] Saved {len(final_items)} items -> {out_file}", flush=True)


def main():
    keys = load_keys()
    targets = sys.argv[1:] if len(sys.argv) > 1 else [c[0] for c in COUNTRIES]
    for slug, name_ko, portal in COUNTRIES:
        if slug in targets:
            collect_country(keys, slug, name_ko, portal)


if __name__ == "__main__":
    main()
