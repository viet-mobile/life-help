#!/usr/bin/env python3
"""Show Codex European country-tips queue progress."""
import json
import os
from common import COUNTRIES, NCHUNKS, final_path, locales, ok_path


def main():
    locs = locales()
    total_files = len(COUNTRIES) * len(locs)
    done_files = 0
    done_chunks = 0
    for c in COUNTRIES:
        for l in locs:
            fp = final_path(c, l)
            if os.path.exists(fp):
                try:
                    d = json.load(open(fp, encoding="utf-8"))
                    if isinstance(d, dict) and len(d) == 366:
                        done_files += 1
                        done_chunks += NCHUNKS
                        continue
                except Exception:
                    pass
            done_chunks += sum(1 for k in range(NCHUNKS) if os.path.exists(ok_path(c, l, k)))
    print(f"chunks {done_chunks}/{total_files * NCHUNKS}  files {done_files}/{total_files}  languages {len(locs)}")


if __name__ == "__main__":
    main()
