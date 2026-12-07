"use client";

import React, { useMemo, useState, useRef, useEffect } from "react";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { type Locale, languages, formatLanguageName, getSortedLanguages } from "@/messages/registry";
import { getCatalogI18n } from "@/lib/learn/dailyInsights/catalogI18n";
import { InlinePhoneticButtons, usePhoneticPrefs } from "@/components/shared/PhoneticSelectorSection";

interface MultilingualPopoverProps {
  currentLocale: Locale;
  className?: string;
  compact?: boolean;
}

export function MultilingualPopover({
  currentLocale,
  className = "",
  compact = false,
}: MultilingualPopoverProps) {
  const context = useLocale();
  const [secOpen, setSecOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const secDropdownRef = useRef<HTMLDivElement>(null);
  const { prefs, updatePrefs } = usePhoneticPrefs();

  // Close secondary popover on outside click
  useEffect(() => {
    if (!secOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (secDropdownRef.current && !secDropdownRef.current.contains(e.target as Node)) {
        setSecOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [secOpen]);

  const sortedLanguages = useMemo(() => {
    return getSortedLanguages(currentLocale);
  }, [currentLocale]);

  const filteredLanguages = useMemo(() => {
    const list = sortedLanguages.filter((lang) => lang.code !== currentLocale);
    if (!searchQuery.trim()) return list;
    const q = searchQuery.trim().toLowerCase();
    return list.filter((lang) => {
      const formatted = formatLanguageName(lang, currentLocale, false).toLowerCase();
      return (
        lang.code.toLowerCase().includes(q) ||
        lang.name.toLowerCase().includes(q) ||
        (lang.nativeName && lang.nativeName.toLowerCase().includes(q)) ||
        formatted.includes(q)
      );
    });
  }, [sortedLanguages, currentLocale, searchQuery]);

  const secondaryCount = context.secondaryLocales.length;
  const isKo = currentLocale === "ko";
  const catalogI18n = getCatalogI18n(currentLocale);

  return (
    <div className={`relative inline-block shrink-0 ${className}`} ref={secDropdownRef}>
      <button
        type="button"
        onClick={() => setSecOpen((v) => !v)}
        className={`droplet-pill relative inline-flex items-center justify-center border border-slate-200 bg-white/95 ${
          compact ? "min-h-9 px-1.5 sm:px-2" : "h-11 min-h-11 px-2 sm:px-2.5"
        } shadow-sm transition hover:border-slate-300 outline-none ring-0 focus:outline-none focus:ring-0 focus-within:ring-0 w-9 sm:w-auto max-w-[38px] sm:max-w-[155px] min-w-0 shrink-0 cursor-pointer ${
          secondaryCount > 0 ? "border-slate-300 bg-slate-50" : ""
        }`}
        style={{ outline: "none", boxShadow: "none" }}
        aria-label="Multilingual display mode selection"
        aria-expanded={secOpen}
        title={isKo ? "다중 병기 언어 선택 (복수 선택 가능)" : "Select multilingual languages (multi-select)"}
      >
        <span className="text-xs sm:text-sm select-none shrink-0" aria-hidden="true">
          {secondaryCount > 0 ? "🈁" : "📄"}
        </span>

        {/* Mobile Badge indicator when 1 or more secondary languages are active */}
        {secondaryCount > 0 && (
          <span className="sm:hidden absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-[9px] font-black text-white shadow-2xs">
            {secondaryCount}
          </span>
        )}

        {/* Desktop Text Label */}
        <span className="hidden sm:inline-block font-bold text-[11px] sm:text-xs text-slate-800 ml-1 truncate">
          {secondaryCount === 0
            ? catalogI18n.single
            : (secondaryCount === 1
                ? `+ ${formatLanguageName(languages.find((l) => l.code === context.secondaryLocales[0]) || languages[0], currentLocale, false).split("\n")[0]}`
                : `+ ${secondaryCount} ${isKo ? "개 언어" : "langs"}`)
          }
        </span>
        <span className="hidden sm:inline-block text-slate-400 text-[9px] ml-1 shrink-0">▾</span>
      </button>

      {/* Multi-select Popover */}
      {secOpen && (
        <div
          dir="ltr"
          className="fixed inset-x-3 top-14 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-1 z-50 w-auto sm:w-80 droplet-card border border-slate-200/90 bg-white/95 p-3.5 shadow-2xl ring-1 ring-black/5 animate-in fade-in zoom-in-95 duration-150"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
            <div>
              <h4 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                <span>🈁</span>
                <span>{catalogI18n.multilingualTitle || "Multilingual Languages"}</span>
                {secondaryCount > 0 && (
                  <span className="rounded-full bg-blue-600 px-1.5 py-0.2 text-[10px] font-bold text-white">
                    {secondaryCount}
                  </span>
                )}
              </h4>
              <p className="text-[10px] font-medium text-slate-500 mt-0.5">
                {catalogI18n.multilingualDesc}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSecOpen(false)}
              className="droplet-pill p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer flex items-center justify-center"
              aria-label="Close"
            >
              ✕
            </button>
          </div>

          {/* Top Action: Single Language Mode (Clear All) */}
          <button
            type="button"
            onClick={() => {
              context.setSecondaryLocales([]);
              setSecOpen(false);
            }}
            className={`w-full flex items-center justify-between droplet-btn px-3 py-2 text-xs font-bold transition mb-2 cursor-pointer ${
              secondaryCount === 0
                ? "bg-slate-900 text-white shadow-2xs"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <span>{catalogI18n.singleClear}</span>
            {secondaryCount === 0 && <span>✓</span>}
          </button>

          {/* Quick Search */}
          <div className="mb-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={catalogI18n.searchMultilingual}
              className="droplet-input w-full border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>

          {/* Language Toggle List */}
          <div className="max-h-56 overflow-y-auto space-y-1 pr-1 overscroll-contain">
            {filteredLanguages.map((lang) => {
              const isSelected = context.secondaryLocales.includes(lang.code);
              const isDisabled = !isSelected && context.secondaryLocales.length >= 4;
              const displayName = formatLanguageName(lang, currentLocale, false);
              const handleToggle = () => {
                if (isSelected) {
                  context.toggleSecondaryLocale(lang.code);
                } else if (context.secondaryLocales.length < 4) {
                  context.toggleSecondaryLocale(lang.code);
                }
              };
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
                    onClick={handleToggle}
                    disabled={isDisabled}
                    className="flex-1 min-w-0 text-left leading-relaxed cursor-pointer disabled:cursor-not-allowed py-0.5 break-words"
                  >
                    {displayName.split("\n").map((line, i) => (
                      <span
                        key={i}
                        lang={i === 0 ? lang.code : currentLocale}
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
                    onClick={handleToggle}
                    disabled={isDisabled}
                    aria-label={displayName}
                    className={`shrink-0 flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-black cursor-pointer disabled:cursor-not-allowed ${
                      isSelected ? "bg-blue-600 text-white" : "text-slate-400"
                    }`}
                  >
                    {isSelected ? "✓" : "+"}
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

          {/* Footer with Done button */}
          <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500">
              {catalogI18n.selectedCount.replace("{count}", String(secondaryCount))}
            </span>
            <button
              type="button"
              onClick={() => setSecOpen(false)}
              className="droplet-btn bg-blue-600 hover:bg-blue-700 px-3.5 py-1.5 text-xs font-black text-white shadow-2xs transition cursor-pointer"
            >
              {catalogI18n.done}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
