#!/usr/bin/env python3
"""
check_translation_status.py
Terminal dashboard to inspect Claude (클) and Codex (덱) country-tips translation progress,
including chunk completion and last-10-minute throughput.

Usage:
  /usr/bin/python3 scripts/check_translation_status.py
  /usr/bin/python3 scripts/check_translation_status.py --watch 10
"""

import glob
import json
import os
import re
import subprocess
import sys
import time
from datetime import datetime, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUB = ROOT / "public" / "daily-tips" / "countries"
CLAUDE_SCRATCH = ROOT / "scratch" / "country-tips"
CODEX_SCRATCH = ROOT / "scratch" / "codex-country-tips"
COPILOT_SCRATCH = ROOT / "scratch" / "copilot-country-tips"

def _load_list(base: list[str], extra_path: Path) -> list[str]:
    extra: list[str] = []
    if extra_path.exists():
        try:
            data = json.loads(extra_path.read_text(encoding="utf-8"))
            if isinstance(data, list):
                extra = [x for x in data if isinstance(x, str)]
        except Exception:
            pass
    seen = set(base)
    return base + [c for c in extra if c not in seen and not seen.add(c)]

CLAUDE_COUNTRIES = _load_list([
    "japan", "taiwan", "vietnam", "us",
], CLAUDE_SCRATCH / "extra_countries.json")

CODEX_COUNTRIES = _load_list([
    "uk", "deutsch", "france", "espania", "italia",
], CODEX_SCRATCH / "extra_countries.json")

COPILOT_COUNTRIES = _load_list([
    "china", "russia", "indonesia",
], COPILOT_SCRATCH / "extra_countries.json")

CLAUDE_CHUNKS_PER_FILE = 12
CODEX_CHUNKS_PER_FILE = 25
COPILOT_CHUNKS_PER_FILE = 25
USE_COLOR = sys.stdout.isatty() and os.environ.get("NO_COLOR") is None


def c_text(text: str, code: str) -> str:
    return f"\033[{code}m{text}\033[0m" if USE_COLOR else text


def load_target_locales() -> list[str]:
    reg = (ROOT / "messages" / "registry.ts").read_text(encoding="utf-8")
    m = re.search(r"export const locales\s*=\s*\[(.*?)\]", reg, re.S)
    if not m:
        return []
    return [l for l in re.findall(r'"([A-Za-z-]+)"', m.group(1)) if l != "ko"]


def country_stats(country: str, target_locales: list[str], cutoff_10m: float) -> dict:
    cdir = PUB / country
    done_langs = []
    latest_mtime = 0.0
    done_10m = 0
    for loc in target_locales:
        p = cdir / f"{loc}.json"
        if p.exists() and p.stat().st_size > 100:
            done_langs.append(loc)
            mt = p.stat().st_mtime
            latest_mtime = max(latest_mtime, mt)
            if mt >= cutoff_10m:
                done_10m += 1
    missing = [l for l in target_locales if l not in done_langs]
    return {
        "done": len(done_langs),
        "total": len(target_locales),
        "done_langs": set(done_langs),
        "done_10m": done_10m,
        "missing": missing,
        "latest": datetime.fromtimestamp(latest_mtime).strftime("%m-%d %H:%M") if latest_mtime else "-",
    }


def queue_chunk_stats(
    scratch_dir: Path,
    countries: list[str],
    target_locales: list[str],
    chunks_per_file: int,
    done_langs_by_country: dict[str, set[str]],
    cutoff_10m: float,
    cutoff_30m: float,
) -> tuple[int, int, int, int]:
    total_chunks = len(countries) * len(target_locales) * chunks_per_file
    done_chunks = 0
    recent_10m_chunks = 0
    recent_30m_chunks = 0

    for c in countries:
        done_set = done_langs_by_country.get(c, set())
        done_chunks += len(done_set) * chunks_per_file
        # Count in-progress .ok chunks for languages not yet assembled into final .json
        for l in target_locales:
            if l in done_set:
                continue
            ok_dir = scratch_dir / "out" / c / l
            if not ok_dir.exists():
                continue
            for p in ok_dir.glob("c*.ok"):
                done_chunks += 1
                mt = p.stat().st_mtime
                if mt >= cutoff_10m:
                    recent_10m_chunks += 1
                if mt >= cutoff_30m:
                    recent_30m_chunks += 1
        # Also count chunks from files finalized within the last 10m/30m
        for l in done_set:
            ok_dir = scratch_dir / "out" / c / l
            if ok_dir.exists():
                for p in ok_dir.glob("c*.ok"):
                    mt = p.stat().st_mtime
                    if mt >= cutoff_10m:
                        recent_10m_chunks += 1
                    if mt >= cutoff_30m:
                        recent_30m_chunks += 1
            else:
                fp = PUB / c / f"{l}.json"
                if fp.exists():
                    mt = fp.stat().st_mtime
                    if mt >= cutoff_10m:
                        recent_10m_chunks += chunks_per_file
                    if mt >= cutoff_30m:
                        recent_30m_chunks += chunks_per_file

    return done_chunks, total_chunks, recent_10m_chunks, recent_30m_chunks


def running_processes(cutoff_30m: float) -> tuple[int, int, int]:
    claude_slots = 0
    codex_workers = 0
    try:
        out = subprocess.check_output(["ps", "-eo", "command"], text=True, stderr=subprocess.DEVNULL)
        for line in out.splitlines():
            if "scripts/country-tips/WORKER.md" in line and "claude " in line:
                claude_slots += 1
            elif ("python3" in line or "codex" in line) and "translate_europe_life_366" in line:
                codex_workers += 1
    except Exception:
        pass

    # Detect active Codex sub-agent workers via active claim locks (< 30 min)
    if codex_workers == 0 and (CODEX_SCRATCH / "claims").exists():
        active_locks = 0
        for lp in (CODEX_SCRATCH / "claims").glob("*/*/*.lock"):
            try:
                if lp.stat().st_mtime >= cutoff_30m:
                    active_locks += 1
            except OSError:
                pass
        codex_workers = active_locks

    # Active locks for Copilot
    copilot_workers = 0
    if (COPILOT_SCRATCH / "claims").exists():
        for lp in (COPILOT_SCRATCH / "claims").glob("*/*/*.lock"):
            try:
                if lp.stat().st_mtime >= cutoff_30m:
                    copilot_workers += 1
            except OSError:
                pass

    return claude_slots, codex_workers, copilot_workers


def bar(done: int, total: int, width: int = 20) -> str:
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


def format_eta(remaining_chunks: int, chunks_per_30m: int) -> str:
    if remaining_chunks <= 0:
        return c_text("완료", "32")
    if chunks_per_30m <= 0:
        return c_text("계산 중", "90")
    hours = (remaining_chunks / chunks_per_30m) / 2.0
    eta_dt = datetime.now() + timedelta(hours=hours)
    if hours >= 24:
        days = hours / 24.0
        return c_text(f"약 {hours:.1f}시간 ({days:.1f}일 · {eta_dt.strftime('%m-%d %H:%M')})", "33")
    return c_text(f"약 {hours:.1f}시간 ({eta_dt.strftime('%m-%d %H:%M')})", "32")


def render():
    now = time.time()
    cutoff_10m = now - 600
    cutoff_30m = now - 1800
    target_locales = load_target_locales()
    n_loc = len(target_locales)
    claude_procs, codex_procs, copilot_procs = running_processes(cutoff_30m)

    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    print()
    print(f"  {c_text('LIFE.HELP 19개국 생활정보(366건) 번역 현황', '1;37')}  {c_text(now_str, '90')}")
    print()

    # 1. Claude section
    c_files_done = 0
    c_files_10m = 0
    c_files_total = len(CLAUDE_COUNTRIES) * n_loc
    c_rows = []
    c_done_map: dict[str, set[str]] = {}
    for c in CLAUDE_COUNTRIES:
        st = country_stats(c, target_locales, cutoff_10m)
        c_files_done += st["done"]
        c_files_10m += st["done_10m"]
        c_done_map[c] = st["done_langs"]
        c_rows.append((c, st))

    c_chunks, c_chunks_total, c_chunks_10m, c_chunks_30m = queue_chunk_stats(
        CLAUDE_SCRATCH, CLAUDE_COUNTRIES, target_locales, CLAUDE_CHUNKS_PER_FILE, c_done_map, cutoff_10m, cutoff_30m
    )
    c_badge = c_text(f"● 가동 {claude_procs}/5", "32") if claude_procs > 0 else c_text("○ 중지 0/5", "31")
    c_rate = c_text(f"최근 10분: +{c_chunks_10m}청크 (+{c_files_10m}파일)", "36" if c_chunks_10m > 0 else "90")
    c_eta = format_eta(c_chunks_total - c_chunks, c_chunks_30m)
    print(f"  {c_text('클 (Claude)', '1;36')} · 핵심 {len(CLAUDE_COUNTRIES)}개국 (잔여 39% 한도 집중)   {c_badge}   {c_rate}")
    print(f"    청크  {bar(c_chunks, c_chunks_total)}  ({c_chunks:,}/{c_chunks_total:,})   완료 예상: {c_eta}")
    print(f"    파일  {bar(c_files_done, c_files_total)}  ({c_files_done}/{c_files_total})")
    for c, st in c_rows:
        print(f"      {c:<12} {mini_bar(st['done'], st['total'])}  {st['done']:>2}/{st['total']}  {c_text(st['latest'], '90')}")

    print()

    # 2. Codex section
    d_files_done = 0
    d_files_10m = 0
    d_files_total = len(CODEX_COUNTRIES) * n_loc
    d_rows = []
    d_done_map: dict[str, set[str]] = {}
    for c in CODEX_COUNTRIES:
        st = country_stats(c, target_locales, cutoff_10m)
        d_files_done += st["done"]
        d_files_10m += st["done_10m"]
        d_done_map[c] = st["done_langs"]
        d_rows.append((c, st))

    d_chunks, d_chunks_total, d_chunks_10m, d_chunks_30m = queue_chunk_stats(
        CODEX_SCRATCH, CODEX_COUNTRIES, target_locales, CODEX_CHUNKS_PER_FILE, d_done_map, cutoff_10m, cutoff_30m
    )
    d_badge = c_text(f"● 가동 {codex_procs}/3", "32") if codex_procs > 0 else c_text("○ 대기/중지 0/3", "33")
    d_rate = c_text(f"최근 10분: +{d_chunks_10m}청크 (+{d_files_10m}파일)", "35" if d_chunks_10m > 0 else "90")
    d_eta = format_eta(d_chunks_total - d_chunks, d_chunks_30m)
    print(f"  {c_text('덱 (Codex)', '1;35')} · 전담 {len(CODEX_COUNTRIES)}개국 (잔여 85% 한도)   {d_badge}   {d_rate}")
    print(f"    청크  {bar(d_chunks, d_chunks_total)}  ({d_chunks:,}/{d_chunks_total:,})   완료 예상: {d_eta}")
    print(f"    파일  {bar(d_files_done, d_files_total)}  ({d_files_done}/{d_files_total})")
    for c, st in d_rows:
        extra = ""
        if 0 < len(st["missing"]) <= 5:
            extra = c_text(f"  미완: {', '.join(st['missing'])}", "33")
        print(f"      {c:<12} {mini_bar(st['done'], st['total'])}  {st['done']:>2}/{st['total']}  {c_text(st['latest'], '90')}{extra}")

    # 3. Copilot section
    p_files_done = 0
    p_files_10m = 0
    p_files_total = len(COPILOT_COUNTRIES) * n_loc
    p_rows = []
    p_done_map: dict[str, set[str]] = {}
    for c in COPILOT_COUNTRIES:
        st = country_stats(c, target_locales, cutoff_10m)
        p_files_done += st["done"]
        p_files_10m += st["done_10m"]
        p_done_map[c] = st["done_langs"]
        p_rows.append((c, st))

    p_chunks, p_chunks_total, p_chunks_10m, p_chunks_30m = queue_chunk_stats(
        COPILOT_SCRATCH, COPILOT_COUNTRIES, target_locales, COPILOT_CHUNKS_PER_FILE, p_done_map, cutoff_10m, cutoff_30m
    )
    p_badge = c_text(f"● 가동 {copilot_procs}/4", "32") if copilot_procs > 0 else c_text("○ 대기 0/4", "33")
    p_rate = c_text(f"최근 10분: +{p_chunks_10m}청크 (+{p_files_10m}파일)", "34" if p_chunks_10m > 0 else "90")
    p_eta = format_eta(p_chunks_total - p_chunks, p_chunks_30m)
    print()
    print(f"  {c_text('파 (Copilot)', '1;34')} · 중국·러시아·인도네시아 {len(COPILOT_COUNTRIES)}개국   {p_badge}   {p_rate}")
    print(f"    청크  {bar(p_chunks, p_chunks_total)}  ({p_chunks:,}/{p_chunks_total:,})   완료 예상: {p_eta}")
    print(f"    파일  {bar(p_files_done, p_files_total)}  ({p_files_done}/{p_files_total})")
    for c, st in p_rows:
        extra = ""
        if 0 < len(st["missing"]) <= 5:
            extra = c_text(f"  미완: {', '.join(st['missing'])}", "33")
        print(f"      {c:<12} {mini_bar(st['done'], st['total'])}  {st['done']:>2}/{st['total']}  {c_text(st['latest'], '90')}{extra}")

    # 4. Grand total
    all_done = c_files_done + d_files_done + p_files_done
    all_total = c_files_total + d_files_total + p_files_total
    all_10m_chunks = c_chunks_10m + d_chunks_10m + p_chunks_10m
    all_10m_files = c_files_10m + d_files_10m + p_files_10m
    all_eta_hours = max(
        ((c_chunks_total - c_chunks) / c_chunks_30m / 2.0) if c_chunks_30m > 0 else 0.0,
        ((d_chunks_total - d_chunks) / d_chunks_30m / 2.0) if d_chunks_30m > 0 else 0.0,
        ((p_chunks_total - p_chunks) / p_chunks_30m / 2.0) if p_chunks_30m > 0 else 0.0,
    )
    if (
        (c_chunks_total - c_chunks > 0 and c_chunks_30m <= 0)
        or (d_chunks_total - d_chunks > 0 and d_chunks_30m <= 0)
        or (p_chunks_total - p_chunks > 0 and p_chunks_30m <= 0)
    ):
        all_eta_str = c_text("계산 중", "90")
    elif all_eta_hours <= 0:
        all_eta_str = c_text("완료", "32")
    else:
        eta_dt = datetime.now() + timedelta(hours=all_eta_hours)
        all_eta_str = c_text(f"약 {all_eta_hours:.1f}시간 ({all_eta_hours / 24:.1f}일 · {eta_dt.strftime('%m-%d %H:%M')})", "1;33")
    print()
    print(
        f"  {c_text('전체 합계', '1;37')}  {bar(all_done, all_total)}  ({all_done}/{all_total} 파일)  "
        + c_text(f"10분당 +{all_10m_chunks}청크 (+{all_10m_files}파일)", "1;32" if all_10m_chunks > 0 else "90")
        + f"  완료 예상: {all_eta_str}"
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
