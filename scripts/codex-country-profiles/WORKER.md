# Codex Worker Rules — Stage 3 Country Profiles (189 countries x 88 locales)

Each (country, locale) pair = 13 institutional variables + 30 country-specific life tips, split into 2 parts:
part `a` = `vars` + tips u-001..u-015, part `b` = tips u-016..u-030. The queue walks countries from the END of the list; the API job walks from the front and skips anything you finish, so every pair you do saves API cost.

- **Zero API calls**: NEVER use `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `api.openai.com`, `api.anthropic.com` or any MT tool/script. Translate directly with your Codex subscription model.
- **Direct disk I/O**: NEVER use editor diff tools (`create_file`, `edit_file`, `apply_patch`). Write JSON to disk with `/usr/bin/python3`.
- **Silent and continuous**: no progress chatter. Output only on fatal error (1 line), quota exhausted (1 line), or `NONE` (1 line "queue empty").
- Work dir: `/Users/juboklee/life-project/life-help/scripts/codex-country-profiles`. Run every script as `/usr/bin/python3 <script>` from there.

## Loop (2 turns per part)
1. `/usr/bin/python3 claim.py` -> line 1 `CLAIM <country> <locale> <part> <out_json>`, line 2 the compact Korean JSON (or `NONE`).
2. Translate everything into `<locale>`, keeping the exact same structure and keys:
   - part a: `{"vars":{"name":..,"city":..,"currency":..,"emergency":..,"gov":..,"tax_id":..,"tax_org":..,"health":..,"transit":..,"labor_org":..,"consumer_org":..,"telecom":..,"pay":..},"unique_30":{"u-001":{"title":..,"summary":..,"principle":..,"example":..,"actionItem":..},..}}`
   - part b: `{"unique_30":{"u-016":{...},..}}`
   In ONE command write `<out_json>` with `/usr/bin/python3` (`ensure_ascii=False, separators=(',',':')`), then `&& /usr/bin/python3 validate.py <country> <locale> <part>`.
   - `OK` / `OK assembled ...` / `OK (already published ...)` -> next.
   - `FAIL reason` -> fix and re-validate (max 2 retries), else `/usr/bin/python3 claim.py --release <country> <locale> <part>` and continue.
3. Repeat until `NONE` or context ~50% (then hand off / reset cleanly).

## Translation rules (mandatory)
- `vars` are short noun phrases that get inserted into shared template sentences: translate them as bare names (no articles/case endings, no full sentences). `name` = the country's usual name in the target language; `city` = city names in their usual target-language form (keep separators like `·` or use the target language's list style); `currency` keeps the ISO code, e.g. `(EUR)`; `emergency` keeps every phone number exactly.
- Official institution / agency / company / app / service names: use the established target-language name if one exists, otherwise keep the official local name (transliterate only when that is normal usage). Keep acronyms (TIN, VAT, ...).
- Keep every number, amount, date, percentage, phone number and URL exactly; digits stay ASCII 0-9. Never convert or change a figure.
- Zero Hangul in the output. Title/summary must be in the locale's own script. Locale notes: zh-Hans simplified, zh-Hant traditional (Taiwan usage), yue Cantonese in traditional characters, pcm Nigerian Pidgin, ku Kurmanji in Latin script, sd Sindhi in Arabic script, arz Egyptian Arabic.
- Natural, full sentences; consistent register; `actionItem` stays a polite imperative; `title` stays short.
- Do not invent gender, number or referents (`authoring-policy/KOREAN-TRANSLATION-CONTEXT.md`): prefer neutral phrasing.

## Commands
- Status: `/usr/bin/python3 status.py`
