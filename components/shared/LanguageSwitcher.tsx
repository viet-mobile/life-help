"use client";

import React, { useMemo } from "react";
import { useLocale, resolveLocaleFromPath, resolveSecondaryLocalesFromPath } from "@/lib/i18n/LocaleContext";
import { type Locale, isValidLocale, formatLanguageName, getSortedLanguages } from "@/messages/registry";
import { isDualScriptLocale, DUAL_SCRIPT_LANGUAGES } from "@/lib/i18n/scriptConverter";
import { MultilingualPopover } from "./MultilingualPopover";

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

  const sortedLanguages = useMemo(() => {
    return getSortedLanguages(currentLocale);
  }, [currentLocale]);

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (isValidLocale(val)) {
      if (propOnChange) {
        propOnChange(val);
      }
      context.setLocale(val);
      if (typeof window !== "undefined") {
        const isIp = /^(?:\d{1,3}\.){3}\d{1,3}$/.test(window.location.hostname);
        if (isIp) {
          // On local LAN IP access, avoid URL prefix rewrites; context.setLocale re-renders instantly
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
    }
  };

  const isKo = currentLocale === "ko";

  return (
    <div dir="ltr" className={`inline-flex items-center gap-1 sm:gap-1.5 shrink-0 max-w-full ${className}`}>
      {/* ① Primary Language Selection (Mobile & Desktop: 100% full button surface clickable, zero focus color ring) */}
      <div
        dir="ltr"
        className="droplet-pill relative inline-flex items-center justify-between border border-slate-200 bg-white/95 h-11 min-h-11 px-2 sm:px-2.5 shadow-sm transition hover:border-slate-300 w-9 sm:w-auto max-w-[38px] sm:max-w-[140px] md:max-w-[165px] min-w-0 shrink-0 cursor-pointer overflow-hidden outline-none ring-0 focus-within:ring-0 focus-within:outline-none"
        aria-label="Language selection"
        title={isKo ? "주 언어 선택" : "Select primary language"}
        style={{ outline: "none", boxShadow: "none" }}
      >
        {/* Visible layer underneath: Icon & Text (click passes through to overlay select) */}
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

        {/* 100% full button overlay select: ANY point clicked opens native menu, with zero colored lines */}
        <select
          value={currentLocale}
          onChange={handleChange}
          dir="ltr"
          data-testid="locale-select"
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer bg-transparent text-slate-800 outline-none ring-0 focus:outline-none focus:ring-0 border-0 z-10"
          aria-label="Select system language"
          style={{ outline: "none", border: 0, boxShadow: "none" }}
        >
          {sortedLanguages.map((lang) => (
            <option
              key={lang.code}
              value={lang.code}
              dir="ltr"
              className="text-slate-900 bg-white text-left whitespace-pre py-1"
            >
              {formatLanguageName(lang, currentLocale, false)}
            </option>
          ))}
        </select>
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
