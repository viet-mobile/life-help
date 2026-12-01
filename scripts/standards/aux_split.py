#!/usr/bin/env python3
"""Writes aux_gap_report.json (owners + gaps) and prints the clk/deck split."""
import json, time
import aux_common as c
sp = c.split()
src = json.loads((c.ROOT / "scripts/standards/aux_source.json").read_text(encoding="utf-8"))
wm = json.loads((c.STD / "word_meanings.json").read_text(encoding="utf-8"))
nt = json.loads((c.STD / "note_translations.json").read_text(encoding="utf-8"))
import validate_aux
rep = {"generated": time.strftime("%F %T"), "items_per_language": len(src), "split": sp, "languages": {}}
for l in c.locales():
    owner = "clk" if l in sp["clk"] else ("deck" if l in sp["deck"] else "existing")
    r = {"owner": owner, "word_meanings_missing": sum(1 for w in wm if l not in wm[w]), "notes_missing": sum(1 for n in nt if l not in nt[n])}
    if owner != "existing":
        e = validate_aux.run(l) if (c.AUX / f"{l}.json").exists() else ["missing file"]
        r["aux_file"] = "done" if not e else ("missing" if e == ["missing file"] else "invalid")
    rep["languages"][l] = r
(c.ROOT / "scripts/standards/aux_gap_report.json").write_text(json.dumps(rep, ensure_ascii=False, indent=1), encoding="utf-8")
print(json.dumps(sp))
