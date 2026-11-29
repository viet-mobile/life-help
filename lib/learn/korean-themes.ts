import type { KoreanPatternType } from "@/components/learn/KoreanTraditionalPattern";

export interface KoreanCourseTheme {
  id: string;
  koreanGrade: string;
  koreanTag: string;
  bg: string;
  borderColor: string;
  badgeBg: string;
  badgeText: string;
  titleColor: string;
  subColor: string;
  taglineColor: string;
  patternType: KoreanPatternType;
}

export const KOREAN_COURSE_THEMES: Record<string, KoreanCourseTheme> = {
  "korean-k1": {
    id: "korean-k1",
    koreanGrade: "1단계",
    koreanTag: "청자 비취 · 훈민정음",
    bg: "linear-gradient(135deg, #064e3b 0%, #047857 50%, #059669 100%)",
    borderColor: "#059669",
    badgeBg: "rgba(255, 255, 255, 0.2)",
    badgeText: "#ffffff",
    titleColor: "#ffffff",
    subColor: "#a7f3d0",
    taglineColor: "#ecfdf5",
    patternType: "giwa",
  },
  "korean-k2": {
    id: "korean-k2",
    koreanGrade: "2단계",
    koreanTag: "단청 홍색 · 첫인사",
    bg: "linear-gradient(135deg, #9a3412 0%, #c2410c 50%, #ea580c 100%)",
    borderColor: "#ea580c",
    badgeBg: "rgba(255, 255, 255, 0.2)",
    badgeText: "#ffffff",
    titleColor: "#ffffff",
    subColor: "#fed7aa",
    taglineColor: "#fff7ed",
    patternType: "dancheong",
  },
  "korean-k3": {
    id: "korean-k3",
    koreanGrade: "3단계",
    koreanTag: "황토 감색 · 가족마을",
    bg: "linear-gradient(135deg, #854d0e 0%, #b45309 50%, #d97706 100%)",
    borderColor: "#d97706",
    badgeBg: "rgba(255, 255, 255, 0.2)",
    badgeText: "#ffffff",
    titleColor: "#ffffff",
    subColor: "#fde68a",
    taglineColor: "#fefce8",
    patternType: "jogakbo",
  },
  "korean-k4": {
    id: "korean-k4",
    koreanGrade: "4단계",
    koreanTag: "솔잎 청록 · 일상마을",
    bg: "linear-gradient(135deg, #14532d 0%, #15803d 50%, #16a34a 100%)",
    borderColor: "#16a34a",
    badgeBg: "rgba(255, 255, 255, 0.2)",
    badgeText: "#ffffff",
    titleColor: "#ffffff",
    subColor: "#bbf7d0",
    taglineColor: "#f0fdf4",
    patternType: "bitsal",
  },
  "korean-k5": {
    id: "korean-k5",
    koreanGrade: "5단계",
    koreanTag: "궁중 자주 · 시간정거장",
    bg: "linear-gradient(135deg, #581c87 0%, #7e22ce 50%, #9333ea 100%)",
    borderColor: "#9333ea",
    badgeBg: "rgba(255, 255, 255, 0.2)",
    badgeText: "#ffffff",
    titleColor: "#ffffff",
    subColor: "#e9d5ff",
    taglineColor: "#faf5ff",
    patternType: "unmun",
  },
  "korean-k6": {
    id: "korean-k6",
    koreanGrade: "6단계",
    koreanTag: "남산 쪽빛 · 서울거리",
    bg: "linear-gradient(135deg, #1e3a8a 0%, #1d4ed8 50%, #2563eb 100%)",
    borderColor: "#2563eb",
    badgeBg: "rgba(255, 255, 255, 0.2)",
    badgeText: "#ffffff",
    titleColor: "#ffffff",
    subColor: "#bfdbfe",
    taglineColor: "#eff6ff",
    patternType: "changsal",
  },
  "korean-k7": {
    id: "korean-k7",
    koreanGrade: "7단계",
    koreanTag: "비단 청옥 · 화법정원",
    bg: "linear-gradient(135deg, #115e59 0%, #0f766e 50%, #14b8a6 100%)",
    borderColor: "#14b8a6",
    badgeBg: "rgba(255, 255, 255, 0.2)",
    badgeText: "#ffffff",
    titleColor: "#ffffff",
    subColor: "#99f6e4",
    taglineColor: "#f0fdfa",
    patternType: "yeohwa",
  },
  "korean-k8": {
    id: "korean-k8",
    koreanGrade: "8단계",
    koreanTag: "한강 청람 · 예절의강",
    bg: "linear-gradient(135deg, #155e75 0%, #0e7490 50%, #0284c7 100%)",
    borderColor: "#0284c7",
    badgeBg: "rgba(255, 255, 255, 0.2)",
    badgeText: "#ffffff",
    titleColor: "#ffffff",
    subColor: "#a5f3fc",
    taglineColor: "#ecfeff",
    patternType: "cheonghaepa",
  },
  "korean-k9": {
    id: "korean-k9",
    koreanGrade: "9단계",
    koreanTag: "수묵 먹빛 · 오피스타워",
    bg: "linear-gradient(135deg, #1e293b 0%, #334155 50%, #475569 100%)",
    borderColor: "#475569",
    badgeBg: "rgba(255, 255, 255, 0.2)",
    badgeText: "#ffffff",
    titleColor: "#ffffff",
    subColor: "#cbd5e1",
    taglineColor: "#f8fafc",
    patternType: "neunghwapan",
  },
  "korean-k10": {
    id: "korean-k10",
    koreanGrade: "10단계",
    koreanTag: "백두 송림 · 문화의숲",
    bg: "linear-gradient(135deg, #052e16 0%, #166534 50%, #15803d 100%)",
    borderColor: "#15803d",
    badgeBg: "rgba(255, 255, 255, 0.2)",
    badgeText: "#ffffff",
    titleColor: "#ffffff",
    subColor: "#bbf7d0",
    taglineColor: "#f0fdf4",
    patternType: "dangcho",
  },
  "course-situational-korean": {
    id: "course-situational-korean",
    koreanGrade: "실전 회화",
    koreanTag: "심야 사파이어 · 19대 실전 상황",
    bg: "linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #3730a3 100%)",
    borderColor: "#3730a3",
    badgeBg: "rgba(255, 255, 255, 0.2)",
    badgeText: "#ffffff",
    titleColor: "#ffffff",
    subColor: "#c7d2fe",
    taglineColor: "#f8fafc",
    patternType: "hanbok-silk",
  },
  "standards": {
    id: "standards",
    koreanGrade: "어문 규범",
    koreanTag: "국립국어원 공식 어문 규범",
    bg: "linear-gradient(135deg, #4f46e5 0%, #312e81 100%)",
    borderColor: "#4338ca",
    badgeBg: "rgba(255, 255, 255, 0.2)",
    badgeText: "#ffffff",
    titleColor: "#ffffff",
    subColor: "#c7d2fe",
    taglineColor: "#f8fafc",
    patternType: "hunminjeongeum",
  },
};

export function getKoreanCourseTheme(idOrGrade: string): KoreanCourseTheme | undefined {
  if (KOREAN_COURSE_THEMES[idOrGrade]) return KOREAN_COURSE_THEMES[idOrGrade];
  const lower = idOrGrade.toLowerCase();
  for (const [key, theme] of Object.entries(KOREAN_COURSE_THEMES)) {
    if (lower.includes(key) || key.includes(lower)) return theme;
  }
  const match = lower.match(/k(\d+)/);
  if (match) {
    const kKey = `korean-k${match[1]}`;
    if (KOREAN_COURSE_THEMES[kKey]) return KOREAN_COURSE_THEMES[kKey];
  }
  return undefined;
}

export interface KoreanCanonicalCourse {
  world: string;
  title: string;
  tagline: string;
  badge: string;
}

export const KOREAN_CANONICAL_COURSES: Record<string, KoreanCanonicalCourse> = {
  "korean-k1": { world: "한글 정원", title: "K1 · 한글 읽기", tagline: "글자를 만나고 첫 단어를 읽어 봐요", badge: "청자 비취 · 훈민정음" },
  "korean-k2": { world: "안녕 항구", title: "K2 · 첫인사", tagline: "안녕하세요, 고맙습니다, 반갑습니다를 말해 봐요", badge: "단청 홍색 · 첫인사" },
  "korean-k3": { world: "가족 마을", title: "K3 · 나와 가족", tagline: "나와 가족을 소개하고 숫자를 말해 봐요", badge: "황토 감색 · 가족마을" },
  "korean-k4": { world: "하루 마을", title: "K4 · 나의 하루", tagline: "매일 하는 일을 말해 봐요", badge: "솔잎 청록 · 일상마을" },
  "korean-k5": { world: "시간 정거장", title: "K5 · 지난 일과 계획", tagline: "한 일과 할 일을 말해 봐요", badge: "궁중 자주 · 시간정거장" },
  "korean-k6": { world: "서울 거리", title: "K6 · 일상 대화", tagline: "물건을 사고, 길을 묻고, 원하는 것을 말해 봐요", badge: "남산 쪽빛 · 서울거리" },
  "korean-k7": { world: "화법의 정원", title: "K7 · 문장 연결과 간접 화법", tagline: "복잡한 생각 연결과 다른 사람의 말 전하기", badge: "비단 청옥 · 화법정원" },
  "korean-k8": { world: "예절의 강", title: "K8 · 높임, 피동, 사동", tagline: "정중한 존댓말의 뉘앙스와 사동·피동 표현", badge: "한강 청람 · 예절의강" },
  "korean-k9": { world: "오피스 타워", title: "K9 · 직장 한국어", tagline: "이메일, 전화, 회의를 위한 실전 비즈니스 소통", badge: "수묵 먹빛 · 오피스타워" },
  "korean-k10": { world: "문화의 숲", title: "K10 · 뉴스, 관용 표현, 문화", tagline: "뉴스, 사자성어와 속담으로 만나는 깊이 있는 한국 문화", badge: "백두 송림 · 문화의숲" },
  "course-situational-korean": { world: "실전 생활 회화 광장", title: "🌟 19대 상황별 실전 한국어 회화", tagline: "병원, 공항, 상점, 호텔, 관공서, 직장 등 19대 필수 실생활 상황 완벽 마스터", badge: "심야 사파이어 · 19대 실전 상황" },
  "standards": { world: "한국어 표준어 규정 전체", title: "국립국어원 공식 어문 규범", tagline: "제1부 표준어 사정 원칙(26항) 및 제2부 표준 발음법(30항) 전 56개 조항 다국어 병기 학습", badge: "어문 규범 · 56개 전 조항" },
};

export function getKoreanCanonicalCourse(courseId: string): KoreanCanonicalCourse | undefined {
  if (KOREAN_CANONICAL_COURSES[courseId]) return KOREAN_CANONICAL_COURSES[courseId];
  const match = courseId.toLowerCase().match(/k(\d+)/);
  if (match) {
    const kKey = `korean-k${match[1]}`;
    if (KOREAN_CANONICAL_COURSES[kKey]) return KOREAN_CANONICAL_COURSES[kKey];
  }
  if (courseId.includes("situational")) return KOREAN_CANONICAL_COURSES["course-situational-korean"];
  if (courseId.includes("standard")) return KOREAN_CANONICAL_COURSES["standards"];
  return undefined;
}
