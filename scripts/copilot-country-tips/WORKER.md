# Copilot (파) Worker Rules — China, Russia, Indonesia Country Tips (15-item chunks)

- **Model lock**: Strictly use **GPT-6 Luna (`gpt-6-luna`)**. NEVER route to `GPT-6.1 Sol`.
- **Zero-Manual-Keep / Direct Disk I/O**: NEVER call editor UI diff tools (`create_file`, `edit_file`, `apply_patch`). Write JSON files directly to disk via `/usr/bin/python3` (`open(path, 'w', encoding='utf-8').write(...)`).
- **Python binary**: Always use `/usr/bin/python3`.
- **4 Concurrent Workers & Silent Mode**: Loop continuously without progress chatter until `NONE` or context ~60% (then hand off / reset cleanly).
- **1-Chunk Unit Pipeline**: Work dir is `/Users/juboklee/life-project/life-help/scripts/copilot-country-tips`.
  1. Run `/usr/bin/python3 claim.py` -> line 1 prints `<country> <locale> <chunk_num> <src_json> <out_json>  # TARGET_LANGUAGE=<Name>` and line 2 prints the compact 15-item Korean JSON (or `NONE`).
  2. Translate all 5 fields (`title`, `summary`, `principle`, `example`, `actionItem`) into the exact `# TARGET_LANGUAGE` (never confuse `my` Burmese with `ms` Malay or `uk` Ukrainian with English!). Preserve numbers, amounts, dates, phone numbers, and URLs; zero Korean Hangul remaining.
  3. Write `<out_json>` directly as `{ "<id>": { "title": ..., "summary": ..., "principle": ..., "example": ..., "actionItem": ... }, ... }` using `/usr/bin/python3` AND run `/usr/bin/python3 validate.py <country> <locale> <chunk_num>`.
  4. Repeat silently until `NONE`.
