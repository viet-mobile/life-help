import type { Locale } from "@/messages";

/** Keep the selected language pair in local portal links. */
export function localizedRoute(
  path: string,
  locale: Locale,
  secondaryLocales: readonly Locale[] = [],
): string {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const secondary = [...new Set(secondaryLocales.filter((code) => code !== locale))].slice(0, 2);

  if (locale === "ko" && secondary.length === 0) return cleanPath;

  const prefix = `/${locale}${secondary.length ? `/${secondary.join("+")}` : ""}`;
  return `${prefix}${cleanPath}`;
}
