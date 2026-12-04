#!/usr/bin/env python3
from __future__ import annotations
import json, re, sys
from collections import Counter
from pathlib import Path
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
sys.path.insert(0,str(ROOT/'scripts'/'template-pipeline'))
sys.path.insert(0,str(ROOT/'scripts'))
from translate_country_profiles import PUB,VISA_PATH,URL_VARS,FIELDS,is_valid_locale_profile
if len(sys.argv)<3: raise SystemExit('usage: validate.py <slug> <locale>')
slug,lang=sys.argv[1:3]
ko=json.loads((PUB/slug/'profile_ko.json').read_text(encoding='utf-8'))
out=PUB/slug/'profiles'/f'{lang}.json'
try: dst=json.loads(out.read_text(encoding='utf-8'))
except Exception as e: print(f'FAIL unreadable JSON: {e}'); raise SystemExit(1)
if not is_valid_locale_profile(lang,ko,dst): print('FAIL schema, script, Hangul, or missing field'); raise SystemExit(1)
if list(dst['unique_30']) != [u['id'] for u in ko['unique_30'][:30]]: print('FAIL item ids/order differ'); raise SystemExit(1)
for key in URL_VARS:
    if dst['vars'].get(key)!=ko['vars'].get(key): print(f'FAIL URL variable changed: {key}'); raise SystemExit(1)
ph=re.compile(r'\{[a-zA-Z0-9_]+\}')
for u in ko['unique_30'][:30]:
    for field in FIELDS:
        if Counter(ph.findall(dst['unique_30'][u['id']][field])) != Counter(ph.findall(u[field])):
            print(f'FAIL {u["id"]} {field}: placeholders differ'); raise SystemExit(1)
(HERE/'.claims'/f'{slug}__{lang}.lock').unlink(missing_ok=True)
print('OK')
