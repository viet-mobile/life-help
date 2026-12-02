#!/usr/bin/env python3
"""
check_translation_status.py
Terminal dashboard to inspect Claude (클) and Codex (덱) country-tips translation progress.

Usage:
  /usr/bin/python3 scripts/check_translation_status.py
  /usr/bin/python3 scripts/check_translation_status.py --watch 10
"""

import glob
import os
import re
import subprocess
import sys
import time
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUB = ROOT / "public" / "daily-tips" / "countries"
SCRATCH = ROOT / "scratch" / "country-tips"

CLAUDE_COUNTRIES = [
    "japan", "taiwan", "vietnam", "philippines", "thailand",
    "indonesia", "russia", "china", "us",
]
CODEX_COUNTRIES = [
    "uk", "deutsch", "france", "espania", "italia",
    "poland", "ireland", "turkiye", "czechia", "hungary",
]

USE_COLOR = sys.stdout.isatty() and os.environ.get("NO_COLOR") is None


def c_text(text: str, code: str) -> str:
    return f"\033[{code}m{text}\033[0m" if USE_COLOR else text


def load_target_locales() -> list[str]:
    reg = (ROOT / "messages" / "registry.ts").read_text(encoding="utf-8")
    m = re.search(r"export const locales\s*=\s*\[(.*?)\]", reg, re.S)
    if not m:
        return []
    return [l for l in re.findall(r'"([A-Za-z-]+)"', m.group(1)) if l != "ko"]


def country_stats(country: str, target_locales: list[str]) -> dict:
    cdir = PUB / country
    done_langs = []
    latest_mtime = 0.0
    for loc in target_locales:
        p = cdir / f"{loc}.json"
        if p.exists() and p.stat().st_size > 100:
            done_langs.append(loc)
            latest_mtime = max(latest_mtime, p.stat().st_mtime)
    missing = [l for l in target_locales if l not in done_langs]
    return {
        "done": len(done_langs),
        "total": len(target_locales),
        "missing": missing,
        "latest": datetime.fromtimestamp(latest_mtime).strftime("%m-%d %H:%M") if latest_mtime else "-",
    }


def claude_queue_stats() -> tuple[int, int]:
    ok_files = glob.glob(str(SCRATCH / "out" / "*" / "*" / "c*.ok"))
    return len(ok_files), len(CLAUDE_COUNTRIES) * 88 * 12


def running_processes() -> tuple[int, int]:
    try:
        out = subprocess.check_output(["ps", "-eo", "command"], text=True, stderr=subprocess.DEVNULL)
    except Exception:
        return 0, 0
    claude_slots = 0
    codex_workers = 0
    for line in out.splitlines():
        if "scripts/country-tips/WORKER.md" in line and "claude " in line:
            claude_slots += 1
        elif ("python3" in line or "codex" in line) and "daily-tips/countries" in line:
            codex_workers += 1
    return claude_slots, codex_workers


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


def render():
    target_locales = load_target_locales()
    n_loc = len(target_locales)
    claude_procs, codex_procs = running_processes()
    c_chunks, c_chunks_total = claude_queue_stats()

    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    print()
    print(f"  {c_text('LIFE.HELP 19개국 생활정보(366건) 번역 현황', '1;37')}  {c_text(now_str, '90')}")
    print()

    # 1. Claude section
    c_files_done = 0
    c_files_total = len(CLAUDE_COUNTRIES) * n_loc
    c_rows = []
    for c in CLAUDE_COUNTRIES:
        st = country_stats(c, target_locales)
        c_files_done += st["done"]
        c_rows.append((c, st))

    c_badge = c_text(f"● 가동 {claude_procs}/4", "32") if claude_procs > 0 else c_text("○ 중지 0/4", "31")
    print(f"  {c_text('클 (Claude)', '1;36')} · 아시아·미·러 9개국   {c_badge}")
    print(f"    청크  {bar(c_chunks, c_chunks_total)}  ({c_chunks:,}/{c_chunks_total:,})")
    print(f"    파일  {bar(c_files_done, c_files_total)}  ({c_files_done}/{c_files_total})")
    for c, st in c_rows:
        print(f"      {c:<12} {mini_bar(st['done'], st['total'])}  {st['done']:>2}/{st['total']}  {c_text(st['latest'], '90')}")

    print()

    # 2. Codex section
    d_files_done = 0
    d_files_total = len(CODEX_COUNTRIES) * n_loc
    d_rows = []
    for c in CODEX_COUNTRIES:
        st = country_stats(c, target_locales)
        d_files_done += st["done"]
        d_rows.append((c, st))

    d_badge = c_text(f"● 가동 {codex_procs}개", "32") if codex_procs > 0 else c_text("○ 대기/중지 0개", "33")
    print(f"  {c_text('덱 (Codex)', '1;35')} · 영국 + 유럽 9개국   {d_badge}")
    print(f"    파일  {bar(d_files_done, d_files_total)}  ({d_files_done}/{d_files_total})")
    for c, st in d_rows:
        extra = ""
        if 0 < len(st["missing"]) <= 5:
            extra = c_text(f"  미완: {', '.join(st['missing'])}", "33")
        print(f"      {c:<12} {mini_bar(st['done'], st['total'])}  {st['done']:>2}/{st['total']}  {c_text(st['latest'], '90')}{extra}")

    # 3. Grand total
    all_done = c_files_done + d_files_done
    all_total = c_files_total + d_files_total
    print()
    print(f"  {c_text('전체 합계', '1;37')}  {bar(all_done, all_total)}  ({all_done}/{all_total} 파일)")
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
