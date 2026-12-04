#!/usr/bin/env python3
"""Collect 366 country-specific daily life guides for 10 European LIFE.HELP hosts.
Writes public/daily-tips/countries/{host-slug}/ko.json. Resumable per country.
Uses ANTHROPIC_API_KEY (Claude Haiku) with OPENAI_API_KEY fallback.
"""
import json, os, re, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public/daily-tips/countries"
CHECKPOINTS = ROOT / "logs/europe-life-366"
ENV = ROOT / ".env.local"
COUNTRIES = [
    ("uk", "영국", "https://www.gov.uk"),
    ("deutsch", "독일", "https://www.make-it-in-germany.com"),
    ("france", "프랑스", "https://www.service-public.fr"),
    ("espania", "스페인", "https://administracion.gob.es"),
    ("italia", "이탈리아", "https://www.integrazionemigranti.gov.it"),
    ("poland", "폴란드", "https://www.gov.pl"),
    ("ireland", "아일랜드", "https://www.gov.ie"),
    ("turkiye", "튀르키예", "https://en.goc.gov.tr"),
    ("czechia", "체코", "https://mv.gov.cz/mvcren"),
    ("hungary", "헝가리", "https://kormany.hu"),
]
THEMES = [
    ("wealth", "세금 신고, 은행, 송금, 연금, 신용기록, 저축"),
    ("saving", "임대료, 공과금, 통신, 대중교통 비용, 식료품, 할인"),
    ("career", "구직, 근로계약, 임금, 휴가, 직장 권리, 자영업"),
    ("health", "공공의료 등록, 진료 예약, 응급 진료, 약국, 정신건강"),
    ("travel", "교통카드, 운전, 면허 교환, 대중교통, 국내 이동"),
    ("problem", "주소 등록, 분실, 소비자 분쟁, 임대차, 긴급 지원"),
    ("shopping", "결제, 온라인 구매, 반품, 보증, 중고거래, 사기 예방"),
    ("energy", "전기·가스·수도, 재활용, 난방, 에너지 절약, 안전"),
]
BATCH_SIZE = 16
BATCHES = 23

def load_keys():
    out = {}
    for p in (ENV, ROOT / ".dev.vars"):
        if p.exists():
            for line in p.read_text(encoding="utf-8").splitlines():
                if "=" in line and not line.lstrip().startswith("#"):
                    k,v=line.split("=",1); out[k]=v.strip().strip('"').strip("'")
    out.update({k:v for k,v in os.environ.items() if k in ("ANTHROPIC_API_KEY","OPENAI_API_KEY")})
    return out

def parse_array(text):
    text=text.strip()
    text=re.sub(r"^```(?:json)?\s*|\s*```$", "", text)
    a,b=text.find("["),text.rfind("]")
    if a < 0 or b < a: return []
    data=json.loads(text[a:b+1])
    return data if isinstance(data,list) else []

def request_json(keys,prompt):
    errors=[]
    if keys.get("ANTHROPIC_API_KEY"):
        for attempt in range(3):
            try:
                req=urllib.request.Request("https://api.anthropic.com/v1/messages",data=json.dumps({"model":"claude-haiku-5-5","max_tokens":8192,"temperature":0.2,"messages":[{"role":"user","content":prompt}]}).encode(),headers={"x-api-key":keys["ANTHROPIC_API_KEY"],"anthropic-version":"2023-06-01","content-type":"application/json"})
                with urllib.request.urlopen(req,timeout=180) as r: data=json.load(r)
                return parse_array("".join(x.get("text","") for x in data.get("content",[]) if x.get("type")=="text"))
            except Exception as e:
                errors.append(f"Anthropic: {e}")
                if isinstance(e,urllib.error.HTTPError) and e.code not in (429,500,502,503,529): break
                time.sleep(2*(attempt+1))
    if keys.get("OPENAI_API_KEY"):
        for attempt in range(3):
            try:
                req=urllib.request.Request("https://api.openai.com/v1/chat/completions",data=json.dumps({"model":"gpt-4o-mini","temperature":0.2,"messages":[{"role":"user","content":prompt}]}).encode(),headers={"Authorization":"Bearer "+keys["OPENAI_API_KEY"],"Content-Type":"application/json"})
                with urllib.request.urlopen(req,timeout=180) as r: data=json.load(r)
                return parse_array(data["choices"][0]["message"]["content"])
            except Exception as e:
                errors.append(f"OpenAI: {e}")
                if isinstance(e,urllib.error.HTTPError) and e.code not in (429,500,502,503): break
                time.sleep(2*(attempt+1))
    raise RuntimeError("; ".join(errors[-2:]) or "no translation API key configured")

def generate_batch(keys, slug, name, portal, idx, existing_titles):
    t1, f1=THEMES[idx%len(THEMES)]; t2,f2=THEMES[(idx+1)%len(THEMES)]
    prompt=(
      f"{name}({slug})에 거주하는 이주민·유학생·외국인을 위한 국가별 생활정보를 한국어로 정확히 {BATCH_SIZE}개 작성하세요. 모든 JSON 객체를 빠짐없이 출력하세요. "
      f"주제 범위는 {t1}({f1}), {t2}({f2})이며, 배치 {idx+1}/{BATCHES}입니다. 아래 기존 제목과 겹치면 안 됩니다.\n"
      f"기존 제목: {json.dumps(existing_titles,ensure_ascii=False)}\n"
      "정책·법률·수치·기한·전화번호를 추측해 만들어내지 마세요. 불확실한 숫자나 법적 결론 대신 공식 확인 절차를 안내하세요. "
      f"relatedHref는 확인 가능한 공식 포털 주소 {portal}만 사용하세요. 각 tip은 국가 고유의 실제 제도·서비스·기관에 초점을 두고, 한국 일반정보를 재활용하지 마세요.\n"
      "JSON 배열만 출력. 각 객체 키: category(wealth,saving,career,health,travel,problem,shopping,energy 중 하나), "
      "title(구체적 제목), summary(1~2문장), principle(핵심 절차·기준), example(현지에서 적용할 구체 사례), "
      "actionItem(바로 할 행동), relatedHref(위 공식 포털 주소). 비슷한 팁이나 제목을 반복하지 마세요."
    )
    items=request_json(keys,prompt); valid=[]
    for it in items:
        if not isinstance(it,dict): continue
        vals={k:str(it.get(k,"")).strip() for k in ("title","summary","principle","example","actionItem")}
        if not all(vals.values()): continue
        cat=it.get("category","problem")
        if cat not in {x[0] for x in THEMES}: cat="problem"
        href=str(it.get("relatedHref",portal)).strip()
        if href != portal: href=portal
        valid.append({"category":cat,**vals,"relatedHref":href})
    return valid

def collect(keys,slug,name,portal,workers=4):
    dest=OUT/slug/"ko.json"; dest.parent.mkdir(parents=True,exist_ok=True)
    if dest.exists():
        try:
            old=json.loads(dest.read_text(encoding="utf-8"))
            if isinstance(old,list) and len(old)==366 and len({x.get("id") for x in old})==366:
                print(f"[{slug}] valid 366 already present; skip",flush=True); return
        except Exception: pass
    CHECKPOINTS.mkdir(parents=True,exist_ok=True)
    partial=CHECKPOINTS/f"{slug}.partial.json"
    collected=[]; seen=set(); batch=0
    if partial.exists():
        try:
            for it in json.loads(partial.read_text(encoding="utf-8")):
                if isinstance(it,dict) and all(it.get(k) for k in ("title","summary","principle","example","actionItem")):
                    norm=re.sub(r"\W+","",it["title"].lower())
                    if norm and norm not in seen: seen.add(norm); collected.append(it)
            print(f"[{slug}] resumed {len(collected)} draft items",flush=True)
        except Exception: collected=[]; seen=set()
    while len(collected)<366 and batch<BATCHES+36:
        titles=[x["title"] for x in collected]
        batch_ids=list(range(batch,min(batch+8,BATCHES+36)))
        with ThreadPoolExecutor(max_workers=8) as pool:
            futures={pool.submit(generate_batch,keys,slug,name,portal,i,titles[-80:]):i for i in batch_ids}
            results=[]
            for future in as_completed(futures):
                i=futures[future]
                try: results.append((i,future.result()))
                except Exception as e:
                    print(f"[{slug}] batch {i+1} error: {e}; will retry",flush=True)
            for i,items in sorted(results):
                for it in items:
                    norm=re.sub(r"\W+","",it["title"].lower())
                    if norm and norm not in seen:
                        seen.add(norm); collected.append(it)
                        if len(collected)==366: break
                if len(collected)==366: break
        batch+=len(batch_ids)
        partial.write_text(json.dumps(collected,ensure_ascii=False),encoding="utf-8")
        print(f"[{slug}] batches {batch-len(batch_ids)+1}-{batch}: {len(collected)}/366",flush=True)
    if len(collected)<366: raise RuntimeError(f"{slug}: only {len(collected)} unique complete tips")
    data=[{"id":f"{slug}-l-{i:03d}",**tip,"dayOfYear":i} for i,tip in enumerate(collected[:366],1)]
    tmp=dest.with_suffix(".json.tmp"); tmp.write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding="utf-8"); tmp.replace(dest); partial.unlink(missing_ok=True)
    print(f"[{slug}] saved 366 -> {dest}",flush=True)

def main():
    keys=load_keys(); selected=set(sys.argv[1:])
    targets=[c for c in COUNTRIES if not selected or c[0] in selected]
    unknown=selected-{c[0] for c in COUNTRIES}
    if unknown: raise SystemExit("Unknown country slugs: "+", ".join(sorted(unknown)))
    for slug,name,portal in targets: collect(keys,slug,name,portal)
if __name__=="__main__": main()
