"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState, useEffect } from "react";
import Link from "next/link";
import PrivacyNotice from "@/components/customer/PrivacyNotice";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { getService, getServiceName, isTutorService, services } from "@/lib/services";
import { useLocale, translate, type Locale } from "@/lib/i18n/LocaleContext";
import { useRegion } from "@/lib/region/RegionContext";
import {
  getLocalizedDongList,
  getLocalizedAddress,
  getLocalizedGunguList,
  romanizeKoreanRegion,
} from "@/lib/region/regionLocalization";
import { ApiError, customerApi } from "@/lib/service/client";
import type { SvcPublicHelper } from "@/lib/service/clientTypes";
import { SERVICE_BASE_PRICES, DEFAULT_SERVICE_PRICE } from "@/lib/service/paymentSettlement";
import { getProblemOptionsForService, fetchProblemOptions } from "@/lib/request/problemChecklists";
import { languages } from "@/messages/registry";

// 10 Services in exact requested order: 자주-분홍-주황-노랑-연두-민트-하늘-파랑-네이비-보라
const ORDERED_SERVICE_SLUGS = [
  "job-help",
  "mobile-help",
  "boiler",
  "housing",
  "cleaning",
  "hospital-help",
  "clog-clearing",
  "leak-plumbing",
  "bank-help",
  "insurance-help",
  "korean-tutor",
  "english-tutor",
  "math-tutor",
  "physics-tutor",
  "chemistry-tutor",
] as const;

interface ServiceTheme {
  colorName: string;
  cardBg: string;
  cardBorder: string;
  textColor: string;
  iconBg: string;
  badgeBg: string;
  badgeText: string;
  btnBg: string;
  selectedOptionBg: string;
  selectedOptionBorder: string;
  selectedOptionText: string;
  badgeLabelKo: string;
}

const SERVICE_THEMES: Record<string, ServiceTheme> = {
  // 1. 자주 (Pastel Magenta / Plum)
  "job-help": {
    colorName: "자주",
    cardBg: "bg-fuchsia-50/85",
    cardBorder: "border-fuchsia-200/90",
    textColor: "text-fuchsia-950",
    iconBg: "bg-fuchsia-100/80 text-fuchsia-700",
    badgeBg: "bg-fuchsia-100/90",
    badgeText: "text-fuchsia-900",
    btnBg: "bg-fuchsia-700 hover:bg-fuchsia-800",
    selectedOptionBg: "bg-fuchsia-50/90",
    selectedOptionBorder: "border-fuchsia-600",
    selectedOptionText: "text-fuchsia-950",
    badgeLabelKo: "구인·구직",
  },
  // 2. 분홍 (Pastel Pink / Rose)
  "mobile-help": {
    colorName: "분홍",
    cardBg: "bg-pink-50/85",
    cardBorder: "border-pink-200/90",
    textColor: "text-pink-950",
    iconBg: "bg-pink-100/80 text-pink-700",
    badgeBg: "bg-pink-100/90",
    badgeText: "text-pink-900",
    btnBg: "bg-pink-600 hover:bg-pink-700",
    selectedOptionBg: "bg-pink-50/90",
    selectedOptionBorder: "border-pink-600",
    selectedOptionText: "text-pink-950",
    badgeLabelKo: "휴대폰 개통",
  },
  // 3. 주황 (Pastel Orange / Peach)
  "boiler": {
    colorName: "주황",
    cardBg: "bg-orange-50/85",
    cardBorder: "border-orange-200/90",
    textColor: "text-orange-950",
    iconBg: "bg-orange-100/80 text-orange-700",
    badgeBg: "bg-orange-100/90",
    badgeText: "text-orange-900",
    btnBg: "bg-orange-600 hover:bg-orange-700",
    selectedOptionBg: "bg-orange-50/90",
    selectedOptionBorder: "border-orange-600",
    selectedOptionText: "text-orange-950",
    badgeLabelKo: "난방·온수",
  },
  // 4. 노랑 (Pastel Yellow / Cream)
  "housing": {
    colorName: "노랑",
    cardBg: "bg-amber-50/85",
    cardBorder: "border-amber-200/90",
    textColor: "text-amber-950",
    iconBg: "bg-amber-100/80 text-amber-700",
    badgeBg: "bg-amber-100/90",
    badgeText: "text-amber-900",
    btnBg: "bg-amber-600 hover:bg-amber-700",
    selectedOptionBg: "bg-amber-50/90",
    selectedOptionBorder: "border-amber-600",
    selectedOptionText: "text-amber-950",
    badgeLabelKo: "방 구하기",
  },
  // 5. 연두 (Pastel Lime / Light Green)
  "cleaning": {
    colorName: "연두",
    cardBg: "bg-lime-50/85",
    cardBorder: "border-lime-200/90",
    textColor: "text-lime-950",
    iconBg: "bg-lime-100/80 text-lime-800",
    badgeBg: "bg-lime-100/90",
    badgeText: "text-lime-900",
    btnBg: "bg-lime-700 hover:bg-lime-800",
    selectedOptionBg: "bg-lime-50/90",
    selectedOptionBorder: "border-lime-600",
    selectedOptionText: "text-lime-950",
    badgeLabelKo: "정밀 청소",
  },
  // 6. 민트 (Pastel Mint / Teal)
  "hospital-help": {
    colorName: "민트",
    cardBg: "bg-teal-50/85",
    cardBorder: "border-teal-200/90",
    textColor: "text-teal-950",
    iconBg: "bg-teal-100/80 text-teal-700",
    badgeBg: "bg-teal-100/90",
    badgeText: "text-teal-900",
    btnBg: "bg-teal-600 hover:bg-teal-700",
    selectedOptionBg: "bg-teal-50/90",
    selectedOptionBorder: "border-teal-600",
    selectedOptionText: "text-teal-950",
    badgeLabelKo: "병원·통역",
  },
  // 7. 하늘 (Pastel Sky)
  "clog-clearing": {
    colorName: "하늘",
    cardBg: "bg-sky-50/85",
    cardBorder: "border-sky-200/90",
    textColor: "text-sky-950",
    iconBg: "bg-sky-100/80 text-sky-700",
    badgeBg: "bg-sky-100/90",
    badgeText: "text-sky-900",
    btnBg: "bg-sky-600 hover:bg-sky-700",
    selectedOptionBg: "bg-sky-50/90",
    selectedOptionBorder: "border-sky-600",
    selectedOptionText: "text-sky-950",
    badgeLabelKo: "긴급 출동",
  },
  // 8. 파랑 (Pastel Blue)
  "leak-plumbing": {
    colorName: "파랑",
    cardBg: "bg-blue-50/85",
    cardBorder: "border-blue-200/90",
    textColor: "text-blue-950",
    iconBg: "bg-blue-100/80 text-blue-700",
    badgeBg: "bg-blue-100/90",
    badgeText: "text-blue-900",
    btnBg: "bg-blue-600 hover:bg-blue-700",
    selectedOptionBg: "bg-blue-50/90",
    selectedOptionBorder: "border-blue-600",
    selectedOptionText: "text-blue-950",
    badgeLabelKo: "누수 탐지",
  },
  // 9. 네이비 (Pastel Navy / Indigo)
  "bank-help": {
    colorName: "네이비",
    cardBg: "bg-indigo-50/85",
    cardBorder: "border-indigo-200/90",
    textColor: "text-indigo-950",
    iconBg: "bg-indigo-100/80 text-indigo-700",
    badgeBg: "bg-indigo-100/90",
    badgeText: "text-indigo-900",
    btnBg: "bg-indigo-600 hover:bg-indigo-700",
    selectedOptionBg: "bg-indigo-50/90",
    selectedOptionBorder: "border-indigo-600",
    selectedOptionText: "text-indigo-950",
    badgeLabelKo: "계좌 개설",
  },
  // 10. 보라 (Pastel Purple / Lavender)
  "insurance-help": {
    colorName: "보라",
    cardBg: "bg-purple-50/85",
    cardBorder: "border-purple-200/90",
    textColor: "text-purple-950",
    iconBg: "bg-purple-100/80 text-purple-700",
    badgeBg: "bg-purple-100/90",
    badgeText: "text-purple-900",
    btnBg: "bg-purple-600 hover:bg-purple-700",
    selectedOptionBg: "bg-purple-50/90",
    selectedOptionBorder: "border-purple-600",
    selectedOptionText: "text-purple-950",
    badgeLabelKo: "보험·체류",
  },
  "korean-tutor": {
    colorName: "바이올렛",
    cardBg: "bg-violet-50/85",
    cardBorder: "border-violet-200/90",
    textColor: "text-violet-950",
    iconBg: "bg-violet-100/80 text-violet-700",
    badgeBg: "bg-violet-100/90",
    badgeText: "text-violet-900",
    btnBg: "bg-violet-700 hover:bg-violet-800",
    selectedOptionBg: "bg-violet-50/90",
    selectedOptionBorder: "border-violet-600",
    selectedOptionText: "text-violet-950",
    badgeLabelKo: "한국어 선생님",
  },
  "english-tutor": {
    colorName: "스카이",
    cardBg: "bg-sky-50/85",
    cardBorder: "border-sky-200/90",
    textColor: "text-sky-950",
    iconBg: "bg-sky-100/80 text-sky-700",
    badgeBg: "bg-sky-100/90",
    badgeText: "text-sky-900",
    btnBg: "bg-sky-700 hover:bg-sky-800",
    selectedOptionBg: "bg-sky-50/90",
    selectedOptionBorder: "border-sky-600",
    selectedOptionText: "text-sky-950",
    badgeLabelKo: "영어 선생님",
  },
  "math-tutor": {
    colorName: "에메랄드",
    cardBg: "bg-emerald-50/85",
    cardBorder: "border-emerald-200/90",
    textColor: "text-emerald-950",
    iconBg: "bg-emerald-100/80 text-emerald-700",
    badgeBg: "bg-emerald-100/90",
    badgeText: "text-emerald-900",
    btnBg: "bg-emerald-700 hover:bg-emerald-800",
    selectedOptionBg: "bg-emerald-50/90",
    selectedOptionBorder: "border-emerald-600",
    selectedOptionText: "text-emerald-950",
    badgeLabelKo: "수학 선생님",
  },
  "physics-tutor": {
    colorName: "인디고",
    cardBg: "bg-indigo-50/85",
    cardBorder: "border-indigo-200/90",
    textColor: "text-indigo-950",
    iconBg: "bg-indigo-100/80 text-indigo-700",
    badgeBg: "bg-indigo-100/90",
    badgeText: "text-indigo-900",
    btnBg: "bg-indigo-700 hover:bg-indigo-800",
    selectedOptionBg: "bg-indigo-50/90",
    selectedOptionBorder: "border-indigo-600",
    selectedOptionText: "text-indigo-950",
    badgeLabelKo: "물리 선생님",
  },
  "chemistry-tutor": {
    colorName: "틸",
    cardBg: "bg-teal-50/85",
    cardBorder: "border-teal-200/90",
    textColor: "text-teal-950",
    iconBg: "bg-teal-100/80 text-teal-700",
    badgeBg: "bg-teal-100/90",
    badgeText: "text-teal-900",
    btnBg: "bg-teal-700 hover:bg-teal-800",
    selectedOptionBg: "bg-teal-50/90",
    selectedOptionBorder: "border-teal-600",
    selectedOptionText: "text-teal-950",
    badgeLabelKo: "화학 선생님",
  },
};

// Normalization helper for legacy slugs
function getNormalizedSlug(rawSlug: string): string {
  if (["toilet-clog", "sink-clog", "drain-clog"].includes(rawSlug)) {
    return "clog-clearing";
  }
  if (["leak", "detection", "water", "plumbing"].includes(rawSlug)) {
    return "leak-plumbing";
  }
  return rawSlug || "job-help";
}

function RequestPageContent() {
  const searchParams = useSearchParams();
  const slugFromUrl = searchParams.get("service") ?? "";
  const { locale, script, t, tKo, formatBilingual, isBilingual, secondaryLocale, secondaryLocales } = useLocale();
  const isKorean = locale === "ko";
  const currentMeta = languages.find((l) => l.code === locale);

  const activeSecondaryLocales: Locale[] = useMemo(() => {
    if (!isBilingual) return [];
    const list = secondaryLocales.filter((l) => l !== locale);
    if (list.length > 0) return list;
    if (secondaryLocale && secondaryLocale !== locale) return [secondaryLocale];
    if (locale !== "ko") return ["ko" as Locale];
    return [];
  }, [isBilingual, secondaryLocales, secondaryLocale, locale]);

  const { selectedRegion, setRegion, formattedRegion, shortRegionText, openModal } = useRegion();

  const [userSelectedSlug, setUserSelectedSlug] = useState<string | null>(null);
  const rawSlug = userSelectedSlug ?? (slugFromUrl || "job-help");
  const selectedSlug = getNormalizedSlug(rawSlug);
  const setSelectedSlug = (slug: string) => {
    setUserSelectedSlug(slug);
    setSelectedProblemOptions([]);
    setSelectedHelperId(null);
  };

  const [submitted, setSubmitted] = useState(false);
  const [address, setAddress] = useState<string>("");
  const [problemDescription, setProblemDescription] = useState<string>("");
  const [selectedProblemOptions, setSelectedProblemOptions] = useState<string[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [created, setCreated] = useState<{ id: string; token: string; eligibleHelpers: number } | null>(null);

  const isTutor = isTutorService(selectedSlug);
  const durationOptions = useMemo(
    () =>
      isTutor
        ? [
            { id: "single-50m", ko: "1회 체험 (50분 수업)", en: "Single Trial (50-min lesson)" },
            { id: "1w", ko: "1주 단기 (50분 × 주 2회)", en: "1 Week Short-term (2× 50-min)" },
            { id: "2w", ko: "2주 단기 (50분 × 주 2회)", en: "2 Weeks Short-term (4× 50-min)" },
            { id: "1m-weekly", ko: "1개월 과정 (주 1회 · 50분)", en: "1 Month (Weekly · 50-min)" },
            { id: "1m-intensive", ko: "1개월 집중 (주 3회 · 50분)", en: "1 Month Intensive (3×/wk · 50-min)" },
            { id: "3m", ko: "3개월 정규 과정", en: "3 Months Regular" },
            { id: "6m", ko: "6개월 장기 과정", en: "6 Months Long-term" },
            { id: "1y", ko: "1년 마스터 과정", en: "1 Year Master" },
          ]
        : [
            { id: "single", ko: "1회 즉시 / 예약 이용", en: "Single Session" },
            { id: "1w", ko: "1주 단기 케어", en: "1 Week Care" },
            { id: "1m", ko: "1개월 정기 관리", en: "1 Month Regular" },
            { id: "3m", ko: "3개월 정기 관리", en: "3 Months Regular" },
            { id: "6m", ko: "6개월 장기 계약", en: "6 Months Contract" },
          ],
    [isTutor]
  );
  const [durationPlan, setDurationPlan] = useState<string>(isTutor ? "single-50m" : "single");
  useEffect(() => {
    setDurationPlan(isTutor ? "single-50m" : "single");
  }, [isTutor]);

  const [publicHelpers, setPublicHelpers] = useState<SvcPublicHelper[]>([]);
  const [loadingHelpers, setLoadingHelpers] = useState(false);
  const [selectedHelperId, setSelectedHelperId] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setLoadingHelpers(true);
    customerApi
      .helpers(selectedSlug, {
        country: selectedRegion.country || "KR",
        sido: selectedRegion.sido,
        gungu: selectedRegion.gungu,
      })
      .then((list) => {
        if (alive) setPublicHelpers(list);
      })
      .catch(() => {
        if (alive) setPublicHelpers([]);
      })
      .finally(() => {
        if (alive) setLoadingHelpers(false);
      });
    return () => {
      alive = false;
    };
  }, [selectedSlug, selectedRegion.country, selectedRegion.sido, selectedRegion.gungu]);

  // Active service and its assigned pastel theme
  const service = getService(selectedSlug);
  const theme = SERVICE_THEMES[selectedSlug] || SERVICE_THEMES["job-help"];
  const isHousing = selectedSlug === "housing" || service?.key === "housing";

  const getBadgeText = (key: string, fallback: string) => {
    const badge = t(`serviceBadge.${key}`);
    return badge && !badge.startsWith("serviceBadge.") ? badge : fallback;
  };

  const [optionsTick, setOptionsTick] = useState(0);

  useEffect(() => {
    if (locale !== "ko" && locale !== "en" && locale !== "vi" && locale !== "zh-Hans" && locale !== "zh-Hant" && locale !== "yue") {
      fetchProblemOptions(locale).then((data) => {
        if (data) setOptionsTick((t) => t + 1);
      });
    }
    activeSecondaryLocales.forEach((secLoc) => {
      if (secLoc !== "ko" && secLoc !== "en" && secLoc !== "vi" && secLoc !== "zh-Hans" && secLoc !== "zh-Hant" && secLoc !== "yue") {
        fetchProblemOptions(secLoc).then((data) => {
          if (data) setOptionsTick((t) => t + 1);
        });
      }
    });
  }, [locale, activeSecondaryLocales]);

  const problemOptions = useMemo(
    () => getProblemOptionsForService(selectedSlug, locale, script),
    // eslint-disable-next-line react-hooks/preserve-manual-memoization -- hydrates from the server / browser cache after mount
    [selectedSlug, locale, script, optionsTick]
  );

  const getSecondaryOptionText = (secLoc: string, optId: string, optKo: string, optIdx: number): string => {
    const list = getProblemOptionsForService(selectedSlug, secLoc);
    const found = list.find((o) => o.id === optId);
    if (found?.label) return found.label;
    if (list[optIdx]?.label) return list[optIdx].label;
    if (secLoc === "ko") return optKo;
    return "";
  };

  const toggleProblemOption = (label: string) => {
    setSelectedProblemOptions((prev) =>
      prev.includes(label) ? prev.filter((o) => o !== label) : [...prev, label]
    );
  };

  // Sorted and localized neighbor dongs for current gungu
  const localizedNeighborDongs = useMemo(
    () => getLocalizedDongList(selectedRegion.sido, selectedRegion.gungu, locale),
    [selectedRegion.sido, selectedRegion.gungu, locale],
  );

  // Localized Gungu name for current locale
  const localizedGunguName = useMemo(() => {
    if (locale === "ko") return selectedRegion.gungu;
    const gList = getLocalizedGunguList(selectedRegion.sido, locale, false, selectedRegion.country);
    const found = gList.find((g) => g.ko === selectedRegion.gungu);
    return found ? found.display : romanizeKoreanRegion(selectedRegion.gungu);
  }, [selectedRegion.sido, selectedRegion.gungu, selectedRegion.country, locale]);

  // Dynamic problem placeholder based on the currently selected service
  const getProblemPlaceholder = () => {
    const key = service?.key || "toilet";
    const currentText = t(`serviceProblems.${key}`);
    const koText = tKo(`serviceProblems.${key}`);
    return formatBilingual(currentText, koText);
  };

  const handleApplyCurrentRegionToAddress = () => {
    const localized = getLocalizedAddress(selectedRegion, locale);
    setAddress(localized);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);
    // The request is saved on the server first; nothing is shown as "received" unless the server accepted it. The text goes in as the
    // customer wrote it (in their language, tagged with that language); any translation happens later, for the reader, and never
    // replaces the original.
    const description = problemDescription.trim() || selectedProblemOptions.join(", ") || t("svc.req.defaultDescription");
    const pickedHelper = selectedHelperId ? publicHelpers.find((h) => h.id === selectedHelperId) : null;
    const pickedRate = pickedHelper?.priceKrw ?? (SERVICE_BASE_PRICES[selectedSlug] ?? DEFAULT_SERVICE_PRICE);
    try {
      const out = await customerApi.create({
        serviceSlug: selectedSlug,
        country: selectedRegion.country || "KR",
        sido: selectedRegion.sido,
        gungu: selectedRegion.gungu,
        address: address.trim(),
        description,
        locale,
        selectedOptions: selectedProblemOptions,
        preferredHelperId: selectedHelperId ?? undefined,
        durationPlan,
        quotedPriceKrw: pickedRate,
      });
      setCreated({ id: out.request.id, token: out.token, eligibleHelpers: out.eligibleHelpers });
      setSubmitted(true);
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "NETWORK";
      setSubmitError(t(code === "RATE_LIMITED" ? "svc.req.errRate" : code === "SERVICE_UNAVAILABLE" || code === "NETWORK" ? "svc.req.errUnavailable" : "svc.req.errGeneric"));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <main className="min-h-screen bg-linear-to-b from-sky-50/40 via-amber-50/20 to-indigo-50/30">
        <header className="border-b border-slate-200/80 bg-white/85 backdrop-blur-md sticky top-0 z-20 shadow-2xs">
          <div className="mx-auto flex max-w-3xl items-center justify-between px-3 py-2 sm:px-5 sm:py-3 gap-2">
            <Link href="/" className="inline-flex items-center shrink-0" title="LIFE.HELP Home">
              <BrandLogo size="md" priority />
            </Link>
            <LanguageSwitcher />
          </div>
        </header>

        <section className="mx-auto max-w-3xl px-4 sm:px-5 py-8 sm:py-10">
          <div className="droplet-card bg-white p-6 sm:p-8 text-center shadow-sm border border-slate-200/90">
            <div className="text-5xl">✅</div>
            {locale === "ko" ? (
              <h1 className="mt-4 text-2xl font-bold text-slate-900 leading-snug">
                서비스 신청이
                <br />
                접수되었습니다.
              </h1>
            ) : isBilingual ? (
              <h1 className="mt-4 text-2xl font-bold text-slate-900 leading-snug">
                <span>{t("request.successTitle")}</span>
                <span className="mt-2 block text-lg font-semibold text-slate-600">
                  서비스 신청이 접수되었습니다.
                </span>
              </h1>
            ) : (
              <h1 className="mt-4 text-2xl font-bold text-slate-900 leading-snug">
                {t("request.successTitle")}
              </h1>
            )}
            <div className="mt-3 text-sm sm:text-base leading-relaxed font-medium text-slate-600" data-testid="request-submitted-note">
              <span>{created && created.eligibleHelpers === 0 ? t("svc.req.submittedNoHelper") : t("svc.req.submittedNote")}</span>
            </div>

            {/* Selected Options Summary */}
            {selectedProblemOptions.length > 0 && (
              <div className="droplet-card mt-5 border border-blue-200 bg-blue-50/60 p-4 text-left">
                <p className="text-xs font-black text-blue-950 mb-2">
                  📋 {t("request.selectedChecklistItems") ? t("request.selectedChecklistItems").replace("{count}", String(selectedProblemOptions.length)) : `선택하신 문제 상황 예시 ${selectedProblemOptions.length}건:`}
                </p>
                <ul className="list-disc list-inside space-y-1 text-xs font-semibold text-blue-900">
                  {selectedProblemOptions.map((opt, i) => (
                    <li key={i}>{opt}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Self-described Problem & Translation Display */}
            {problemDescription.trim() && (
              <div className="droplet-card mt-4 border border-slate-200 bg-slate-50 p-4 text-left space-y-2">
                <div>
                  <span className="text-[11px] font-extrabold text-slate-500 block uppercase">
                    📝 {t("request.customerOriginalText") || "고객 작성 원문"} · {currentMeta?.nativeName || locale}:
                  </span>
                  <p className="text-sm font-bold text-slate-900 mt-0.5 break-words">
                    {problemDescription.trim()}
                  </p>
                </div>
              </div>
            )}

            {/* Privacy Protection Guarantee */}
            <div className="droplet-card mt-4 border border-emerald-200 bg-emerald-50/80 p-3.5 text-left">
              <p className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                <span>🔒</span>
                <span>{formatBilingual(t("request.privacyGuaranteeTitle") || "개인정보 완벽 보호", "개인정보 완벽 보호")}</span>
              </p>
              <p className="text-xs text-emerald-800 mt-1 leading-relaxed">
                {formatBilingual(
                  t("request.privacyNoPhoneNote"),
                  "저희는 휴대폰 번호를 받지 않습니다. 이 웹사이트의 1:1 대화방에서 헬퍼님과 대화합니다."
                )}
              </p>
            </div>

            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href={created ? `/chat?r=${created.id}#t=${created.token}` : "/chat"}
                className="droplet-btn-lg w-full sm:w-auto bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 px-7 py-3.5 text-base font-black text-white shadow-md hover:shadow-lg active:scale-[0.98] transition cursor-pointer text-center"
              >
                💬 {formatBilingual(t("request.startLiveChat") || "1:1 대화 열기", "1:1 대화 열기")}
              </Link>
              <Link
                href="/"
                className="droplet-btn-lg w-full sm:w-auto border border-slate-300 bg-white px-7 py-3.5 text-base font-bold text-slate-700 hover:bg-slate-100 active:scale-[0.98] transition cursor-pointer text-center"
              >
                {formatBilingual(t("request.backHome"), "홈으로 돌아가기")}
              </Link>
            </div>
          </div>
        </section>

        <PrivacyNotice />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-linear-to-b from-sky-50/40 via-amber-50/20 to-indigo-50/30 overflow-x-hidden">
      <header className="border-b border-slate-200/80 bg-white/85 backdrop-blur-md sticky top-0 z-20 shadow-2xs">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-3 py-2 sm:px-5 sm:py-3 gap-2">
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 min-w-0">
            <Link href="/" className="inline-flex items-center shrink-0" title="LIFE.HELP Home">
              <BrandLogo size="md" priority />
            </Link>
            <button
              type="button"
              onClick={openModal}
              className="droplet-pill inline-flex items-center gap-1 border border-slate-200 bg-white px-2 py-0.5 sm:px-2.5 sm:py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100 max-w-[85px] xs:max-w-[115px] sm:max-w-[160px] md:max-w-none shadow-2xs"
            >
              <span className="shrink-0">📍</span>
              <span className="truncate">{shortRegionText}</span>
              <span className="text-[9px] text-slate-400 shrink-0">▾</span>
            </button>
          </div>
          <LanguageSwitcher />
        </div>
      </header>

      <section className="mx-auto max-w-3xl px-3 sm:px-5 py-5 sm:py-7">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-lg sm:text-2xl font-black text-slate-900 break-words">
            {formatBilingual(t("request.title"), "서비스 신청")}
          </h1>
          <Link
            href="/"
            className="droplet-pill text-xs font-bold text-slate-700 hover:text-slate-900 bg-white/80 border border-slate-200/90 px-2.5 py-1 shadow-2xs shrink-0"
          >
            ← {formatBilingual(t("common.back"), "홈으로")}
          </Link>
        </div>

        {/* Selected Service Card dynamically styled with the active service's pastel theme */}
        <div className={`droplet-banner mt-4 sm:mt-5 border ${theme.cardBorder} ${theme.cardBg} p-4 sm:p-5 shadow-xs transition-colors duration-200`}>
          <div className="flex items-center justify-between gap-2">
            <span className={`droplet-pill ${theme.badgeBg} ${theme.badgeText} px-2 py-0.5 text-[10px] sm:text-xs font-black uppercase tracking-wider`}>
              {formatBilingual(t("request.selectedService"), "선택한 서비스")} · {getBadgeText(service?.key || selectedSlug, theme.badgeLabelKo)}
            </span>
            {service && (
              <Link
                href={`/${selectedSlug.includes("-help") ? "support" : "services"}/${service.slug}`}
                className={`text-xs font-bold ${theme.textColor} hover:underline shrink-0`}
              >
                {formatBilingual(t("common.detail"), "안내 보기 →")}
              </Link>
            )}
          </div>

          <div className="mt-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <span className={`droplet-icon flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center ${theme.iconBg} text-2xl sm:text-3xl shrink-0 shadow-2xs`}>
                {service?.icon || "🛠️"}
              </span>
              <div className="min-w-0 flex-1">
                <div className={`text-base sm:text-lg font-black ${theme.textColor} leading-snug break-words`}>
                  {service ? (
                    <div>
                      <span>{t(`service.${service.key}`)}</span>
                      {isBilingual && activeSecondaryLocales.map((secLoc) => {
                        const trans = translate(secLoc, `service.${service.key}`);
                        const txt = trans || (secLoc === "ko" ? tKo(`service.${service.key}`) : "");
                        if (!txt || txt === t(`service.${service.key}`)) return null;
                        return (
                          <span key={secLoc} className="block text-xs font-bold text-slate-500 mt-0.5">
                            {txt}
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    formatBilingual(t("customer.servicesTitle"), "서비스를 선택해 주세요")
                  )}
                </div>
              </div>
            </div>

            {/* Dropdown ordered: 자주-분홍-주황-노랑-연두-민트-하늘-파랑-네이비-보라 */}
            <div className="w-full md:w-auto shrink-0 min-w-0">
              <select
                data-testid="request-service"
                value={selectedSlug}
                onChange={(e) => setSelectedSlug(e.target.value)}
                className={`droplet-pill w-full md:w-auto md:max-w-[280px] lg:max-w-xs border ${theme.cardBorder} bg-white px-3 py-2 text-xs font-black text-slate-800 outline-none shadow-2xs cursor-pointer truncate`}
                aria-label="Change service"
              >
                {ORDERED_SERVICE_SLUGS.map((slug) => {
                  const s = services.find((item) => item.slug === slug);
                  if (!s) return null;
                  return (
                    <option key={s.slug} value={s.slug}>
                      {s.icon} {getServiceName(s, isKorean ? "ko" : locale)}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>
        </div>

        <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
          {/* Question 1: Problem description OR Housing requirements */}
          <div>
            <label htmlFor="request-description" className="block text-sm sm:text-base font-bold text-slate-900 whitespace-pre-line">
              {isHousing
                ? formatBilingual(t("request.housingLabel"), "어떤 집을 찾으시나요?")
                : formatBilingual(t("request.problemLabel"), "어떤 문제가 있나요?")}
            </label>

            <textarea
              id="request-description"
              data-testid="request-description"
              required
              rows={4}
              value={problemDescription}
              onChange={(e) => setProblemDescription(e.target.value)}
              className="droplet-card mt-2.5 min-h-28 w-full border-2 border-slate-300 bg-white p-3.5 text-sm sm:text-base font-medium text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-600 shadow-2xs"
              placeholder={getProblemPlaceholder()}
            />

            {/* 10~15 Common problem checklist options styled with water droplet cards */}
            {problemOptions.length > 0 && (
              <div className="droplet-card mt-3.5 border border-slate-200/90 bg-slate-50/90 p-3.5 sm:p-4 shadow-2xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-black text-slate-900 flex items-center gap-1">
                      <span className="shrink-0">📋</span>
                      <span className="break-words whitespace-pre-line">
                        {formatBilingual(
                          t("request.checklistTitle"),
                          tKo("request.checklistTitle") || "자주 발생하는 주요 증상/요청 예시 (선택 가능)"
                        )}
                      </span>
                    </p>
                    <p className="text-[11px] sm:text-xs font-semibold text-slate-500 mt-0.5 break-words whitespace-pre-line">
                      {formatBilingual(
                        t("request.checklistSubtitle"),
                        tKo("request.checklistSubtitle") || "해당하는 증상을 선택하시면 헬퍼님께 정확히 전달됩니다."
                      )}
                    </p>
                  </div>
                  {selectedProblemOptions.length > 0 && (
                    <span className={`droplet-pill ${theme.badgeBg} ${theme.badgeText} px-2.5 py-0.5 text-xs font-black shrink-0`}>
                      {t("request.checklistSelectedCount") ? t("request.checklistSelectedCount").replace("{count}", String(selectedProblemOptions.length)) : `${selectedProblemOptions.length}개 선택`}
                    </span>
                  )}
                </div>

                <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {problemOptions.map((opt, idx) => {
                    const isSelected = selectedProblemOptions.includes(opt.translated);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => toggleProblemOption(opt.translated)}
                        className={`droplet-card flex items-start gap-2.5 p-2.5 text-left transition-all duration-150 cursor-pointer ${
                          isSelected
                            ? `${theme.selectedOptionBorder} ${theme.selectedOptionBg} ${theme.selectedOptionText} font-bold shadow-xs ring-1 ring-black/10`
                            : "border-slate-200/90 bg-white/90 text-slate-700 hover:border-slate-300 hover:bg-slate-50/70 font-medium"
                        }`}
                      >
                        <span
                          className={`droplet-checkbox mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center border text-[10px] font-black ${
                            isSelected
                              ? `${theme.btnBg} border-transparent text-white`
                              : "border-slate-300 bg-white text-transparent"
                          }`}
                        >
                          ✓
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs leading-snug break-words">{opt.translated}</p>
                          {isBilingual && (
                            <div className="mt-0.5 space-y-0.5">
                              {activeSecondaryLocales.map((secLoc) => {
                                const secText = getSecondaryOptionText(secLoc, opt.id, opt.ko, idx);
                                if (!secText || secText === opt.translated) return null;
                                return (
                                  <p key={secLoc} className="text-[11px] text-slate-500 leading-snug break-words">
                                    {secLoc === "ko" ? `한국어: ${secText}` : secText}
                                  </p>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Question 2: Housing Region Selector OR Photos */}
          {isHousing ? (
            <div>
              <label className="block text-sm sm:text-base font-bold text-slate-900">
                {formatBilingual(t("request.housingRegionLabel"), "이사하시기 원하는 지역을 선택해 주세요")}
              </label>

              <div className="droplet-card mt-2.5 border border-amber-200 bg-amber-50/80 p-3.5 sm:p-4 shadow-xs">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">📍</span>
                    <div>
                      <p className="text-[11px] font-bold uppercase text-amber-800">
                        {formatBilingual(t("request.targetSearchRegion"), tKo("request.targetSearchRegion"))}
                      </p>
                      <p className="text-sm sm:text-base font-extrabold text-slate-900">
                        {formattedRegion}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={openModal}
                    className="droplet-btn self-start bg-white px-3 py-1.5 text-xs font-black text-amber-900 shadow-2xs hover:bg-amber-100 border border-amber-300 active:scale-98 transition cursor-pointer sm:self-auto"
                  >
                    {formatBilingual(t("request.changeRegion"), tKo("request.changeRegion"))}
                  </button>
                </div>

                {/* Quick Dong selection */}
                <div className="mt-3 border-t border-amber-200/80 pt-2.5">
                  <p className="text-xs font-bold text-slate-700 mb-1.5">
                    {formatBilingual(
                      `${localizedGunguName} ${t("request.selectTownIn")}`,
                      `${selectedRegion.gungu} 내 상세 지역 바로 선택:`
                    )}
                  </p>
                  <div className="flex flex-wrap gap-1 max-h-32 overflow-y-auto pr-1">
                    {localizedNeighborDongs.map((d) => (
                      <button
                        key={d.key}
                        type="button"
                        onClick={() => {
                          setRegion({ ...selectedRegion, dong: d.ko });
                          setAddress(getLocalizedAddress({ ...selectedRegion, dong: d.ko }, locale));
                        }}
                        className={`droplet-pill px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                          selectedRegion.dong === d.ko
                            ? "bg-amber-600 text-white shadow-xs"
                            : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {d.display}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div role="note" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs sm:text-sm font-medium text-amber-900">
              {t("request.photosNotUploaded")}
            </div>
          )}

          {/* Duration Plan Selection */}
          <div className="droplet-card border border-slate-200/90 bg-white/95 p-4 space-y-2.5 shadow-2xs" data-testid="request-duration-plan">
            <div>
              <p className="text-xs sm:text-sm font-black text-slate-900">
                🗓️ {isKorean ? (isTutor ? "수업 기간 형태 선택 (50분 수업 단위)" : "서비스 이용 기간 형태 선택") : (isTutor ? "Select Lesson Duration Plan (50-min unit)" : "Select Service Duration")}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {isKorean
                  ? (isTutor ? "1회 체험부터 단기·1개월·3개월·6개월·1년 과정까지 원하는 기간을 선택하세요." : "1회 이용 또는 단기·정기 관리 기간 형태를 선택할 수 있습니다.")
                  : (isTutor ? "Choose from a single 50-min trial lesson to weekly, monthly, or annual plans." : "Choose single service or recurring short/long-term care.")}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {durationOptions.map((opt) => {
                const active = durationPlan === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`duration-plan-${opt.id}`}
                    onClick={() => setDurationPlan(opt.id)}
                    className={`droplet-pill px-3 py-1.5 text-xs font-bold transition cursor-pointer border ${
                      active
                        ? `${theme.btnBg} border-transparent text-white shadow-xs`
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {isKorean ? opt.ko : opt.en}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Public Helper / Tutor Directory with Published Rates */}
          <div className="droplet-card border border-slate-200/90 bg-white/95 p-4 space-y-3 shadow-2xs" data-testid="request-helper-directory">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs sm:text-sm font-black text-slate-900">
                  {isTutor ? "👨‍🏫" : "🛠️"} {isKorean ? (isTutor ? "선생님 및 책정 수업료 선택 (50분 기준)" : "헬퍼 및 책정 요금 선택") : (isTutor ? "Choose a Tutor & Published 50-min Rate" : "Choose a Helper & Published Rate")}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {isKorean
                    ? "각 선생님/헬퍼가 직접 책정한 공개 요금을 비교해 직접 선택하거나, 전체에게 요청할 수 있습니다."
                    : "Compare published rates set by each helper/tutor or send to all eligible helpers."}
                </p>
              </div>
              {selectedHelperId && (
                <button
                  type="button"
                  onClick={() => setSelectedHelperId(null)}
                  className="droplet-pill border border-slate-300 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  {isKorean ? "전체 자동 매칭으로 변경" : "Switch to all helpers"}
                </button>
              )}
            </div>

            {loadingHelpers ? (
              <p className="text-xs text-slate-500 py-2">{isKorean ? "등록된 선생님/헬퍼 목록을 불러오는 중..." : "Loading helpers..."}</p>
            ) : publicHelpers.length === 0 ? (
              <p className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
                {isKorean
                  ? `현재 이 분야에 공개 등록된 ${isTutor ? "선생님" : "헬퍼"}이 없습니다. 그대로 신청하시면 승인 대기 중인 ${isTutor ? "선생님" : "헬퍼"} 또는 운영진이 확인 후 연결해 드립니다.`
                  : "No approved helpers listed yet. You can still submit your request for matching."}
              </p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {publicHelpers.map((h) => {
                  const isPicked = selectedHelperId === h.id;
                  const rate = h.priceKrw ?? (SERVICE_BASE_PRICES[selectedSlug] ?? DEFAULT_SERVICE_PRICE);
                  const regionLabel = h.regions.map((r) => [r.sido, r.gungu].filter(Boolean).join(" ")).filter(Boolean).join(", ") || (isKorean ? "전국" : "All regions");
                  return (
                    <button
                      key={h.id}
                      type="button"
                      data-testid={`pick-helper-${h.id}`}
                      onClick={() => setSelectedHelperId(isPicked ? null : h.id)}
                      className={`droplet-card text-left p-3 border transition cursor-pointer ${
                        isPicked
                          ? `${theme.selectedOptionBorder} ${theme.selectedOptionBg} ring-2 ring-blue-500/30`
                          : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs sm:text-sm font-black text-slate-900 truncate">
                          {isPicked ? "✓ " : ""}{h.displayName}
                        </span>
                        <span className="shrink-0 rounded-full bg-emerald-100 text-emerald-900 px-2 py-0.5 font-mono text-xs font-black">
                          ₩{rate.toLocaleString()}{isTutor ? (isKorean ? " / 50분" : " / 50m") : ""}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500 truncate">
                        📍 {regionLabel} · 🌐 {h.spokenLocales.join(", ") || h.primaryLocale}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Address with Region Auto-fill helper */}
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="request-address" className="block text-sm sm:text-base font-bold text-slate-900">
                {formatBilingual(t("request.addressLabel"), "주소")}
              </label>
              <button
                type="button"
                onClick={handleApplyCurrentRegionToAddress}
                className="droplet-pill bg-white border border-slate-200 px-2 py-0.5 text-xs font-bold text-blue-700 hover:text-blue-900 cursor-pointer shadow-2xs"
              >
                📍 {formatBilingual(
                  `${t("request.fillWithMyLocation")} · ${shortRegionText}`,
                  `내 지역 ${shortRegionText} 자동 입력`,
                )}
              </button>
            </div>

            <input
              id="request-address"
              data-testid="request-address"
              required
              autoComplete="street-address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="droplet-card mt-2 w-full border-2 border-slate-300 bg-white p-3.5 text-sm sm:text-base font-medium text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-600 shadow-2xs"
              placeholder={
                formatBilingual(
                  t("request.addressPlaceholder"),
                  `예: ${formattedRegion} 번지/아파트 동호수`
                )
              }
            />
          </div>

          {/* Privacy Guarantee Card: No Phone Number Collected */}
          <div className="droplet-card border border-emerald-200 bg-emerald-50/80 p-3.5 sm:p-4">
            <div className="flex items-start gap-3">
              <span className="text-xl shrink-0 select-none">🔒</span>
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-black text-emerald-950 whitespace-pre-line">
                  {formatBilingual(
                    t("request.privacyNoPhoneTitle") || "개인정보 보호 안심 시스템 · 휴대폰 번호 수집 없음",
                    "개인정보 보호 안심 시스템 · 휴대폰 번호 수집 없음"
                  )}
                </p>
                <p className="text-[11px] sm:text-xs font-semibold text-emerald-800 mt-1 leading-relaxed whitespace-pre-line">
                  {formatBilingual(
                    t("request.privacyNoPhoneNote") || "저희는 휴대폰 번호를 받지 않습니다. 이 웹사이트의 1:1 대화방에서 헬퍼님과 대화합니다.",
                    "저희는 휴대폰 번호를 받지 않습니다. 이 웹사이트의 1:1 대화방에서 헬퍼님과 대화합니다."
                  )}
                </p>
              </div>
            </div>
          </div>

          {submitError && (
            <p role="alert" data-testid="request-error" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-bold text-red-800">{submitError}</p>
          )}
          <button
            type="submit"
            data-testid="request-submit"
            disabled={isSubmitting}
            className={`droplet-btn-lg w-full ${theme.btnBg} px-6 py-3.5 sm:py-4 text-base sm:text-lg font-black text-white shadow-md transition-all duration-200 hover:shadow-lg active:scale-[0.98] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2`}
          >
            {isSubmitting ? (
              <>
                <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                <span>{t("svc.req.submitting")}</span>
              </>
            ) : (
              formatBilingual(t("request.submitButton"), "서비스 신청하기")
            )}
          </button>
        </form>
      </section>

      <PrivacyNotice />
    </main>
  );
}

export default function RequestPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-slate-50" />}>
      <RequestPageContent />
    </Suspense>
  );
}
