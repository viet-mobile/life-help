#!/usr/bin/env python3
"""Validate Europe 10-country life-info source files and optional 88-locale overlays."""
import json, re, sys
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
BASE=ROOT/"public/daily-tips/countries"
REG=(ROOT/"messages/registry.ts").read_text(encoding="utf-8")
M=re.search(r"export const locales = \[(.*?)\] as const;",REG,re.S)
if not M: raise SystemExit("cannot parse locale registry")
LOCALES=[x for x in re.findall(r'"([^"]+)"',M.group(1)) if x!="ko"]
COUNTRIES=["uk","deutsch","france","espania","italia","poland","ireland","turkiye","czechia","hungary"]
PORTALS={"uk":"https://www.gov.uk","deutsch":"https://www.make-it-in-germany.com","france":"https://www.service-public.fr","espania":"https://administracion.gob.es","italia":"https://www.integrazionemigranti.gov.it","poland":"https://www.gov.pl","ireland":"https://www.gov.ie","turkiye":"https://en.goc.gov.tr","czechia":"https://mv.gov.cz/mvcren","hungary":"https://kormany.hu"}
CATEGORIES={"wealth","saving","career","health","travel","problem","shopping","energy"}
FIELDS=("title","summary","principle","example","actionItem")
CHECK_TRANSLATIONS="--translations" in sys.argv
bad=[]; review=[]; sources=0
for country in COUNTRIES:
 p=BASE/country/"ko.json"
 if not p.exists(): bad.append((country,"ko","missing source")); continue
 try: items=json.loads(p.read_text(encoding="utf-8"))
 except Exception as e: bad.append((country,"ko",f"invalid JSON: {e}")); continue
 expected=[f"{country}-l-{i:03d}" for i in range(1,367)]
 ids=[x.get("id") for x in items] if isinstance(items,list) else []
 if ids!=expected: bad.append((country,"ko",f"IDs/count mismatch ({len(ids)})")); continue
 sources+=1
 titles=set()
 for n,item in enumerate(items,1):
  for field in FIELDS:
   if not isinstance(item.get(field),str) or not item[field].strip(): bad.append((country,"ko",f"{item.get('id')} missing {field}"))
  title=item.get("title","")
  if title in titles: bad.append((country,"ko",f"duplicate title {item.get('id')}"))
  titles.add(title)
  if item.get("category") not in CATEGORIES: bad.append((country,"ko",f"invalid category {item.get('id')}"))
  if item.get("dayOfYear")!=n: bad.append((country,"ko",f"invalid day index {item.get('id')}"))
  if item.get("relatedHref")!=PORTALS[country]: bad.append((country,"ko",f"unapproved official portal {item.get('id')}"))
 if CHECK_TRANSLATIONS:
  for locale in LOCALES:
   q=BASE/country/f"{locale}.json"
   if not q.exists(): bad.append((country,locale,"missing overlay")); continue
   try: overlay=json.loads(q.read_text(encoding="utf-8"))
   except Exception as e: bad.append((country,locale,f"invalid JSON: {e}")); continue
   if not isinstance(overlay,dict) or list(overlay.keys())!=expected:
    bad.append((country,locale,f"overlay IDs/count mismatch ({len(overlay) if isinstance(overlay,dict) else type(overlay).__name__})")); continue
   for idx,(oid,entry) in enumerate(overlay.items()):
    if not isinstance(entry,dict) or any(not isinstance(entry.get(k),str) or not entry[k].strip() for k in FIELDS):
     bad.append((country,locale,f"incomplete {oid}")); break
    source=items[idx]
    for field in FIELDS:
     translated=entry[field]
     if re.search(r"[가-힣]",translated): bad.append((country,locale,f"Hangul remains {oid}:{field}")); break
     if re.findall(r"\d+",source[field])!=re.findall(r"\d+",translated): review.append({"country":country,"locale":locale,"id":oid,"field":field,"source":source[field],"translation":translated})
     if re.findall(r"https?://[^\s)\]]+",source[field])!=re.findall(r"https?://[^\s)\]]+",translated): bad.append((country,locale,f"URLs differ {oid}:{field}")); break
if review:
 out=ROOT/"logs/europe-life-366/numeric-review.json"; out.parent.mkdir(parents=True,exist_ok=True); out.write_text(json.dumps(review,ensure_ascii=False,indent=2),encoding="utf-8")
print(f"source countries: {sources}/{len(COUNTRIES)}; target locales: {len(LOCALES)}")
if CHECK_TRANSLATIONS: print(f"expected overlay files: {len(COUNTRIES)*len(LOCALES)}; failures: {len(bad)}; numeric notation review: {len(review)}")
else: print(f"source failures: {len(bad)}")
if bad:
 for x in bad[:40]: print("FAIL",*x)
 raise SystemExit(1)
