#!/usr/bin/env python3
"""
nightly_190_visa_rolemodel_updater.py
Overnight automated maintenance for:
  1. 190-country Visa Information monitoring & official portal change detection.
  2. 190-country Role Models daily expansion (1 country/day: 1 male + 1 female),
     enforcing strict vetting criteria.
"""

from __future__ import annotations

import json
import os
import re
import ssl
import urllib.error
import urllib.request
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VISA_PATH = ROOT / "lib" / "visa" / "data" / "visa-info.json"
ROLEMODELS_PATH = ROOT / "lib" / "region" / "roleModels.json"
LOGS_DIR = ROOT / "logs"
ENV_FILE = ROOT / ".env.local"

ROLEMODEL_VETTING_RULES = """
STRICT ROLE MODEL VETTING CRITERIA (MANDATORY — ZERO EXCEPTIONS):
1. Select exactly 1 male and 1 female notable, real-world inspiring figure born in or representing the target country.
2. STRICTLY EXCLUDE anyone who is or has been:
   - Transgender
   - Homosexual / gay / lesbian
   - A politician (current or former elected/appointed political figure)
   - A religious leader / clergy
   - A criminal or convicted of any crime
   - Involved in any scandal, major public controversy, or polarizing/divisive incident with sharp partisan/public conflict
3. MARITAL & PERSONAL LIFE INTEGRITY:
   - If married, must be maintaining a peaceful, harmonious family life (widowhood/bereavement of a spouse is acceptable).
   - Must have ZERO history of sexual scandals, affairs, or publicly dating another person outside a stable marriage.
4. Prefer respected scientists, doctors, engineers, educators, artists, athletes, entrepreneurs, or humanitarian contributors with clean, widely admired reputations.
""".strip()


def load_api_keys() -> dict[str, str]:
    keys: dict[str, str] = {}
    if ENV_FILE.exists():
        for line in ENV_FILE.read_text(encoding="utf-8").splitlines():
            if "=" in line and not line.strip().startswith("#"):
                k, v = line.strip().split("=", 1)
                keys[k] = v.strip().strip('"').strip("'")
    for k in ("OPENAI_API_KEY", "ANTHROPIC_API_KEY"):
        if os.environ.get(k):
            keys[k] = os.environ[k]
    return keys


def monitor_visa_portals(date_str: str, batch_size: int = 19) -> dict:
    """Checks a rotating daily slice of 190 countries' official visa portals for availability/changes."""
    if not VISA_PATH.exists():
        return {"checked": 0, "changed": 0, "errors": ["Missing visa-info.json"]}

    visa_data = json.loads(VISA_PATH.read_text(encoding="utf-8"))
    day_idx = datetime.strptime(date_str, "%Y%m%d").timetuple().tm_yday
    total = len(visa_data)
    start = ((day_idx - 1) * batch_size) % max(total, 1)
    indices = [(start + i) % total for i in range(min(batch_size, total))]

    ctx = ssl.create_default_context()
    checked = 0
    ok_count = 0
    alerts: list[dict] = []
    today_iso = datetime.strptime(date_str, "%Y%m%d").strftime("%Y-%m-%d")

    for idx in indices:
        entry = visa_data[idx]
        slug = entry.get("slug", "")
        portals = entry.get("officialPortals") or []
        if not portals:
            continue
        url = portals[0].get("url", "")
        if not url:
            continue
        checked += 1
        try:
            req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": "LIFE.HELP-VisaMonitor/1.0"})
            with urllib.request.urlopen(req, timeout=8, context=ctx) as resp:
                code = resp.status
                if 200 <= code < 400:
                    ok_count += 1
                    entry["verifiedAt"] = today_iso
                else:
                    alerts.append({"slug": slug, "url": url, "status": code})
        except Exception as exc:
            alerts.append({"slug": slug, "url": url, "error": str(exc)[:120]})

    VISA_PATH.write_text(json.dumps(visa_data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    LOGS_DIR.mkdir(parents=True, exist_ok=True)
    report = {
        "date": date_str,
        "checked_countries": checked,
        "ok_count": ok_count,
        "alerts": alerts,
    }
    (LOGS_DIR / f"visa_monitor_{date_str}.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    return report


def _call_anthropic_json(api_key: str, prompt: str) -> dict | None:
    try:
        req = urllib.request.Request(
            "https://api.anthropic.com/v1/messages",
            data=json.dumps({
                "model": "claude-haiku-5-5",
                "max_tokens": 1500,
                "temperature": 0.2,
                "messages": [{"role": "user", "content": prompt}],
            }).encode("utf-8"),
            headers={
                "x-api-key": api_key,
                "anthropic-version": "2023-06-01",
                "content-type": "application/json",
            },
        )
        with urllib.request.urlopen(req, timeout=60) as r:
            data = json.load(r)
        text = "".join(b.get("text", "") for b in data.get("content", []) if b.get("type") == "text").strip()
        text = re.sub(r"^```(?:json)?\s*", "", text)
        text = re.sub(r"\s*```$", "", text)
        return json.loads(text)
    except Exception:
        return None


def append_daily_rolemodel_pair(date_str: str, keys: dict[str, str]) -> dict:
    """Adds 1 vetted male + 1 vetted female role model for 1 country per day."""
    if not ROLEMODELS_PATH.exists():
        return {"status": "skipped", "reason": "Missing roleModels.json"}

    rm_list = json.loads(ROLEMODELS_PATH.read_text(encoding="utf-8"))
    if not rm_list:
        return {"status": "skipped", "reason": "Empty roleModels.json"}

    day_idx = datetime.strptime(date_str, "%Y%m%d").timetuple().tm_yday
    target = rm_list[(day_idx - 1) % len(rm_list)]
    country_ko = target.get("country", "")
    code = target.get("code", "")

    existing_names = {
        (target.get("male") or {}).get("name", ""),
        (target.get("female") or {}).get("name", ""),
    }
    for pair in target.get("additionalPairs", []):
        if isinstance(pair, dict):
            if pair.get("date") == date_str:
                return {"status": "already_added_today", "country": country_ko, "code": code}
            existing_names.add((pair.get("male") or {}).get("name", ""))
            existing_names.add((pair.get("female") or {}).get("name", ""))

    api_key = keys.get("ANTHROPIC_API_KEY", "")
    if not api_key:
        return {"status": "skipped_no_api_key", "country": country_ko, "code": code}

    prompt = (
        f"Select 1 male and 1 female notable role model from {country_ko} ({code}) for Korean learners.\n"
        f"Exclude these already-listed names: {sorted(n for n in existing_names if n)}\n\n"
        f"{ROLEMODEL_VETTING_RULES}\n\n"
        "Return ONLY valid JSON in Korean matching this exact schema:\n"
        '{"vetting_passed": true, '
        '"male": {"name": "Name (한국어 표기)", "role": "직업/분야", "story": "2~3문장 한국어 소개"}, '
        '"female": {"name": "Name (한국어 표기)", "role": "직업/분야", "story": "2~3문장 한국어 소개"}}'
    )
    cand = _call_anthropic_json(api_key, prompt)
    if not isinstance(cand, dict) or not cand.get("vetting_passed"):
        return {"status": "skipped_vetting_failed", "country": country_ko, "code": code}

    m = cand.get("male") or {}
    f = cand.get("female") or {}
    if not (m.get("name") and m.get("role") and m.get("story") and f.get("name") and f.get("role") and f.get("story")):
        return {"status": "skipped_incomplete", "country": country_ko, "code": code}
    if m["name"] in existing_names or f["name"] in existing_names:
        return {"status": "skipped_duplicate", "country": country_ko, "code": code}

    target.setdefault("additionalPairs", []).append({
        "date": date_str,
        "male": {"name": m["name"].strip(), "role": m["role"].strip(), "story": m["story"].strip()},
        "female": {"name": f["name"].strip(), "role": f["role"].strip(), "story": f["story"].strip()},
    })
    ROLEMODELS_PATH.write_text(json.dumps(rm_list, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return {"status": "added", "country": country_ko, "code": code, "male": m["name"], "female": f["name"]}


def main() -> None:
    date_str = datetime.now().strftime("%Y%m%d")
    keys = load_api_keys()
    visa_res = monitor_visa_portals(date_str)
    print(f"🛂 190개국 비자 포털 일일 감시 완료: {visa_res['ok_count']}/{visa_res['checked_countries']} 정상 (알림 {len(visa_res['alerts'])}건)")
    rm_res = append_daily_rolemodel_pair(date_str, keys)
    print(f"🌟 190개국 일일 롤모델(남1·여1) 업데이트: {rm_res}")


if __name__ == "__main__":
    main()
