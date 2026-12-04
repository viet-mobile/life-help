#!/usr/bin/env python3
from __future__ import annotations
import json, os, sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
sys.path.insert(0,str(ROOT/'scripts'/'template-pipeline'))
sys.path.insert(0,str(ROOT/'scripts'))
from translate_country_profiles import PUB, VISA_PATH, is_valid_locale_profile
from daily_openai_pipeline import load_locales
CLAIMS=HERE/'.claims'
def pairs():
    langs,_=load_locales()
    countries=[x['slug'] for x in json.loads(VISA_PATH.read_text(encoding='utf-8')) if x.get('slug')!='korea']
    for slug in countries:
        src=PUB/slug/'profile_ko.json'
        if not src.exists(): continue
        ko=json.loads(src.read_text(encoding='utf-8'))
        for lang in langs:
            out=PUB/slug/'profiles'/f'{lang}.json'
            try:
                if is_valid_locale_profile(lang,ko,json.loads(out.read_text(encoding='utf-8'))): continue
            except Exception: pass
            yield slug,lang,src,out,ko
if len(sys.argv)>1 and sys.argv[1]=='--release':
    if len(sys.argv)<4: raise SystemExit('usage: claim.py --release <slug> <locale>')
    (CLAIMS/f'{sys.argv[2]}__{sys.argv[3]}.lock').unlink(missing_ok=True)
    raise SystemExit(0)
CLAIMS.mkdir(parents=True,exist_ok=True)
for slug,lang,src,out,ko in pairs():
    lock=CLAIMS/f'{slug}__{lang}.lock'
    try: fd=os.open(lock,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600)
    except FileExistsError: continue
    with os.fdopen(fd,'w') as f: f.write(f'{os.getpid()}\n')
    print(f'CLAIM {slug} {lang} {src} {out}')
    print(json.dumps(ko,ensure_ascii=False,separators=(',',':')))
    break
else: print('NONE')
