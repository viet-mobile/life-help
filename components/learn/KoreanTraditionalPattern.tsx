import React from "react";

export type KoreanPatternType =
  | "giwa" // 한국 전통 기와 처마 곡선문
  | "dancheong" // 고궁 사찰 연화 머리초 및 꽃살 단청문
  | "jogakbo" // 한복 조각보 색동 기하 분할선문
  | "bitsal" // 전통 토기 및 빗살 대나무살 결문
  | "unmun" // 궁중 구름 상서로운 운문
  | "changsal" // 전통 한옥 세살 완자 창살문
  | "yeohwa" // 연꽃 화훼 길상문
  | "cheonghaepa" // 전통 청해파 물결 동심 파도문
  | "neunghwapan" // 조선 고서 능화판 만자격자문
  | "dangcho" // 인동 당초 덩굴 송림문
  | "hanbok-silk" // 한복 비단 자수 금박 마름모문
  | "hunminjeongeum" // 훈민정음 혜례본 서문 원문 목판본
  | "taegeuk-samtaegeuk" // 삼태극문 - 천지인 융합 원형 와문
  | "bulkkot-hwamun" // 불꽃화염문 - 신속 긴급 구조 불꽃문
  | "baekja-cheolhwa" // 백자철화문 - 조선 백자 철화 붓선문
  | "mangchi-geukmun" // 결구목공문 - 전통 사괘 맞춤 수리문
  | "yeouidu-bogmun" // 여의두문 - 만사형통 여의두 길상문
  | "hunmin-hangeul-calli" // 한글캘리문 - 훈민정음 자모 집현전 캘리문
  | "nubi-cheongsal" // 누비청살문 - 전통 명주 누비 평행선문
  | "sansu-gyeokja" // 산수격자문 - 조선 산학 산가지 수판문
  | "cheonsang-yeolcha" // 천상열차분야문 - 고구려 조선 28수 천문성도문
  | "cheongja-sangam" // 청자상감운학문 - 고려청자 비취 상감 학문
  | "chilbo-bogmun" // 칠보길상문 - 연환 칠보 고리문
  | "chaekgado" // 책가도문 - 조선 후기 책가도 서책 문방문
  | "deung-yongmun" // 등용문 어변성룡문 - 잉어 용 비늘 물결문
  | "bongsu-sinhomun" // 봉수통신망문 - 봉수대 연기 파발 통신문
  | "ondol-changsal" // 온돌방풍살문 - 전통 구들 난방 방풍살문
  | "hanok-madang" // 한옥마당기둥문 - 한옥 주초석 마당 박석문
  | "oksu-cheongjeong" // 옥수세정문 - 맑은 샘물 파문 청결문
  | "uiseong-dongui" // 동의보감약초문 - 한의학 침맥 약초 잎사귀문
  | "yusoo-tongdal" // 유수통달문 - 뚫린 배수 물길 통달문
  | "bangsu-chisu" // 치수방수망문 - 석축 치수 방수 육각결구문
  | "sangpyo-yeopjeon" // 상평통보화폐문 - 조선 상평통보 방공원형문
  | "geumgang-baho" // 금강방호방패문 - 금강저 호신 방패문
  | "eobo-injang" // 어보공문서문 - 조선 국새 방형 인장문
  | "dancheong-yeonhwa" // 단청연화문 - 궁궐 기둥머리 화려한 연화문
  | "nubi-gukwha" // 누비국화살문 - 조선 창호 국화살 투조문
  | "geukja-sangam" // 기하격자상감문 - 전통 고려 상감 기하문
  | "honcheonui-gwe" // 혼천의궤도문 - 세종대왕 혼천의 환륜 궤도문
  | "doyeo-buncheong" // 분청사기인화문 - 조선 분청사기 도장 인화문
  | "moran-hwamun" // 모란화문 - 부귀영화 모란 꽃잎문
  | "yeji-budo" // 부들수생문 - 연못 수초 부들문
  | "cheoldo-cheolmun" // 철도격자문 - 철로 침목 평행 격자문
  | "gwanbok-hyungbae" // 관복흉배학문 - 조선 문관 관복 흉배 학 깃털문
  | "amseok-jeolbyeok" // 암석기암문 - 산수화 기암절벽 능선문
  | "hong-yegyo" // 홍예교돌다리문 - 전통 석조 무지개 다리문
  | "chogajib-ulleung" // 초가울타리문 - 싸리 울타리 엮음문
  | "songjuk-maehwa" // 송죽매화문 - 사군자 매화 다섯 꽃잎문
  | "daenamu-jukrim" // 대나무죽림문 - 대나무 곧은 마디문
  | "geukja-cheolmu" // 철학팔괘문 - 주역 건곤감리 팔괘문
  | "dabotap-seoktap" // 다보탑석탑문 - 불국사 다보탑 기단문
  | "ilwolo-bongdo" // 일월오봉도문 - 왕권 상징 해 달 다섯 봉우리문
  | "samjitaegeuk" // 삼지태극광장문 - 삼색 회전 태극문
  | "geumsa-danwon" // 금사단원문 - 금실 자수 원형 대칭문
  | "chodong-choji" // 초원풀잎문 - 자연 초원 싱그러운 풀잎문
  | "gopsem-samgaksan" // 삼각연봉삼산문 - 연봉 삼각 피라미드문
  | "hado-naksseo" // 하도낙서마방진문 - 고대 산학 마방진 점격자문
  | "daehyeop-gokmun" // 대협곡층상암문 - 퇴적암 단층 층리문
  | "sosoo-bongwoori" // 소수봉우리기암문 - 불규칙 소수 절벽 첨봉문
  | "sanho-haecheon" // 비율 산호초 - 산호초해저문
  | "daeso-gilsang" // 대수기하만자문 - 전통 불교 및 길상 연속 만자문
  | "gokseon-porabol" // 포물선쌍곡선문 - 대칭 기하 함수 곡선문
  | "eondeok-gungyul" // 구릉등고선문 - 지형 등고선 완경사 곡면문
  | "gongtong-dancheong" // 다각형기하단청문 - 육각 팔각 다포계 결구문
  | "mijeok-jeongsang" // 미적선형곡선문 - 접선과 적분 면적 곡선문
  | "pyeongwon-bada" // 평원대해수류문 - 수평 지평선 넓은 물결문
  | "yeopjeon-gilsang" // 엽전만자길상문 - 엽전 연결 부귀 길상문
  | "singyeong-hoero" // 신경망격자회전문 - 격자 신경 노드 결합문
  | "dure-nongsa" // 두레농경결구문 - 두레 품앗이 볏단 격자문
  | "samtaegeuk-madang" // 삼태극민속마당문 - 마당놀이 소고 삼태극문
  | "jeonggyu-bunpo" // 정규분포종형문 - 가우스 종형 곡선 대칭문
  | "gwancheuk-gwe" // 측우기수우문 - 세종대왕 측우기 원통 강우문
  | "jaseok-nampan" // 지남철나침문 - 조선 지남철 자석 쌍극문
  | "pyeonjong-eumwave" // 편종음파동문 - 아악기 편종 소리 파동문
  | "ilseong-jeongui" // 앙부일구해시계문 - 오목 해시계 시반 영침문
  | "yanggi-cheolcheing" // 대저울수평문 - 평형 대저울 수평 지렛대문
  | "cheollima-gwesok" // 천리마궤적문 - 질주 속력 다이내믹 선문
  | "dianji-hoero" // 전기회로도선문 - 폐회로 스위치 전류문
  | "hwal-arrow" // 각궁시위궤적문 - 조선 각궁 시위 탄성 포물선문
  | "ondol-yeolwave" // 열파동복사문 - 온돌 복사열 상승 파동문
  | "geojunggi-chudol" // 거중기도르래문 - 정약용 거중기 활차 도르래문
  | "cheonsang-hoerang" // 천문회랑성도문 - 성운 회랑 기하 곡면문
  | "cheomseongdae-top" // 첨성대석조선문 - 신라 첨성대 27단 석조 곡선문
  | "taeguk-gwado" // 원자핵양자궤도문 - 양자 원자핵 전자 구름 궤도문
  | "yeonhwa-wonsomun" // 원소입자결합문 - 화학 분자 사면체 결합문
  | "gamjo-yugwa" // 엿길금혼합문 - 전통 엿길금 당화 혼합 곡선문
  | "samtai-sangtae" // 삼태상전이문 - 기체 액체 고체 삼태 평형문
  | "sujeunggi-pocheon" // 수증기기화비산문 - 물방울 기화 비산 분산문
  | "crystal-sujeong" // 육각수정결정문 - 백운모 석영 육각 결정문
  | "saekdong-bunsu" // 색동오방분수문 - 산염기 지시약 무지개 분수문
  | "ipja-undong" // 브라운입자확산문 - 열운동 입자 무작위 확산문
  | "jugiyul-dancheong" // 주기율표배열문 - 멘델레예프 주기율 격자문
  | "hwahak-hapseong" // 분자결합촉매문 - 화학 결합 촉매 고리문
  | "doyeo-yuyak" // 도자기유약반응문 - 고온 소성 유약 결정 균열문
  | "avogadro-sungchae" // 아보가드로입자문 - 몰 분자 입자 밀집 격자문
  | "pyeonghyeong-jeondang" // 동적평형대칭문 - 정반응 역반응 화학 평형 쌍방향문;

interface KoreanTraditionalPatternProps {
  type: KoreanPatternType;
  className?: string;
}

export function KoreanTraditionalPattern({ type, className = "" }: KoreanTraditionalPatternProps) {
  return (
    <div
      className={`absolute inset-0 pointer-events-none overflow-hidden select-none transition-opacity duration-300 ${className}`}
      aria-hidden="true"
    >
      {type === "giwa" && (
        /* 한국 전통 기와 처마 곡선문 */
        <svg className="w-full h-full opacity-15" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-giwa" width="60" height="40" patternUnits="userSpaceOnUse">
              <path d="M0,20 Q15,4 30,20 Q45,36 60,20 M-15,40 Q0,24 15,40 Q30,56 45,40 Q60,24 75,40" fill="none" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" /><path d="M15,20 A15,10 0 0,0 45,20" fill="none" stroke="#ffffff" strokeWidth="1" strokeDasharray="2,2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-giwa)" />
        </svg>
      )}

      {type === "dancheong" && (
        /* 고궁 사찰 연화 머리초 및 꽃살 단청문 */
        <svg className="w-full h-full opacity-16" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-dancheong" width="64" height="64" patternUnits="userSpaceOnUse">
              <circle cx="32" cy="32" r="16" fill="none" stroke="#ffffff" strokeWidth="1.2" /><circle cx="32" cy="32" r="8" fill="none" stroke="#ffffff" strokeWidth="1" strokeDasharray="2,2" /><path d="M32,16 Q40,24 48,32 Q40,40 32,48 Q24,40 16,32 Q24,24 32,16 Z" fill="none" stroke="#ffffff" strokeWidth="1.2" /><path d="M32,4 L32,60 M4,32 L60,32 M12,12 L52,52 M12,52 L52,12" stroke="#ffffff" strokeWidth="0.8" strokeDasharray="2,4" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-dancheong)" />
        </svg>
      )}

      {type === "jogakbo" && (
        /* 한복 조각보 색동 기하 분할선문 */
        <svg className="w-full h-full opacity-14" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-jogakbo" width="70" height="70" patternUnits="userSpaceOnUse">
              <line x1="0" y1="24" x2="70" y2="24" stroke="#ffffff" strokeWidth="1" strokeDasharray="3,3" /><line x1="28" y1="0" x2="28" y2="70" stroke="#ffffff" strokeWidth="1" strokeDasharray="3,3" /><rect x="28" y="24" width="42" height="46" fill="#ffffff" fillOpacity="0.06" /><rect x="0" y="0" width="28" height="24" fill="#ffffff" fillOpacity="0.08" /><line x1="0" y1="0" x2="28" y2="24" stroke="#ffffff" strokeWidth="0.8" /><line x1="28" y1="70" x2="70" y2="24" stroke="#ffffff" strokeWidth="0.8" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-jogakbo)" />
        </svg>
      )}

      {type === "bitsal" && (
        /* 전통 토기 및 빗살 대나무살 결문 */
        <svg className="w-full h-full opacity-15" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-bitsal" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M0,20 L20,0 M10,30 L30,10 M20,40 L40,20 M30,50 L50,30" stroke="#ffffff" strokeWidth="1" strokeLinecap="round" /><path d="M20,0 L40,20 M10,10 L30,30 M0,20 L20,40 M-10,30 L10,50" stroke="#ffffff" strokeWidth="0.8" strokeDasharray="2,2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-bitsal)" />
        </svg>
      )}

      {type === "unmun" && (
        /* 궁중 구름 상서로운 운문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-unmun" width="60" height="45" patternUnits="userSpaceOnUse">
              <path d="M12,24 C8,24 4,20 4,16 C4,11 9,8 14,9 C16,4 23,3 27,7 C30,4 36,5 38,9 C43,9 46,13 45,18 C48,20 48,24 44,24 Z" fill="none" stroke="#ffffff" strokeWidth="1.2" strokeLinejoin="round" /><path d="M44,24 C40,28 32,28 28,24 C24,20 20,20 16,24" fill="none" stroke="#ffffff" strokeWidth="1" strokeDasharray="2,2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-unmun)" />
        </svg>
      )}

      {type === "changsal" && (
        /* 전통 한옥 세살 완자 창살문 */
        <svg className="w-full h-full opacity-15" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-changsal" width="48" height="48" patternUnits="userSpaceOnUse">
              <line x1="0" y1="12" x2="48" y2="12" stroke="#ffffff" strokeWidth="1.2" /><line x1="0" y1="36" x2="48" y2="36" stroke="#ffffff" strokeWidth="1.2" /><line x1="12" y1="0" x2="12" y2="48" stroke="#ffffff" strokeWidth="1.2" /><line x1="36" y1="0" x2="36" y2="48" stroke="#ffffff" strokeWidth="1.2" /><rect x="18" y="18" width="12" height="12" fill="none" stroke="#ffffff" strokeWidth="0.8" strokeDasharray="2,2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-changsal)" />
        </svg>
      )}

      {type === "yeohwa" && (
        /* 연꽃 화훼 길상문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-yeohwa" width="48" height="48" patternUnits="userSpaceOnUse">
              <circle cx="24" cy="24" r="5" fill="none" stroke="#ffffff" strokeWidth="1.2" /><path d="M24,19 C21,11 27,11 24,19 Z M29,24 C37,21 37,27 29,24 Z M24,29 C27,37 21,37 24,29 Z M19,24 C11,27 11,21 19,24 Z" fill="none" stroke="#ffffff" strokeWidth="1.2" /><path d="M27,21 C33,15 35,17 29,23 Z M27,27 C33,33 31,35 23,29 Z M21,27 C15,33 13,31 19,25 Z M21,21 C15,15 17,13 23,19 Z" fill="none" stroke="#ffffff" strokeWidth="0.8" strokeDasharray="2,2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-yeohwa)" />
        </svg>
      )}

      {type === "cheonghaepa" && (
        /* 전통 청해파 물결 동심 파도문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-cheonghaepa" width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M0,24 A12,12 0 0,1 24,24 A12,12 0 0,1 48,24 M-12,24 A24,24 0 0,1 36,24 A24,24 0 0,1 84,24" fill="none" stroke="#ffffff" strokeWidth="1.2" /><path d="M12,48 A12,12 0 0,1 36,48 A12,12 0 0,1 60,48 M0,48 A24,24 0 0,1 48,48" fill="none" stroke="#ffffff" strokeWidth="1" strokeDasharray="2,2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-cheonghaepa)" />
        </svg>
      )}

      {type === "neunghwapan" && (
        /* 조선 고서 능화판 만자격자문 */
        <svg className="w-full h-full opacity-17" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-neunghwapan" width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M24,0 L48,24 L24,48 L0,24 Z" fill="none" stroke="#ffffff" strokeWidth="1.2" /><path d="M24,8 L40,24 L24,40 L8,24 Z" fill="none" stroke="#ffffff" strokeWidth="0.8" strokeDasharray="2,2" /><line x1="24" y1="16" x2="24" y2="32" stroke="#ffffff" strokeWidth="1" /><line x1="16" y1="24" x2="32" y2="24" stroke="#ffffff" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-neunghwapan)" />
        </svg>
      )}

      {type === "dangcho" && (
        /* 인동 당초 덩굴 송림문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-dangcho" width="64" height="48" patternUnits="userSpaceOnUse">
              <path d="M0,32 Q16,8 32,32 T64,32" fill="none" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" /><path d="M20,22 Q28,14 26,6 Q20,12 18,20" fill="none" stroke="#ffffff" strokeWidth="1" /><path d="M44,22 Q52,14 50,6 Q44,12 42,20" fill="none" stroke="#ffffff" strokeWidth="1" /><circle cx="32" cy="32" r="2" fill="#ffffff" opacity="0.6" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-dangcho)" />
        </svg>
      )}

      {type === "hanbok-silk" && (
        /* 한복 비단 자수 금박 마름모문 */
        <svg className="w-full h-full opacity-17" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-hanbok_silk" width="50" height="50" patternUnits="userSpaceOnUse">
              <polygon points="25,5 45,25 25,45 5,25" fill="none" stroke="#ffffff" strokeWidth="1.2" /><circle cx="25" cy="25" r="4" fill="none" stroke="#ffffff" strokeWidth="1" /><polygon points="25,12 38,25 25,38 12,25" fill="none" stroke="#ffffff" strokeWidth="1" strokeDasharray="2,3" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-hanbok_silk)" />
        </svg>
      )}

      {type === "hunminjeongeum" && (
        /* 12. 훈민정음 혜례본 서문 원본 목판본 무늬: 사용자가 직접 제공한 훈민정음 어제 서문 원본 고문서 이미지 */
        <div className="absolute inset-0 overflow-hidden pointer-events-none" style={{ borderRadius: "inherit" }}>
          {/* Authentic Hunminjeongeum woodblock print image directly rendered with parchment warmth and crisp calligraphy */}
          <img
            src="/images/hunminjeongeum.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-right"
            style={{
              opacity: 0.38,
              filter: "contrast(1.15) brightness(1.05)",
              maskImage: "linear-gradient(to right, rgba(0,0,0,0) 0%, rgba(0,0,0,0.4) 30%, rgba(0,0,0,0.95) 100%)",
              WebkitMaskImage: "linear-gradient(to right, rgba(0,0,0,0) 0%, rgba(0,0,0,0.4) 30%, rgba(0,0,0,0.95) 100%)",
            }}
          />
          {/* Subtle warm amber/indigo gradient overlay to seamlessly integrate with card colors while keeping woodblock text crisp */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: "linear-gradient(135deg, rgba(30, 27, 75, 0.45) 0%, rgba(49, 46, 129, 0.15) 50%, transparent 100%)",
            }}
          />
        </div>
      )}

      {type === "taegeuk-samtaegeuk" && (
        /* 삼태극문 - 천지인 융합 원형 와문 */
        <svg className="w-full h-full opacity-20" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-taegeuk_samtaegeuk" width="60" height="60" patternUnits="userSpaceOnUse">
              <circle cx="30" cy="30" r="20" fill="none" stroke="#ffffff" strokeWidth="1.5" /><path d="M30,10 A10,10 0 0,1 30,30 A10,10 0 0,0 30,50" fill="none" stroke="#ffffff" strokeWidth="1.5" /><circle cx="30" cy="20" r="3" fill="#ffffff" opacity="0.5" /><circle cx="30" cy="40" r="3" fill="#ffffff" opacity="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-taegeuk_samtaegeuk)" />
        </svg>
      )}

      {type === "bulkkot-hwamun" && (
        /* 불꽃화염문 - 신속 긴급 구조 불꽃문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-bulkkot_hwamun" width="40" height="48" patternUnits="userSpaceOnUse">
              <path d="M20,40 C10,32 12,18 20,6 C28,18 30,32 20,40 Z" fill="none" stroke="#ffffff" strokeWidth="1.4" /><path d="M20,34 C15,28 16,18 20,12 C24,18 25,28 20,34 Z" fill="none" stroke="#ffffff" strokeWidth="0.9" strokeDasharray="2,2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-bulkkot_hwamun)" />
        </svg>
      )}

      {type === "baekja-cheolhwa" && (
        /* 백자철화문 - 조선 백자 철화 붓선문 */
        <svg className="w-full h-full opacity-17" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-baekja_cheolhwa" width="70" height="50" patternUnits="userSpaceOnUse">
              <path d="M5,25 Q20,5 35,25 T65,25" fill="none" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" /><circle cx="20" cy="15" r="2.5" fill="#ffffff" opacity="0.6" /><circle cx="50" cy="35" r="2.5" fill="#ffffff" opacity="0.6" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-baekja_cheolhwa)" />
        </svg>
      )}

      {type === "mangchi-geukmun" && (
        /* 결구목공문 - 전통 사괘 맞춤 수리문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-mangchi_geukmun" width="48" height="48" patternUnits="userSpaceOnUse">
              <rect x="8" y="8" width="32" height="32" fill="none" stroke="#ffffff" strokeWidth="1.3" /><line x1="8" y1="24" x2="40" y2="24" stroke="#ffffff" strokeWidth="1" /><line x1="24" y1="8" x2="24" y2="40" stroke="#ffffff" strokeWidth="1" /><rect x="18" y="18" width="12" height="12" fill="#ffffff" fillOpacity="0.1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-mangchi_geukmun)" />
        </svg>
      )}

      {type === "yeouidu-bogmun" && (
        /* 여의두문 - 만사형통 여의두 길상문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-yeouidu_bogmun" width="32" height="36" patternUnits="userSpaceOnUse">
              <path d="M16,28 C8,28 6,18 16,12 C26,18 24,28 16,28 Z M16,12 C10,6 22,6 16,12" fill="none" stroke="#ffffff" strokeWidth="1.3" /><circle cx="16" cy="20" r="3" fill="none" stroke="#ffffff" strokeWidth="0.9" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-yeouidu_bogmun)" />
        </svg>
      )}

      {type === "hunmin-hangeul-calli" && (
        /* 한글캘리문 - 훈민정음 자모 집현전 캘리문 */
        <svg className="w-full h-full opacity-20" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-hunmin_hangeul_calli" width="52" height="52" patternUnits="userSpaceOnUse">
              <text x="10" y="22" fill="#ffffff" fontSize="16" fontFamily="serif" opacity="0.8">ㄱ</text><text x="32" y="22" fill="#ffffff" fontSize="16" fontFamily="serif" opacity="0.8">ㅏ</text><text x="20" y="42" fill="#ffffff" fontSize="16" fontFamily="serif" opacity="0.8">ㅎ</text><circle cx="26" cy="26" r="22" fill="none" stroke="#ffffff" strokeWidth="0.8" strokeDasharray="2,3" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-hunmin_hangeul_calli)" />
        </svg>
      )}

      {type === "nubi-cheongsal" && (
        /* 누비청살문 - 전통 명주 누비 평행선문 */
        <svg className="w-full h-full opacity-16" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-nubi_cheongsal" width="60" height="40" patternUnits="userSpaceOnUse">
              <line x1="0" y1="10" x2="60" y2="10" stroke="#ffffff" strokeWidth="1" strokeDasharray="4,3" /><line x1="0" y1="20" x2="60" y2="20" stroke="#ffffff" strokeWidth="1.2" /><line x1="0" y1="30" x2="60" y2="30" stroke="#ffffff" strokeWidth="1" strokeDasharray="4,3" /><line x1="0" y1="40" x2="60" y2="40" stroke="#ffffff" strokeWidth="1.2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-nubi_cheongsal)" />
        </svg>
      )}

      {type === "sansu-gyeokja" && (
        /* 산수격자문 - 조선 산학 산가지 수판문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-sansu_gyeokja" width="48" height="48" patternUnits="userSpaceOnUse">
              <line x1="12" y1="4" x2="12" y2="44" stroke="#ffffff" strokeWidth="1.4" /><line x1="24" y1="4" x2="24" y2="44" stroke="#ffffff" strokeWidth="1.4" /><line x1="36" y1="4" x2="36" y2="44" stroke="#ffffff" strokeWidth="1.4" /><line x1="4" y1="24" x2="44" y2="24" stroke="#ffffff" strokeWidth="1.8" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-sansu_gyeokja)" />
        </svg>
      )}

      {type === "cheonsang-yeolcha" && (
        /* 천상열차분야문 - 고구려 조선 28수 천문성도문 */
        <svg className="w-full h-full opacity-19" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-cheonsang_yeolcha" width="48" height="48" patternUnits="userSpaceOnUse">
              <circle cx="24" cy="24" r="18" fill="none" stroke="#ffffff" strokeWidth="1" strokeDasharray="2,3" /><circle cx="24" cy="24" r="3" fill="#ffffff" /><circle cx="12" cy="16" r="2" fill="#ffffff" /><circle cx="36" cy="14" r="2" fill="#ffffff" /><circle cx="32" cy="34" r="2" fill="#ffffff" /><line x1="24" y1="24" x2="12" y2="16" stroke="#ffffff" strokeWidth="0.7" /><line x1="24" y1="24" x2="36" y2="14" stroke="#ffffff" strokeWidth="0.7" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-cheonsang_yeolcha)" />
        </svg>
      )}

      {type === "cheongja-sangam" && (
        /* 청자상감운학문 - 고려청자 비취 상감 학문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-cheongja_sangam" width="76" height="48" patternUnits="userSpaceOnUse">
              <path d="M10,24 Q24,12 38,24 Q52,36 66,24" fill="none" stroke="#ffffff" strokeWidth="1.2" /><circle cx="38" cy="18" r="8" fill="none" stroke="#ffffff" strokeWidth="0.9" strokeDasharray="2,2" /><path d="M34,18 Q38,12 42,18" fill="none" stroke="#ffffff" strokeWidth="1.3" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-cheongja_sangam)" />
        </svg>
      )}

      {type === "chilbo-bogmun" && (
        /* 칠보길상문 - 연환 칠보 고리문 */
        <svg className="w-full h-full opacity-16" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-chilbo_bogmun" width="48" height="48" patternUnits="userSpaceOnUse">
              <circle cx="24" cy="24" r="16" fill="none" stroke="#ffffff" strokeWidth="1.2" /><circle cx="48" cy="24" r="16" fill="none" stroke="#ffffff" strokeWidth="1.2" /><circle cx="24" cy="48" r="16" fill="none" stroke="#ffffff" strokeWidth="1.2" /><circle cx="48" cy="48" r="16" fill="none" stroke="#ffffff" strokeWidth="1.2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-chilbo_bogmun)" />
        </svg>
      )}

      {type === "chaekgado" && (
        /* 책가도문 - 조선 후기 책가도 서책 문방문 */
        <svg className="w-full h-full opacity-17" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-chaekgado" width="48" height="48" patternUnits="userSpaceOnUse">
              <rect x="6" y="8" width="28" height="20" fill="none" stroke="#ffffff" strokeWidth="1.2" /><rect x="10" y="12" width="20" height="12" fill="#ffffff" fillOpacity="0.08" /><line x1="6" y1="36" x2="44" y2="36" stroke="#ffffff" strokeWidth="1.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-chaekgado)" />
        </svg>
      )}

      {type === "deung-yongmun" && (
        /* 등용문 어변성룡문 - 잉어 용 비늘 물결문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-deung_yongmun" width="60" height="40" patternUnits="userSpaceOnUse">
              <path d="M0,20 Q15,0 30,20 Q45,0 60,20" fill="none" stroke="#ffffff" strokeWidth="1.3" /><path d="M15,35 Q30,15 45,35" fill="none" stroke="#ffffff" strokeWidth="1.3" /><circle cx="30" cy="16" r="2.5" fill="#ffffff" opacity="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-deung_yongmun)" />
        </svg>
      )}

      {type === "bongsu-sinhomun" && (
        /* 봉수통신망문 - 봉수대 연기 파발 통신문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-bongsu_sinhomun" width="48" height="48" patternUnits="userSpaceOnUse">
              <polygon points="24,6 40,38 8,38" fill="none" stroke="#ffffff" strokeWidth="1.3" /><circle cx="24" cy="16" r="3" fill="#ffffff" opacity="0.6" /><circle cx="24" cy="26" r="4" fill="#ffffff" opacity="0.4" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-bongsu_sinhomun)" />
        </svg>
      )}

      {type === "ondol-changsal" && (
        /* 온돌방풍살문 - 전통 구들 난방 방풍살문 */
        <svg className="w-full h-full opacity-17" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-ondol_changsal" width="48" height="48" patternUnits="userSpaceOnUse">
              <rect x="4" y="4" width="40" height="40" fill="none" stroke="#ffffff" strokeWidth="1.2" /><line x1="4" y1="24" x2="44" y2="24" stroke="#ffffff" strokeWidth="1.2" /><line x1="24" y1="4" x2="24" y2="44" stroke="#ffffff" strokeWidth="1.2" /><path d="M4,4 L44,44 M4,44 L44,4" stroke="#ffffff" strokeWidth="0.8" strokeDasharray="2,3" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-ondol_changsal)" />
        </svg>
      )}

      {type === "hanok-madang" && (
        /* 한옥마당기둥문 - 한옥 주초석 마당 박석문 */
        <svg className="w-full h-full opacity-16" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-hanok_madang" width="56" height="56" patternUnits="userSpaceOnUse">
              <rect x="8" y="8" width="20" height="20" fill="none" stroke="#ffffff" strokeWidth="1.2" /><rect x="28" y="28" width="20" height="20" fill="none" stroke="#ffffff" strokeWidth="1.2" /><rect x="8" y="28" width="20" height="20" fill="#ffffff" fillOpacity="0.06" /><rect x="28" y="8" width="20" height="20" fill="#ffffff" fillOpacity="0.06" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-hanok_madang)" />
        </svg>
      )}

      {type === "oksu-cheongjeong" && (
        /* 옥수세정문 - 맑은 샘물 파문 청결문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-oksu_cheongjeong" width="48" height="48" patternUnits="userSpaceOnUse">
              <circle cx="24" cy="24" r="6" fill="none" stroke="#ffffff" strokeWidth="1.3" /><circle cx="24" cy="24" r="14" fill="none" stroke="#ffffff" strokeWidth="1" strokeDasharray="3,3" /><circle cx="24" cy="24" r="22" fill="none" stroke="#ffffff" strokeWidth="0.8" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-oksu_cheongjeong)" />
        </svg>
      )}

      {type === "uiseong-dongui" && (
        /* 동의보감약초문 - 한의학 침맥 약초 잎사귀문 */
        <svg className="w-full h-full opacity-19" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-uiseong_dongui" width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M24,4 C14,14 14,34 24,44 C34,34 34,14 24,4 Z" fill="none" stroke="#ffffff" strokeWidth="1.3" /><line x1="24" y1="4" x2="24" y2="44" stroke="#ffffff" strokeWidth="0.9" /><line x1="24" y1="20" x2="18" y2="16" stroke="#ffffff" strokeWidth="0.8" /><line x1="24" y1="28" x2="30" y2="24" stroke="#ffffff" strokeWidth="0.8" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-uiseong_dongui)" />
        </svg>
      )}

      {type === "yusoo-tongdal" && (
        /* 유수통달문 - 뚫린 배수 물길 통달문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-yusoo_tongdal" width="80" height="40" patternUnits="userSpaceOnUse">
              <path d="M0,12 Q20,24 40,12 T80,12" fill="none" stroke="#ffffff" strokeWidth="1.5" /><path d="M0,28 Q20,40 40,28 T80,28" fill="none" stroke="#ffffff" strokeWidth="1.5" /><line x1="0" y1="20" x2="80" y2="20" stroke="#ffffff" strokeWidth="0.8" strokeDasharray="3,3" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-yusoo_tongdal)" />
        </svg>
      )}

      {type === "bangsu-chisu" && (
        /* 치수방수망문 - 석축 치수 방수 육각결구문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-bangsu_chisu" width="48" height="48" patternUnits="userSpaceOnUse">
              <polygon points="24,4 42,14 42,34 24,44 6,34 6,14" fill="none" stroke="#ffffff" strokeWidth="1.3" /><circle cx="24" cy="24" r="6" fill="none" stroke="#ffffff" strokeWidth="1" strokeDasharray="2,2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-bangsu_chisu)" />
        </svg>
      )}

      {type === "sangpyo-yeopjeon" && (
        /* 상평통보화폐문 - 조선 상평통보 방공원형문 */
        <svg className="w-full h-full opacity-19" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-sangpyo_yeopjeon" width="48" height="48" patternUnits="userSpaceOnUse">
              <circle cx="24" cy="24" r="20" fill="none" stroke="#ffffff" strokeWidth="1.5" /><rect x="18" y="18" width="12" height="12" fill="none" stroke="#ffffff" strokeWidth="1.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-sangpyo_yeopjeon)" />
        </svg>
      )}

      {type === "geumgang-baho" && (
        /* 금강방호방패문 - 금강저 호신 방패문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-geumgang_baho" width="48" height="48" patternUnits="userSpaceOnUse">
              <polygon points="24,4 44,14 38,40 24,46 10,40 4,14" fill="none" stroke="#ffffff" strokeWidth="1.4" /><line x1="24" y1="4" x2="24" y2="46" stroke="#ffffff" strokeWidth="1" strokeDasharray="2,2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-geumgang_baho)" />
        </svg>
      )}

      {type === "eobo-injang" && (
        /* 어보공문서문 - 조선 국새 방형 인장문 */
        <svg className="w-full h-full opacity-19" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-eobo_injang" width="48" height="48" patternUnits="userSpaceOnUse">
              <rect x="6" y="6" width="36" height="36" fill="none" stroke="#ffffff" strokeWidth="1.6" /><rect x="12" y="12" width="24" height="24" fill="none" stroke="#ffffff" strokeWidth="1" strokeDasharray="2,2" /><rect x="18" y="18" width="12" height="12" fill="#ffffff" fillOpacity="0.12" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-eobo_injang)" />
        </svg>
      )}

      {type === "dancheong-yeonhwa" && (
        /* 단청연화문 - 궁궐 기둥머리 화려한 연화문 */
        <svg className="w-full h-full opacity-19" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-dancheong_yeonhwa" width="60" height="60" patternUnits="userSpaceOnUse">
              <circle cx="30" cy="30" r="14" fill="none" stroke="#ffffff" strokeWidth="1.4" /><path d="M30,8 C22,18 38,18 30,8 Z M45,22 C37,30 45,40 52,30 Z M30,52 C38,42 22,42 30,52 Z M15,38 C23,30 15,20 8,30 Z" fill="none" stroke="#ffffff" strokeWidth="1.3" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-dancheong_yeonhwa)" />
        </svg>
      )}

      {type === "nubi-gukwha" && (
        /* 누비국화살문 - 조선 창호 국화살 투조문 */
        <svg className="w-full h-full opacity-17" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-nubi_gukwha" width="48" height="48" patternUnits="userSpaceOnUse">
              <circle cx="24" cy="24" r="18" fill="none" stroke="#ffffff" strokeWidth="1.2" /><line x1="6" y1="24" x2="42" y2="24" stroke="#ffffff" strokeWidth="1" /><line x1="24" y1="6" x2="24" y2="42" stroke="#ffffff" strokeWidth="1" /><line x1="11" y1="11" x2="37" y2="37" stroke="#ffffff" strokeWidth="1" /><line x1="11" y1="37" x2="37" y2="11" stroke="#ffffff" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-nubi_gukwha)" />
        </svg>
      )}

      {type === "geukja-sangam" && (
        /* 기하격자상감문 - 전통 고려 상감 기하문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-geukja_sangam" width="48" height="48" patternUnits="userSpaceOnUse">
              <polygon points="24,0 48,24 24,48 0,24" fill="none" stroke="#ffffff" strokeWidth="1.3" /><polygon points="24,8 40,24 24,40 8,24" fill="none" stroke="#ffffff" strokeWidth="0.9" strokeDasharray="2,2" /><circle cx="24" cy="24" r="4" fill="#ffffff" opacity="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-geukja_sangam)" />
        </svg>
      )}

      {type === "honcheonui-gwe" && (
        /* 혼천의궤도문 - 세종대왕 혼천의 환륜 궤도문 */
        <svg className="w-full h-full opacity-20" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-honcheonui_gwe" width="56" height="56" patternUnits="userSpaceOnUse">
              <circle cx="28" cy="28" r="24" fill="none" stroke="#ffffff" strokeWidth="1.2" /><ellipse cx="28" cy="28" rx="24" ry="10" fill="none" stroke="#ffffff" strokeWidth="1.2" transform="rotate(30 28 28)" /><ellipse cx="28" cy="28" rx="24" ry="10" fill="none" stroke="#ffffff" strokeWidth="1.2" transform="rotate(-30 28 28)" /><circle cx="28" cy="28" r="4" fill="#ffffff" opacity="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-honcheonui_gwe)" />
        </svg>
      )}

      {type === "doyeo-buncheong" && (
        /* 분청사기인화문 - 조선 분청사기 도장 인화문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-doyeo_buncheong" width="40" height="40" patternUnits="userSpaceOnUse">
              <circle cx="20" cy="20" r="12" fill="none" stroke="#ffffff" strokeWidth="1.2" strokeDasharray="2,2" /><circle cx="20" cy="20" r="5" fill="#ffffff" opacity="0.4" /><circle cx="20" cy="20" r="18" fill="none" stroke="#ffffff" strokeWidth="0.8" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-doyeo_buncheong)" />
        </svg>
      )}

      {type === "moran-hwamun" && (
        /* 모란화문 - 부귀영화 모란 꽃잎문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-moran_hwamun" width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M24,12 C18,4 30,4 24,12 Z M36,24 C44,18 44,30 36,24 Z M24,36 C30,44 18,44 24,36 Z M12,24 C4,30 4,18 12,24 Z" fill="none" stroke="#ffffff" strokeWidth="1.3" /><circle cx="24" cy="24" r="6" fill="none" stroke="#ffffff" strokeWidth="1.2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-moran_hwamun)" />
        </svg>
      )}

      {type === "yeji-budo" && (
        /* 부들수생문 - 연못 수초 부들문 */
        <svg className="w-full h-full opacity-17" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-yeji_budo" width="48" height="44" patternUnits="userSpaceOnUse">
              <path d="M16,40 Q20,20 24,4 Q28,20 32,40" fill="none" stroke="#ffffff" strokeWidth="1.3" /><circle cx="24" cy="14" r="3" fill="#ffffff" opacity="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-yeji_budo)" />
        </svg>
      )}

      {type === "cheoldo-cheolmun" && (
        /* 철도격자문 - 철로 침목 평행 격자문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-cheoldo_cheolmun" width="48" height="40" patternUnits="userSpaceOnUse">
              <line x1="6" y1="10" x2="42" y2="10" stroke="#ffffff" strokeWidth="1.8" /><line x1="6" y1="30" x2="42" y2="30" stroke="#ffffff" strokeWidth="1.8" /><line x1="14" y1="4" x2="14" y2="36" stroke="#ffffff" strokeWidth="1.2" /><line x1="24" y1="4" x2="24" y2="36" stroke="#ffffff" strokeWidth="1.2" /><line x1="34" y1="4" x2="34" y2="36" stroke="#ffffff" strokeWidth="1.2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-cheoldo_cheolmun)" />
        </svg>
      )}

      {type === "gwanbok-hyungbae" && (
        /* 관복흉배학문 - 조선 문관 관복 흉배 학 깃털문 */
        <svg className="w-full h-full opacity-17" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-gwanbok_hyungbae" width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M8,24 Q24,8 40,24 Q24,40 8,24 Z" fill="none" stroke="#ffffff" strokeWidth="1.3" /><circle cx="24" cy="24" r="5" fill="none" stroke="#ffffff" strokeWidth="1" strokeDasharray="2,2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-gwanbok_hyungbae)" />
        </svg>
      )}

      {type === "amseok-jeolbyeok" && (
        /* 암석기암문 - 산수화 기암절벽 능선문 */
        <svg className="w-full h-full opacity-17" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-amseok_jeolbyeok" width="56" height="42" patternUnits="userSpaceOnUse">
              <path d="M0,36 L16,14 L30,26 L42,8 L56,36 Z" fill="none" stroke="#ffffff" strokeWidth="1.3" strokeLinejoin="round" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-amseok_jeolbyeok)" />
        </svg>
      )}

      {type === "hong-yegyo" && (
        /* 홍예교돌다리문 - 전통 석조 무지개 다리문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-hong_yegyo" width="48" height="40" patternUnits="userSpaceOnUse">
              <path d="M4,34 A20,20 0 0,1 44,34" fill="none" stroke="#ffffff" strokeWidth="2" /><path d="M8,34 A16,16 0 0,1 40,34" fill="none" stroke="#ffffff" strokeWidth="1" strokeDasharray="2,2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-hong_yegyo)" />
        </svg>
      )}

      {type === "chogajib-ulleung" && (
        /* 초가울타리문 - 싸리 울타리 엮음문 */
        <svg className="w-full h-full opacity-16" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-chogajib_ulleung" width="48" height="48" patternUnits="userSpaceOnUse">
              <line x1="4" y1="4" x2="44" y2="44" stroke="#ffffff" strokeWidth="1.2" /><line x1="4" y1="44" x2="44" y2="4" stroke="#ffffff" strokeWidth="1.2" /><circle cx="24" cy="24" r="3" fill="#ffffff" opacity="0.6" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-chogajib_ulleung)" />
        </svg>
      )}

      {type === "songjuk-maehwa" && (
        /* 송죽매화문 - 사군자 매화 다섯 꽃잎문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-songjuk_maehwa" width="48" height="48" patternUnits="userSpaceOnUse">
              <circle cx="24" cy="24" r="4" fill="#ffffff" opacity="0.5" /><path d="M24,14 A5,5 0 0,1 24,24 A5,5 0 0,1 34,24 A5,5 0 0,1 24,34 A5,5 0 0,1 14,24 A5,5 0 0,1 24,14 Z" fill="none" stroke="#ffffff" strokeWidth="1.2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-songjuk_maehwa)" />
        </svg>
      )}

      {type === "daenamu-jukrim" && (
        /* 대나무죽림문 - 대나무 곧은 마디문 */
        <svg className="w-full h-full opacity-17" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-daenamu_jukrim" width="48" height="48" patternUnits="userSpaceOnUse">
              <line x1="16" y1="0" x2="16" y2="48" stroke="#ffffff" strokeWidth="1.8" /><line x1="32" y1="0" x2="32" y2="48" stroke="#ffffff" strokeWidth="1.8" /><line x1="12" y1="16" x2="20" y2="16" stroke="#ffffff" strokeWidth="2.5" /><line x1="28" y1="32" x2="36" y2="32" stroke="#ffffff" strokeWidth="2.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-daenamu_jukrim)" />
        </svg>
      )}

      {type === "geukja-cheolmu" && (
        /* 철학팔괘문 - 주역 건곤감리 팔괘문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-geukja_cheolmu" width="48" height="40" patternUnits="userSpaceOnUse">
              <line x1="8" y1="12" x2="40" y2="12" stroke="#ffffff" strokeWidth="1.5" /><line x1="8" y1="20" x2="22" y2="20" stroke="#ffffff" strokeWidth="1.5" /><line x1="26" y1="20" x2="40" y2="20" stroke="#ffffff" strokeWidth="1.5" /><line x1="8" y1="28" x2="40" y2="28" stroke="#ffffff" strokeWidth="1.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-geukja_cheolmu)" />
        </svg>
      )}

      {type === "dabotap-seoktap" && (
        /* 다보탑석탑문 - 불국사 다보탑 기단문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-dabotap_seoktap" width="48" height="44" patternUnits="userSpaceOnUse">
              <rect x="8" y="28" width="32" height="12" fill="none" stroke="#ffffff" strokeWidth="1.4" /><rect x="14" y="16" width="20" height="12" fill="none" stroke="#ffffff" strokeWidth="1.2" /><polygon points="24,4 32,16 16,16" fill="none" stroke="#ffffff" strokeWidth="1.2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-dabotap_seoktap)" />
        </svg>
      )}

      {type === "ilwolo-bongdo" && (
        /* 일월오봉도문 - 왕권 상징 해 달 다섯 봉우리문 */
        <svg className="w-full h-full opacity-19" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-ilwolo_bongdo" width="52" height="42" patternUnits="userSpaceOnUse">
              <circle cx="14" cy="12" r="5" fill="none" stroke="#ffffff" strokeWidth="1.3" /><path d="M2,38 L14,18 L26,38 L38,14 L50,38" fill="none" stroke="#ffffff" strokeWidth="1.4" strokeLinejoin="round" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-ilwolo_bongdo)" />
        </svg>
      )}

      {type === "samjitaegeuk" && (
        /* 삼지태극광장문 - 삼색 회전 태극문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-samjitaegeuk" width="48" height="48" patternUnits="userSpaceOnUse">
              <circle cx="24" cy="24" r="18" fill="none" stroke="#ffffff" strokeWidth="1.4" /><path d="M24,6 A9,9 0 0,1 24,24 A9,9 0 0,0 24,42" fill="none" stroke="#ffffff" strokeWidth="1.2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-samjitaegeuk)" />
        </svg>
      )}

      {type === "geumsa-danwon" && (
        /* 금사단원문 - 금실 자수 원형 대칭문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-geumsa_danwon" width="48" height="48" patternUnits="userSpaceOnUse">
              <circle cx="24" cy="24" r="16" fill="none" stroke="#ffffff" strokeWidth="1.3" strokeDasharray="4,2" /><polygon points="24,12 34,24 24,36 14,24" fill="none" stroke="#ffffff" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-geumsa_danwon)" />
        </svg>
      )}

      {type === "chodong-choji" && (
        /* 초원풀잎문 - 자연 초원 싱그러운 풀잎문 */
        <svg className="w-full h-full opacity-17" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-chodong_choji" width="48" height="42" patternUnits="userSpaceOnUse">
              <path d="M8,36 Q16,16 24,36 Q32,16 40,36" fill="none" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-chodong_choji)" />
        </svg>
      )}

      {type === "gopsem-samgaksan" && (
        /* 삼각연봉삼산문 - 연봉 삼각 피라미드문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-gopsem_samgaksan" width="48" height="44" patternUnits="userSpaceOnUse">
              <polygon points="24,6 42,38 6,38" fill="none" stroke="#ffffff" strokeWidth="1.4" /><polygon points="24,18 34,38 14,38" fill="none" stroke="#ffffff" strokeWidth="0.9" strokeDasharray="2,2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-gopsem_samgaksan)" />
        </svg>
      )}

      {type === "hado-naksseo" && (
        /* 하도낙서마방진문 - 고대 산학 마방진 점격자문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-hado_naksseo" width="48" height="48" patternUnits="userSpaceOnUse">
              <circle cx="12" cy="12" r="2.5" fill="#ffffff" /><circle cx="24" cy="12" r="2.5" fill="#ffffff" /><circle cx="36" cy="12" r="2.5" fill="#ffffff" /><circle cx="12" cy="24" r="2.5" fill="#ffffff" /><circle cx="24" cy="24" r="3.5" fill="#ffffff" /><circle cx="36" cy="24" r="2.5" fill="#ffffff" /><circle cx="12" cy="36" r="2.5" fill="#ffffff" /><circle cx="24" cy="36" r="2.5" fill="#ffffff" /><circle cx="36" cy="36" r="2.5" fill="#ffffff" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-hado_naksseo)" />
        </svg>
      )}

      {type === "daehyeop-gokmun" && (
        /* 대협곡층상암문 - 퇴적암 단층 층리문 */
        <svg className="w-full h-full opacity-17" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-daehyeop_gokmun" width="60" height="48" patternUnits="userSpaceOnUse">
              <line x1="0" y1="10" x2="60" y2="10" stroke="#ffffff" strokeWidth="1.2" /><line x1="0" y1="20" x2="60" y2="20" stroke="#ffffff" strokeWidth="1.8" /><line x1="0" y1="30" x2="60" y2="30" stroke="#ffffff" strokeWidth="1" /><line x1="0" y1="40" x2="60" y2="40" stroke="#ffffff" strokeWidth="1.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-daehyeop_gokmun)" />
        </svg>
      )}

      {type === "sosoo-bongwoori" && (
        /* 소수봉우리기암문 - 불규칙 소수 절벽 첨봉문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-sosoo_bongwoori" width="52" height="42" patternUnits="userSpaceOnUse">
              <path d="M2,38 L10,18 L18,30 L26,8 L34,26 L42,14 L50,38" fill="none" stroke="#ffffff" strokeWidth="1.4" strokeLinejoin="round" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-sosoo_bongwoori)" />
        </svg>
      )}

      {type === "sanho-haecheon" && (
        /* 비율 산호초 - 산호초해저문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-sanho_haecheon" width="48" height="44" patternUnits="userSpaceOnUse">
              <path d="M24,40 L24,20 L14,10 M24,20 L34,10 M24,28 L36,22" fill="none" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-sanho_haecheon)" />
        </svg>
      )}

      {type === "daeso-gilsang" && (
        /* 대수기하만자문 - 전통 불교 및 길상 연속 만자문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-daeso_gilsang" width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M12,12 L24,12 L24,24 L12,24 L12,36 L36,36 L36,24 L24,24 L24,12 L36,12" fill="none" stroke="#ffffff" strokeWidth="1.3" strokeLinejoin="round" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-daeso_gilsang)" />
        </svg>
      )}

      {type === "gokseon-porabol" && (
        /* 포물선쌍곡선문 - 대칭 기하 함수 곡선문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-gokseon_porabol" width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M4,8 Q24,44 44,8" fill="none" stroke="#ffffff" strokeWidth="1.5" /><path d="M4,40 Q24,4 44,40" fill="none" stroke="#ffffff" strokeWidth="1" strokeDasharray="2,2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-gokseon_porabol)" />
        </svg>
      )}

      {type === "eondeok-gungyul" && (
        /* 구릉등고선문 - 지형 등고선 완경사 곡면문 */
        <svg className="w-full h-full opacity-17" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-eondeok_gungyul" width="48" height="48" patternUnits="userSpaceOnUse">
              <ellipse cx="24" cy="24" rx="20" ry="14" fill="none" stroke="#ffffff" strokeWidth="1.3" /><ellipse cx="24" cy="24" rx="12" ry="8" fill="none" stroke="#ffffff" strokeWidth="1" /><circle cx="24" cy="24" r="2.5" fill="#ffffff" opacity="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-eondeok_gungyul)" />
        </svg>
      )}

      {type === "gongtong-dancheong" && (
        /* 다각형기하단청문 - 육각 팔각 다포계 결구문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-gongtong_dancheong" width="48" height="48" patternUnits="userSpaceOnUse">
              <polygon points="24,4 40,14 40,34 24,44 8,34 8,14" fill="none" stroke="#ffffff" strokeWidth="1.3" /><line x1="24" y1="4" x2="24" y2="44" stroke="#ffffff" strokeWidth="0.8" /><line x1="8" y1="14" x2="40" y2="34" stroke="#ffffff" strokeWidth="0.8" /><line x1="8" y1="34" x2="40" y2="14" stroke="#ffffff" strokeWidth="0.8" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-gongtong_dancheong)" />
        </svg>
      )}

      {type === "mijeok-jeongsang" && (
        /* 미적선형곡선문 - 접선과 적분 면적 곡선문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-mijeok_jeongsang" width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M4,40 C14,40 20,8 44,8" fill="none" stroke="#ffffff" strokeWidth="1.5" /><line x1="8" y1="44" x2="40" y2="4" stroke="#ffffff" strokeWidth="1" strokeDasharray="3,3" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-mijeok_jeongsang)" />
        </svg>
      )}

      {type === "pyeongwon-bada" && (
        /* 평원대해수류문 - 수평 지평선 넓은 물결문 */
        <svg className="w-full h-full opacity-17" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-pyeongwon_bada" width="60" height="46" patternUnits="userSpaceOnUse">
              <line x1="0" y1="14" x2="60" y2="14" stroke="#ffffff" strokeWidth="1.5" /><path d="M0,28 Q15,20 30,28 T60,28" fill="none" stroke="#ffffff" strokeWidth="1.2" /><path d="M0,38 Q15,30 30,38 T60,38" fill="none" stroke="#ffffff" strokeWidth="1" strokeDasharray="2,2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-pyeongwon_bada)" />
        </svg>
      )}

      {type === "yeopjeon-gilsang" && (
        /* 엽전만자길상문 - 엽전 연결 부귀 길상문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-yeopjeon_gilsang" width="40" height="40" patternUnits="userSpaceOnUse">
              <circle cx="20" cy="20" r="14" fill="none" stroke="#ffffff" strokeWidth="1.3" /><rect x="16" y="16" width="8" height="8" fill="none" stroke="#ffffff" strokeWidth="1.2" /><line x1="0" y1="20" x2="40" y2="20" stroke="#ffffff" strokeWidth="0.8" strokeDasharray="2,3" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-yeopjeon_gilsang)" />
        </svg>
      )}

      {type === "singyeong-hoero" && (
        /* 신경망격자회전문 - 격자 신경 노드 결합문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-singyeong_hoero" width="48" height="48" patternUnits="userSpaceOnUse">
              <circle cx="12" cy="12" r="4" fill="none" stroke="#ffffff" strokeWidth="1.3" /><circle cx="36" cy="12" r="4" fill="none" stroke="#ffffff" strokeWidth="1.3" /><circle cx="24" cy="36" r="4" fill="none" stroke="#ffffff" strokeWidth="1.3" /><line x1="12" y1="12" x2="36" y2="12" stroke="#ffffff" strokeWidth="1" /><line x1="12" y1="12" x2="24" y2="36" stroke="#ffffff" strokeWidth="1" /><line x1="36" y1="12" x2="24" y2="36" stroke="#ffffff" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-singyeong_hoero)" />
        </svg>
      )}

      {type === "dure-nongsa" && (
        /* 두레농경결구문 - 두레 품앗이 볏단 격자문 */
        <svg className="w-full h-full opacity-17" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-dure_nongsa" width="48" height="48" patternUnits="userSpaceOnUse">
              <line x1="10" y1="6" x2="10" y2="42" stroke="#ffffff" strokeWidth="1.4" /><line x1="24" y1="6" x2="24" y2="42" stroke="#ffffff" strokeWidth="1.4" /><line x1="38" y1="6" x2="38" y2="42" stroke="#ffffff" strokeWidth="1.4" /><line x1="4" y1="18" x2="44" y2="18" stroke="#ffffff" strokeWidth="1.2" strokeDasharray="3,2" /><line x1="4" y1="30" x2="44" y2="30" stroke="#ffffff" strokeWidth="1.2" strokeDasharray="3,2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-dure_nongsa)" />
        </svg>
      )}

      {type === "samtaegeuk-madang" && (
        /* 삼태극민속마당문 - 마당놀이 소고 삼태극문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-samtaegeuk_madang" width="48" height="48" patternUnits="userSpaceOnUse">
              <circle cx="24" cy="24" r="16" fill="none" stroke="#ffffff" strokeWidth="1.4" /><circle cx="24" cy="24" r="5" fill="#ffffff" opacity="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-samtaegeuk_madang)" />
        </svg>
      )}

      {type === "jeonggyu-bunpo" && (
        /* 정규분포종형문 - 가우스 종형 곡선 대칭문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-jeonggyu_bunpo" width="48" height="46" patternUnits="userSpaceOnUse">
              <path d="M2,40 C14,40 18,8 24,8 C30,8 34,40 46,40" fill="none" stroke="#ffffff" strokeWidth="1.5" /><line x1="24" y1="4" x2="24" y2="44" stroke="#ffffff" strokeWidth="0.8" strokeDasharray="2,2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-jeonggyu_bunpo)" />
        </svg>
      )}

      {type === "gwancheuk-gwe" && (
        /* 측우기수우문 - 세종대왕 측우기 원통 강우문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-gwancheuk_gwe" width="48" height="48" patternUnits="userSpaceOnUse">
              <rect x="14" y="8" width="20" height="32" rx="4" fill="none" stroke="#ffffff" strokeWidth="1.4" /><line x1="14" y1="18" x2="34" y2="18" stroke="#ffffff" strokeWidth="1" strokeDasharray="2,2" /><line x1="14" y1="28" x2="34" y2="28" stroke="#ffffff" strokeWidth="1" strokeDasharray="2,2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-gwancheuk_gwe)" />
        </svg>
      )}

      {type === "jaseok-nampan" && (
        /* 지남철나침문 - 조선 지남철 자석 쌍극문 */
        <svg className="w-full h-full opacity-19" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-jaseok_nampan" width="48" height="48" patternUnits="userSpaceOnUse">
              <polygon points="24,4 30,24 24,20 18,24" fill="#ffffff" opacity="0.6" /><polygon points="24,44 30,24 24,28 18,24" fill="none" stroke="#ffffff" strokeWidth="1.2" /><circle cx="24" cy="24" r="18" fill="none" stroke="#ffffff" strokeWidth="1" strokeDasharray="2,3" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-jaseok_nampan)" />
        </svg>
      )}

      {type === "pyeonjong-eumwave" && (
        /* 편종음파동문 - 아악기 편종 소리 파동문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-pyeonjong_eumwave" width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M24,4 A12,12 0 0,1 24,28 A20,20 0 0,1 24,44" fill="none" stroke="#ffffff" strokeWidth="1.4" /><circle cx="24" cy="24" r="3" fill="#ffffff" opacity="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-pyeonjong_eumwave)" />
        </svg>
      )}

      {type === "ilseong-jeongui" && (
        /* 앙부일구해시계문 - 오목 해시계 시반 영침문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-ilseong_jeongui" width="48" height="36" patternUnits="userSpaceOnUse">
              <path d="M4,24 A20,20 0 0,0 44,24" fill="none" stroke="#ffffff" strokeWidth="1.5" /><line x1="24" y1="24" x2="24" y2="6" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" /><circle cx="24" cy="24" r="2" fill="#ffffff" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-ilseong_jeongui)" />
        </svg>
      )}

      {type === "yanggi-cheolcheing" && (
        /* 대저울수평문 - 평형 대저울 수평 지렛대문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-yanggi_cheolcheing" width="48" height="40" patternUnits="userSpaceOnUse">
              <line x1="4" y1="20" x2="44" y2="20" stroke="#ffffff" strokeWidth="1.6" /><polygon points="24,20 20,32 28,32" fill="#ffffff" opacity="0.6" /><circle cx="10" cy="26" r="4" fill="none" stroke="#ffffff" strokeWidth="1" /><circle cx="38" cy="26" r="4" fill="none" stroke="#ffffff" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-yanggi_cheolcheing)" />
        </svg>
      )}

      {type === "cheollima-gwesok" && (
        /* 천리마궤적문 - 질주 속력 다이내믹 선문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-cheollima_gwesok" width="48" height="44" patternUnits="userSpaceOnUse">
              <line x1="4" y1="12" x2="36" y2="12" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" /><line x1="12" y1="22" x2="44" y2="22" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" /><line x1="2" y1="32" x2="32" y2="32" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-cheollima_gwesok)" />
        </svg>
      )}

      {type === "dianji-hoero" && (
        /* 전기회로도선문 - 폐회로 스위치 전류문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-dianji_hoero" width="48" height="48" patternUnits="userSpaceOnUse">
              <rect x="8" y="12" width="32" height="24" fill="none" stroke="#ffffff" strokeWidth="1.3" /><line x1="18" y1="12" x2="28" y2="6" stroke="#ffffff" strokeWidth="1.5" /><circle cx="18" cy="12" r="2" fill="#ffffff" /><circle cx="30" cy="12" r="2" fill="#ffffff" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-dianji_hoero)" />
        </svg>
      )}

      {type === "hwal-arrow" && (
        /* 각궁시위궤적문 - 조선 각궁 시위 탄성 포물선문 */
        <svg className="w-full h-full opacity-19" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-hwal_arrow" width="44" height="48" patternUnits="userSpaceOnUse">
              <path d="M8,4 C28,14 28,34 8,44" fill="none" stroke="#ffffff" strokeWidth="1.6" /><line x1="8" y1="4" x2="8" y2="44" stroke="#ffffff" strokeWidth="1" strokeDasharray="2,2" /><line x1="8" y1="24" x2="38" y2="24" stroke="#ffffff" strokeWidth="1.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-hwal_arrow)" />
        </svg>
      )}

      {type === "ondol-yeolwave" && (
        /* 열파동복사문 - 온돌 복사열 상승 파동문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-ondol_yeolwave" width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M12,36 Q18,24 12,12" fill="none" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" /><path d="M24,36 Q30,24 24,12" fill="none" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" /><path d="M36,36 Q42,24 36,12" fill="none" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-ondol_yeolwave)" />
        </svg>
      )}

      {type === "geojunggi-chudol" && (
        /* 거중기도르래문 - 정약용 거중기 활차 도르래문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-geojunggi_chudol" width="48" height="48" patternUnits="userSpaceOnUse">
              <circle cx="24" cy="16" r="8" fill="none" stroke="#ffffff" strokeWidth="1.3" /><circle cx="24" cy="32" r="8" fill="none" stroke="#ffffff" strokeWidth="1.3" /><line x1="16" y1="16" x2="16" y2="32" stroke="#ffffff" strokeWidth="1" /><line x1="32" y1="16" x2="32" y2="32" stroke="#ffffff" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-geojunggi_chudol)" />
        </svg>
      )}

      {type === "cheonsang-hoerang" && (
        /* 천문회랑성도문 - 성운 회랑 기하 곡면문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-cheonsang_hoerang" width="48" height="48" patternUnits="userSpaceOnUse">
              <ellipse cx="24" cy="24" rx="20" ry="8" fill="none" stroke="#ffffff" strokeWidth="1.2" /><ellipse cx="24" cy="24" rx="8" ry="20" fill="none" stroke="#ffffff" strokeWidth="1.2" /><circle cx="24" cy="24" r="3" fill="#ffffff" opacity="0.6" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-cheonsang_hoerang)" />
        </svg>
      )}

      {type === "cheomseongdae-top" && (
        /* 첨성대석조선문 - 신라 첨성대 27단 석조 곡선문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-cheomseongdae_top" width="48" height="48" patternUnits="userSpaceOnUse">
              <ellipse cx="24" cy="10" rx="14" ry="4" fill="none" stroke="#ffffff" strokeWidth="1.3" /><ellipse cx="24" cy="38" rx="18" ry="5" fill="none" stroke="#ffffff" strokeWidth="1.3" /><line x1="10" y1="10" x2="6" y2="38" stroke="#ffffff" strokeWidth="1.3" /><line x1="38" y1="10" x2="42" y2="38" stroke="#ffffff" strokeWidth="1.3" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-cheomseongdae_top)" />
        </svg>
      )}

      {type === "taeguk-gwado" && (
        /* 원자핵양자궤도문 - 양자 원자핵 전자 구름 궤도문 */
        <svg className="w-full h-full opacity-19" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-taeguk_gwado" width="48" height="48" patternUnits="userSpaceOnUse">
              <circle cx="24" cy="24" r="4" fill="#ffffff" opacity="0.7" /><ellipse cx="24" cy="24" rx="20" ry="7" fill="none" stroke="#ffffff" strokeWidth="1.2" transform="rotate(45 24 24)" /><ellipse cx="24" cy="24" rx="20" ry="7" fill="none" stroke="#ffffff" strokeWidth="1.2" transform="rotate(-45 24 24)" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-taeguk_gwado)" />
        </svg>
      )}

      {type === "yeonhwa-wonsomun" && (
        /* 원소입자결합문 - 화학 분자 사면체 결합문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-yeonhwa_wonsomun" width="48" height="48" patternUnits="userSpaceOnUse">
              <circle cx="14" cy="14" r="5" fill="none" stroke="#ffffff" strokeWidth="1.3" /><circle cx="34" cy="14" r="5" fill="none" stroke="#ffffff" strokeWidth="1.3" /><circle cx="24" cy="34" r="5" fill="none" stroke="#ffffff" strokeWidth="1.3" /><line x1="18" y1="14" x2="30" y2="14" stroke="#ffffff" strokeWidth="1.2" /><line x1="16" y1="18" x2="22" y2="30" stroke="#ffffff" strokeWidth="1.2" /><line x1="32" y1="18" x2="26" y2="30" stroke="#ffffff" strokeWidth="1.2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-yeonhwa_wonsomun)" />
        </svg>
      )}

      {type === "gamjo-yugwa" && (
        /* 엿길금혼합문 - 전통 엿길금 당화 혼합 곡선문 */
        <svg className="w-full h-full opacity-17" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-gamjo_yugwa" width="64" height="40" patternUnits="userSpaceOnUse">
              <path d="M6,16 Q20,32 34,16 T62,16" fill="none" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" /><circle cx="20" cy="24" r="3" fill="#ffffff" opacity="0.5" /><circle cx="48" cy="24" r="3" fill="#ffffff" opacity="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-gamjo_yugwa)" />
        </svg>
      )}

      {type === "samtai-sangtae" && (
        /* 삼태상전이문 - 기체 액체 고체 삼태 평형문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-samtai_sangtae" width="48" height="44" patternUnits="userSpaceOnUse">
              <circle cx="14" cy="14" r="3" fill="#ffffff" /><circle cx="24" cy="14" r="3" fill="#ffffff" /><circle cx="34" cy="14" r="3" fill="#ffffff" /><path d="M10,32 Q24,24 38,32" fill="none" stroke="#ffffff" strokeWidth="1.3" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-samtai_sangtae)" />
        </svg>
      )}

      {type === "sujeunggi-pocheon" && (
        /* 수증기기화비산문 - 물방울 기화 비산 분산문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-sujeunggi_pocheon" width="44" height="40" patternUnits="userSpaceOnUse">
              <circle cx="16" cy="28" r="4" fill="none" stroke="#ffffff" strokeWidth="1.2" /><circle cx="32" cy="20" r="3" fill="#ffffff" opacity="0.6" /><circle cx="24" cy="10" r="2" fill="#ffffff" opacity="0.4" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-sujeunggi_pocheon)" />
        </svg>
      )}

      {type === "crystal-sujeong" && (
        /* 육각수정결정문 - 백운모 석영 육각 결정문 */
        <svg className="w-full h-full opacity-19" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-crystal_sujeong" width="48" height="48" patternUnits="userSpaceOnUse">
              <polygon points="24,4 40,14 40,34 24,44 8,34 8,14" fill="none" stroke="#ffffff" strokeWidth="1.4" /><polygon points="24,12 34,18 34,30 24,36 14,30 14,18" fill="none" stroke="#ffffff" strokeWidth="0.9" strokeDasharray="2,2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-crystal_sujeong)" />
        </svg>
      )}

      {type === "saekdong-bunsu" && (
        /* 색동오방분수문 - 산염기 지시약 무지개 분수문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-saekdong_bunsu" width="48" height="42" patternUnits="userSpaceOnUse">
              <path d="M8,36 Q24,12 40,36" fill="none" stroke="#ffffff" strokeWidth="1.5" /><path d="M12,36 Q24,18 36,36" fill="none" stroke="#ffffff" strokeWidth="1.2" /><path d="M16,36 Q24,24 32,36" fill="none" stroke="#ffffff" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-saekdong_bunsu)" />
        </svg>
      )}

      {type === "ipja-undong" && (
        /* 브라운입자확산문 - 열운동 입자 무작위 확산문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-ipja_undong" width="48" height="44" patternUnits="userSpaceOnUse">
              <circle cx="10" cy="14" r="3" fill="#ffffff" opacity="0.6" /><circle cx="28" cy="8" r="2" fill="#ffffff" opacity="0.4" /><circle cx="38" cy="26" r="3.5" fill="#ffffff" opacity="0.7" /><circle cx="18" cy="34" r="2" fill="#ffffff" opacity="0.5" /><line x1="10" y1="14" x2="28" y2="8" stroke="#ffffff" strokeWidth="0.7" strokeDasharray="2,2" /><line x1="28" y1="8" x2="38" y2="26" stroke="#ffffff" strokeWidth="0.7" strokeDasharray="2,2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-ipja_undong)" />
        </svg>
      )}

      {type === "jugiyul-dancheong" && (
        /* 주기율표배열문 - 멘델레예프 주기율 격자문 */
        <svg className="w-full h-full opacity-17" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-jugiyul_dancheong" width="48" height="36" patternUnits="userSpaceOnUse">
              <rect x="4" y="4" width="12" height="12" fill="none" stroke="#ffffff" strokeWidth="1" /><rect x="18" y="4" width="12" height="12" fill="none" stroke="#ffffff" strokeWidth="1" /><rect x="32" y="4" width="12" height="12" fill="none" stroke="#ffffff" strokeWidth="1" /><rect x="4" y="18" width="12" height="12" fill="none" stroke="#ffffff" strokeWidth="1" /><rect x="18" y="18" width="12" height="12" fill="#ffffff" fillOpacity="0.15" /><rect x="32" y="18" width="12" height="12" fill="none" stroke="#ffffff" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-jugiyul_dancheong)" />
        </svg>
      )}

      {type === "hwahak-hapseong" && (
        /* 분자결합촉매문 - 화학 결합 촉매 고리문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-hwahak_hapseong" width="48" height="48" patternUnits="userSpaceOnUse">
              <circle cx="16" cy="24" r="10" fill="none" stroke="#ffffff" strokeWidth="1.3" /><circle cx="32" cy="24" r="10" fill="none" stroke="#ffffff" strokeWidth="1.3" /><circle cx="24" cy="24" r="2" fill="#ffffff" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-hwahak_hapseong)" />
        </svg>
      )}

      {type === "doyeo-yuyak" && (
        /* 도자기유약반응문 - 고온 소성 유약 결정 균열문 */
        <svg className="w-full h-full opacity-17" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-doyeo_yuyak" width="48" height="44" patternUnits="userSpaceOnUse">
              <path d="M0,20 L18,12 L30,28 L48,16" fill="none" stroke="#ffffff" strokeWidth="1.2" /><path d="M18,12 L16,0 M30,28 L32,44" stroke="#ffffff" strokeWidth="1.2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-doyeo_yuyak)" />
        </svg>
      )}

      {type === "avogadro-sungchae" && (
        /* 아보가드로입자문 - 몰 분자 입자 밀집 격자문 */
        <svg className="w-full h-full opacity-18" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-avogadro_sungchae" width="48" height="40" patternUnits="userSpaceOnUse">
              <circle cx="12" cy="12" r="5" fill="none" stroke="#ffffff" strokeWidth="1.2" /><circle cx="28" cy="12" r="5" fill="none" stroke="#ffffff" strokeWidth="1.2" /><circle cx="20" cy="26" r="5" fill="none" stroke="#ffffff" strokeWidth="1.2" /><circle cx="36" cy="26" r="5" fill="none" stroke="#ffffff" strokeWidth="1.2" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-avogadro_sungchae)" />
        </svg>
      )}

      {type === "pyeonghyeong-jeondang" && (
        /* 동적평형대칭문 - 정반응 역반응 화학 평형 쌍방향문 */
        <svg className="w-full h-full opacity-19" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="pat-pyeonghyeong_jeondang" width="48" height="44" patternUnits="userSpaceOnUse">
              <line x1="6" y1="18" x2="38" y2="18" stroke="#ffffff" strokeWidth="1.4" /><polygon points="38,18 32,14 32,22" fill="#ffffff" /><line x1="42" y1="26" x2="10" y2="26" stroke="#ffffff" strokeWidth="1.4" /><polygon points="10,26 16,22 16,30" fill="#ffffff" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pat-pyeonghyeong_jeondang)" />
        </svg>
      )}

    </div>
  );
}
