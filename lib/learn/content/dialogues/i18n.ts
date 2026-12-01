import type { SituationCategory } from "./types";
import i18n89 from "./i18n-89.json";

export interface DialogueCourseI18n {
  world: string;
  title: string;
  tagline: string;
  badge: string;
}

export const SITUATIONAL_COURSE_I18N = i18n89.SITUATIONAL_COURSE_I18N as Record<string, Record<string, DialogueCourseI18n>>;

export const SITUATIONAL_UNIT_TITLES = i18n89.SITUATIONAL_UNIT_TITLES as Record<SituationCategory, Record<string, string>>;

export const ALL_DIALOGUE_TITLES = i18n89.ALL_DIALOGUE_TITLES as Record<string, Record<string, string>>;

export const CATEGORIES_I18N = i18n89.CATEGORIES_I18N as Record<
  SituationCategory,
  Record<string, { name: string; landmark: string; phases: string[] }>
>;

export const KOREAN_LANDMARKS_I18N = i18n89.KOREAN_LANDMARKS_I18N as Record<
  SituationCategory,
  Record<string, { name: string; phases: string[] }>
>;

export const HUB_UI_TEXTS = i18n89.HUB_UI_TEXTS as Record<string, Record<string, string>>;

function normalizeDialogueLocale(locale?: string): string {
  const raw = (locale || "en").trim();
  const lower = raw.toLowerCase();
  if (lower === "zh-tw" || lower === "zt") return "zh-Hant";
  if (lower === "zh-cn" || lower === "zh" || lower === "zs") return "zh-Hans";
  return raw;
}

export function getSituationalCourseI18n(siteOrCourseId: string, locale?: string): DialogueCourseI18n | null {
  const loc = normalizeDialogueLocale(locale);
  const siteKey = siteOrCourseId.includes("korean") ? "korean" : "english";
  const siteMap = SITUATIONAL_COURSE_I18N[siteKey];
  if (!siteMap) return null;
  return siteMap[loc] || siteMap["en"] || null;
}

export function getSituationalUnitTitle(cat: SituationCategory, locale?: string): string | null {
  const loc = normalizeDialogueLocale(locale);
  const catMap = SITUATIONAL_UNIT_TITLES[cat];
  if (!catMap) return null;
  return catMap[loc] || catMap["en"] || null;
}

export function getSituationalLessonTitle(dlgId: string, locale?: string): string | null {
  const loc = normalizeDialogueLocale(locale);
  const item = ALL_DIALOGUE_TITLES[dlgId];
  if (!item) return null;
  return item[loc] || item.en || null;
}

export function getSituationalBadge(site: string, locale?: string): string {
  const info = getSituationalCourseI18n(site, locale);
  return info?.badge || (site.includes("korean") ? "심야 사파이어 · 19대 실전 상황" : "실전 회화 · 19대 상황");
}
