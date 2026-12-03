#!/usr/bin/env python3
"""
check_translation_status.py
LIFE.HELP 190개국 생활정보(366건) 번역 현황 터미널 대시보드 (하이브리드 아키텍처 기준).

Tracks all 3 layers across 190 countries × 89 languages:
  1. Master Template Bank: public/daily-tips/templates/{locale}.json (336 items × 88 target locales)
  2. 190-Country Institutional Profiles & ko.json (profile_ko.json + ko.json 366 items)
  3. 189-Country × 88-Language Hybrid Profiles (profiles/{locale}.json: 20 vars + 30 unique items)
     (+ korea pre-completed 89/89 from lib/learn/dailyInsights + public/learn-content/daily-tips/)

Usage:
  /usr/bin/python3 scripts/check_translation_status.py
  /usr/bin/python3 scripts/check_translation_status.py --watch 10
"""

import json
import os
import re
import sys
import time
from datetime import datetime, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUB = ROOT / "public" / "daily-tips" / "countries"
TPL_DIR = ROOT / "public" / "daily-tips" / "templates"
LEARN_TIPS_DIR = ROOT / "public" / "learn-content" / "daily-tips"
VISA_PATH = ROOT / "lib" / "visa" / "data" / "visa-info.json"

USE_COLOR = sys.stdout.isatty() and os.environ.get("NO_COLOR") is None


def c_text(text: str, code: str) -> str:
    return f"\033[{code}m{text}\033[0m" if USE_COLOR else text


def load_target_locales() -> list[str]:
    reg = (ROOT / "messages" / "registry.ts").read_text(encoding="utf-8")
    m = re.search(r"export const locales\s*=\s*\[(.*?)\]", reg, re.S)
    if not m:
        return []
    return [l for l in re.findall(r'"([A-Za-z-]+)"', m.group(1)) if l != "ko"]


def load_190_countries() -> list[str]:
    visa = json.loads(VISA_PATH.read_text(encoding="utf-8"))
    slugs = [str(e.get("slug", "")).strip().lower() for e in visa if e.get("slug")]
    return slugs


def bar(done: int, total: int, width: int = 24) -> str:
    ratio = (done / total) if total else 0.0
    filled = int(round(ratio * width))
    pct = f"{ratio * 100:5.1f}%"
    bar_str = "█" * filled + "░" * (width - filled)
    return f"{c_text(bar_str, '36')} {c_text(pct, '1')}"


def mini_bar(done: int, total: int, width: int = 10) -> str:
    ratio = (done / total) if total else 0.0
    filled = int(round(ratio * width))
    color = "32" if done == total and total > 0 else ("33" if done > 0 else "90")
    return c_text("█" * filled + "░" * (width - filled), color)


def format_eta(remaining: int, per_30m: int) -> str:
    if remaining <= 0:
        return c_text("완료", "32")
    if per_30m <= 0:
        return c_text("대기/계산 중", "90")
    hours = (remaining / per_30m) / 2.0
    eta_dt = datetime.now() + timedelta(hours=hours)
    if hours >= 24:
        days = hours / 24.0
        return c_text(f"약 {hours:.1f}시간 ({days:.1f}일 · {eta_dt.strftime('%m-%d %H:%M')})", "33")
    return c_text(f"약 {hours:.1f}시간 ({eta_dt.strftime('%m-%d %H:%M')})", "32")


def master_template_stats(target_locales: list[str], cutoff_10m: float, cutoff_30m: float) -> dict:
    done_langs = 0
    total_items = 0
    recent_10m_langs = 0
    recent_30m_langs = 0
    in_progress = []

    for loc in target_locales:
        p = TPL_DIR / f"{loc}.json"
        if not p.exists():
            in_progress.append((loc, 0))
            continue
        try:
            d = json.loads(p.read_text(encoding="utf-8"))
            cnt = len(d) if isinstance(d, dict) else 0
        except Exception:
            cnt = 0
        total_items += min(cnt, 336)
        if cnt >= 336:
            done_langs += 1
            mt = p.stat().st_mtime
            if mt >= cutoff_10m:
                recent_10m_langs += 1
            if mt >= cutoff_30m:
                recent_30m_langs += 1
        else:
            in_progress.append((loc, cnt))

    return {
        "done_langs": done_langs,
        "total_langs": len(target_locales),
        "total_items": total_items,
        "max_items": len(target_locales) * 336,
        "recent_10m": recent_10m_langs,
        "recent_30m": recent_30m_langs,
        "in_progress": in_progress,
    }


def country_190_stats(countries: list[str], target_locales: list[str], cutoff_10m: float, cutoff_30m: float) -> dict:
    ko_done = 0
    profile_ko_done = 0
    ko_10m = 0

    hybrid_pairs_done = 0
    hybrid_10m = 0
    hybrid_30m = 0
    fully_done_countries = 0
    active_countries = []

    for slug in countries:
        cdir = PUB / slug
        ko_file = cdir / "ko.json"
        ko_ok = ko_file.exists() and ko_file.stat().st_size > 1000
        if ko_ok:
            ko_done += 1
            if ko_file.stat().st_mtime >= cutoff_10m:
                ko_10m += 1

        if slug == "korea":
            profile_ko_done += 1
            # Korea already has all 88 locales in public/learn-content/daily-tips/
            loc_done = sum(1 for l in target_locales if (LEARN_TIPS_DIR / f"{l}.json").exists())
            hybrid_pairs_done += loc_done
            if loc_done == len(target_locales):
                fully_done_countries += 1
            continue

        p_ko = cdir / "profile_ko.json"
        if p_ko.exists() and p_ko.stat().st_size > 500:
            profile_ko_done += 1

        prof_dir = cdir / "profiles"
        loc_done = 0
        c_recent_10m = 0
        latest_mt = 0.0
        if prof_dir.exists():
            for l in target_locales:
                lp = prof_dir / f"{l}.json"
                if lp.exists() and lp.stat().st_size > 200:
                    loc_done += 1
                    mt = lp.stat().st_mtime
                    latest_mt = max(latest_mt, mt)
                    if mt >= cutoff_10m:
                        hybrid_10m += 1
                        c_recent_10m += 1
                    if mt >= cutoff_30m:
                        hybrid_30m += 1

        hybrid_pairs_done += loc_done
        if loc_done == len(target_locales):
            fully_done_countries += 1
        elif loc_done > 0:
            active_countries.append((slug, loc_done, c_recent_10m, latest_mt))

    return {
        "total_countries": len(countries),
        "ko_done": ko_done,
        "profile_ko_done": profile_ko_done,
        "ko_10m": ko_10m,
        "hybrid_pairs_done": hybrid_pairs_done,
        "hybrid_pairs_total": len(countries) * len(target_locales),
        "hybrid_10m": hybrid_10m,
        "hybrid_30m": hybrid_30m,
        "fully_done_countries": fully_done_countries,
        "active_countries": sorted(active_countries, key=lambda x: (-x[3], -x[1])),
    }


def render():
    now = time.time()
    cutoff_10m = now - 600
    cutoff_30m = now - 1800
    target_locales = load_target_locales()
    countries = load_190_countries()
    n_loc = len(target_locales)
    n_countries = len(countries)

    tpl_st = master_template_stats(target_locales, cutoff_10m, cutoff_30m)
    c_st = country_190_stats(countries, target_locales, cutoff_10m, cutoff_30m)

    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    print()
    print(f"  {c_text(f'LIFE.HELP {n_countries}개국 생활정보(366건) 번역 현황', '1;37')}  {c_text(now_str, '90')}")
    print(f"  {c_text('하이브리드 구조: [1] 336 마스터 템플릿(1회 번역) + [2] 국가별 20변수/공식URL + 고유 30건', '90')}")
    print()

    # Stage 1: Master Templates
    tpl_rem = tpl_st["total_langs"] - tpl_st["done_langs"]
    tpl_eta = format_eta(tpl_rem, tpl_st["recent_30m"])
    tpl_rate = c_text(f"최근 10분: +{tpl_st['recent_10m']}언어", "36" if tpl_st["recent_10m"] > 0 else "90")
    print(f"  {c_text('1단계 · 마스터 템플릿 뱅크 (336건 × 88언어)', '1;36')}   {tpl_rate}   완료 예상: {tpl_eta}")
    print(f"    언어  {bar(tpl_st['done_langs'], tpl_st['total_langs'])}  ({tpl_st['done_langs']}/{tpl_st['total_langs']} 언어)")
    print(f"    문항  {bar(tpl_st['total_items'], tpl_st['max_items'])}  ({tpl_st['total_items']:,}/{tpl_st['max_items']:,} 문항)")
    if tpl_st["in_progress"] and len(tpl_st["in_progress"]) <= 8:
        rem_str = ", ".join(f"{l}({c}/336)" for l, c in tpl_st["in_progress"])
        print(f"    미완  {c_text(rem_str, '33')}")
    print()

    # Stage 2: 190-country Korean source & official URL profiles
    ko_rate = c_text(f"최근 10분: +{c_st['ko_10m']}개국", "35" if c_st["ko_10m"] > 0 else "90")
    print(f"  {c_text(f'2단계 · {n_countries}개국 원문(ko.json) & 공식URL 프로필', '1;35')}   {ko_rate}")
    print(f"    프로필 {bar(c_st['profile_ko_done'], n_countries)}  ({c_st['profile_ko_done']}/{n_countries} 개국)")
    print(f"    원문   {bar(c_st['ko_done'], n_countries)}  ({c_st['ko_done']}/{n_countries} 개국 · 각 366건)")
    print()

    # Stage 3: 190-country × 88-language hybrid profile translations
    hyb_rem = c_st["hybrid_pairs_total"] - c_st["hybrid_pairs_done"]
    hyb_eta = format_eta(hyb_rem, c_st["hybrid_30m"])
    hyb_rate = c_text(f"최근 10분: +{c_st['hybrid_10m']}언어파일", "34" if c_st["hybrid_10m"] > 0 else "90")
    print(f"  {c_text(f'3단계 · {n_countries}개국 × {n_loc}개 언어 프로필 번역 (20변수 + 고유30건)', '1;34')}   {hyb_rate}   완료 예상: {hyb_eta}")
    print(f"    완주국 {bar(c_st['fully_done_countries'], n_countries)}  ({c_st['fully_done_countries']}/{n_countries} 개국 88언어 완비)")
    print(f"    번역쌍 {bar(c_st['hybrid_pairs_done'], c_st['hybrid_pairs_total'])}  ({c_st['hybrid_pairs_done']:,}/{c_st['hybrid_pairs_total']:,})")
    if c_st["active_countries"]:
        print(f"    {c_text('진행 중 상위 국가:', '90')}")
        for slug, done_cnt, r10, _ in c_st["active_countries"][:8]:
            r10_txt = c_text(f" (+{r10})", "32") if r10 > 0 else ""
            print(f"      {slug:<15} {mini_bar(done_cnt, n_loc)}  {done_cnt:>2}/{n_loc}{r10_txt}")
    print()

    # Grand total (all 190 countries × 89 languages including ko)
    grand_done = c_st["ko_done"] + c_st["hybrid_pairs_done"]
    grand_total = n_countries * (n_loc + 1)
    print(
        f"  {c_text('전체 합계 (190개국 × 89언어)', '1;37')}  {bar(grand_done, grand_total)}  "
        f"({grand_done:,}/{grand_total:,} 조합)"
    )
    print()


def main():
    if len(sys.argv) >= 2 and sys.argv[1] == "--watch":
        interval = int(sys.argv[2]) if len(sys.argv) >= 3 else 10
        try:
            while True:
                os.system("clear")
                render()
                print(c_text(f"  {interval}초마다 자동 갱신 · 종료: Ctrl+C", "90"))
                time.sleep(interval)
        except KeyboardInterrupt:
            return
    render()


if __name__ == "__main__":
    main()
