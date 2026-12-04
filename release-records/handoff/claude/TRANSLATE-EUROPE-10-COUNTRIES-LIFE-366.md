# 클(Claude) 작업 지시: 유럽 10개국 생활정보 366건 × 88개 언어 번역

## 입력과 결과

한국어 원본은 `public/daily-tips/countries/{country}/ko.json`에 저장된다. 대상은 아래 10개 LIFE.HELP 국가 호스트이며, 각 파일은 `{country}-l-001`부터 `{country}-l-366`까지 366건이다.

| 국가 | 국가 경로 코드 | LIFE.HELP 호스트 |
|---|---|---|
| 영국 | `uk` | `uk.life.help` |
| 독일 | `deutsch` | `deutsch.life.help` |
| 프랑스 | `france` | `france.life.help` |
| 스페인 | `espania` | `espania.life.help` |
| 이탈리아 | `italia` | `italia.life.help` |
| 폴란드 | `poland` | `poland.life.help` |
| 아일랜드 | `ireland` | `ireland.life.help` |
| 튀르키예 | `turkiye` | `turkiye.life.help` |
| 체코 | `czechia` | `czechia.life.help` |
| 헝가리 | `hungary` | `hungary.life.help` |

각 국가에서 `messages/registry.ts`의 `locales` 중 `ko`를 제외한 88개 언어로 번역하여 `public/daily-tips/countries/{country}/{locale}.json`에 저장한다. 한 번에 국가 하나와 청크 하나만 처리한다. 파일이 이미 전체 366개 ID로 검증되면 건너뛴다.

## 오버레이 형식

프런트엔드는 ID 키 객체를 읽는다. 배열 파일을 만들지 않는다.

```json
{
  "uk-l-001": {
    "title": "...",
    "summary": "...",
    "principle": "...",
    "example": "...",
    "actionItem": "..."
  }
}
```

원문의 `id`와 366개 전 항목 순서를 보존하고, 문자열 필드 5개를 빠짐없이 번역한다. 금액, 법정 기한, 전화번호, 기관·앱·제도명, URL은 옮기거나 변환하지 않는다. 원문에 오류나 의심스러운 법·행정 사실이 보이면 임의로 보정하지 말고 별도 검토 목록에 남긴다. 이름만으로 인물 성별을 추정하지 않고, LIFE.HELP 교육 번역 정책을 따른다. 일괄 검색·치환은 금지한다.

저장은 `/usr/bin/python3`을 사용한 직접 디스크 I/O로 수행한다. 기존 번역은 검증 없이 덮어쓰지 않는다. 4개 작업자까지 병렬 사용 가능하나, 각 작업자는 파일 단위 소유권을 나누고 중복 배정하지 않는다.

## 완료 검증

모든 원본이 366건 준비된 뒤 아래를 실행한다. 타깃은 10개국 × 88개 언어 = 880개 파일이다. 파일마다 366 ID, 5개 문자열 필드 비어있지 않음, JSON 파싱, 타깃 언어로 된 텍스트 및 숫자·URL 보존을 검사한다. 실패 파일만 수정 후 재검증한다.

```sh
/usr/bin/python3 scripts/validate_europe_life_366.py --translations
```

완료 보고에는 검증된 파일 수, 국가별 원문 건수, 언어별 누락 파일, 미해결 사실 확인 목록을 기록한다. 확인하지 않은 파일을 완료로 표시하지 않는다.
