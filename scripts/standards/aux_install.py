#!/usr/bin/env python3
"""aux_install.py LANG FLAT.json  - 어느 언어든 검증 후 public/standards/aux/{lang}.json 으로 원자적 설치.
FLAT.json = {"w:단어":"뜻","n:비고":"번역","x:조항:블록:필드":"번역"} (aux_source.json 키와 순서·개수 100% 일치).
이미 검증 통과한 파일은 덮어쓰지 않는다(--force 제외). 출력 JSON 은 aux_job.py 가 만든다."""
import json, os, sys
import aux_common as c, validate_aux

def main():
    force = "--force" in sys.argv
    args = [a for a in sys.argv[1:] if a != "--force"]
    if len(args) != 2: sys.exit("usage: aux_install.py LANG FLAT.json [--force]")
    lang, file = args
    if lang in c.EXISTING: sys.exit("REFUSED: baseline language")
    errs = validate_aux.run(lang, file)
    if errs:
        print("FAIL", len(errs)); [print(" ", e) for e in errs[:30]]; sys.exit(1)
    dest = c.AUX / f"{lang}.json"
    if dest.exists() and not validate_aux.run(lang) and not force:
        print("REFUSED: already installed"); sys.exit(2)
    d = json.loads(open(file, encoding="utf-8").read())
    out = {"wordMeanings": {}, "noteTranslations": {}, "examples": {}}
    for k, v in d.items():
        if k.startswith("w:"): out["wordMeanings"][k[2:]] = v
        elif k.startswith("n:"): out["noteTranslations"][k[2:]] = v
        else:
            _, aid, bi, f = k.split(":", 3); out["examples"].setdefault(aid, {}).setdefault(bi, {})[f] = v
    c.AUX.mkdir(parents=True, exist_ok=True)
    tmp = c.AUX / f".{lang}.tmp"
    tmp.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    os.replace(tmp, dest)
    print("INSTALLED", lang)

if __name__ == "__main__":
    main()
