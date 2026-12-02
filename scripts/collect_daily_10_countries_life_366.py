#!/usr/bin/env python3
"""
collect_daily_10_countries_life_366.py
Overnight automated 10-country living info collector + 3/7 queue distributor.
- Picks the next 10 uncollected countries from lib/visa/data/visa-info.json (excluding korea & czech/czechia).
- Collects 366 items per country into public/daily-tips/countries/{slug}/ko.json using Anthropic (claude-haiku-5-5).
- Splits the 10 newly collected countries:
    * First 3 -> Codex queue (scratch/codex-country-tips/, 15 items/chunk)
    * Next 7  -> Claude queue (scratch/country-tips/, 31 items/chunk)
- Ensures Claude's 5 subscription workers are running if not already active.

Usage:
  /usr/bin/python3 scripts/collect_daily_10_countries_life_366.py [--dry-run] [--limit 10]
"""

import json
import subprocess
import sys
from pathlib import Path

from collect_9_country_life_366 import collect_country, load_keys

ROOT = Path(__file__).resolve().parent.parent
VISA_PATH = ROOT / "lib" / "visa" / "data" / "visa-info.json"
ROLEMODELS_PATH = ROOT / "lib" / "region" / "roleModels.json"
PUB = ROOT / "public" / "daily-tips" / "countries"
CLAUDE_SCRATCH = ROOT / "scratch" / "country-tips"
CODEX_SCRATCH = ROOT / "scratch" / "codex-country-tips"
FIELDS = ["title", "summary", "principle", "example", "actionItem"]


def load_country_names_ko() -> dict[str, str]:
    names: dict[str, str] = {}
    if ROLEMODELS_PATH.exists():
        try:
            for item in json.loads(ROLEMODELS_PATH.read_text(encoding="utf-8")):
                iso2 = item.get("iso2", "")
                ko_name = item.get("country", "")
                if iso2 and ko_name:
                    names[iso2.upper()] = ko_name
        except Exception:
            pass
    return names


def get_next_uncollected(limit: int = 10) -> list[tuple[str, str, str]]:
    visa_list = json.loads(VISA_PATH.read_text(encoding="utf-8"))
    ko_names = load_country_names_ko()
    selected: list[tuple[str, str, str]] = []

    for entry in visa_list:
        slug = str(entry.get("slug", "")).strip().lower()
        if not slug or slug in ("korea", "czech", "czechia"):
            continue
        ko_file = PUB / slug / "ko.json"
        if ko_file.exists():
            try:
                existing = json.loads(ko_file.read_text(encoding="utf-8"))
                if isinstance(existing, list) and len(existing) == 366:
                    continue
            except Exception:
                pass
        iso2 = str(entry.get("iso2", "")).upper()
        ko_label = ko_names.get(iso2, slug.capitalize())
        name_ko = f"{ko_label} ({slug})"
        portals = entry.get("officialPortals") or []
        portal = portals[0].get("url") if portals and isinstance(portals[0], dict) and portals[0].get("url") else f"https://{slug}.life.help"
        selected.append((slug, name_ko, portal))
        if len(selected) >= limit:
            break
    return selected


def enqueue_codex(slug: str) -> None:
    items = json.loads((PUB / slug / "ko.json").read_text(encoding="utf-8"))
    sdir = CODEX_SCRATCH / "src" / slug
    sdir.mkdir(parents=True, exist_ok=True)
    for n in range(25):
        chunk = items[n * 15 : (n + 1) * 15]
        (sdir / f"c{n:02d}.json").write_text(
            json.dumps(chunk, ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8",
        )
    extra_file = CODEX_SCRATCH / "extra_countries.json"
    extra = json.loads(extra_file.read_text(encoding="utf-8")) if extra_file.exists() else []
    if slug not in extra:
        extra.append(slug)
        extra_file.write_text(json.dumps(extra, ensure_ascii=False, indent=2), encoding="utf-8")


def enqueue_claude(slug: str) -> None:
    items = json.loads((PUB / slug / "ko.json").read_text(encoding="utf-8"))
    sdir = CLAUDE_SCRATCH / "src" / slug
    sdir.mkdir(parents=True, exist_ok=True)
    for n in range(12):
        chunk = {it["id"]: {f: it[f] for f in FIELDS} for it in items[n * 31 : (n + 1) * 31]}
        (sdir / f"c{n:02d}.json").write_text(
            json.dumps(chunk, ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8",
        )
    extra_file = CLAUDE_SCRATCH / "extra_countries.json"
    extra = json.loads(extra_file.read_text(encoding="utf-8")) if extra_file.exists() else []
    if slug not in extra:
        extra.append(slug)
        extra_file.write_text(json.dumps(extra, ensure_ascii=False, indent=2), encoding="utf-8")


def ensure_claude_workers() -> None:
    out = subprocess.check_output(["ps", "-eo", "command"], text=True, stderr=subprocess.DEVNULL)
    active_slots = set()
    for line in out.splitlines():
        if "run_worker.sh" in line:
            for s in ("1", "2", "3", "4", "5"):
                if line.strip().endswith(f"run_worker.sh {s}"):
                    active_slots.add(s)
    for s in ("1", "2", "3", "4", "5"):
        if s not in active_slots:
            subprocess.Popen(
                ["nohup", "./run_worker.sh", s],
                cwd=str(ROOT / "scripts" / "country-tips"),
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                start_new_session=True,
            )


def main():
    dry_run = "--dry-run" in sys.argv
    limit = 10
    if "--limit" in sys.argv:
        idx = sys.argv.index("--limit")
        if idx + 1 < len(sys.argv):
            limit = int(sys.argv[idx + 1])

    targets = get_next_uncollected(limit=limit)
    if not targets:
        print("All 190 countries already have 366 living info items!")
        return

    # Until Dec 9 Claude quota reset, route all 10 nightly countries to Codex (85% remaining quota).
    codex_batch = [s for s, _, _ in targets]
    claude_batch: list[str] = []
    print(f"Tonight's {len(targets)} countries -> Codex ({len(codex_batch)}): {codex_batch} | Claude (0): {claude_batch}")
    if dry_run:
        return

    keys = load_keys()
    for slug, name_ko, portal in targets:
        collect_country(keys, slug, name_ko, portal, workers=24)

    for slug in codex_batch:
        enqueue_codex(slug)
        print(f"[Codex queue] Enqueued {slug} (25 chunks)")
    for slug in claude_batch:
        enqueue_claude(slug)
        print(f"[Claude queue] Enqueued {slug} (12 chunks)")

    ensure_claude_workers()
    print("Overnight 10-country collection & 3/7 queue distribution complete!")


if __name__ == "__main__":
    main()
