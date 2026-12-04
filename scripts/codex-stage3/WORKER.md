# Codex subscription worker — Stage 3 country profiles

Translate the 190-country hybrid profiles without API or machine-translation calls. Never use `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, API endpoints, or MT scripts. Use the Codex subscription model directly.

Work directory: `/Users/juboklee/life-project/life-help/scripts/codex-stage3`. Run scripts with `/usr/bin/python3` from this directory. Write translated JSON directly to the claimed output path using `/usr/bin/python3`; do not use editor diff tools.

## Loop
1. Run `/usr/bin/python3 claim.py`. It prints `CLAIM <country> <locale> <source> <output>` and the complete Korean profile as compact JSON, or `NONE`. Do not separately read the source file.
2. Translate every `vars` value except URL variables, and all five fields of all 30 `unique_30` items. Keep all item IDs and order. Write the complete output file as compact UTF-8 JSON: `{"vars":{...},"unique_30":{...}}`, with `ensure_ascii=False` and compact separators.
3. Copy these URL variables verbatim from the Korean source: `portal`, `gov_url`, `tax_url`, `health_url`, `transit_url`, `labor_url`, `consumer_url`.
4. Run `/usr/bin/python3 validate.py <country> <locale>`. On `OK`, immediately claim the next profile. On `FAIL`, fix and validate (up to 2 retries). If still failing or handing off, release with `/usr/bin/python3 claim.py --release <country> <locale>`.
5. Continue until `NONE` or context is nearly half used; hand off any active claim before stopping.

## Translation rules
- Preserve all placeholders exactly, with the same count in each corresponding field, and preserve URLs, proper names, phone numbers, numbers, dates, amounts, percentages, units, and legal deadlines.
- No Hangul may remain in translated text. Use the target locale's proper script and conventions. Write natural full sentences; keep `actionItem` polite and imperative.
- Do not invent gender, number, or referents. Prefer neutral phrasing.
- Output only on fatal error (one line), exhausted quota (one line), or `NONE` (one line: `queue empty`).
