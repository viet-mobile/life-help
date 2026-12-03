# Gold v2 Hybrid Pipeline Worker (Codex $0 API Queue)

Run silently in a non-stop loop. Never use editor UI diff tools; write files only via `/usr/bin/python3`.

1. Run: `/usr/bin/python3 claim.py d`
   - If `NONE`, stop. Otherwise note `<key>`.
2. Read `/Users/juboklee/life-project/life-help/scratch/hybrid-claude-tips/work/<key>.json` and check `task_type`:
   - If `task_type == "tpl"`: translate every entry in `items` into `lang_name` (follow `script_note`, keep ALL `{placeholder}` tokens exact, zero Korean Hangul), and write `{"tpl-101": {"title":..., "summary":..., "principle":..., "example":..., "actionItem":...}, ...}` to `out/<key>.json`.
   - If `task_type == "ko_v2"`: author accurate country-specific Korean values for every key in `missing_vars_schema` (100 factual variables: real deadlines, tax rates, min wage, deposit caps, voltage, tap water safety, BAC limit, etc.) AND author genuinely country-specific Korean insights for all `need_unique_ids` (`u-031`..`u-100`, each with `id, category, title, summary, principle, example, actionItem, relatedHref`). Write `{"vars": {...}, "unique_items": [...]}` to `out/<key>.json`.
   - If `task_type == "prof"`: translate all entries in `vars` and `unique` from Korean into `lang_name` (follow `script_note`, zero Hangul), and write `{"vars": {...}, "unique": {...}}` to `out/<key>.json`.
3. Run: `/usr/bin/python3 validate.py <key>`
   - If `OK <key>`, immediately loop back to step 1 until `NONE` or context ~60%.
   - If `ERR`, fix `out/<key>.json` and re-run `validate.py <key>`.
