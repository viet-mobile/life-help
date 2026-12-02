# [클(Claude) 전용 작업 명령서] 9개국 생활정보 366문항 × 88개 언어 전수 번역

## 1. 작업 개요
아래 9개 국가의 한국어 원본 생활정보(`366개`씩, 총 `3,294개`)가 수집되어 있습니다.  
각 국가의 `ko.json`을 `messages/registry.ts`에 등록된 **88개 타깃 언어(`ko` 제외 전체)**로 번역하여 정적 오버레이 JSON 파일을 생성하세요.

- **대상 국가 (9개국)**:
  1. `japan` (일본)
  2. `taiwan` (대만)
  3. `vietnam` (베트남)
  4. `philippines` (필리핀)
  5. `thailand` (태국)
  6. `indonesia` (인도네시아)
  7. `russia` (러시아)
  8. `china` (중국)
  9. `us` (미국)

- **원본 파일 경로**:
  `public/daily-tips/countries/{country}/ko.json` (각 366개 항목 배열, `id`: `{country}-l-001` ~ `{country}-l-366`)

- **저장 파일 경로**:
  `public/daily-tips/countries/{country}/{locale}.json` (각 88개 언어)

---

## 2. 출력 파일 스키마 (필수 준수)
프론트엔드(`DailyInsightCard.tsx`, `DailyInsightsCatalog.tsx`)가 `id` 키로 직접 매핑하므로, 각 `{locale}.json`은 반드시 **객체(JSON Object / Map)** 형태여야 합니다:

```json
{
  "japan-l-001": {
    "title": "...",
    "summary": "...",
    "principle": "...",
    "example": "...",
    "actionItem": "..."
  },
  "japan-l-002": { ... }
}
```

- `366개` 모든 `id`(`{country}-l-001` ~ `{country}-l-366`)가 누락 없이 포함되어야 합니다.
- 고유명사·현지 기관명·긴급전화번호·앱 이름·공식 URL·수치(금액, 기한, 비율)는 원문의 정확성을 유지하되, 설명 문장은 타깃 언어의 자연스러운 표준 문체로 번역하세요.
- 미지정 학습자/거주자 대명사가 필요한 경우 `AGENTS.md` 표준 이중 성별 표기(`he/she` 등)를 따르며 기계적 일괄 치환을 금지합니다.

---

## 3. 실행 규칙 (`AGENTS.md` 영구 준수 사항)
1. **Zero-Manual-Keep & Direct Disk I/O**:
   - 에디터 Diff UI(`create_file`, `edit_file`, `apply_patch`) 사용 금지.
   - 반드시 `/usr/bin/python3` 스크립트(`open(path, 'w', encoding='utf-8').write(...)`)로 디스크에 직접 저장할 것.
2. **Python 바이너리**: 반드시 `/usr/bin/python3` 사용.
3. **Silent Mode & 4-Worker Parallelism**:
   - 4개 병렬 워커로 작업하며 중간 진행 보고/잡담 없이 완주할 것.
   - 언어 또는 국가 단위로 컨텍스트 비대화(~60%) 전 깔끔하게 처리하고, 이미 존재하는 유효 파일(`len(data) == 366`)은 스킵하여 이어받기(Resume) 가능하게 유지할 것.

---

## 4. 클(Claude)에게 그대로 전달할 실행 프롬프트

```text
[클 작업 지시: 9개국 생활정보 366 × 88개 언어 전수 번역]

1. 경로 `/Users/juboklee/life-project/life-help/public/daily-tips/countries/{country}/ko.json`에 9개국(japan, taiwan, vietnam, philippines, thailand, indonesia, russia, china, us)의 한국어 원본 생활정보 366개씩이 준비되어 있다.
2. `messages/registry.ts`의 `locales` 중 `ko`를 제외한 88개 타깃 언어 각각에 대해 `public/daily-tips/countries/{country}/{locale}.json`을 생성하라.
3. 각 `{locale}.json`은 `{ "{country}-l-001": { "title", "summary", "principle", "example", "actionItem" }, ... }` 형태의 JSON Object(총 366키)로 저장하며, 현지 기관명·긴급번호·법정 기한·금액 수치를 정확히 보존하라.
4. `AGENTS.md` 규칙에 따라 에디터 파일 수정 도구를 쓰지 말고 `/usr/bin/python3`으로 디스크에 직접 기록하라. 4개 병렬 워커로 무인 연속 실행하며, 이미 366개 키가 완비된 파일은 건너뛴다.
5. 완료 후 아래 검증 스크립트를 `/usr/bin/python3`으로 실행해 9개국 × 88개 언어 = 792개 파일이 모두 366키 및 비-한글 유효 번역인지 확인하고 결과만 보고하라:

/usr/bin/python3 -c "
import json, re
from pathlib import Path
reg = Path('messages/registry.ts').read_text()
m = re.search(r'export const locales = \[(.*?)\] as const;', reg, re.S)
locales = [x for x in re.findall(r'\"([^\"]+)\"', m.group(1)) if x != 'ko']
countries = ['japan','taiwan','vietnam','philippines','thailand','indonesia','russia','china','us']
bad = []
for c in countries:
    for l in locales:
        p = Path(f'public/daily-tips/countries/{c}/{l}.json')
        if not p.exists():
            bad.append((c, l, 'missing'))
            continue
        d = json.loads(p.read_text())
        if not isinstance(d, dict) or len(d) != 366:
            bad.append((c, l, f'count={len(d) if isinstance(d, dict) else type(d).__name__}'))
print('Total expected:', len(countries)*len(locales), 'Failures:', len(bad))
if bad: print('Sample failures:', bad[:20])
"
```
