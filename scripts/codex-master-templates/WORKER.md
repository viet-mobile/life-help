# Codex Worker Rules — Stage 1 Master Templates (336 templates x 88 locales, 16-item chunks)

Goal: translate the 336 Korean master life-guide templates (`public/daily-tips/templates/ko_336.json`) once into every locale. All 190 countries share them, so this is the bottleneck of the hybrid pipeline.

- **Zero API calls**: NEVER use `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `api.openai.com` or any MT tool/script. Translate directly with your Codex subscription model.
- **Direct disk I/O**: NEVER use editor diff tools (`create_file`, `edit_file`, `apply_patch`). Write JSON to disk with `/usr/bin/python3`.
- **Silent and continuous**: no progress chatter. Output only on fatal error (1 line), quota exhausted (1 line), or `NONE` (1 line "queue empty").
- Work dir: `/Users/juboklee/life-project/life-help/scripts/codex-master-templates`. Run every script as `/usr/bin/python3 <script>` from there.

## Loop (2 turns per chunk)
1. `/usr/bin/python3 claim.py` -> line 1 `CLAIM <locale> <n> <src_json> <out_json>`, line 2 the compact 16-item Korean JSON (or `NONE`). Do not read `<src_json>` separately.
2. Translate all 5 fields (`title`, `summary`, `principle`, `example`, `actionItem`) of every item into `<locale>`. In ONE command, write `<out_json>` as `{"<id>":{"title":..,"summary":..,"principle":..,"example":..,"actionItem":..},..}` (same ids, same order, `ensure_ascii=False, separators=(',',':')`) with `/usr/bin/python3`, then `&& /usr/bin/python3 validate.py <locale> <n>`.
   - `OK` / `OK (merge deferred)` -> next chunk. (Deferred is normal while the old API job runs; merging happens later.)
   - `FAIL reason` -> fix and re-validate (max 2 retries), else `/usr/bin/python3 claim.py --release <locale> <n>` and continue.
3. Repeat until `NONE` or context ~50% (then hand off / reset cleanly).

## Translation rules (mandatory)
- **Placeholders**: copy every `{name}`, `{city}`, `{currency}`, `{emergency}`, `{portal}`, `{gov}`, `{gov_url}`, `{tax_id}`, `{tax_org}`, `{tax_url}`, `{health}`, `{health_url}`, `{transit}`, `{transit_url}`, `{labor_org}`, `{labor_url}`, `{consumer_org}`, `{consumer_url}`, `{telecom}`, `{pay}` EXACTLY, the same number of times as in the source field. Never translate, inflect, or drop them. Keep `[{name}]` / `[{city}]` brackets.
- They are filled with country-specific values later, so write sentences that stay grammatical with any value (avoid case endings/articles glued to a placeholder where the language allows).
- Zero Hangul in the output. Keep every number, percentage, and day count (e.g. 183) as ASCII digits.
- Locale notes: zh-Hans simplified, zh-Hant traditional (Taiwan usage), yue Cantonese in traditional characters, pcm Nigerian Pidgin, ku Kurmanji in Latin script, sd Sindhi in Arabic script, arz Egyptian Arabic. Title/summary must be in the locale's own script.
- Natural, full sentences; consistent register; `actionItem` stays a polite imperative; `title` stays short.
- Do not invent gender, number, or referents (`authoring-policy/KOREAN-TRANSLATION-CONTEXT.md`): prefer neutral phrasing.

## Commands
- Status: `/usr/bin/python3 status.py`
- Merge after the API job ends (safe to re-run; only fills missing/invalid items): `/usr/bin/python3 merge.py`
