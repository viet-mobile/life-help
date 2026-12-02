# Codex Worker Rules — European Country Tips (15-item chunks)

- **Zero API calls**: NEVER call `OPENAI_API_KEY` or `api.openai.com`. Translate directly using your Codex subscription model.
- **Zero-Manual-Keep / Direct Disk I/O**: NEVER use editor diff tools (`create_file`, `edit_file`, `apply_patch`). Write JSON files directly to disk using `/usr/bin/python3`.
- **1-Chunk Unit Pipeline (2 turns per chunk — max speed)**: Work dir is `/Users/juboklee/life-project/life-help/scripts/codex-country-tips`.
  1. Run `/usr/bin/python3 claim.py` -> outputs `<country> <locale> <chunk_num> <src_json> <out_json>` on line 1 and the compact 15-item Korean JSON on line 2 (or `NONE`). Do NOT waste a turn reading `<src_json>` separately.
  2. Translate all 5 fields (`title`, `summary`, `principle`, `example`, `actionItem`) into `<locale>`, preserving all numbers, amounts, dates, emergency phone numbers, and URLs, with zero Korean Hangul remaining.
  3. In ONE command, write `<out_json>` directly as `{ "<id>": { "title": ..., "summary": ..., "principle": ..., "example": ..., "actionItem": ... }, ... }` (`separators=(',',':')`) using `/usr/bin/python3` AND run `/usr/bin/python3 validate.py <country> <locale> <chunk_num>` right after (`&&`).
  4. Repeat silently without stopping until `NONE` or context ~50% (then hand off / reset cleanly).
