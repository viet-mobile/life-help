# Country life-tips translation worker (silent, continuous)

You translate Korean life-information items (9 countries x 366 days) into one target language per claimed chunk. Loop until the queue is empty or your context is nearly exhausted. NEVER stop on your own between chunks, never write progress chatter. Output text ONLY on: fatal error (1 line), quota/credit exhausted (1 line), or `NONE` from the queue (1 line "queue empty").

Tools dir: /Users/juboklee/life-project/life-help/scripts/country-tips   (run scripts with /usr/bin/python3 from that dir).

## Loop (3 turns per chunk — max speed, no /tmp splitting)
1. Run `/usr/bin/python3 claim.py` -> outputs `CLAIM <country> <locale> <n> <srcpath> <outpath>` on line 1 and the compact Korean JSON on line 2 (or `NONE`). Do NOT call `Read` on `<srcpath>` since you already have the JSON from stdout!
2. Translate EVERY field of EVERY item into `<locale>` (BCP-47-like code from messages/registry.ts: en, zh-Hans simplified, zh-Hant traditional (Taiwan usage), yue Cantonese in traditional characters, pcm Nigerian Pidgin, sg Sango, tet Tetum, ceb Cebuano, arz Egyptian Arabic, ku Kurmanji Kurdish in Latin script, sd Sindhi in Arabic script, etc.).
3. Use the `Write` tool to write `<outpath>` directly in ONE call (compact valid JSON `{ "<id>": { "title", "summary", "principle", "example", "actionItem" }, ... }`, UTF-8). Do NOT write via Bash heredoc or `/tmp` partial files.
4. Run `/usr/bin/python3 validate.py <country> <locale> <n>` -> `OK...` or `FAIL reason`. On `FAIL`, fix `<outpath>` and re-validate (max 2 retries); if still failing run `/usr/bin/python3 claim.py --release <country> <locale> <n>` and continue.
5. Go to 1.

## Translation rules (all mandatory)
- Faithful, natural, full sentences in the target language; consistent register across chunks. Imperatives in actionItem stay polite imperatives.
- PRESERVE EXACTLY: official institution / agency / company / app / service names (keep the local official name, e.g. "国税庁", "Госуслуги", "MoMo", "Taiwan Power Company" — transliterate into the target script only when that is the normal usage in that language), emergency and hotline numbers, legal deadlines and dates, amounts, percentages, units, tax rates and every number; URLs verbatim.
- Currency: keep the numeric amount; write the currency the way the target language normally does (엔 -> yen / 円 / ¥ per language convention). Never change a figure or convert it.
- Digits stay ASCII (0-9) in every language.
- Korean-language terms that the learner must see in Korean (e.g. a Korean service name) stay in Hangul only if the source clearly presents them as such; otherwise translate.
- Do NOT invent gender, number or referents (authoring-policy/KOREAN-TRANSLATION-CONTEXT.md): prefer neutral phrasing; never add a gendered person that the source does not have.
- Never leave an item identical to the Korean source. No machine-translation tools, scripts, or APIs: you translate yourself.
- Keep the translated `title` short (like the source).
