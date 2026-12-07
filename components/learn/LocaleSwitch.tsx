"use client";

import { useRouter } from "next/navigation";
import { useTransition, useMemo, useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { LOCALES, LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, isLocale, nativeName, type LearnLocale } from "@/lib/learn/i18n";
import { splitLocalePrefix } from "@/lib/learn/i18n/path";
import { getLanguageNameInLocale, formatLanguageName, type Locale } from "@/messages/registry";
import { useSite } from "./LearnerProvider";
import { LearnMultilingualPopover } from "./LearnMultilingualPopover";
import { MenuChevronUpDown } from "./MenuChevronUpDown";
import { InlinePhoneticButtons, usePhoneticPrefs } from "@/components/shared/PhoneticSelectorSection";
import { getCatalogI18n } from "@/lib/learn/dailyInsights/catalogI18n";

/**
 * Language picker over registry locales, each named in its own script so a learner can always find their language.
 * Pairs with MultilingualPopover to provide comprehensive multi-secondary language support across all study pages.
 */
export function LocaleSwitch({ compact = false }: { compact?: boolean }) {
  const { locale, t } = useSite();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [coords, setCoords] = useState<{ top: number; left: number; width: number }>({ top: 0, left: 0, width: 320 });
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const { prefs, updatePrefs } = usePhoneticPrefs();
  const isKo = locale === "ko";
  const catalogI18n = getCatalogI18n(locale);

  useEffect(() => {
    if (!open) return;
    const updatePosition = () => {
      if (!btnRef.current) return;
      const rect = btnRef.current.getBoundingClientRect();
      const vw = window.innerWidth;
      const panelWidth = Math.min(340, vw - 24);
      let left = rect.right - panelWidth;
      if (left < 12) left = 12;
      if (left + panelWidth > vw - 12) left = vw - panelWidth - 12;
      setCoords({ top: rect.bottom + 6, left, width: panelWidth });
    };
    updatePosition();
    const handleClickOutside = (e: MouseEvent) => {
      if (
        panelRef.current && !panelRef.current.contains(e.target as Node) &&
        btnRef.current && !btnRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  const sortedLocales = useMemo(() => {
    const current = locale;
    const others = LOCALES.filter((c) => c !== current);
    const collator = new Intl.Collator(current);
    others.sort((a, b) => {
      const nameA = getLanguageNameInLocale(a, current);
      const nameB = getLanguageNameInLocale(b, current);
      return collator.compare(nameA, nameB);
    });
    return [current, ...others];
  }, [locale]);

  const filteredLocales = useMemo(() => {
    if (!searchQuery.trim()) return sortedLocales;
    const q = searchQuery.trim().toLowerCase();
    return sortedLocales.filter((code) => {
      const formatted = formatLanguageName(
        { code: code as Locale, name: getLanguageNameInLocale(code, locale), nativeName: nativeName(code) },
        locale
      ).toLowerCase();
      return code.toLowerCase().includes(q) || formatted.includes(q);
    });
  }, [sortedLocales, locale, searchQuery]);

  const choose = (next: LearnLocale) => {
    if (next === locale) return;
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${LOCALE_COOKIE}=${next}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax${secure}`;
    document.cookie = `life_help_locale=${next}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax${secure}`;

    if (typeof window !== "undefined") {
      const pathname = window.location.pathname;
      const { secondaryLocales, rest } = splitLocalePrefix(pathname);

      let nextSecs: Locale[] = [];
      if (secondaryLocales && secondaryLocales.length > 0) {
        nextSecs = secondaryLocales.map((sec) => (sec === next ? (locale as Locale) : sec));
        nextSecs = nextSecs.filter((sec) => sec !== next);
      } else if (locale === "ko" && next !== "ko") {
        nextSecs = ["ko"];
      }

      if (nextSecs.length > 0) {
        try {
          localStorage.setItem("life_help_display_mode", "bilingual");
          localStorage.setItem("life_help_secondary_locale", nextSecs[0]);
          localStorage.setItem("life_help_secondary_locales", nextSecs.join(","));
        } catch {}
        document.cookie = `life_help_display_mode=bilingual; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax${secure}`;
        document.cookie = `life_help_secondary_locale=${nextSecs[0]}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax${secure}`;
        document.cookie = `life_help_secondary_locales=${nextSecs.join(",")}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax${secure}`;
        window.dispatchEvent(new Event("life_help_secondary_locale_change"));
        window.dispatchEvent(new Event("life_help_display_mode_change"));
      }

      const secPart = nextSecs.length > 0 ? `/${nextSecs.join("+")}` : "";
      const targetPath = `/${next}${secPart}${rest === "/" ? "" : rest}`;
      window.location.assign(`${targetPath}${window.location.search}${window.location.hash}`);
      return;
    }
    start(() => router.refresh());
  };

  return (
    <div dir="ltr" className="inline-flex items-center gap-1.5 shrink-0 max-w-full">
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="l-locale droplet-pill relative inline-flex items-center justify-between shrink-0 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-2xs hover:border-slate-300 dark:hover:border-slate-600 transition cursor-pointer px-2 sm:px-2.5 h-[34px] min-w-[72px] max-w-[125px] sm:max-w-[155px] overflow-hidden outline-none ring-0 focus:outline-none focus:ring-0"
        data-compact={compact || undefined}
        aria-busy={pending}
        aria-expanded={open}
        aria-label={t("locale.label")}
        style={{ height: "34px", boxSizing: "border-box", outline: "none", boxShadow: "none" }}
      >
        <div className="flex items-center gap-1 min-w-0 overflow-hidden flex-1 pointer-events-none select-none">
          <span aria-hidden="true" className="text-xs shrink-0 select-none">🌐</span>
          <span className="text-slate-800 dark:text-slate-100 font-bold text-[0.8rem] truncate">
            {formatLanguageName({ code: locale as Locale, name: getLanguageNameInLocale(locale, locale), nativeName: nativeName(locale) }, locale)}
          </span>
        </div>

        {/* 동일한 규격의 상하 화살표(ChevronUpDown) */}
        <MenuChevronUpDown className="ml-1 pointer-events-none select-none shrink-0" />
      </button>

      {/* Hidden native select preserved for e2e test compatibility */}
      <select
        className="sr-only"
        data-testid="locale-select"
        value={locale}
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => { if (isLocale(e.target.value)) choose(e.target.value); }}
      >
        {sortedLocales.map((code) => (
          <option key={code} value={code}>
            {formatLanguageName({ code: code as Locale, name: getLanguageNameInLocale(code, locale), nativeName: nativeName(code) }, locale)}
          </option>
        ))}
      </select>

      {open && typeof document !== "undefined" && createPortal(
        <div
          ref={panelRef}
          dir="ltr"
          style={{
            position: "fixed",
            top: `${coords.top}px`,
            left: `${coords.left}px`,
            width: `${coords.width}px`,
            zIndex: 99999,
          }}
          className="droplet-card border border-slate-200/90 dark:border-slate-700/90 bg-white/98 dark:bg-slate-900/98 p-3.5 shadow-2xl ring-1 ring-black/10 dark:ring-white/10 animate-in fade-in zoom-in-95 duration-150 backdrop-blur-xl text-slate-900 dark:text-slate-100"
        >
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2 mb-2">
            <h4 className="text-xs font-black text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <span>🌐</span>
              <span>{catalogI18n.primaryLanguage}</span>
            </h4>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="droplet-pill p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer flex items-center justify-center text-xs font-bold"
              aria-label="Close"
            >
              ✕
            </button>
          </div>

          <div className="relative mb-2">
            <input
              type="text"
              placeholder={catalogI18n.searchLanguage}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="droplet-input w-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-hidden"
            />
          </div>

          <div className="max-h-60 overflow-y-auto space-y-1 pr-1 overscroll-contain">
            {filteredLocales.map((code) => {
              const isSelected = code === locale;
              const displayName = formatLanguageName(
                { code: code as Locale, name: getLanguageNameInLocale(code, locale), nativeName: nativeName(code) },
                locale
              );
              return (
                <div
                  key={code}
                  className={`w-full flex items-center justify-between gap-1.5 droplet-btn px-2.5 py-1.5 text-left text-xs transition ${
                    isSelected
                      ? "bg-blue-50 dark:bg-blue-950/60 text-blue-900 dark:text-blue-200 font-bold border border-blue-200 dark:border-blue-800"
                      : "hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      choose(code);
                    }}
                    className="flex-1 min-w-0 text-left leading-relaxed cursor-pointer py-0.5 break-words"
                  >
                    {displayName.split("\n").map((line, i) => (
                      <span
                        key={i}
                        lang={i === 0 ? code : locale}
                        className={i === 0 ? "block" : "block text-[10px] opacity-75"}
                      >
                        {line}
                      </span>
                    ))}
                  </button>
                  <InlinePhoneticButtons
                    langCode={code}
                    isKo={isKo}
                    prefs={prefs}
                    onUpdate={updatePrefs}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      choose(code);
                    }}
                    aria-label={displayName}
                    className={`h-4 w-4 rounded-full flex items-center justify-center shrink-0 border text-[10px] cursor-pointer ${
                      isSelected
                        ? "bg-blue-600 border-blue-600 text-white font-black"
                        : "border-slate-300 dark:border-slate-600 text-transparent"
                    }`}
                  >
                    ✓
                  </button>
                </div>
              );
            })}
          </div>
        </div>,
        document.body
      )}

      {/* Multilingual Secondary Languages Selector */}
      <LearnMultilingualPopover currentLocale={locale as Locale} compact={compact} />
    </div>
  );
}
