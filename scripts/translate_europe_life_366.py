#!/usr/bin/env python3
"""Translate European country life guides to the 88 non-Korean LIFE.HELP locales.
One country per run; resumes from non-public checkpoint files; installs only full validated overlays.
"""
import concurrent.futures, json, os, re, sys, time, urllib.error, urllib.request
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
BASE=ROOT/"public/daily-tips/countries"
STATE=ROOT/"logs/europe-life-366/translations"
QUEUE=ROOT/"scratch/codex-country-tips"
COUNTRIES=["uk","deutsch","france","espania","italia","poland","ireland","turkiye","czechia","hungary"]
COUNTRY_NAMES={"uk":"United Kingdom","deutsch":"Germany","france":"France","espania":"Spain","italia":"Italy","poland":"Poland","ireland":"Ireland","turkiye":"Türkiye","czechia":"Czechia","hungary":"Hungary"}
FIELDS=("title","summary","principle","example","actionItem")
CHUNK=15
WORKERS=3
MODEL="gpt-4o-mini"

def locale_names():
 text=(ROOT/"messages/registry.ts").read_text(encoding="utf-8")
 return {code:name for code,name,native in re.findall(r'\{\s*code:\s*"([^\"]+)"\s*,\s*name:\s*"([^\"]+)"\s*,\s*nativeName:\s*"([^\"]+)"',text)}

def locales():
 text=(ROOT/"messages/registry.ts").read_text(encoding="utf-8")
 m=re.search(r"export const locales = \[(.*?)\] as const;",text,re.S)
 if not m: raise RuntimeError("cannot parse locale registry")
 return [x for x in re.findall(r'"([^"]+)"',m.group(1)) if x!="ko"]

def api_key():
 if os.environ.get("OPENAI_API_KEY"): return os.environ["OPENAI_API_KEY"]
 for p in (ROOT/".env.local",ROOT/".dev.vars"):
  if p.exists():
   for line in p.read_text(encoding="utf-8").splitlines():
    if line.startswith("OPENAI_API_KEY="): return line.split("=",1)[1].strip().strip('"').strip("'")
 raise SystemExit("OPENAI_API_KEY missing")

def call(prompt,key,model=None):
 body=json.dumps({"model":model or MODEL,"temperature":0.1,"response_format":{"type":"json_object"},"messages":[{"role":"user","content":prompt}]}).encode()
 req=urllib.request.Request("https://api.openai.com/v1/chat/completions",data=body,headers={"Authorization":"Bearer "+key,"Content-Type":"application/json"})
 last=None
 for attempt in range(5):
  try:
   with urllib.request.urlopen(req,timeout=120) as r: data=json.load(r)
   return json.loads(data["choices"][0]["message"]["content"])
  except urllib.error.HTTPError as e:
   last=f"HTTP {e.code}"
   if e.code not in (408,429,500,502,503,504,529): break
  except Exception as e:
   last=str(e)
  if attempt<4: time.sleep(2**attempt)
 raise RuntimeError(last or "translation request failed")

def translate_chunk(country,locale,language,entries,key):
    if locale == "ku": language = "Kurdish (Kurmanji, Latin script; native name Kurdî)"
    pending=list(entries); translated={}; last=None
    for attempt in range(2):
        data=[{"id":x["id"],**{f:x[f] for f in FIELDS}} for x in pending]
        prompt=(
          f"Translate the Korean LIFE.HELP practical living-guide content into {language} (locale {locale}) for residents in {country}.\n"
          "Translate all five text fields naturally and completely. Do not add, omit, summarize, or alter legal meaning, conditions, dates, amounts, percentages, phone numbers, URLs, app/institution names, or procedures. "
          "Preserve exact numerical quantities, amounts, dates, percentages, phone numbers, and units. Use natural numeric notation for the target language; never round or convert units. Keep all links unchanged. "
          "Do not guess a person's gender from a name; use natural inclusive wording when gender is unspecified. Avoid mechanical substitutions. "
          "Return a JSON object whose keys are the exact IDs below and whose values are objects with exactly title, summary, principle, example, actionItem. Do not return any Korean Hangul in translated fields.\n"
          +json.dumps(data,ensure_ascii=False,separators=(",",":"))
          +(f"\nCorrect these previous validation issues: {last}" if last else "")
        )
        out=call(prompt,key,model=("gpt-4o" if locale=="ku" else None)); bad=[]
        for x in pending:
            v=out.get(x["id"])
            if not isinstance(v,dict) or any(not isinstance(v.get(f),str) or not v[f].strip() for f in FIELDS):
                bad.append((x,f"missing fields {x['id']}")); continue
            item={f:v[f].strip() for f in FIELDS}; issues=[]
            for f in FIELDS:
                value=item[f]
                if re.search(r"[가-힣]",value): issues.append(f"Hangul {x['id']}:{f}")
                src_urls=re.findall(r"https?://[^\s)\]]+",x[f]); dst_urls=re.findall(r"https?://[^\s)\]]+",value)
                if src_urls!=dst_urls: issues.append(f"URL {x['id']}:{f}")
            if issues: bad.append((x,"; ".join(issues)))
            else: translated[x["id"]]=item
        if not bad: return translated
        last=" | ".join(msg for _,msg in bad[:12]); pending=[x for x,_ in bad]
    # Retry only the remaining difficult items with the stronger fallback model.
    data=[{"id":x["id"],**{f:x[f] for f in FIELDS}} for x in pending]
    fallback_prompt=(
      f"Translate these Korean LIFE.HELP entries into {language} (locale {locale}) for residents in {country}. "
      "Translate all five fields and remove every Hangul syllable; transliterate proper names naturally. Preserve the factual meaning, all numbers, units, and links. "
      "Return only a JSON object keyed by the exact IDs, each with title, summary, principle, example, actionItem. "
      f"Previous validation issue: {last}\n"+json.dumps(data,ensure_ascii=False,separators=(",",":"))
    )
    try:
        out=call(fallback_prompt,key,model="gpt-4o"); repaired={}
        for x in pending:
            v=out.get(x["id"])
            if not isinstance(v,dict) or any(not isinstance(v.get(f),str) or not v[f].strip() for f in FIELDS): raise ValueError(f"missing fields {x['id']}")
            item={f:v[f].strip() for f in FIELDS}
            if any(re.search(r"[가-힣]",item[f]) for f in FIELDS): raise ValueError(f"Hangul remains {x['id']}")
            for f in FIELDS:
                if re.findall(r"https?://[^\s)\]]+",item[f])!=re.findall(r"https?://[^\s)\]]+",x[f]): raise ValueError(f"URL mismatch {x['id']}:{f}")
            repaired[x["id"]]=item
        return {**translated,**repaired}
    except Exception as e:
        raise RuntimeError(f"{country}/{locale} chunk {entries[0]['id']} failed: {last}; fallback: {e}")

def valid_file(path,ids,items=None):
 try: d=json.loads(path.read_text(encoding="utf-8"))
 except Exception:return False
 if not isinstance(d,dict) or list(d.keys())!=ids or not all(isinstance(v,dict) and all(isinstance(v.get(f),str) and v[f].strip() for f in FIELDS) for v in d.values()): return False
 if items is None: return True
 for source in items:
  value=d.get(source["id"],{})
  for f in FIELDS:
   translated=value[f]
   if re.search(r"[가-힣]",translated): return False
   if re.findall(r"https?://[^\s)\]]+",translated)!=re.findall(r"https?://[^\s)\]]+",source[f]): return False
 return True

def write_json_atomic(path,data):
 path.parent.mkdir(parents=True,exist_ok=True)
 temp=path.with_suffix(path.suffix+".tmp")
 temp.write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding="utf-8")
 temp.replace(path)

def valid_chunk(data,source_chunk):
 expected=[x["id"] for x in source_chunk]
 if not isinstance(data,dict) or list(data.keys())!=expected: return False
 for source in source_chunk:
  value=data.get(source["id"])
  if not isinstance(value,dict) or any(not isinstance(value.get(f),str) or not value[f].strip() for f in FIELDS): return False
  for f in FIELDS:
   if re.search(r"[가-힣]",value[f]): return False
   if re.findall(r"https?://[^\s)\]]+",value[f])!=re.findall(r"https?://[^\s)\]]+",source[f]): return False
 return True

def translate_locale(country,locale,language,items,key):
 ids=[x["id"] for x in items]
 dest=BASE/country/f"{locale}.json"
 if valid_file(dest,ids,items): return locale,"SKIP valid"
 STATE.mkdir(parents=True,exist_ok=True)
 state=STATE/f"{country}.{locale}.json"
 done={}
 if state.exists():
  try:
   raw=json.loads(state.read_text(encoding="utf-8")); done=raw if isinstance(raw,dict) else {}
  except Exception: done={}
 src_by_id={x["id"]:x for x in items}
 done={i:done[i] for i in ids if i in done and isinstance(done[i],dict) and all(isinstance(done[i].get(f),str) and done[i][f].strip() for f in FIELDS) and not any(re.search(r"[가-힣]",done[i][f]) for f in FIELDS) and all(re.findall(r"https?://[^\s)\]]+",done[i][f])==re.findall(r"https?://[^\s)\]]+",src_by_id[i][f]) for f in FIELDS)}
 chunks=[items[i:i+CHUNK] for i in range(0,len(items),CHUNK)]
 for number,source_chunk in enumerate(chunks,1):
  qpath=QUEUE/country/locale/f"chunk-{number:03d}.json"
  if qpath.exists():
   try:
    qdata=json.loads(qpath.read_text(encoding="utf-8"))
    if valid_chunk(qdata,source_chunk):
     done.update(qdata); continue
   except Exception: pass
  if all(x["id"] in done for x in source_chunk):
   qdata={x["id"]:{f:done[x["id"]][f] for f in FIELDS} for x in source_chunk}
   if valid_chunk(qdata,source_chunk):
    write_json_atomic(qpath,qdata); continue
  missing=[x for x in source_chunk if x["id"] not in done]
  fresh=translate_chunk(COUNTRY_NAMES.get(country,country),locale,language,missing,key) if missing else {}
  qdata={x["id"]:{f:(fresh.get(x["id"]) or done[x["id"]])[f] for f in FIELDS} for x in source_chunk}
  if not valid_chunk(qdata,source_chunk): raise RuntimeError(f"{country}/{locale} chunk {number}: validation failed")
  write_json_atomic(qpath,qdata)
  done.update(qdata)
  state.write_text(json.dumps(done,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
 out={i:{f:done[i][f] for f in FIELDS} for i in ids}
 if len(out)!=366: raise RuntimeError(f"{country}/{locale}: only {len(out)} IDs")
 temp=dest.with_suffix(".json.tmp"); temp.write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding="utf-8")
 if not valid_file(temp,ids,items): raise RuntimeError(f"{country}/{locale}: final validation failed")
 temp.replace(dest); state.unlink(missing_ok=True)
 return locale,"INSTALLED"

def main():
 selected=sys.argv[1:]
 countries=selected if selected else COUNTRIES
 unknown=set(countries)-set(COUNTRIES)
 if unknown: raise SystemExit("Unknown country codes: "+", ".join(sorted(unknown)))
 key=api_key(); locs=locales(); names=locale_names()
 for country in countries:
  src=BASE/country/"ko.json"
  items=json.loads(src.read_text(encoding="utf-8"))
  if len(items)!=366 or [x.get("id") for x in items]!=[f"{country}-l-{i:03d}" for i in range(1,367)]:
   raise SystemExit(f"source incomplete or IDs invalid: {src}")
  pending=list(locs); attempt=0
  while pending:
   attempt+=1; failures=[]
   with concurrent.futures.ThreadPoolExecutor(max_workers=WORKERS) as pool:
    futures={pool.submit(translate_locale,country,loc,names.get(loc,loc),items,key):loc for loc in pending}
    for future in concurrent.futures.as_completed(futures):
     loc=futures[future]
     try:
      future.result()
     except Exception as e:
      failures.append((country,loc,str(e)))
   pending=[loc for _,loc,_ in failures]
   if not pending:
    pending=[loc for loc in locs if not valid_file(BASE/country/f"{loc}.json",[x["id"] for x in items],items)]
   report=STATE/f"{country}.failures.json"
   if failures:
    report.write_text(json.dumps(failures,ensure_ascii=False,indent=2),encoding="utf-8")
    time.sleep(min(30,2**min(attempt,4)))
   else:
    report.unlink(missing_ok=True)
  print(f"{country}: all {len(locs)} locale overlays installed or previously validated",flush=True)
 print("translation task done",flush=True)
if __name__=="__main__":main()
