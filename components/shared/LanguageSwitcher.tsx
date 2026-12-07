"use client";

import React, { useMemo, useState, useRef, useEffect } from "react";
import { useLocale, resolveLocaleFromPath, resolveSecondaryLocalesFromPath } from "@/lib/i18n/LocaleContext";
import { type Locale, isValidLocale, formatLanguageName, getSortedLanguages } from "@/messages/registry";
import { isDualScriptLocale, DUAL_SCRIPT_LANGUAGES } from "@/lib/i18n/scriptConverter";
import { MultilingualPopover } from "./MultilingualPopover";
import { InlinePhoneticButtons, usePhoneticPrefs } from "./PhoneticSelectorSection";
import { getCatalogI18n } from "@/lib/learn/dailyInsights/catalogI18n";

interface LanguageSwitcherProps {
  locale?: Locale;
  onChange?: (locale: Locale) => void;
  className?: string;
}

export function LanguageSwitcher({
  locale: propLocale,
  onChange: propOnChange,
  className = "",
}: LanguageSwitcherProps) {
  const context = useLocale();

  const currentLocale = propLocale ?? context.locale;
  const isDualScript = isDualScriptLocale(currentLocale);
  const scriptMeta = isDualScript ? DUAL_SCRIPT_LANGUAGES[currentLocale] : null;

  const [primaryOpen, setPrimaryOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const primaryDropdownRef = useRef<HTMLDivElement>(null);
  const { prefs, updatePrefs } = usePhoneticPrefs();

  useEffect(() => {
    if (!primaryOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (primaryDropdownRef.current && !primaryDropdownRef.current.contains(e.target as Node)) {
        setPrimaryOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [primaryOpen]);

  const sortedLanguages = useMemo(() => {
    return getSortedLanguages(currentLocale);
  }, [currentLocale]);

  const filteredLanguages = useMemo(() => {
    if (!searchQuery.trim()) return sortedLanguages;
    const q = searchQuery.trim().toLowerCase();
    return sortedLanguages.filter((lang) => {
      const formatted = formatLanguageName(lang, currentLocale, false).toLowerCase();
      return (
        lang.code.toLowerCase().includes(q) ||
        lang.name.toLowerCase().includes(q) ||
        (lang.nativeName && lang.nativeName.toLowerCase().includes(q)) ||
        formatted.includes(q)
      );
    });
  }, [sortedLanguages, currentLocale, searchQuery]);

  const selectLocale = (val: string) => {
    if (!isValidLocale(val)) return;
    setPrimaryOpen(false);
    if (propOnChange) {
      propOnChange(val);
    }
    context.setLocale(val);
    if (typeof window !== "undefined") {
      const isIp = /^(?:\d{1,3}\.){3}\d{1,3}$/.test(window.location.hostname);
      if (isIp) {
        return;
      }
      const pathname = window.location.pathname;
      const currentUrlLang = resolveLocaleFromPath(pathname);
      const search = window.location.search || "";
      const hash = window.location.hash || "";

      const urlSecs = currentUrlLang ? resolveSecondaryLocalesFromPath(pathname) : [];
      const activeSecs = urlSecs.length > 0 ? urlSecs : context.secondaryLocales;
      const nextSecs = activeSecs.filter((l) => l !== val);
      if (nextSecs.length !== activeSecs.length) {
        context.setSecondaryLocales(nextSecs);
      }

      if (currentUrlLang) {
        const segments = pathname.split("/").filter(Boolean);
        const restSegments = urlSecs.length > 0 ? segments.slice(2) : segments.slice(1);
        const restPath = restSegments.length > 0 ? `/${restSegments.join("/")}` : "";
        const secPart = nextSecs.length > 0 ? `/${nextSecs.join("+")}` : "";
        const targetPath = `/${val}${secPart}${restPath}` || "/";
        window.location.href = `${targetPath}${search}${hash}`;
      } else {
        const secPart = nextSecs.length > 0 ? `/${nextSecs.join("+")}` : "";
        const restPath = pathname === "/" ? "" : pathname;
        const targetPath = `/${val}${secPart}${restPath}` || "/";
        window.location.href = `${targetPath}${search}${hash}`;
      }
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    selectLocale(e.target.value);
  };

  const isKo = currentLocale === "ko";
  const catalogI18n = getCatalogI18n(currentLocale);

  return (
    <div dir="ltr" className={`inline-flex items-center gap-1 sm:gap-1.5 shrink-0 max-w-full ${className}`}>
      {/* ① Primary Language Selection */}
      <div className="relative inline-block shrink-0" ref={primaryDropdownRef}>
        <button
          type="button"
          onClick={() => setPrimaryOpen((v) => !v)}
          dir="ltr"
          className="droplet-pill relative inline-flex items-center justify-between border border-slate-200 bg-white/95 h-11 min-h-11 px-2 sm:px-2.5 shadow-sm transition hover:border-slate-300 w-9 sm:w-auto max-w-[38px] sm:max-w-[140px] md:max-w-[165px] min-w-0 shrink-0 cursor-pointer overflow-hidden outline-none ring-0 focus:outline-none focus:ring-0"
          aria-label="Language selection"
          aria-expanded={primaryOpen}
          title={isKo ? "주 언어 선택" : "Select primary language"}
          style={{ outline: "none", boxShadow: "none" }}
        >
          <div className="flex items-center gap-1 min-w-0 pointer-events-none select-none flex-1">
            <span className="text-xs sm:text-sm select-none shrink-0" aria-hidden="true">
              🌐
            </span>
            <span className="hidden sm:inline text-[11px] sm:text-xs md:text-sm font-bold text-slate-800 truncate">
              {formatLanguageName(
                sortedLanguages.find((l) => l.code === currentLocale) || { code: currentLocale, name: currentLocale, nativeName: currentLocale },
                currentLocale,
                false
              )}
            </span>
          </div>
          <span className="hidden sm:inline-block text-slate-400 text-[9px] ml-1 shrink-0">▾</span>
        </button>

        {/* Hidden native select preserved for e2e test compatibility */}
        <select
          value={currentLocale}
          onChange={handleChange}
          dir="ltr"
          tabIndex={-1}
          aria-hidden="true"
          data-testid="locale-select"
          className="sr-only"
        >
          {sortedLanguages.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {formatLanguageName(lang, currentLocale, false)}
            </option>
          ))}
        </select>

        {primaryOpen && (
          <div
            dir="ltr"
            className="fixed inset-x-3 top-14 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-1 z-50 w-auto sm:w-80 droplet-card border border-slate-200/90 bg-white/95 p-3.5 shadow-2xl ring-1 ring-black/5 animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
              <h4 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                <span>🌐</span>
                <span>{catalogI18n.primaryLanguage}</span>
              </h4>
              <button
                type="button"
                onClick={() => setPrimaryOpen(false)}
                className="droplet-pill p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer flex items-center justify-center"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <div className="mb-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={catalogI18n.searchLanguage}
                className="droplet-input w-full border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="max-h-60 overflow-y-auto space-y-1 pr-1 overscroll-contain">
              {filteredLanguages.map((lang) => {
                const isSelected = lang.code === currentLocale;
                const displayName = formatLanguageName(lang, currentLocale, false);
                return (
                  <div
                    key={lang.code}
                    className={`w-full flex items-center justify-between gap-1.5 droplet-btn px-2.5 py-1.5 text-left text-xs transition ${
                      isSelected
                        ? "bg-blue-50 text-blue-900 font-extrabold border border-blue-200 shadow-2xs"
                        : "text-slate-700 hover:bg-slate-100 font-semibold"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => selectLocale(lang.code)}
                      className="flex-1 min-w-0 text-left leading-relaxed cursor-pointer py-0.5 break-words"
                    >
                      {displayName.split("\n").map((line, i) => (
                        <span
                          key={i}
                          lang={i === 0 ? currentLocale : lang.code}
                          className={i === 0 ? "block" : "block text-[10px] opacity-75"}
                        >
                          {line}
                        </span>
                      ))}
                    </button>
                    <InlinePhoneticButtons
                      langCode={lang.code}
                      isKo={isKo}
                      prefs={prefs}
                      onUpdate={updatePrefs}
                    />
                    <button
                      type="button"
                      onClick={() => selectLocale(lang.code)}
                      aria-label={displayName}
                      className={`shrink-0 flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-black cursor-pointer ${
                        isSelected ? "bg-blue-600 text-white" : "text-transparent"
                      }`}
                    >
                      ✓
                    </button>
                  </div>
                );
              })}
              {filteredLanguages.length === 0 && (
                <p className="text-center py-4 text-xs text-slate-400 font-medium">
                  {isKo ? "검색 결과가 없습니다." : "No matching languages found."}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Dual Script Selector if applicable */}
      {isDualScript && scriptMeta && (
        <div
          dir="ltr"
          className="droplet-pill inline-flex p-0.5 bg-slate-100 border border-slate-200 text-xs font-bold shadow-2xs shrink-0"
          role="group"
          aria-label="Script selection"
        >
          <button
            type="button"
            onClick={() => context.setScript(scriptMeta.script1)}
            className={`droplet-btn min-h-11 min-w-9 px-2 py-1 transition text-xs flex items-center justify-center gap-1 shrink-0 ${
              context.script === scriptMeta.script1
                ? "bg-white text-blue-700 shadow-xs font-black ring-1 ring-slate-300/60"
                : "text-slate-600 hover:text-slate-900 font-semibold"
            }`}
            title={scriptMeta.script1Name}
            aria-label={scriptMeta.script1Name}
            aria-pressed={context.script === scriptMeta.script1}
          >
            <span className="font-mono text-xs sm:text-sm font-black">{scriptMeta.script1Icon}</span>
            {scriptMeta.script1Label ? (
              <span className="text-[11px] sm:text-xs">{scriptMeta.script1Label}</span>
            ) : null}
          </button>
          <button
            type="button"
            onClick={() => context.setScript(scriptMeta.script2)}
            className={`droplet-btn min-h-11 min-w-9 px-2 py-1 transition text-xs flex items-center justify-center gap-1 shrink-0 ${
              context.script === scriptMeta.script2
                ? "bg-white text-blue-700 shadow-xs font-black ring-1 ring-slate-300/60"
                : "text-slate-600 hover:text-slate-900 font-semibold"
            }`}
            title={scriptMeta.script2Name}
            aria-label={scriptMeta.script2Name}
            aria-pressed={context.script === scriptMeta.script2}
          >
            <span className="font-mono text-xs sm:text-sm font-black">{scriptMeta.script2Icon}</span>
            {scriptMeta.script2Label ? (
              <span className="text-[11px] sm:text-xs">{scriptMeta.script2Label}</span>
            ) : null}
          </button>
        </div>
      )}

      {/* ② Multi-select Multilingual Secondary Language Dropdown Popover */}
      <MultilingualPopover currentLocale={currentLocale} />
    </div>
  );
}
