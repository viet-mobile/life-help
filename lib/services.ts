import { type Locale, languages, translate } from "@/messages";

export interface ServiceItem {
  slug: string;
  key: string;
  icon: string;
  ko: string;
  vi: string;
}

export const services: readonly ServiceItem[] = [
  // 1. Consolidated Clog Clearing Service (Toilet, Sink, Drain)
  {
    slug: "clog-clearing",
    key: "clog",
    icon: "🚽 🚰 🕳️",
    ko: "변기, 싱크대, 하수구 등 각종 막힘 해결",
    vi: "Thông tắc bồn cầu, bồn rửa, cống rãnh các loại",
  },
  // 2. Consolidated Leak & Plumbing Service (Leak, Detection, Water, Plumbing)
  {
    slug: "leak-plumbing",
    key: "leakPlumbing",
    icon: "💧 🔎 🚿 🔧",
    ko: "누수 방지, 누수 탐지, 수도 배관 공사 등",
    vi: "Chống rò rỉ, dò tìm rò rỉ, thi công đường ống nước",
  },
  // 3. Boiler, AC, Screens & Smart Locks Comprehensive Homecare
  {
    slug: "boiler",
    key: "boiler",
    icon: "♨️ ❄️ 🪟 🔐",
    ko: "에어컨/보일러/방충망/보안문/전자키 시공, 청소, 수리",
    vi: "Lắp đặt, vệ sinh, sửa chữa điều hòa / bình nóng lạnh / lưới chống côn trùng / khóa điện tử",
  },
  // 4. Cleaning
  {
    slug: "cleaning",
    key: "cleaning",
    icon: "🧹",
    ko: "청소",
    vi: "Dọn dẹp",
  },
  // 5. Housing & Rooms
  {
    slug: "housing",
    key: "housing",
    icon: "🏠",
    ko: "방 구하기",
    vi: "Thuê chỗ ở",
  },

  // 6 ~ 10: 5 New Life Assistance Support Services (050 Safe Virtual Number Matching)
  {
    slug: "bank-help",
    key: "bankHelp",
    icon: "🏦",
    ko: "은행 계좌 개설 통역 지원",
    vi: "Hỗ trợ thông dịch mở tài khoản ngân hàng",
  },
  {
    slug: "insurance-help",
    key: "insuranceHelp",
    icon: "📑",
    ko: "보험 가입 통역 지원",
    vi: "Hỗ trợ thông dịch đăng ký bảo hiểm",
  },
  {
    slug: "job-help",
    key: "jobHelp",
    icon: "💼",
    ko: "구인/구직 도움",
    vi: "Hỗ trợ tìm việc làm & tuyển dụng",
  },
  {
    slug: "hospital-help",
    key: "hospitalHelp",
    icon: "🏥",
    ko: "병원 진료 통역 지원",
    vi: "Hỗ trợ thông dịch khám chữa bệnh",
  },
  {
    slug: "mobile-help",
    key: "mobileHelp",
    icon: "📱",
    ko: "이동전화 개통 통역 지원",
    vi: "Hỗ trợ thông dịch mở mạng di động",
  },

  // 11 ~ 15: 5 Subject Tutor Services (50-minute lesson unit)
  {
    slug: "korean-tutor",
    key: "koreanTutor",
    icon: "🇰🇷",
    ko: "한국어 선생님 (1:1 수업)",
    vi: "Gia sư tiếng Hàn (1:1)",
  },
  {
    slug: "english-tutor",
    key: "englishTutor",
    icon: "🔤",
    ko: "영어 선생님 (1:1 수업)",
    vi: "Gia sư tiếng Anh (1:1)",
  },
  {
    slug: "math-tutor",
    key: "mathTutor",
    icon: "➗",
    ko: "수학 선생님 (1:1 수업)",
    vi: "Gia sư Toán (1:1)",
  },
  {
    slug: "physics-tutor",
    key: "physicsTutor",
    icon: "🔬",
    ko: "물리 선생님 (1:1 수업)",
    vi: "Gia sư Vật lý (1:1)",
  },
  {
    slug: "chemistry-tutor",
    key: "chemistryTutor",
    icon: "🧪",
    ko: "화학 선생님 (1:1 수업)",
    vi: "Gia sư Hóa học (1:1)",
  },

  // Legacy individual items for backward compatibility
  {
    slug: "toilet-clog",
    key: "toilet",
    icon: "🚽",
    ko: "변기 막힘",
    vi: "Tắc bồn cầu",
  },
  {
    slug: "sink-clog",
    key: "sink",
    icon: "🧽",
    ko: "싱크대 막힘",
    vi: "Tắc bồn rửa",
  },
  {
    slug: "drain-clog",
    key: "drain",
    icon: "🕳️",
    ko: "하수구 막힘",
    vi: "Tắc cống",
  },
  {
    slug: "water-leak",
    key: "leak",
    icon: "💧",
    ko: "누수",
    vi: "Rò rỉ nước",
  },
  {
    slug: "leak-detection",
    key: "detection",
    icon: "🔎",
    ko: "누수 탐지",
    vi: "Kiểm tra rò rỉ nước",
  },
  {
    slug: "water",
    key: "water",
    icon: "🚿",
    ko: "수도",
    vi: "Nước sinh hoạt",
  },
  {
    slug: "plumbing",
    key: "plumbing",
    icon: "🚰",
    ko: "배관",
    vi: "Đường ống",
  },
] as const;

export const TUTOR_SERVICE_SLUGS: readonly string[] = [
  "korean-tutor",
  "english-tutor",
  "math-tutor",
  "physics-tutor",
  "chemistry-tutor",
];

export function isTutorService(slug: string | undefined | null): boolean {
  return !!slug && TUTOR_SERVICE_SLUGS.includes(slug);
}

export function getService(slug: string): ServiceItem | undefined {
  return services.find((service) => service.slug === slug);
}

export function getServiceName(service: ServiceItem, locale: Locale): string {
  const val = translate(locale, `service.${service.key}`);
  if (val && !val.startsWith("service.")) return val;
  const enVal = translate("en", `service.${service.key}`);
  if (enVal && !enVal.startsWith("service.")) return enVal;
  return service.ko;
}

export function getLocalizedServiceName(
  slugOrName: string | undefined | null,
  locale: Locale,
): string {
  if (!slugOrName) return "";
  const clean = slugOrName.trim();
  const found = services.find(
    (s) =>
      s.slug.toLowerCase() === clean.toLowerCase() ||
      s.key.toLowerCase() === clean.toLowerCase() ||
      s.ko.toLowerCase() === clean.toLowerCase() ||
      s.vi.toLowerCase() === clean.toLowerCase(),
  );
  if (found) {
    return getServiceName(found, locale);
  }
  return clean;
}

export function getLocalizedLanguageName(
  langCode: string | undefined | null,
  locale: string,
): string {
  if (!langCode) return "";
  const cleanCode = langCode.trim().toLowerCase();

  // Try Intl.DisplayNames first for native localized names in the requested locale
  try {
    const dn = new Intl.DisplayNames([locale], { type: "language" });
    const localized = dn.of(cleanCode);
    if (localized && localized !== cleanCode) {
      return localized.charAt(0).toUpperCase() + localized.slice(1);
    }
  } catch {
    // ignore
  }

  // Fallback to languages metadata list
  const found = languages.find((l) => l.code.toLowerCase() === cleanCode);
  if (found) {
    return found.name;
  }

  return langCode.toUpperCase();
}

export function getServiceBadge(serviceKey: string, locale: Locale): string {
  if (!serviceKey) return "";
  const translated = translate(locale, `serviceBadge.${serviceKey}`);
  if (translated && !translated.startsWith("serviceBadge.")) {
    return translated;
  }
  const koBadge = translate("ko", `serviceBadge.${serviceKey}`);
  return koBadge && !koBadge.startsWith("serviceBadge.") ? koBadge : "";
}

