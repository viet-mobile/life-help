#!/usr/bin/env python3
"""validate_aux.py LANG [FILE]  - validate public/standards/aux/{lang}.json (or FILE)."""
import json, sys
import aux_common as c
src = json.loads((c.ROOT / "scripts/standards/aux_source.json").read_text(encoding="utf-8"))
def run(lang, file=None):
    p = c.Path(file) if file else c.AUX / f"{lang}.json"
    try: d = json.loads(p.read_text(encoding="utf-8"))
    except Exception as e: return [f"invalid JSON/missing: {e}"]
    return c.validate_obj(d, src)
if __name__ == "__main__":
    e = run(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
    if e: print("FAIL", len(e)); [print(" ", x) for x in e[:30]]; sys.exit(1)
    print("PASS", sys.argv[1])
