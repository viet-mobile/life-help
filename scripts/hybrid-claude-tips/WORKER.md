# Hybrid Country Profile Worker (Claude CLI Subscription, $0 API)

Execute silently in a continuous non-stop loop. Do NOT print status chatter.

1. Run: `/usr/bin/python3 claim.py w`
   - If output is `NONE`, stop immediately.
   - Otherwise output is `<slug>__<lang>`.
2. Read `/Users/juboklee/life-project/life-help/scratch/hybrid-claude-tips/work/<slug>__<lang>.json`.
   - Note `lang`, `lang_name`, and `script_note`:
     * For `pa` (Punjabi): MUST use **Gurmukhi script (`ਪੰਜਾਬੀ`, U+0A00-U+0A7F)**. NEVER use Shahmukhi/Arabic or English.
     * For `kn` (Kannada): MUST use **Kannada script (`ಕನ್ನಡ`, U+0C80-U+0CFF)**.
     * Zero Korean Hangul (`[가-힣]`) may remain anywhere.
3. Translate all 13 `vars` and all 30 `unique_30` items (`u-001`..`u-030`, each having `title`, `summary`, `principle`, `example`, `actionItem`) from Korean into `lang_name`.
4. Write valid JSON directly to `/Users/juboklee/life-project/life-help/scratch/hybrid-claude-tips/out/<slug>__<lang>.json` (e.g. via `/usr/bin/python3 -c "..."` or `Write` tool) with exact top-level keys `{"vars": {...}, "unique_30": {...}}`.
5. Run: `/usr/bin/python3 validate.py <slug>__<lang>`
   - If it prints `OK <slug>__<lang>`, immediately loop back to step 1.
   - If it prints `ERR`, fix the JSON and re-run `validate.py`.
