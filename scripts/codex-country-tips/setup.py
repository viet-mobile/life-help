#!/usr/bin/env python3
"""Split 10 European countries' ko.json (366 items) into 15-item chunks under scratch/codex-country-tips/src/."""
import json
import os
from common import COUNTRIES, CHUNK, NCHUNKS, PUB, WORK, src_path


def main():
    os.makedirs(WORK, exist_ok=True)
    for c in COUNTRIES:
        ko_file = f"{PUB}/{c}/ko.json"
        items = json.load(open(ko_file, encoding="utf-8"))
        assert len(items) == 366, f"{c}/ko.json expected 366, got {len(items)}"
        sdir = f"{WORK}/src/{c}"
        os.makedirs(sdir, exist_ok=True)
        for n in range(NCHUNKS):
            chunk_items = items[n * CHUNK : (n + 1) * CHUNK]
            with open(src_path(c, n), "w", encoding="utf-8") as f:
                json.dump(chunk_items, f, ensure_ascii=False, separators=(",", ":"))
    print(f"Setup complete: {len(COUNTRIES)} countries x {NCHUNKS} chunks ({CHUNK} items/chunk)")


if __name__ == "__main__":
    main()
