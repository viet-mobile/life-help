#!/usr/bin/env python3
import json,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
sys.path.insert(0,str(ROOT/'scripts'/'template-pipeline'))
sys.path.insert(0,str(ROOT/'scripts'))
from translate_country_profiles import PUB,VISA_PATH,is_valid_locale_profile
from daily_openai_pipeline import load_locales
langs,_=load_locales(); countries=[x['slug'] for x in json.loads(VISA_PATH.read_text(encoding='utf-8')) if x.get('slug')!='korea']
total=len(langs)*len(countries); done=0
for slug in countries:
    p=PUB/slug/'profile_ko.json'
    if not p.exists(): continue
    ko=json.loads(p.read_text(encoding='utf-8'))
    for lang in langs:
        try: done+=is_valid_locale_profile(lang,ko,json.loads((PUB/slug/'profiles'/f'{lang}.json').read_text(encoding='utf-8')))
        except Exception: pass
print(f'Stage 3 valid country-locale profiles: {done}/{total}; pending={total-done}')
