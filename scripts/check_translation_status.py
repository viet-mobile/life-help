#!/usr/bin/env python3
"""
check_translation_status.py
LIFE.HELP 190개국 생활정보(366건) 번역 현황 터미널 대시보드.
Tracks Gold v2 Hybrid Architecture (API 비용 $0 · Codex 덱 전용 큐):
  1. 266 Master Templates (공통 100 + 120변수 제도 166) × 88 target locales
  2. 190-Country Korean Source: 120 Factual Vars + unique_100 + ko.json (366 items)
  3. 190-Country × 88-Language Hybrid Profiles (v2 120변수+고유100 완비 / v1 20변수+고유30 보유)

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
TPL_266_DIR = ROOT / "public" / "daily-tips" / "templates_266"
LEARN_TIPS_DIR = ROOT / "public" / "learn-content" / "daily-tips"
VISA_PATH = ROOT / "lib" / "visa" / "data" / "visa-info.json"
CLAIMS_DIR = ROOT / "scratch" / "hybrid-claude-tips" / "claims"
LOCK_TTL = 5 * 60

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
    return [str(e.get("slug", "")).strip().lower() for e in visa if e.get("slug")]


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


def master_266_stats(target_locales: list[str], cutoff_10m: float, cutoff_30m: float) -> dict:
    done_langs = 0
    total_items = 0
    recent_10m = 0
    recent_30m = 0
    in_progress = []

    for loc in target_locales:
        p = TPL_266_DIR / f"{loc}.json"
        if not p.exists():
            in_progress.append((loc, 0))
            continue
        try:
            cnt = len(json.loads(p.read_text(encoding="utf-8")))
        except Exception:
            cnt = 0
        total_items += min(cnt, 266)
        if cnt >= 266:
            done_langs += 1
            mt = p.stat().st_mtime
            if mt >= cutoff_10m:
                recent_10m += 1
            if mt >= cutoff_30m:
                recent_30m += 1
        else:
            in_progress.append((loc, cnt))

    return {
        "done_langs": done_langs,
        "total_langs": len(target_locales),
        "total_items": total_items,
        "max_items": len(target_locales) * 266,
        "recent_10m": recent_10m,
        "recent_30m": recent_30m,
        "in_progress": in_progress,
    }


def country_190_stats(countries: list[str], target_locales: list[str], cutoff_10m: float, cutoff_30m: float) -> dict:
    ko_done = 0
    v2_ko_done = 0
    v1_ko_done = 0
    ko_unique_items = 0

    v2_pairs = 0
    v1_pairs = 0
    legacy_only_pairs = 0
    recent_10m = 0
    recent_30m = 0
    v2_countries = 0
    v1_countries = 0
    completed_countries = []
    incomplete_countries = []

    for slug in countries:
        cdir = PUB / slug
        ko_file = cdir / "ko.json"
        if ko_file.exists() and ko_file.stat().st_size > 1000:
            ko_done += 1

        if slug == "korea":
            v2_ko_done += 1
            ko_unique_items += 100
            loc_done = sum(1 for l in target_locales if (LEARN_TIPS_DIR / f"{l}.json").exists())
            v2_pairs += loc_done
            if loc_done == len(target_locales):
                v2_countries += 1
                completed_countries.append(slug)
            else:
                incomplete_countries.append((slug, loc_done, loc_done, 0, 0.0))
            continue

        p_ko = cdir / "profile_ko.json"
        if p_ko.exists():
            try:
                pk = json.loads(p_ko.read_text(encoding="utf-8"))
                u100 = pk.get("unique_100")
                u30 = pk.get("unique_30")
                if isinstance(u100, list) and len(u100) >= 100 and len(pk.get("vars", {})) >= 120:
                    v2_ko_done += 1
                    ko_unique_items += 100
                elif isinstance(u30, list):
                    v1_ko_done += 1
                    ko_unique_items += min(len(u30), 100)
            except Exception:
                pass

        prof_dir = cdir / "profiles"
        prof_locs = set()
        loc_v2 = 0
        loc_any = 0
        c_recent_10m = 0
        latest_mt = 0.0
        if prof_dir.exists():
            for l in target_locales:
                lp = prof_dir / f"{l}.json"
                if lp.exists() and lp.stat().st_size > 200:
                    prof_locs.add(l)
                    loc_any += 1
                    mt = lp.stat().st_mtime
                    latest_mt = max(latest_mt, mt)
                    if mt >= cutoff_10m:
                        recent_10m += 1
                        c_recent_10m += 1
                    if mt >= cutoff_30m:
                        recent_30m += 1
                    if lp.stat().st_size > 40000:
                        loc_v2 += 1

        # Include legacy /{lang}.json not yet in profiles/
        leg_extra = 0
        for l in target_locales:
            if l not in prof_locs:
                leg_p = cdir / f"{l}.json"
                if leg_p.exists() and leg_p.stat().st_size > 200:
                    leg_extra += 1
        legacy_only_pairs += leg_extra
        loc_total_any = loc_any + leg_extra

        v2_pairs += loc_v2
        v1_pairs += (loc_any - loc_v2)
        if loc_v2 == len(target_locales):
            v2_countries += 1
            completed_countries.append(slug)
        else:
            if loc_total_any == len(target_locales):
                v1_countries += 1
            incomplete_countries.append((slug, loc_total_any, loc_v2, c_recent_10m, latest_mt))
            if c_recent_10m > 0 or loc_v2 > 0 or 0 < loc_total_any < len(target_locales):
                pass

    unique_items_translated = (v2_pairs * 100) + ((v1_pairs + legacy_only_pairs) * 30)
    unique_items_total = len(countries) * len(target_locales) * 100

    return {
        "total_countries": len(countries),
        "ko_done": ko_done,
        "v2_ko_done": v2_ko_done,
        "v1_ko_done": v1_ko_done,
        "ko_unique_items": ko_unique_items,
        "ko_unique_total": len(countries) * 100,
        "v2_pairs": v2_pairs,
        "v1_pairs": v1_pairs,
        "legacy_only_pairs": legacy_only_pairs,
        "any_pairs": v2_pairs + v1_pairs + legacy_only_pairs,
        "unique_items_translated": unique_items_translated,
        "unique_items_total": unique_items_total,
        "pairs_total": len(countries) * len(target_locales),
        "recent_10m": recent_10m,
        "recent_30m": recent_30m,
        "v2_countries": v2_countries,
        "v1_countries": v1_countries,
        "completed_countries": sorted(completed_countries),
        "incomplete_countries": sorted(incomplete_countries, key=lambda x: (-x[3], -x[2], -x[4], -x[1], x[0])),
    }


def load_active_claims(now: float) -> list[tuple[str, str, int]]:
    if not CLAIMS_DIR.exists():
        return []
    claims = []
    for lp in CLAIMS_DIR.glob("*.lock"):
        try:
            age = int(now - lp.stat().st_mtime)
            if age < LOCK_TTL:
                worker = lp.read_text(encoding="utf-8").strip().split()[0] if lp.read_text(encoding="utf-8").strip() else "?"
                claims.append((lp.stem, worker, age))
        except Exception:
            pass
    return sorted(claims, key=lambda x: x[2])


def format_grid(items: list[str], cols: int = 4, col_width: int = 23, color: str = "32") -> list[str]:
    lines = []
    for i in range(0, len(items), cols):
        row = "".join(c_text(f"{item:<{col_width}}", color) for item in items[i : i + cols])
        lines.append(f"      {row.rstrip()}")
    return lines


def render():
    now = time.time()
    cutoff_10m = now - 600
    cutoff_30m = now - 1800
    target_locales = load_target_locales()
    countries = load_190_countries()
    n_loc = len(target_locales)
    n_countries = len(countries)

    c_st = country_190_stats(countries, target_locales, cutoff_10m, cutoff_30m)

    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    print()
    print(f"  {c_text(f'LIFE.HELP {n_countries}개국 생활정보(366건) 번역 현황', '1;37')}  {c_text(now_str, '90')}")
    print(f"  {c_text('1·2단계(266 템플릿 / 190개국 한국어 원문) 완료 · 3단계 다국어 번역 현황', '90')}")
    print()

    # Stage 3: 190-country × 88-language hybrid profile translations (Codex)
    hyb_rem = c_st["pairs_total"] - c_st["v2_pairs"]
    hyb_eta = format_eta(hyb_rem, c_st["recent_30m"])
    hyb_rate = c_text(f"최근 10분: +{c_st['recent_10m']}언어파일", "34" if c_st["recent_10m"] > 0 else "90")
    print(f"  {c_text(f'3단계 · {n_countries}개국 × {n_loc}개 언어 번역 (덱 담당: 120변수 + 고유100건)', '1;34')}   {hyb_rate}   완료 예상: {hyb_eta}")
    print(f"    v2완주국 {bar(c_st['v2_countries'], n_countries)}  ({c_st['v2_countries']}/{n_countries} 개국 100% 완주 · v1(30건)완주:{c_st['v1_countries']})")
    print(f"    v2번역쌍 {bar(c_st['v2_pairs'], c_st['pairs_total'])}  ({c_st['v2_pairs']:,}/{c_st['pairs_total']:,} · v1(30건)보유:{c_st['v1_pairs']:,}, 구형:{c_st['legacy_only_pairs']:,})")
    print(f"    고유문항 {bar(c_st['unique_items_translated'], c_st['unique_items_total'])}  ({c_st['unique_items_translated']:,}/{c_st['unique_items_total']:,}건 실번역 반영)")
    active_claims = load_active_claims(now)
    if active_claims:
        claim_strs = [f"{k}({w}, {age}s)" for k, w, age in active_claims[:6]]
        print(f"    {c_text('실시간 덱 작업 중 (Claim):', '33')} {', '.join(claim_strs)}")
    print()

    completed = c_st["completed_countries"]
    incomplete = c_st["incomplete_countries"]
    v2_in_progress = [x for x in incomplete if x[2] > 0 or x[3] > 0]
    v1_waiting = [x for x in incomplete if x[2] == 0 and x[3] == 0 and x[1] > 0]
    not_started = [x[0] for x in incomplete if x[2] == 0 and x[3] == 0 and x[1] == 0]

    print(f"  {c_text(f'✅ 완주 국가 ({len(completed)}개국)', '1;32')}")
    if completed:
        for line in format_grid(completed, cols=4, col_width=23, color="32"):
            print(line)
    else:
        print(f"      {c_text('없음', '90')}")
    print()

    print(f"  {c_text(f'⏳ 미완주 국가 ({len(incomplete)}개국 · v2진행 {len(v2_in_progress)} / v1보유대기 {len(v1_waiting)} / 미시작 {len(not_started)})', '1;33')}")
    if v2_in_progress:
        print(f"    {c_text('[v2 진행 중]', '33')}")
        for slug, any_cnt, v2_cnt, r10, lmt in v2_in_progress:
            r10_txt = c_text(f" (+{r10})", "32") if r10 > 0 else ""
            ago_m = int((now - lmt) / 60) if lmt > 0 else -1
            ago_txt = c_text(f" [{ago_m}분 전]" if ago_m >= 0 else "", "90")
            print(f"      {slug:<22} {mini_bar(v2_cnt, n_loc)}  v2:{v2_cnt:>2}/{n_loc} (보유:{any_cnt:>2}){r10_txt}{ago_txt}")
    if v1_waiting:
        print(f"    {c_text(f'[v1 보유 · v2 대기 ({len(v1_waiting)}개국)]', '36')}")
        v1_labels = [f"{slug}({any_cnt})" for slug, any_cnt, *_ in sorted(v1_waiting, key=lambda x: x[0])]
        for line in format_grid(v1_labels, cols=4, col_width=23, color="36"):
            print(line)
    if not_started:
        print(f"    {c_text(f'[미시작 대기 ({len(not_started)}개국)]', '90')}")
        for line in format_grid(not_started, cols=4, col_width=23, color="90"):
            print(line)
    print()

    grand_v2_done = c_st["v2_ko_done"] + c_st["v2_pairs"]
    grand_total = n_countries * (n_loc + 1)
    print(
        f"  {c_text('전체 합계 (190개국 × 89언어 v2 최종기준)', '1;37')}  {bar(grand_v2_done, grand_total)}  "
        f"({grand_v2_done:,}/{grand_total:,} v2조합 · v1포함:{c_st['ko_done'] + c_st['any_pairs']:,})"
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
