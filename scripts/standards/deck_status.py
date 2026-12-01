#!/usr/bin/env python3
"""덱 번역 현황 (aux: 예시·표 보조 자료). 사용: /usr/bin/python3 scripts/standards/deck_status.py [--watch [초]] [--all]
- deck-assigned.txt의 언어별 상태: done / fake(검증 실패) / working(최근 수정 or deck 잠금) / missing
- 최근 완료 간격 중 30분 초과를 제외한 속도와 남은 시간 추정, 전체 요약. 읽기 전용."""
import sys, time, argparse, os
import aux_common as c, validate_aux

LOCKS = c.HANDOFF / "locks"
ASSIGNED = c.HANDOFF / "deck-assigned.txt"

def state(l):
    f = c.AUX / f"{l}.json"
    tmp = [p for p in c.AUX.glob(f".{l}*")]
    if f.exists():
        return "done" if not validate_aux.run(l) else "fake"
    if tmp and time.time() - max(p.stat().st_mtime for p in tmp) < 600: return "working"
    if (LOCKS / f"aux-{l}.deck").exists() and time.time() - (LOCKS / f"aux-{l}.deck").stat().st_mtime < 3600: return "working"
    return "missing"

def ago(t):
    s = int(time.time() - t)
    return f"{s//3600}h{s%3600//60:02d}m" if s >= 3600 else f"{s//60}m{s%60:02d}s"

def recent_seconds_per_language(completed):
    intervals = [b - a for a, b in zip(completed, completed[1:]) if 0 < b - a <= 30 * 60]
    recent = intervals[-5:]
    return sum(recent) / len(recent) if recent else None

def render(show_all):
    sp = c.split()
    targets = sp["deck"] + sp["clk"]
    deck = [line.strip() for line in ASSIGNED.read_text(encoding="utf-8").splitlines() if line.strip()]
    if len(deck) != len(set(deck)):
        raise ValueError(f"중복된 덱 배정 언어: {ASSIGNED}")
    unknown = [l for l in deck if l not in targets]
    if unknown:
        raise ValueError(f"유효하지 않은 덱 배정 언어: {', '.join(unknown)}")
    other = [l for l in targets if l not in deck]
    rows = []
    for l in deck:
        f = c.AUX / f"{l}.json"
        rows.append((l, state(l), f.stat().st_mtime if f.exists() else None))
    cnt = {}
    for _, s, _ in rows: cnt[s] = cnt.get(s, 0) + 1
    out = [f"=== 덱 번역 현황 {time.strftime('%Y-%m-%d %H:%M:%S')} ==="]
    out.append(f"덱 담당 {len(deck)}개: " + "  ".join(f"{k}={v}" for k, v in sorted(cnt.items())))
    done_m = sorted(m for _, s, m in rows if s == "done" and m)
    per = recent_seconds_per_language(done_m)
    left = cnt.get("missing", 0) + cnt.get("working", 0) + cnt.get("fake", 0)
    if per is not None:
        out.append(f"최근 속도: 언어당 약 {per/60:.1f}분 · 남은 {left}개 예상 {left*per/3600:.1f}시간 (30분 초과 간격 제외)")
    else:
        out.append(f"최근 속도: 추정 불가 · 남은 {left}개 예상 시간: 추정 불가 (유효한 완료 간격 없음)")
    if done_m: out.append(f"마지막 완료: {ago(done_m[-1])} 전")
    out.append("")
    for l, s, m in rows:
        mark = {"done": "✅", "working": "🔄", "fake": "❌", "missing": "⬜"}[s]
        out.append(f"{mark} {l:6s} {s:8s} {('수정 ' + ago(m) + ' 전') if m else ''}")
    if show_all:
        out.append("\n--- 기타 언어 (현재 담당 미표시) ---")
        ck = {}
        for l in other:
            s = state(l); ck[s] = ck.get(s, 0) + 1
            if s != "done": out.append(f"   {l:6s} {s}")
        out.append("요약: " + "  ".join(f"{k}={v}" for k, v in sorted(ck.items())) + f" / {len(other)}")
    total = sum(1 for l in deck + other if state(l) == "done")
    out.append(f"\n전체 aux 완료: {total}/{len(targets)}개 언어")
    pid = os.popen("pgrep -f aux_api_translate").read().split()
    out.append("API 번역 프로세스: " + ("실행 중" if pid else "없음"))
    return "\n".join(out)

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--watch", nargs="?", const=30, type=int)
    ap.add_argument("--all", action="store_true", help="다른 언어의 요약과 미완료 상태도 표시")
    a = ap.parse_args()
    if a.watch:
        try:
            while True:
                os.system("clear"); print(render(a.all)); time.sleep(a.watch)
        except KeyboardInterrupt: pass
    else:
        print(render(a.all))
