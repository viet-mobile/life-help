// Central registry and mapping for 86 Korean Traditional Patterns across 96 application locations.
import type { KoreanPatternType } from "@/components/learn/KoreanTraditionalPattern";

export interface TargetPatternMeta {
  num: number;
  targetId: string;
  pattern: KoreanPatternType;
  nameKo: string;
}

export const TARGET_PATTERNS_MAP: Record<string, KoreanPatternType> = {
  // 1 ~ 23: Main screen banners, buttons, service cards
  "main-top-banner": "taegeuk-samtaegeuk", // 1. 최상단 검은 배너 - 삼태극문
  "main-urgent-btn": "bulkkot-hwamun", // 2. 빨간색 지금 긴급 도움 요청 - 불꽃화염문
  "main-filter-all": "baekja-cheolhwa", // 3. 전체 보기(검은색과 흰색) - 백자철화문
  "main-filter-repair": "mangchi-geukmun", // 4. 긴급 수리(파란색과 흰색) - 결구망치문
  "main-filter-support": "yeouidu-bogmun", // 5. 생활 지원(보라색과 흰색) - 여의두복문
  "daily-korean": "hunmin-hangeul-calli", // 6. 인생 도움 한국어 & 한국어 메인 - 한글캘리문
  "daily-english": "nubi-cheongsal", // 7. 인생 도움 영어 & 영어 메인 - 누비청살문
  "daily-math": "sansu-gyeokja", // 8. 인생 도움 수학 & 수학 메인 - 산수격자문
  "daily-physics": "cheonsang-yeolcha", // 9. 인생 도움 물리 & 물리 메인 - 천상열차분야문
  "daily-chemistry": "cheongja-sangam", // 10. 인생 도움 화학 & 화학 메인 - 청자상감운학문
  "daily-living": "chilbo-bogmun", // 11. 인생 도움 생활정보 - 칠보길상문
  "service-study": "chaekgado", // 12. 한국어/영어/수학/물리/화학 공부 - 책가도문
  "service-jobHelp": "deung-yongmun", // 13. 구인/구직 도움 - 등용문 어변성룡문
  "service-mobileHelp": "bongsu-sinhomun", // 14. 이동전화 개통 통역 지원 - 봉수통신망문
  "service-boiler": "ondol-changsal", // 15. 에어컨/보일러 종합 홈케어 - 온돌방풍살문
  "service-housing": "hanok-madang", // 16. 원룸/투룸 맞춤 방 구하기 - 한옥마당기둥문
  "service-cleaning": "oksu-cheongjeong", // 17. 전문 청소 입주/특수/청결 - 옥수세정문
  "service-hospitalHelp": "uiseong-dongui", // 18. 병원 진료 통역 지원 - 동의보감약초문
  "service-clog": "yusoo-tongdal", // 19. 변기/하수구 각종 막힘 해결 - 유수통달문
  "service-leakPlumbing": "bangsu-chisu", // 20. 누수 방지/배관 공사 - 치수방수망문
  "service-bankHelp": "sangpyo-yeopjeon", // 21. 은행 계좌 개설 통역 지원 - 상평통보화폐문
  "service-insuranceHelp": "geumgang-baho", // 22. 보험 가입 통역 지원 - 금강방호방패문
  "service-visaDocs": "eobo-injang", // 23. 각국별 비자 신청 서류 정보 - 어보공문서문

  // 24 ~ 28: 5 Study site main hero boxes
  "hero-korean": "dancheong-yeonhwa", // 24. 한국어 메인 박스 퀘스트 - 단청연화문
  "hero-english": "nubi-gukwha", // 25. 영어 메인 박스 퀘스트 - 누비국화살문
  "hero-math": "geukja-sangam", // 26. 수학 메인 박스 퀘스트 - 기하격자상감문
  "hero-physics": "honcheonui-gwe", // 27. 물리 메인 박스 퀘스트 - 혼천의궤도문
  "hero-chemistry": "doyeo-buncheong", // 28. 화학 메인 박스 퀘스트 - 분청사기인화문

  // 29 ~ 40: Korean courses
  "korean-k1": "giwa", // 29. 한글 정원 - 기와문
  "korean-k2": "dancheong", // 30. 안녕 항구 - 단청문
  "korean-k3": "jogakbo", // 31. 가족 마을 - 조각보문
  "korean-k4": "bitsal", // 32. 하루 마을 - 빗살문
  "korean-k5": "unmun", // 33. 시간 정거장 - 운문
  "korean-k6": "changsal", // 34. 서울 거리 - 창살문 (유지)
  "korean-k7": "yeohwa", // 35. 화법의 정원 - 연꽃화훼문 (유지)
  "korean-k8": "cheonghaepa", // 36. 예절의 강 - 청해파문 (유지)
  "korean-k9": "neunghwapan", // 37. 오피스 타워 - 능화판문 (유지)
  "korean-k10": "dangcho", // 38. 문화의 숲 - 당초송림문 (유지)
  "course-situational-korean": "hanbok-silk", // 39. 실전 생활 회화 광장 - 한복비단문 (유지)
  "standards": "hunminjeongeum", // 40. 한국어 표준어 규정 전체 - 훈민정음 원문 (유지)

  // 41 ~ 54: English courses
  "english-e1": "moran-hwamun", // 41. 알파벳 정원 - 모란화문
  "english-e2": "yeji-budo", // 42. 낱말 연못 - 부들수생문
  "english-e3": "cheoldo-cheolmun", // 43. 문장 기차역 - 철도격자문
  "english-e4": "gwanbok-hyungbae", // 44. 문법 정원 - 관복흉배학문
  "english-e5": "amseok-jeolbyeok", // 45. 비교 절벽 - 암석기암문
  "english-e6": "hong-yegyo", // 46. 중학교로 가는 다리 - 홍예교돌다리문
  "english-m1": "chogajib-ulleung", // 47. 단어 마을 - 초가울타리문
  "english-m2": "songjuk-maehwa", // 48. 문장 정원 - 송죽매화문
  "english-m3": "daenamu-jukrim", // 49. 문장 숲 깊은 곳 - 대나무죽림문
  "english-h1": "geukja-cheolmu", // 50. 논리의 다리 - 철학팔괘문
  "english-h2": "dabotap-seoktap", // 51. 수사학의 탑 - 다보탑석탑문
  "english-h3": "ilwolo-bongdo", // 52. 수능 정상 - 일월오봉도문
  "english-elective": "samjitaegeuk", // 53. 선택과목 광장 - 삼지태극광장문
  "course-situational-english": "geumsa-danwon", // 54. Situational Dialogue Plaza - 금사단원문
  // English course IDs aliases
  "en-m1-basics": "chogajib-ulleung",
  "en-m2-grammar-reading": "songjuk-maehwa",
  "en-m3-grammar-reading": "daenamu-jukrim",
  "en-h1-grammar-reading": "geukja-cheolmu",
  "en-h2-advanced-grammar-logic": "dabotap-seoktap",
  "en-h3-reading-summary": "ilwolo-bongdo",
  "en-h3e-electives": "samjitaegeuk",

  // 55 ~ 72: Math courses
  "math-e1": "chodong-choji", // 55. 수의 초원 - 초원풀잎문
  "math-e2": "gopsem-samgaksan", // 56. 곱셈 산 - 삼각연봉삼산문
  "math-e3": "hado-naksseo", // 57. 분수 섬 - 하도낙서마방진문
  "math-e4": "daehyeop-gokmun", // 58. 큰 수 협곡 - 대협곡층상암문
  "math-e5": "sosoo-bongwoori", // 59. 소수의 봉우리 - 소수봉우리기암문
  "math-e6": "sanho-haecheon", // 60. 비율 산호초 - 산호초해저문
  "math-m1": "daeso-gilsang", // 61. 대수의 숲 - 대수기하만자문
  "math-m2": "gokseon-porabol", // 62. 함수의 숲 - 포물선쌍곡선문
  "math-m3": "eondeok-gungyul", // 63. 이차함수 언덕 - 구릉등고선문
  "math-h1": "gongtong-dancheong", // 64. 공통수학 협곡 - 다각형기하단청문
  "math-h2": "mijeok-jeongsang", // 65. 미적분 정상 - 미적선형곡선문
  "math-h3": "pyeongwon-bada", // 66. 적분 평원과 통계 바다 - 평원대해수류문
  "math-econ": "yeopjeon-gilsang", // 67. 경제 마을 - 엽전만자길상문
  "math-ai": "singyeong-hoero", // 68. 인공지능 연구소 - 신경망격자회전문
  "math-work": "dure-nongsa", // 69. 일터 마을 - 두레농경결구문
  "math-culture": "samtaegeuk-madang", // 70. 문화 광장 - 삼태극민속마당문
  "math-stat": "jeonggyu-bunpo", // 71. 통계 연구실 - 정규분포종형문
  "math-lab": "gwancheuk-gwe", // 72. 탐구 실험실 - 측우기수우문
  // Math course IDs aliases
  "math-m1-algebra": "daeso-gilsang",
  "math-m2-functions-probability": "gokseon-porabol",
  "math-m3-roots-quadratics-trig": "eondeok-gungyul",
  "math-h1-common-math-1": "gongtong-dancheong",
  "math-h2-algebra-calculus-1": "mijeok-jeongsang",
  "math-h3-calculus-statistics": "pyeongwon-bada",
  "math-el-econ": "yeopjeon-gilsang",
  "math-el-ai": "singyeong-hoero",
  "math-el-job": "dure-nongsa",
  "math-el-cul": "samtaegeuk-madang",
  "math-el-sta": "jeonggyu-bunpo",
  "math-el-res": "gwancheuk-gwe",

  // 73 ~ 84: Physics courses
  "physics-e1": "jaseok-nampan", // 73. 자석 정원 - 지남철나침문
  "physics-e2": "pyeonjong-eumwave", // 74. 소리 메아리 숲 - 편종음파동문
  "physics-e3": "ilseong-jeongui", // 75. 빛과 그림자 호수 - 앙부일구해시계문
  "physics-e4": "yanggi-cheolcheing", // 76. 수평 저울 언덕 - 대저울수평문
  "physics-e5": "cheollima-gwesok", // 77. 속력 서킷 - 천리마궤적문
  "physics-e6": "dianji-hoero", // 78. 빛과 회로 연구소 - 전기회로도선문
  "physics-m1": "hwal-arrow", // 79. 힘과 운동의 계곡 - 각궁시위궤적문
  "physics-m2": "ondol-yeolwave", // 80. 전자기와 열의 바다 - 열파동복사문
  "physics-h1": "geojunggi-chudol", // 81. 역학적 에너지 정상 - 거중기도르래문
  "physics-h2": "cheonsang-hoerang", // 82. 통합물리 회랑 - 천문회랑성도문
  "physics-h3": "cheomseongdae-top", // 83. 뉴턴과 맥스웰의 탑 - 첨성대석조선문
  "physics-quantum": "taeguk-gwado", // 84. 양자 우주 천문대 - 원자핵양자궤도문

  // 85 ~ 96: Chemistry courses
  "chemistry-e1": "yeonhwa-wonsomun", // 85. 물질 탐험 정원 - 원소입자결합문
  "chemistry-e2": "gamjo-yugwa", // 86. 달콤한 혼합 마을 - 엿길금혼합문
  "chemistry-e3": "samtai-sangtae", // 87. 상태의 섬 - 삼태상전이문
  "chemistry-e4": "sujeunggi-pocheon", // 88. 물방울 증기 협곡 - 수증기기화비산문
  "chemistry-e5": "crystal-sujeong", // 89. 용액 크리스탈 동굴 - 육각수정결정문
  "chemistry-e6": "saekdong-bunsu", // 90. 지시약 무지개 분수 - 색동오방분수문
  "chemistry-m1": "ipja-undong", // 91. 입자 운동의 호수 - 브라운입자확산문
  "chemistry-m2": "jugiyul-dancheong", // 92. 원소 주기율 숲 - 주기율표배열문
  "chemistry-h1": "hwahak-hapseong", // 93. 화학 반응 광장 - 분자결합촉매문
  "chemistry-h2": "doyeo-yuyak", // 94. 통합화학 연구원 - 도자기유약반응문
  "chemistry-h3": "avogadro-sungchae", // 95. 몰과 분자의 성채 - 아보가드로입자문
  "chemistry-hall": "pyeonghyeong-jeondang", // 96. 화학 평형의 전당 - 동적평형대칭문
};

export function getPatternForTarget(targetId: string, fallback: KoreanPatternType = "giwa"): KoreanPatternType {
  return TARGET_PATTERNS_MAP[targetId] || fallback;
}
