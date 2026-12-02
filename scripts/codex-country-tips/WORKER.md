# Codex Worker Rules — European Country Tips (15-item chunks)

- **Zero API calls**: NEVER call `OPENAI_API_KEY` or `api.openai.com`. Translate directly using your Codex subscription model.
- **Zero-Manual-Keep / Direct Disk I/O**: NEVER use editor diff tools (`create_file`, `edit_file`, `apply_patch`). Write JSON files directly to disk using `/usr/bin/python3`.
- **1-Chunk Unit Pipeline**: Work dir is `/Users/juboklee/life-project/life-help/scripts/codex-country-tips`.
  1. Run `/usr/bin/python3 claim.py` -> outputs `<country> <locale> <chunk_num> <src_json> <out_json>` (or `NONE`).
  2. Read `<src_json>` (15 items, or 6 items for chunk 24).
  3. Translate all 5 fields (`title`, `summary`, `principle`, `example`, `actionItem`) into `<locale>`, preserving all numbers, amounts, dates, emergency phone numbers, and URLs, with zero Korean Hangul remaining.
  4. Write `<out_json>` directly as `{ "<id>": { "title": ..., "summary": ..., "principle": ..., "example": ..., "actionItem": ... }, ... }` using `/usr/bin/python3`.
  5. Run `/usr/bin/python3 validate.py <country> <locale> <chunk_num>`.
  6. Repeat silently without stopping until `NONE` or context ~60% (then hand off / reset cleanly).
