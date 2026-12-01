"use client";

type StandardsUi = { [key: string]: any; chapters: Record<string, string> };
const UI_TEXTS = standardUiTranslations as Record<string, StandardsUi>;

function getExplanationTitle(lang: string | null | undefined): string {
  return UI_TEXTS[lang || "ko"]?.explanationTitle || UI_TEXTS.en.explanationTitle;
}

/**
 * Format Korean vowel length marks to Unicode U+02D0 (ː) in half-width style without extra whitespace
 * e.g. /이:를/ -> /이ː를/, /이:번/ -> /이ː번/, [눈:보라] -> [눈ː보라], 말씨[말:씨] -> 말씨[말ː씨]
 */
export function formatPhoneticLengthMark(text: string): string {
  if (!text) return text;
  // 1. Inside phonetic brackets [...]
  let res = text.replace(/\[[^\]]+\]/g, (match) => {
    return match.replace(/\s*[:：ː]\s*/g, "\u02D0");
  });
  // 2. Inside phonetic slashes /.../ containing Hangul
  res = res.replace(/\/([^\/\n]+)\//g, (match, inner) => {
    if (/[가-힣]/.test(inner)) {
      return `/${inner.replace(/\s*[:：ː]\s*/g, "\u02D0")}/`;
    }
    return match;
  });
  // 3. Direct Hangul + colon (no space after) + Hangul (e.g. 이:를 -> 이ː를, 이:번 -> 이ː번)
  res = res.replace(/([가-힣])[:：ː]([가-힣])/g, "$1\u02D0$2");
  // 4. Ensure no unwanted spaces around ː
  res = res.replace(/\s*ː\s*/g, "\u02D0");
  return res;
}


function formatExampleCaption(
  caption: string,
  firstTransLang: AnchorLanguage | null = null,
  secondTransLang: AnchorLanguage | null = null,
  isDualMode: boolean = false,
  primaryLang: AnchorLanguage = "ko"
): { primary: string; secondary?: string; base?: string } {
  const match = caption.match(/^예시(?:\s*(\d+))?$/);
  if (!match) return { primary: caption };
  const num = match[1] ? ` ${match[1]}` : "";
  const baseBadge = `예시${num}`;
  const uiP = UI_TEXTS[primaryLang] || UI_TEXTS.ko;
  const pBadge = `${uiP.exampleBadge || "예시"}${num}`;

  let sBadge: string | undefined = undefined;
  if (isDualMode && firstTransLang && firstTransLang !== primaryLang) {
    const uiT = UI_TEXTS[firstTransLang];
    if (uiT?.exampleBadge) {
      sBadge = `${uiT.exampleBadge}${num}`;
    }
  } else if (secondTransLang && secondTransLang !== primaryLang) {
    const uiT = UI_TEXTS[secondTransLang];
    if (uiT?.exampleBadge) {
      sBadge = `${uiT.exampleBadge}${num}`;
    }
  }

  return {
    primary: primaryLang === "ko" ? baseBadge : pBadge,
    secondary: sBadge,
    base: primaryLang !== "ko" ? baseBadge : undefined
  };
}


/** Split commentary into reader-friendly semantic paragraphs based on strict orthographic & punctuation rules */
function splitCommentaryParagraphs(text: string): string[] {
  if (!text) return [];
  const t = text.trim();

  // Strict user criteria:
  // - 1. 2. 3.
  // - [①-⑳]
  // - [붙임], [붙임 1], [붙임 2]
  // - (1) (2) (3) followed by space/end (NEVER '(1)에서와 같이')
  // - 첫째, 둘째, 셋째, 넷째 (strictly followed by comma!)
  // - 반면, 따라서, 그러나, 다만 (preceded by punctuation or start)
  const pattern = /(?=\b[1-9]\.\s+|[①-⑳]|\[붙임(?:\s*\d+)?\]|\(\d+\)(?=\s|$)|(?<=[.!?]\s)(?:첫째,\s*|둘째,\s*|셋째,\s*|넷째,\s*)|^(?:첫째,\s*|둘째,\s*|셋째,\s*|넷째,\s*)|(?<=[.!?]\s)(?:반면|따라서|그러나|다만)\b|^(?:반면|따라서|그러나|다만)\b|(?<=[.!?]\s)(?:더\s*알아보기|이\s*외에도|그뿐만\s*아니라))/g;

  const rawParts = t.split(pattern);
  const result: string[] = [];
  for (const part of rawParts) {
    const trimmed = part.trim();
    if (trimmed) {
      result.push(trimmed);
    }
  }
  return result.length > 0 ? result : [t];
}

import React, { useState, useMemo, useEffect } from "react";
import type { StandardArticle, StandardArticleTranslation, AnchorLanguage, ExampleBlock, ExampleTableBlock, ExampleListBlock, ExampleTextBlock } from "@/lib/standards/types";
import { ANCHOR_LANGUAGES } from "@/lib/standards/types";
import standardUiTranslations from "@/lib/standards/ui-translations.json";
import { useLearner } from "@/components/learn/LearnerProvider";
import { splitLocalePrefix } from "@/lib/learn/i18n/path";
import { KoreanTraditionalPattern } from "@/components/learn/KoreanTraditionalPattern";

interface ClientSecState {
  isBilingual: boolean;
  displayMode?: string;
  secondaryLocale: string | null;
  secondaryLocales: string[];
}

function getClientSecondaryLocales(pathOverride?: string): ClientSecState {
  if (typeof window === "undefined") return { isBilingual: false, displayMode: "monolingual", secondaryLocale: null, secondaryLocales: [] };
  const path = pathOverride || window.location.pathname;
  const fromPath = splitLocalePrefix(path).secondaryLocales || [];
  if (fromPath.length > 0) {
    return { isBilingual: true, displayMode: "bilingual", secondaryLocale: fromPath[0], secondaryLocales: fromPath };
  }
  let lsMode: string | null = null;
  try {
    lsMode = localStorage.getItem("life_help_display_mode");
    const lsMulti = localStorage.getItem("life_help_secondary_locales");
    if (lsMulti) {
      const parts = lsMulti.split(/[,+]/).filter(Boolean);
      if (parts.length > 0) return { isBilingual: true, displayMode: "bilingual", secondaryLocale: parts[0], secondaryLocales: parts };
    }
    const lsSingle = localStorage.getItem("life_help_secondary_locale");
    if (lsSingle) return { isBilingual: true, displayMode: "bilingual", secondaryLocale: lsSingle, secondaryLocales: [lsSingle] };
    if (lsMode === "single" || lsMode === "monolingual") return { isBilingual: false, displayMode: "monolingual", secondaryLocale: null, secondaryLocales: [] };
  } catch {}
  const mode = document.cookie.match(/life_help_display_mode=([^;]+)/)?.[1];
  const sec = document.cookie.match(/life_help_secondary_locale=([^;]+)/)?.[1] ?? null;
  const multiStr = document.cookie.match(/life_help_secondary_locales=([^;]+)/)?.[1];
  const multi = multiStr ? multiStr.split(/[,+]/).filter(Boolean) : (sec ? [sec] : []);
  const isBi = mode === "bilingual" || mode === "multilingual" || multi.length > 0 || !!sec;
  return {
    isBilingual: isBi,
    displayMode: isBi ? "bilingual" : "monolingual",
    secondaryLocale: sec || (multi[0] ?? null),
    secondaryLocales: multi,
  };
}

// In-memory module cache to prevent re-fetching across tab navigations
let cachedArticles: StandardArticle[] | null = null;
let cachedMeanings: Record<string, Record<string, string>> | null = null;
let cachedNotes: Record<string, Record<string, string>> | null = null;
let cachedParagraphs: Record<string, Array<Record<string, string>>> | null = null;
type StandardsLocaleFile = Record<string, StandardArticleTranslation>;
type StandardsAuxLocaleFile = {
  wordMeanings: Record<string, string>;
  noteTranslations: Record<string, string>;
  examples: Record<string, Record<string, Record<string, string>>>;
  commentary?: Record<string, string[]>;
};
let cachedLocaleTranslations: Record<string, StandardsLocaleFile> = {};
const localeTranslationRequests: Record<string, Promise<StandardsLocaleFile>> = {};
const cachedAuxLocaleTranslations: Record<string, StandardsAuxLocaleFile> = {};
const auxLocaleTranslationRequests: Record<string, Promise<StandardsAuxLocaleFile>> = {};

async function loadStandardsAuxTranslation(locale: string): Promise<StandardsAuxLocaleFile> {
  if (cachedAuxLocaleTranslations[locale]) return cachedAuxLocaleTranslations[locale];
  if (!auxLocaleTranslationRequests[locale]) {
    auxLocaleTranslationRequests[locale] = (async () => {
      const [response, commResponse] = await Promise.all([
        fetch(`/standards/aux/${encodeURIComponent(locale)}.json`),
        fetch(`/standards/commentary/${encodeURIComponent(locale)}.json`).catch(() => null),
      ]);
      if (!response.ok) throw new Error(`HTTP ${response.status} for standards auxiliary ${locale}`);
      const raw = await response.json();
      const commentary = commResponse && commResponse.ok ? (await commResponse.json() as Record<string, string[]>) : undefined;
      const normalized: StandardsAuxLocaleFile = { wordMeanings: {}, noteTranslations: {}, examples: {}, commentary };
      if (raw.wordMeanings && raw.noteTranslations && raw.examples) {
        cachedAuxLocaleTranslations[locale] = { ...(raw as StandardsAuxLocaleFile), commentary };
        return cachedAuxLocaleTranslations[locale];
      }
      for (const [key, value] of Object.entries(raw as Record<string, string>)) {
        if (key.startsWith("w:")) normalized.wordMeanings[key.slice(2)] = value;
        else if (key.startsWith("n:")) normalized.noteTranslations[key.slice(2)] = value;
        else {
          const [, articleId, blockIndex, field] = key.split(":", 4);
          if (!articleId || !blockIndex || !field) continue;
          normalized.examples[articleId] ||= {};
          normalized.examples[articleId][blockIndex] ||= {};
          normalized.examples[articleId][blockIndex][field] = value;
        }
      }
      cachedAuxLocaleTranslations[locale] = normalized;
      return normalized;
    })();
  }
  try { return await auxLocaleTranslationRequests[locale]; }
  catch (error) { delete auxLocaleTranslationRequests[locale]; throw error; }
}

async function loadStandardsLocaleTranslation(locale: string): Promise<StandardsLocaleFile> {
  if (cachedLocaleTranslations[locale]) return cachedLocaleTranslations[locale];
  if (!localeTranslationRequests[locale]) {
    localeTranslationRequests[locale] = (async () => {
      const response = await fetch(`/standards/translations/${encodeURIComponent(locale)}.json`);
      if (!response.ok) throw new Error(`HTTP ${response.status} for ${locale}`);
      const data = await response.json() as StandardsLocaleFile;
      const expectedIds = [
        ...Array.from({ length: 26 }, (_, index) => `p1-a${index + 1}`),
        ...Array.from({ length: 30 }, (_, index) => `p2-a${index + 1}`),
      ];
      const ids = Object.keys(data);
      if (ids.length !== expectedIds.length || expectedIds.some((id) => !Object.hasOwn(data, id))) {
        throw new Error(`Expected the complete 56-article set for ${locale}, found ${ids.length} entries`);
      }
      const requiredFields: (keyof StandardArticleTranslation)[] = ["part", "chapter", "title", "rule", "explanation"];
      for (const id of ids) {
        const article = data[id];
        if (!article || requiredFields.some((field) => typeof article[field] !== "string" || !article[field].trim())) {
          throw new Error(`Incomplete translation for ${locale}/${id}`);
        }
      }
      cachedLocaleTranslations[locale] = data;
      return data;
    })();
  }
  try {
    return await localeTranslationRequests[locale];
  } catch (error) {
    delete localeTranslationRequests[locale];
    throw error;
  }
}

function toAnchorLang(loc: string | null | undefined, fallback: AnchorLanguage = "ko"): AnchorLanguage {
  if (!loc) return fallback;
  const lower = loc.toLowerCase().trim();
  if (lower === "zh-tw" || lower === "zt") return "zh-Hant";
  if (lower === "zh-cn" || lower === "zh" || lower === "zs") return "zh-Hans";
  const anchorCode = ANCHOR_LANGUAGES.find(({ code }) => code.toLowerCase() === lower)?.code;
  if (anchorCode) return anchorCode;
  return lower;
}

/** Render beautiful formatted table of standard vs non-standard examples with Meanings */
function RenderExampleTable({
  table,
  firstTransLang,
  secondTransLang,
  isDualMode,
  wordMeanings,
  noteTranslations,
  primaryLang = "ko"
}: {
  table: ExampleTableBlock;
  firstTransLang: AnchorLanguage | null;
  secondTransLang?: AnchorLanguage | null;
  isDualMode: boolean;
  wordMeanings: Record<string, Record<string, string>>;
  noteTranslations: Record<string, Record<string, string>>;
  primaryLang?: AnchorLanguage;
}) {
  const isComparison = table.headers.includes("ㄱ") && table.headers.includes("ㄴ");
  const isMultiStandard = table.headers.includes("복수 표준어");

  const uiBase = UI_TEXTS.ko;
  const headerLocales = Array.from(new Set([
    primaryLang,
    ...(primaryLang === "ko" ? [firstTransLang, secondTransLang] : [secondTransLang]),
  ].filter((locale): locale is AnchorLanguage => !!locale)));
  const renderUiHeader = (key: string) => headerLocales
    .map((locale) => UI_TEXTS[locale]?.[key] as string | undefined)
    .filter((label, index, labels): label is string => !!label && labels.indexOf(label) === index)
    .map((label, index) => <span key={`${key}-${index}`} className={index ? "block text-[11px] font-normal text-slate-400" : ""}>{label}</span>);
  const noteHeaderIndex = table.headers.indexOf("비고");
  const noteHeader = (locale: AnchorLanguage | null | undefined) => locale
    ? table.auxTranslations?.[locale]?.[`h${noteHeaderIndex}`] || UI_TEXTS[locale]?.colNote || null
    : null;
  const noteHeaderLabels = [
    ...headerLocales
      .map((locale) => noteHeader(locale))
      .filter((label): label is string => !!label)
  ].filter((label, index, all) => all.indexOf(label) === index);

  return (
    <div className="space-y-2">
      {table.caption && (() => {
        const cInfo = formatExampleCaption(table.caption, firstTransLang, secondTransLang, isDualMode, primaryLang);
        const translations = table.auxTranslations || {};
        const primaryCaption = primaryLang === "ko" ? (cInfo.base || cInfo.primary) : (translations[primaryLang]?.caption || cInfo.primary);
        const secondaryLocales = primaryLang === "ko" ? [firstTransLang, secondTransLang] : [secondTransLang];
        const captions = [primaryCaption, ...secondaryLocales.map((lang) => lang ? (translations[lang]?.caption || (lang === firstTransLang ? cInfo.secondary : undefined)) : undefined)]
          .filter((value, index, all): value is string => !!value && all.indexOf(value) === index);
        return (
          <div className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 flex-wrap">
            {captions.map((caption, index) => <span key={`${index}-${caption}`} className={index ? "text-xs font-normal text-slate-400 dark:text-slate-500" : ""}>{index ? `· ${caption}` : caption}</span>)}
          </div>
        );
      })()}
      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-slate-100/90 dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700">
            <tr>
              {isComparison ? (
                <>
                  <th scope="col" className="px-3.5 py-2.5 font-bold">
                    {renderUiHeader("colStandard")}
                  </th>
                  <th scope="col" className="px-3.5 py-2.5 font-bold text-indigo-600 dark:text-indigo-400">
                    {renderUiHeader("colMeaning")}
                  </th>
                  <th scope="col" className="px-3.5 py-2.5 font-bold text-slate-500">
                    {renderUiHeader("colNonStandard")}
                  </th>
                  <th scope="col" className="px-3.5 py-2.5 font-bold text-slate-600 dark:text-slate-300">
                    {noteHeaderLabels.map((label, index) => <span key={`${index}-${label}`} className={index === 0 ? "" : index === 1 ? "block text-[11px] font-normal text-slate-400" : "block text-[10px] font-normal text-slate-400/80"}>{label}</span>)}
                  </th>
                </>
              ) : isMultiStandard ? (
                <>
                  <th scope="col" className="px-3.5 py-2.5 font-bold text-indigo-700 dark:text-indigo-300">
                    {renderUiHeader("colMultiStandard")}
                  </th>
                  <th scope="col" className="px-3.5 py-2.5 font-bold text-indigo-600 dark:text-indigo-400">
                    {renderUiHeader("colMeaning")}
                  </th>
                  <th scope="col" className="px-3.5 py-2.5 font-bold text-slate-600 dark:text-slate-300">
                    {noteHeaderLabels.map((label, index) => <span key={`${index}-${label}`} className={index === 0 ? "" : index === 1 ? "block text-[11px] font-normal text-slate-400" : "block text-[10px] font-normal text-slate-400/80"}>{label}</span>)}
                  </th>
                </>
              ) : (
                table.headers.map((h, idx) => (
                  <th key={idx} scope="col" className="px-3.5 py-2.5 font-bold text-slate-700 dark:text-slate-200">
                    {headerLocales.map((locale) => {
                      const label = table.auxTranslations?.[locale]?.[`h${idx}`]
                        || (h === "비고" ? UI_TEXTS[locale]?.colNote : h === "의미" ? UI_TEXTS[locale]?.colMeaning : undefined)
                        || (locale === "ko" ? h : undefined);
                      return label ? <span key={locale} className={locale === primaryLang ? "" : "block text-[11px] font-normal text-slate-400"}>{label}</span> : null;
                    })}
                  </th>
                ))
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
            {table.rows.map((row, rIdx) => {
              if (isComparison) {
                const stdWord = row[0]?.trim() || "";
                const nonStdWord = row[1]?.trim() || "";
                const note = row[2]?.trim() || "";

                const cleanWord = stdWord.replace(/-/g, "").trim();
                const meaningObj = (table as any).meanings?.[stdWord] || wordMeanings[stdWord] || wordMeanings[cleanWord] || null;
                const pMeaning = meaningObj?.ko || "";
                const fMeaning = isDualMode && firstTransLang && meaningObj ? (meaningObj[firstTransLang] || "") : "";
                const sMeaning = secondTransLang && meaningObj ? (meaningObj[secondTransLang] || "") : "";

                const noteObj = (table as any).notesI18n?.[note] || noteTranslations[note] || null;
                const fNoteTrans = isDualMode && firstTransLang && noteObj ? (noteObj[firstTransLang] || "") : "";
                const sNoteTrans = secondTransLang && noteObj ? (noteObj[secondTransLang] || "") : "";

                return (
                  <tr key={rIdx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition">
                    {/* Standard Word */}
                    <td className="px-3.5 py-2.5 align-top font-bold text-slate-900 dark:text-slate-50 text-base sm:text-lg">
                      {formatPhoneticLengthMark(stdWord)}
                    </td>

                    {/* Meaning Column: Primary on Top */}
                    <td className="px-3.5 py-2.5 align-top text-xs text-slate-700 dark:text-slate-300">
                      {primaryLang !== "ko" ? (
                        <div className="space-y-0.5">
                          {fMeaning ? (
                            <div className="font-bold text-indigo-700 dark:text-indigo-300">{fMeaning}</div>
                          ) : pMeaning ? (
                            <div className="font-medium text-slate-800 dark:text-slate-200">{pMeaning}</div>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                          {sMeaning && sMeaning !== fMeaning && (
                            <div className="text-[11px] text-slate-600 dark:text-slate-400 font-medium">{sMeaning}</div>
                          )}
                          {pMeaning && pMeaning !== fMeaning && (
                            <div className="text-[10px] text-slate-400 dark:text-slate-500 font-normal">{pMeaning}</div>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-0.5">
                          {pMeaning ? (
                            <div className="font-bold text-slate-800 dark:text-slate-200">{pMeaning}</div>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                          {fMeaning && fMeaning !== pMeaning && (
                            <div className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">{fMeaning}</div>
                          )}
                          {sMeaning && sMeaning !== pMeaning && sMeaning !== fMeaning && (
                            <div className="text-[10px] text-slate-500 dark:text-slate-400">{sMeaning}</div>
                          )}
                        </div>
                      )}
                    </td>

                    {/* Non-Standard Word (No Line-through) */}
                    <td className="px-3.5 py-2.5 align-top text-xs">
                      {nonStdWord ? (
                        <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-medium">
                          {nonStdWord}
                        </span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>

                    {/* Note Column: Primary on Top */}
                    <td className="px-3.5 py-2.5 align-top text-xs text-slate-600 dark:text-slate-300 whitespace-pre-line">
                      {primaryLang !== "ko" ? (
                        (fNoteTrans || note) ? (
                          <div className="space-y-1">
                            <div className="font-medium text-slate-800 dark:text-slate-200">{fNoteTrans || note}</div>
                            {sNoteTrans && sNoteTrans !== fNoteTrans && (
                              <div className="text-[11px] text-indigo-600 dark:text-indigo-400 bg-indigo-50/60 dark:bg-indigo-950/40 px-2 py-0.5 rounded">
                                {sNoteTrans}
                              </div>
                            )}
                            {note && note !== fNoteTrans && (
                              <div className="text-[10px] text-slate-500 dark:text-slate-400 bg-slate-100/70 dark:bg-slate-800/60 px-2 py-0.5 rounded">
                                {note}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )
                      ) : (
                        note ? (
                          <div className="space-y-1">
                            <div className="text-slate-700 dark:text-slate-200">{note}</div>
                            {fNoteTrans && fNoteTrans !== note && (
                              <div className="text-[11px] text-indigo-600 dark:text-indigo-400 bg-indigo-50/60 dark:bg-indigo-950/40 px-2 py-1 rounded">
                                {fNoteTrans}
                              </div>
                            )}
                            {sNoteTrans && sNoteTrans !== note && sNoteTrans !== fNoteTrans && (
                              <div className="text-[10px] text-slate-600 dark:text-slate-400 bg-slate-100/70 dark:bg-slate-800/60 px-2 py-0.5 rounded">
                                {sNoteTrans}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )
                      )}
                    </td>
                  </tr>
                );
              }

              if (isMultiStandard) {
                const multiWord = row[0]?.trim() || "";
                const note = row[1]?.trim() || "";
                const firstWord = multiWord.split("/")[0].replace(/-/g, "").trim();
                const meaningObj = (table as any).meanings?.[multiWord] || wordMeanings[multiWord] || wordMeanings[firstWord] || null;
                const pMeaning = meaningObj?.ko || "";
                const fMeaning = isDualMode && firstTransLang && meaningObj ? (meaningObj[firstTransLang] || "") : "";
                const sMeaning = secondTransLang && meaningObj ? (meaningObj[secondTransLang] || "") : "";

                const noteObj = (table as any).notesI18n?.[note] || noteTranslations[note] || null;
                const fNoteTrans = isDualMode && firstTransLang && noteObj ? (noteObj[firstTransLang] || "") : "";
                const sNoteTrans = secondTransLang && noteObj ? (noteObj[secondTransLang] || "") : "";

                return (
                  <tr key={rIdx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition">
                    <td className="px-3.5 py-2.5 align-top font-bold text-indigo-700 dark:text-indigo-300">
                      {multiWord}
                    </td>
                    <td className="px-3.5 py-2.5 align-top text-xs text-slate-700 dark:text-slate-300">
                      {pMeaning ? (
                        <div className="space-y-0.5">
                          <div className="font-medium text-slate-800 dark:text-slate-200">{pMeaning}</div>
                          {sMeaning && sMeaning !== pMeaning && (
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">{sMeaning}</div>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-3.5 py-2.5 align-top text-xs text-slate-600 dark:text-slate-300 whitespace-pre-line">
                      {note ? (
                        <div className="space-y-1">
                          <div className="text-slate-700 dark:text-slate-200">{note}</div>
                          {sNoteTrans && sNoteTrans !== note && (
                            <div className="text-[11px] text-indigo-600 dark:text-indigo-400 bg-indigo-50/60 dark:bg-indigo-950/40 px-2 py-1 rounded">
                              {sNoteTrans}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                  </tr>
                );
              }

              // Fallback table row
              return (
                <tr key={rIdx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition">
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="px-3.5 py-2.5 align-top text-slate-700 dark:text-slate-300 text-xs">
                      {cell || "-"}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function RenderExampleList({
  list,
  firstTransLang,
  secondTransLang,
  isDualMode,
  wordMeanings
}: {
  list: ExampleListBlock;
  firstTransLang?: AnchorLanguage | null;
  secondTransLang?: AnchorLanguage | null;
  isDualMode?: boolean;
  wordMeanings?: Record<string, Record<string, string>>;
}) {
  return (
    <div className="space-y-2.5">
      {list.title && !/^\s*\(\d+\)\s*$/.test(list.title) && (() => {
        const cInfo = formatExampleCaption(list.title, firstTransLang, secondTransLang, isDualMode, firstTransLang || "ko");
        return (
          <div className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 flex-wrap">
            <span>{cInfo.primary}</span>
            {cInfo.secondary && cInfo.secondary !== cInfo.primary && (
              <span className="text-xs font-normal text-slate-400 dark:text-slate-500">· {cInfo.secondary}</span>
            )}
            {cInfo.base && cInfo.base !== cInfo.primary && (
              <span className="text-xs font-normal text-slate-400 dark:text-slate-500">· {cInfo.base}</span>
            )}
          </div>
        );
      })()}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
        {list.items.map((rawItem, idx) => {
          const item = formatPhoneticLengthMark(rawItem);
          const match = item.match(/^([^\[\]]+)(\[[^\[\]]+\])(.*)$/);
          if (match) {
            const [, word, pron, rest] = match;
            const trimmedWord = word.trim();
            const fMeaning = (isDualMode && firstTransLang && wordMeanings) ? wordMeanings[trimmedWord]?.[firstTransLang] : null;
            const sMeaning = (secondTransLang && wordMeanings) ? wordMeanings[trimmedWord]?.[secondTransLang] : null;
            return (
              <div
                key={idx}
                className="droplet-card flex flex-col justify-between gap-1.5 px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 shadow-2xs transition hover:border-indigo-200 dark:hover:border-indigo-800"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-50 tracking-tight">{trimmedWord}</span>
                  <span className="px-2.5 py-1 rounded-md bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 font-bold text-sm sm:text-base border border-indigo-200/80 dark:border-indigo-800/80 shadow-2xs tracking-tight">
                    {formatPhoneticLengthMark(pron)}
                  </span>
                </div>
                {fMeaning && (
                  <div className="text-xs text-indigo-600 dark:text-indigo-400 font-normal pt-1 border-t border-slate-100 dark:border-slate-700/60 leading-snug">
                    {fMeaning}
                  </div>
                )}
                {sMeaning && sMeaning !== fMeaning && (
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-normal pt-0.5 leading-snug">
                    {sMeaning}
                  </div>
                )}
                {rest && <span className="text-xs text-slate-400">{rest}</span>}
              </div>
            );
          }
          const trimmedItem = item.trim();
          const fMeaning = (isDualMode && firstTransLang && wordMeanings) ? wordMeanings[trimmedItem]?.[firstTransLang] : null;
          const sMeaning = (secondTransLang && wordMeanings) ? wordMeanings[trimmedItem]?.[secondTransLang] : null;
          return (
            <div
              key={idx}
              className="droplet-card px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 shadow-2xs space-y-1.5"
            >
              <div className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100">{trimmedItem}</div>
              {fMeaning && (
                <div className="text-xs text-indigo-600 dark:text-indigo-400 font-normal pt-1 border-t border-slate-100 dark:border-slate-700/60 leading-snug">
                  {fMeaning}
                </div>
              )}
              {sMeaning && sMeaning !== fMeaning && (
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-normal pt-0.5 leading-snug">
                  {sMeaning}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Render formatted explanatory callout with bilingual translation support */
function RenderExampleText({
  text,
  firstTransLang,
  secondTransLang,
  isDualMode,
  noteTranslations,
  primaryLang = "ko"
}: {
  text: ExampleTextBlock;
  firstTransLang: AnchorLanguage | null;
  secondTransLang?: AnchorLanguage | null;
  isDualMode: boolean;
  noteTranslations?: Record<string, Record<string, string>>;
  primaryLang?: AnchorLanguage;
}) {
  const trimmed = text.content?.trim() || "";
  if (/^\(\d+\)$/.test(trimmed)) {
    return null;
  }

  const exampleTranslations = (text as any).auxTranslations as Record<string, { content?: string }> | undefined;
  const fNoteTrans = (isDualMode && firstTransLang) ? (exampleTranslations?.[firstTransLang]?.content || noteTranslations?.[trimmed]?.[firstTransLang] || null) : null;
  const sNoteTrans = secondTransLang ? (exampleTranslations?.[secondTransLang]?.content || noteTranslations?.[trimmed]?.[secondTransLang] || null) : null;
  const orderedText = primaryLang !== "ko"
    ? [fNoteTrans, sNoteTrans, trimmed].filter((value, index, all): value is string => !!value && all.indexOf(value) === index)
    : [trimmed, fNoteTrans, sNoteTrans].filter((value, index, all): value is string => !!value && all.indexOf(value) === index);

  return (
    <div className="p-3.5 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 space-y-1.5 leading-relaxed">
      {orderedText.map((value, index) => (
        <div key={`${index}-${value}`} className={index === 0 ? "text-xs sm:text-sm font-medium text-indigo-950 dark:text-indigo-200" : "text-[11px] text-slate-600 dark:text-slate-400 pt-0.5"}>
          {formatPhoneticLengthMark(value)}
        </div>
      ))}
    </div>
  );
}

function RenderFormattedCommentary({
  text,
  isSecondary = false
}: {
  text: string;
  isSecondary?: boolean;
}) {
  if (!text) return null;

  // Format vowel length marks to Unicode U+02D0 (ː) tightly without extra spacing
  const cleanText = formatPhoneticLengthMark(text);

  // Check if text contains a markdown table
  if (cleanText.includes("|") && cleanText.includes(String.fromCharCode(10) + "|")) {
    const lines = cleanText.split(String.fromCharCode(10));
    const preTableLines: string[] = [];
    const tableLines: string[] = [];
    let inTable = false;

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
        inTable = true;
        tableLines.push(trimmed);
      } else if (!inTable) {
        preTableLines.push(line);
      }
    }

    if (tableLines.length >= 2) {
      const headerLine = tableLines[0];
      const headers = headerLine.split("|").slice(1, -1).map(h => h.trim());
      // Skip delimiter row (tableLines[1])
      const rowLines = tableLines.slice(2);
      const rows = rowLines.map(r => r.split("|").slice(1, -1).map(c => c.trim()));
      const introText = preTableLines.join(" ").trim();

      return (
        <div className="space-y-3">
          {introText && (
            <p className={isSecondary
              ? "text-sm sm:text-base font-normal text-slate-600 dark:text-slate-300 leading-relaxed"
              : "text-base sm:text-lg font-normal text-slate-800 dark:text-slate-100 leading-relaxed"
            }>
              {introText}
            </p>
          )}

          <div className="overflow-x-auto rounded-xl border border-amber-300/70 dark:border-amber-800/60 bg-white/95 dark:bg-slate-900/90 shadow-xs my-2">
            <table className="min-w-full text-xs sm:text-sm divide-y divide-amber-200 dark:divide-amber-800/60">
              <thead className="bg-amber-100/70 dark:bg-amber-950/70 text-slate-800 dark:text-slate-100 font-bold">
                <tr>
                  {headers.map((h, i) => (
                    <th key={i} className="px-3 py-2.5 text-center first:text-left whitespace-nowrap border-r border-amber-200/50 dark:border-amber-800/40 last:border-r-0">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-100 dark:divide-amber-900/40">
                {rows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-amber-50/50 dark:hover:bg-amber-950/30 transition-colors">
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className={`px-3 py-2 text-center first:text-left border-r border-amber-100 dark:border-amber-900/30 last:border-r-0 ${
                          cIdx === 0
                            ? "font-semibold text-slate-700 dark:text-slate-300 bg-amber-50/30 dark:bg-amber-950/20"
                            : cell === "-"
                            ? "text-slate-300 dark:text-slate-600"
                            : "font-bold text-indigo-600 dark:text-indigo-400 text-sm sm:text-base tracking-tight"
                        }`}
                      >
                        {formatPhoneticLengthMark(cell.replace(/\*\*/g, ""))}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    }
  }

  // Standard paragraph rendering
  return (
    <p className={isSecondary
      ? "text-sm sm:text-base font-normal text-slate-600 dark:text-slate-300 leading-relaxed"
      : "text-base sm:text-lg font-normal text-slate-800 dark:text-slate-100 leading-relaxed"
    }>
      {cleanText}
    </p>
  );
}

const cleanTabTitle = (label: string, count: number) => {
  const clean = label.replace(/\s*\(\d+\)/g, "").trim();
  return `${clean} (${count})`;
};

const stripTabCount = (label: string) => {
  return label.replace(/\s*\(\d+\)/g, "").trim();
};

export function KoreanStandardsView() {
  const { locale, secondaryLocale, secondaryLocales, isBilingual } = useLearner();

  // Load articles & dictionary via static asset fetch to keep Worker code size under Cloudflare limit
  const [articles, setArticles] = useState<StandardArticle[]>(() => cachedArticles || []);
  const [wordMeanings, setWordMeanings] = useState<Record<string, Record<string, string>>>(() => cachedMeanings || {});
  const [noteTranslations, setNoteTranslations] = useState<Record<string, Record<string, string>>>(() => cachedNotes || {});
  const [commentaryParagraphs, setCommentaryParagraphs] = useState<Record<string, Array<Record<string, string>>>>(() => cachedParagraphs || {});
  const [localeTranslations, setLocaleTranslations] = useState<Record<string, StandardsLocaleFile>>(() => cachedLocaleTranslations);
  const [auxLocaleTranslations, setAuxLocaleTranslations] = useState<Record<string, StandardsAuxLocaleFile>>(() => cachedAuxLocaleTranslations);
  const [loading, setLoading] = useState<boolean>(!cachedArticles);
  const [localeAssetsLoading, setLocaleAssetsLoading] = useState<boolean>(() =>
    locale !== "ko" || (secondaryLocales ?? []).some((code) => code !== "ko"),
  );

  useEffect(() => {
    let active = true;

    const loadData = async () => {
      try {
        if (!cachedArticles) {
          const res = await fetch("/standards/korean_norms_anchor.json");
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data: StandardArticle[] = await res.json();
          cachedArticles = data;
          if (active) setArticles(data);
        } else if (active) {
          setArticles(cachedArticles);
        }

        if (!cachedMeanings) {
          const mRes = await fetch("/standards/word_meanings.json");
          if (mRes.ok) {
            const mData = await mRes.json();
            cachedMeanings = mData;
            if (active) setWordMeanings(mData);
          }
        } else if (active) {
          setWordMeanings(cachedMeanings);
        }

        if (!cachedNotes) {
          const nRes = await fetch("/standards/note_translations.json");
          if (nRes.ok) {
            const nData = await nRes.json();
            cachedNotes = nData;
            if (active) setNoteTranslations(nData);
          }
        } else if (active) {
          setNoteTranslations(cachedNotes);
        }

        if (!cachedParagraphs) {
          const pRes = await fetch("/standards/commentary_paragraphs.json");
          if (pRes.ok) {
            const pData = await pRes.json();
            cachedParagraphs = pData;
            if (active) setCommentaryParagraphs(pData);
          }
        } else if (active) {
          setCommentaryParagraphs(cachedParagraphs);
        }
      } catch (err) {
        console.error("Failed to load standards assets:", err);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadData();

    return () => {
      active = false;
    };
  }, []);

  // Client-side synchronized secondary locales to handle dynamic changes from header popover
  const [clientSec, setClientSec] = useState(() => getClientSecondaryLocales());

  useEffect(() => {
    setClientSec(getClientSecondaryLocales());
    const handleSync = () => {
      setClientSec(getClientSecondaryLocales());
    };
    window.addEventListener("life_help_secondary_locale_change", handleSync);
    window.addEventListener("life_help_display_mode_change", handleSync);
    window.addEventListener("storage", handleSync);
    window.addEventListener("popstate", handleSync);
    return () => {
      window.removeEventListener("life_help_secondary_locale_change", handleSync);
      window.removeEventListener("life_help_display_mode_change", handleSync);
      window.removeEventListener("storage", handleSync);
      window.removeEventListener("popstate", handleSync);
    };
  }, []);

  // Primary language (current interface locale)
  const primaryLang: AnchorLanguage = useMemo(() => {
    return toAnchorLang(locale, "ko");
  }, [locale]);

  // Active secondary languages selected by user (supports multiple selected languages e.g. + 4개 언어)
  const activeSecondaryLocales: AnchorLanguage[] = useMemo(() => {
    const isAnchorCode = (c: string): c is AnchorLanguage => ANCHOR_LANGUAGES.some(a => a.code === c);
    const rawList: string[] = [];
    if (clientSec.secondaryLocales && clientSec.secondaryLocales.length > 0) {
      rawList.push(...clientSec.secondaryLocales);
    } else if (clientSec.secondaryLocale) {
      rawList.push(clientSec.secondaryLocale);
    } else if (secondaryLocales && secondaryLocales.length > 0) {
      rawList.push(...secondaryLocales);
    } else if (secondaryLocale) {
      rawList.push(secondaryLocale);
    }

    const unique: AnchorLanguage[] = [];
    for (const loc of rawList) {
      const parsed = toAnchorLang(loc, "");
      if (parsed && parsed !== primaryLang && isAnchorCode(parsed) && !unique.includes(parsed)) {
        unique.push(parsed);
      }
    }
    return unique;
  }, [clientSec, secondaryLocales, secondaryLocale, primaryLang]);

  // Secondary language (primary secondary language for single fallback)
  const secondaryLang: AnchorLanguage = useMemo(() => {
    if (activeSecondaryLocales.length > 0) {
      return activeSecondaryLocales[0];
    }
    return primaryLang === "ko" ? "" : "ko";
  }, [activeSecondaryLocales, primaryLang]);

  // Bilingual mode enabled check
  const showBilingual: boolean = useMemo(() => {
    if (activeSecondaryLocales.length > 0) return true;
    if (clientSec.isBilingual || clientSec.displayMode === "bilingual" || isBilingual) {
      return true;
    }
    return false;
  }, [activeSecondaryLocales, clientSec, isBilingual]);

  // Primary translation language:
  // If primary is not Korean (e.g. Vietnamese learner mode), first translation is that foreign language.
  // If primary is Korean and bilingual is enabled, first translation is the chosen secondary language.
  const firstTransLang = useMemo<AnchorLanguage | null>(() => {
    if (primaryLang !== "ko") return primaryLang;
    if (showBilingual && activeSecondaryLocales.length > 0) return activeSecondaryLocales[0];
    return null;
  }, [primaryLang, showBilingual, activeSecondaryLocales]);

  // Secondary translation language:
  // When primary locale is a foreign language (e.g. 'en') and a secondary foreign language is selected (e.g. 'vi'),
  // render secondary foreign translation underneath the primary translation.
  const secondTransLang = useMemo<AnchorLanguage | null>(() => {
    if (primaryLang !== "ko" && showBilingual && activeSecondaryLocales.length > 0) {
      const found = activeSecondaryLocales.find(l => l !== primaryLang && l !== "ko");
      return found || null;
    }
    if (primaryLang === "ko" && showBilingual && activeSecondaryLocales.length > 1) {
      return activeSecondaryLocales[1];
    }
    return null;
  }, [primaryLang, showBilingual, activeSecondaryLocales]);

  const targetLang = firstTransLang;
  const isDualMode = Boolean(firstTransLang && firstTransLang !== "ko");
  const isTriMode = Boolean(secondTransLang && secondTransLang !== "ko");

  // The 79 additional locales are standalone static files. Load only the selected language(s),
  // then overlay their article fields on the canonical anchor without mutating the shared cache.
  useEffect(() => {
    let active = true;
    const requested = [...new Set([firstTransLang, secondTransLang].filter((code): code is AnchorLanguage => !!code && code !== "ko"))];
    const anchorCodes = new Set(ANCHOR_LANGUAGES.map(({ code }) => code));
    const articleLocalePromises = requested.filter((code) => !anchorCodes.has(code))
      .map(async (code) => [code, await loadStandardsLocaleTranslation(code)] as const);
    const auxLocalePromises = requested.filter((code) => !["ko", "vi", "en", "ja", "zh-Hans", "zh-Hant"].includes(code))
      .map(async (code) => [code, await loadStandardsAuxTranslation(code)] as const);
    setLocaleAssetsLoading(requested.length > 0);
    Promise.all([Promise.all(articleLocalePromises), Promise.all(auxLocalePromises)])
      .then(([articleEntries, auxEntries]) => {
        if (!active) return;
        if (articleEntries.length) setLocaleTranslations((current) => ({ ...current, ...Object.fromEntries(articleEntries) }));
        if (auxEntries.length) setAuxLocaleTranslations((current) => ({ ...current, ...Object.fromEntries(auxEntries) }));
      })
      .catch((error) => console.error("Failed to load selected standards translations:", error))
      .finally(() => { if (active) setLocaleAssetsLoading(false); });
    return () => { active = false; };
  }, [firstTransLang, secondTransLang]);

  const mergedWordMeanings = useMemo(() => {
    const merged = { ...wordMeanings };
    for (const [locale, aux] of Object.entries(auxLocaleTranslations)) for (const [word, value] of Object.entries(aux.wordMeanings)) {
      merged[word] = { ...(merged[word] || {}), [locale]: value };
    }
    return merged;
  }, [wordMeanings, auxLocaleTranslations]);
  const mergedNoteTranslations = useMemo(() => {
    const merged = { ...noteTranslations };
    for (const [locale, aux] of Object.entries(auxLocaleTranslations)) for (const [note, value] of Object.entries(aux.noteTranslations)) {
      merged[note] = { ...(merged[note] || {}), [locale]: value };
    }
    return merged;
  }, [noteTranslations, auxLocaleTranslations]);

  const mergedCommentaryParagraphs = useMemo(() => {
    const merged: Record<string, Array<Record<string, string>>> = {};
    for (const [artId, list] of Object.entries(commentaryParagraphs)) {
      merged[artId] = list.map((p) => ({ ...p }));
    }
    for (const [locale, aux] of Object.entries(auxLocaleTranslations)) {
      if (!aux.commentary) continue;
      for (const [artId, paras] of Object.entries(aux.commentary)) {
        if (!merged[artId]) continue;
        paras.forEach((txt, idx) => {
          if (merged[artId][idx] && txt) merged[artId][idx][locale] = txt;
        });
      }
    }
    return merged;
  }, [commentaryParagraphs, auxLocaleTranslations]);

  const articlesForDisplay = useMemo(() => {
    return articles.map((article) => {
      let i18n = article.i18n;
      for (const [locale, file] of Object.entries(localeTranslations)) {
        const translation = file[article.id];
        if (!translation) continue;
        if (i18n === article.i18n) i18n = { ...article.i18n };
        i18n[locale] = translation;
      }
      let structuredExamples = article.structuredExamples;
      for (const [locale, aux] of Object.entries(auxLocaleTranslations)) {
        const articleExamples = aux.examples[article.id];
        if (!articleExamples || !structuredExamples) continue;
        structuredExamples = structuredExamples.map((block, index) => {
          const fields = articleExamples[String(index)];
          if (!fields) return block;
          return { ...block, auxTranslations: { ...((block as any).auxTranslations || {}), [locale]: fields } } as typeof block;
        });
      }
      return i18n === article.i18n && structuredExamples === article.structuredExamples ? article : { ...article, i18n, structuredExamples };
    });
  }, [articles, localeTranslations, auxLocaleTranslations]);

  // In-page secondary language switcher helper
  const setSecondaryLanguage = (lang: AnchorLanguage | "off") => {
    if (lang === "off") {
      try {
        localStorage.setItem("life_help_display_mode", "monolingual");
        localStorage.removeItem("life_help_secondary_locale");
        localStorage.setItem("life_help_secondary_locales", JSON.stringify([]));
      } catch {}
      window.dispatchEvent(new Event("life_help_display_mode_change"));
      window.dispatchEvent(new Event("life_help_secondary_locale_change"));
      setClientSec(prev => ({
        ...prev,
        isBilingual: false,
        displayMode: "monolingual",
        secondaryLocale: null,
        secondaryLocales: []
      }));
    } else {
      try {
        localStorage.setItem("life_help_display_mode", "bilingual");
        localStorage.setItem("life_help_secondary_locale", lang);
        localStorage.setItem("life_help_secondary_locales", JSON.stringify([lang]));
      } catch {}
      window.dispatchEvent(new Event("life_help_display_mode_change"));
      window.dispatchEvent(new Event("life_help_secondary_locale_change"));
      setClientSec(prev => ({
        ...prev,
        isBilingual: true,
        displayMode: "bilingual",
        secondaryLocale: lang,
        secondaryLocales: [lang]
      }));
    }
  };

  // Always keep Korean base text prominent, with target language translation underneath
  const uiBase = UI_TEXTS.ko;
  const uiPrimary = UI_TEXTS[primaryLang] || UI_TEXTS.en || uiBase;
  const uiFirst = firstTransLang ? (UI_TEXTS[firstTransLang] || null) : null;
  const uiSecond = secondTransLang ? (UI_TEXTS[secondTransLang] || null) : null;
  const uiTarget = uiFirst;

  // Search & Filter State
  const [selectedPart, setSelectedPart] = useState<"all" | 1 | 2>("all");
  const [selectedChapter, setSelectedChapter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedArticles, setExpandedArticles] = useState<Record<string, boolean>>({});

  const toggleArticle = (id: string) => {
    setExpandedArticles((prev) => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  // Available chapters for filter dropdown
  const availableChapters = useMemo(() => {
    const chapters = new Map<string, string>();
    for (const art of articles) {
      if (selectedPart === "all" || art.partNum === selectedPart) {
        const ch = art.i18n.ko.chapter;
        const number = ch.match(/^제(\d+)장/)?.[1];
        if (ch && number) chapters.set(`p${art.partNum}c${number}`, ch);
      }
    }
    return Array.from(chapters, ([key, source]) => ({ key, source }));
  }, [selectedPart, articles]);

  // Filtered articles
  const filteredArticles = useMemo(() => {
    return articlesForDisplay.filter((art) => {
      if (selectedPart !== "all" && art.partNum !== selectedPart) {
        return false;
      }
      const chapterNumber = art.i18n.ko.chapter.match(/^제(\d+)장/)?.[1];
      if (selectedChapter !== "all" && `p${art.partNum}c${chapterNumber}` !== selectedChapter) {
        return false;
      }
      if (!searchQuery.trim()) {
        return true;
      }

      const q = searchQuery.toLowerCase().trim();
      const numMatch = art.articleNum.toString() === q || `제${art.articleNum}항`.includes(q);
      if (numMatch) return true;

      const koTrans = art.i18n.ko;
      const targetTrans = targetLang ? art.i18n[targetLang] : null;

      const ruleMatch = (koTrans?.rule && koTrans.rule.toLowerCase().includes(q)) ||
        (targetTrans?.rule && targetTrans.rule.toLowerCase().includes(q));
      if (ruleMatch) return true;

      const titleMatch = (koTrans?.title && koTrans.title.toLowerCase().includes(q)) ||
        (targetTrans?.title && targetTrans.title.toLowerCase().includes(q));
      if (titleMatch) return true;

      const expMatch = (koTrans?.explanation && koTrans.explanation.toLowerCase().includes(q)) ||
        (targetTrans?.explanation && targetTrans.explanation.toLowerCase().includes(q));
      if (expMatch) return true;

      return false;
    });
  }, [selectedPart, selectedChapter, searchQuery, articlesForDisplay, targetLang]);



  if (loading || localeAssetsLoading) {
    return (
      <div className="max-w-[1040px] mx-auto px-3 sm:px-4 py-12 flex flex-col items-center justify-center space-y-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
        <p className="text-sm text-slate-500 font-medium">{UI_TEXTS[primaryLang]?.loading || UI_TEXTS.en.loading}</p>
      </div>
    );
  }

  return (
    <div className="max-w-[1040px] mx-auto px-3 sm:px-4 pt-1 sm:pt-2 pb-36 sm:pb-40 space-y-4 sm:space-y-6 font-sans antialiased text-slate-800 dark:text-slate-100">
      {/* Header Banner - LIFE.HELP Droplet Banner Design Code with Authentic Hunminjeongeum Woodblock Background */}
      <div className="droplet-banner relative overflow-hidden border border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 p-6 sm:p-8 space-y-4 shadow-sm">
        <KoreanTraditionalPattern type="hunminjeongeum" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 text-xs font-bold border border-indigo-200 dark:border-indigo-800 shadow-2xs">
              <span>📜</span>
              <span>{UI_TEXTS[primaryLang]?.badge || UI_TEXTS.en.badge}</span>
            </div>
            {/* Title: Primary on Top, Bilingual Underneath, Korean Reference */}
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 dark:text-slate-50 tracking-tight leading-snug">
              {primaryLang !== "ko" && uiPrimary.title ? (
                <>
                  <span>{uiPrimary.title}</span>
                  {showBilingual && activeSecondaryLocales.filter(l => l !== primaryLang).map((secL) => {
                    const t = UI_TEXTS[secL];
                    if (!t?.title || t.title === uiPrimary.title) return null;
                    return (
                      <span key={secL} className="block mt-1 text-lg sm:text-xl lg:text-2xl font-bold text-indigo-700 dark:text-indigo-400">
                        {t.title}
                      </span>
                    );
                  })}
                  {showBilingual && activeSecondaryLocales.includes("ko") && (
                    <span className="block mt-1 text-sm sm:text-base font-semibold text-slate-500 dark:text-slate-400">
                      {uiBase.title}
                    </span>
                  )}
                </>
              ) : (
                <>
                  <span>{uiBase.title}</span>
                  {showBilingual && activeSecondaryLocales.map((secL) => {
                    const t = UI_TEXTS[secL];
                    if (!t?.title || t.title === uiBase.title) return null;
                    return (
                      <span key={secL} className="block mt-1 text-lg sm:text-xl lg:text-2xl font-bold text-indigo-700 dark:text-indigo-400">
                        {t.title}
                      </span>
                    );
                  })}
                </>
              )}
            </h1>

            {/* Subtitle: Primary on Top, Bilingual Underneath, Korean Reference */}
            <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-3xl leading-relaxed space-y-1">
              {primaryLang !== "ko" && uiPrimary.subtitle ? (
                <>
                  <p>{uiPrimary.subtitle}</p>
                  {showBilingual && activeSecondaryLocales.filter(l => l !== primaryLang).map((secL) => {
                    const t = UI_TEXTS[secL];
                    if (!t?.subtitle || t.subtitle === uiPrimary.subtitle) return null;
                    return (
                      <p key={secL} className="text-indigo-600 dark:text-indigo-400 font-medium">
                        {t.subtitle}
                      </p>
                    );
                  })}
                  {showBilingual && activeSecondaryLocales.includes("ko") && (
                    <p className="text-slate-500 dark:text-slate-400 text-xs">{uiBase.subtitle}</p>
                  )}
                </>
              ) : (
                <>
                  <p>{uiBase.subtitle}</p>
                  {showBilingual && activeSecondaryLocales.map((secL) => {
                    const t = UI_TEXTS[secL];
                    if (!t?.subtitle || t.subtitle === uiBase.subtitle) return null;
                    return (
                      <p key={secL} className="text-indigo-600 dark:text-indigo-400 font-medium">
                        {t.subtitle}
                      </p>
                    );
                  })}
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Controls Bar - LIFE.HELP Droplet Card & Uniform Height / Font */}
      <div className="droplet-card p-3 sm:p-4 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5">
          {/* Part Filter Tabs: Uniform h-10, text-xs, font-bold */}
          <div className="h-10 droplet-card flex items-center p-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0">
            <button
              type="button"
              onClick={() => { setSelectedPart("all"); setSelectedChapter("all"); }}
              className={`h-full px-3 inline-flex items-center justify-center text-xs font-bold droplet-btn transition whitespace-nowrap ${
                selectedPart === "all"
                  ? "bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              <span>{cleanTabTitle(primaryLang === "ko" ? uiBase.allArticles : (uiPrimary.allArticles || uiBase.allArticles), 56)}</span>
            </button>
            <button
              type="button"
              onClick={() => { setSelectedPart(1); setSelectedChapter("all"); }}
              className={`h-full px-3 inline-flex items-center justify-center text-xs font-bold droplet-btn transition whitespace-nowrap ${
                selectedPart === 1
                  ? "bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              <span>{cleanTabTitle(primaryLang === "ko" ? uiBase.part1Tab : (uiPrimary.part1Tab || uiBase.part1Tab), 26)}</span>
            </button>
            <button
              type="button"
              onClick={() => { setSelectedPart(2); setSelectedChapter("all"); }}
              className={`h-full px-3 inline-flex items-center justify-center text-xs font-bold droplet-btn transition whitespace-nowrap ${
                selectedPart === 2
                  ? "bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              <span>{cleanTabTitle(primaryLang === "ko" ? uiBase.part2Tab : (uiPrimary.part2Tab || uiBase.part2Tab), 30)}</span>
            </button>
          </div>

          {/* Chapter Selector Dropdown: Uniform h-10, text-xs, font-bold */}
          <div className="flex-1 min-w-[180px]">
            <select
              value={selectedChapter}
              onChange={(e) => setSelectedChapter(e.target.value)}
              className="h-10 w-full droplet-card text-xs font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="all">
                {primaryLang === "ko" ? uiBase.allChapters : (uiPrimary.allChapters || uiBase.allChapters)}
                {isDualMode && uiTarget && uiTarget.allChapters !== (uiPrimary.allChapters || uiBase.allChapters) ? ` (${uiTarget.allChapters})` : ""}
              </option>
              {availableChapters.map(({ key, source }) => {
                const trPrimary = primaryLang !== "ko" ? (UI_TEXTS[primaryLang]?.chapters?.[key] || source) : (showBilingual && activeSecondaryLocales.includes("ko") ? source : UI_TEXTS.ko.chapters[key] || source);
                const secondaryChapterLang = primaryLang === "ko" ? firstTransLang : secondTransLang;
                const trTarget = secondaryChapterLang ? (UI_TEXTS[secondaryChapterLang]?.chapters?.[key] || null) : null;
                const label = isDualMode && trTarget && trTarget !== trPrimary ? `${trPrimary} (${trTarget})` : trPrimary;
                return (
                  <option key={key} value={key}>
                    {label}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Search Input: Uniform h-10, text-xs, font-bold */}
          <div className="flex-1 min-w-[200px]">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={primaryLang === "ko" ? (isDualMode && uiTarget && uiTarget.searchPlaceholder !== uiBase.searchPlaceholder ? `${uiBase.searchPlaceholder} (${uiTarget.searchPlaceholder})` : uiBase.searchPlaceholder) : (uiPrimary.searchPlaceholder || uiBase.searchPlaceholder)}
              className="h-10 w-full droplet-card text-xs font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>


        </div>
      </div>


      {/* Main Articles List */}
      <main className="space-y-6 sm:space-y-8">
        <div className="space-y-6">
          {filteredArticles.length === 0 ? (
            <div className="text-center py-12 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 space-y-3">
              <div className="text-3xl">🔍</div>
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
                {uiPrimary.noMatchTitle}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {uiPrimary.noMatchDesc}
              </p>
              <button
                type="button"
                onClick={() => { setSelectedPart("all"); setSelectedChapter("all"); setSearchQuery(""); }}
                className="mt-2 px-4 py-1.5 text-xs font-semibold text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 rounded-lg transition"
              >
                {uiPrimary.resetFilter}
              </button>
            </div>
          ) : (
            filteredArticles.map((art) => {
              const koTrans = art.i18n.ko;
              const firstTrans = firstTransLang ? (art.i18n[firstTransLang] || null) : null;
              const secondTrans = secondTransLang ? (art.i18n[secondTransLang] || null) : null;
              const targetTrans = firstTrans;
              const validStructured = (art.structuredExamples || []).filter(
                (b) => !(b.type === "text" && /^\s*\(\d+\)\s*$/.test(b.content || ""))
              );
              const hasStructured = validStructured.length > 0;
              const hasDetails = (art.details && art.details.length > 0) || hasStructured;
              const isPart1 = art.partNum === 1;

              const isArticleExpanded = !!expandedArticles[art.id];
              return (
                <article
                  key={art.id}
                  id={art.id}
                  className="droplet-card bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs hover:shadow-md transition-shadow duration-200 overflow-hidden"
                >
                  {/* Article Clickable Header Area */}
                  <div
                    onClick={() => toggleArticle(art.id)}
                    className="p-5 sm:p-6 space-y-4 cursor-pointer hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition select-none"
                    role="button"
                    tabIndex={0}
                    aria-expanded={isArticleExpanded}
                    onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleArticle(art.id); } }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {/* Part Badge with Primary on Top */}
                        <div className={`px-2.5 py-0.5 rounded-full text-xs font-bold flex items-center gap-1.5 flex-wrap ${
                          isPart1
                            ? "bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800"
                            : "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                        }`}>
                          <span>{primaryLang !== "ko" ? (firstTrans?.part || stripTabCount(isPart1 ? (uiPrimary.part1Tab || uiBase.part1Tab) : (uiPrimary.part2Tab || uiBase.part2Tab))) : (koTrans?.part || (isPart1 ? "제1부 사정 원칙" : "제2부 표준 발음법"))}</span>
                          {secondTransLang && secondTrans?.part && (
                            <span className="opacity-80 font-medium text-[11px]">· {secondTrans.part}</span>
                          )}
                          {primaryLang !== "ko" && showBilingual && activeSecondaryLocales.includes("ko") && koTrans?.part && (
                            <span className="opacity-60 font-normal text-[10px]">· {koTrans.part}</span>
                          )}
                        </div>

                        {/* Chapter Badge */}
                        {(primaryLang !== "ko" ? (firstTrans?.chapter || koTrans?.chapter) : koTrans?.chapter) && (
                          <div className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 flex-wrap">
                            <span>{primaryLang !== "ko" ? (firstTrans?.chapter || koTrans?.chapter) : koTrans?.chapter}</span>
                            {secondTransLang && secondTrans?.chapter && (
                              <span className="opacity-80 font-medium text-[11px] text-slate-500">· {secondTrans.chapter}</span>
                            )}
                            {primaryLang !== "ko" && showBilingual && activeSecondaryLocales.includes("ko") && koTrans?.chapter && (
                              <span className="opacity-60 font-normal text-[10px] text-slate-400">· {koTrans.chapter}</span>
                            )}
                          </div>
                        )}

                        {/* Section Badge */}
                        {(primaryLang !== "ko" ? (firstTrans?.section || koTrans?.section) : koTrans?.section) && (
                          <div className="px-2 py-0.5 rounded-md bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 text-xs font-medium border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 flex-wrap">
                            <span>{primaryLang !== "ko" ? (firstTrans?.section || koTrans?.section) : koTrans?.section}</span>
                            {secondTransLang && secondTrans?.section && (
                              <span className="opacity-80 font-medium text-[11px] text-slate-400">· {secondTrans.section}</span>
                            )}
                            {primaryLang !== "ko" && showBilingual && activeSecondaryLocales.includes("ko") && koTrans?.section && (
                              <span className="opacity-60 font-normal text-[10px] text-slate-400">· {koTrans.section}</span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Article ID & Accordion Indicator */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-bold transition ${isArticleExpanded ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}`}>
                          {isArticleExpanded ? (uiPrimary.collapseArticle || "Collapse") : (uiPrimary.expandArticle || "Expand")}
                        </span>
                        <span className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 px-2 py-0.5 rounded">
                          {primaryLang !== "ko" ? (firstTrans?.title || `Article ${art.articleNum}`) : (koTrans?.title || `제${art.articleNum}항`)}
                        </span>
                        {secondTransLang && secondTrans?.title && (
                          <span className="text-[11px] font-mono font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/30 px-1.5 py-0.5 rounded border border-indigo-100 dark:border-indigo-900/50">
                            {secondTrans.title}
                          </span>
                        )}
                        {primaryLang !== "ko" && showBilingual && activeSecondaryLocales.includes("ko") && koTrans?.title && (
                          <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                            {koTrans.title}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Rule Text: Primary Language on Top, Bilingual Underneath */}
                    <div className="pt-1">
                      <div className="flex items-start gap-3">
                        <span className="text-lg font-bold text-indigo-600 dark:text-indigo-400 select-none">
                          §
                        </span>
                        <div className="flex-1 space-y-2">
                          {primaryLang !== "ko" ? (
                            <>
                              {/* Layer 1: Main (Primary) Language ON TOP */}
                              <div className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-50 leading-snug tracking-tight">
                                {formatPhoneticLengthMark(firstTrans?.rule || koTrans?.rule || "")}
                              </div>
                              {/* Layer 2: Korean ALWAYS directly underneath */}
                              {koTrans?.rule && showBilingual && activeSecondaryLocales.includes("ko") && (
                                <div className="pt-2">
                                  <div className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 bg-indigo-50/50 dark:bg-indigo-950/40 p-3 rounded-lg border border-indigo-100 dark:border-indigo-900/40 leading-relaxed">
                                    <span className="font-bold text-indigo-700 dark:text-indigo-300 mr-1.5">{uiPrimary.koreanSourceLabel || "Korean Original:"}</span>
                                    {formatPhoneticLengthMark(koTrans.rule)}
                                  </div>
                                </div>
                              )}
                              {/* Layer 3: Secondary Language (if selected and not Korean) */}
                              {secondTransLang && secondTransLang !== "ko" && secondTrans?.rule && secondTrans.rule !== firstTrans?.rule && (
                                <div className="text-sm sm:text-base font-semibold text-indigo-700 dark:text-indigo-300 pt-1.5 border-t border-slate-100 dark:border-slate-800 leading-snug">
                                  {formatPhoneticLengthMark(secondTrans.rule)}
                                </div>
                              )}
                            </>
                          ) : (
                            <>
                              {/* Korean Rule ON TOP */}
                              <div className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-50 leading-snug tracking-tight">
                                {formatPhoneticLengthMark(koTrans?.rule || "")}
                              </div>
                              {/* Secondary Rule UNDERNEATH */}
                              {showBilingual && activeSecondaryLocales.map((secCode) => {
                                const trans = art.i18n[secCode];
                                if (!trans?.rule || trans.rule === koTrans?.rule) return null;
                                const langMeta = ANCHOR_LANGUAGES.find(a => a.code === secCode);
                                return (
                                  <div key={secCode} className="text-sm sm:text-base font-semibold text-indigo-700 dark:text-indigo-300 pt-2 border-t border-slate-100 dark:border-slate-800 leading-snug flex items-start gap-2">
                                    {activeSecondaryLocales.length > 1 && (
                                      <span className="shrink-0 text-[11px] px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-mono font-medium border border-indigo-200/50">
                                        {langMeta?.native || secCode}
                                      </span>
                                    )}
                                    <span className="flex-1">{formatPhoneticLengthMark(trans.rule)}</span>
                                  </div>
                                );
                              })}
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Accordion Expanded Content: Core Explanation + Examples (Always fully opened together) */}
                  {isArticleExpanded && (
                    <div className="border-t border-slate-100 dark:border-slate-800 p-5 sm:p-6 space-y-6 bg-slate-50/40 dark:bg-slate-900/40">
                    {/* Explanation Section */}
                    {(koTrans?.explanation || (targetTrans && targetTrans.explanation)) && (() => {
                      const parasList = mergedCommentaryParagraphs[art.id] || [];
                      const hasStructuredParas = parasList.length > 0;
                      const hasCompleteFirstParas = !!firstTransLang && hasStructuredParas && parasList.every((paragraph) => !!paragraph[firstTransLang]?.trim());
                      const hasCompleteSecondParas = !!secondTransLang && hasStructuredParas && parasList.every((paragraph) => !!paragraph[secondTransLang]?.trim());

                      return (
                        <div className="space-y-3 pt-1">
                          <div className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2 flex-wrap">
                            {[primaryLang, ...activeSecondaryLocales.slice(0, 2)]
                              .filter((lang, index, langs) => langs.indexOf(lang) === index)
                              .map((lang, index) => (
                                <span
                                  key={`explanation-title-${lang}`}
                                  className={index === 0 ? "" : "text-xs font-normal text-slate-500 dark:text-slate-400"}
                                >
                                  {index > 0 && " · "}💡 {getExplanationTitle(lang)}
                                </span>
                              ))}
                          </div>

                          <div className="space-y-3.5">
                            {hasStructuredParas ? (
                              parasList.map((pObj, pIdx) => {
                                const koPara = pObj.ko;
                                const fPara = firstTransLang
                                  ? (hasCompleteFirstParas ? pObj[firstTransLang] : (pIdx === 0 ? firstTrans?.explanation || "" : ""))
                                  : "";
                                const sPara = secondTransLang
                                  ? (hasCompleteSecondParas ? pObj[secondTransLang] : (pIdx === 0 ? secondTrans?.explanation || "" : ""))
                                  : "";
                                if (primaryLang !== "ko" && !fPara && !(showBilingual && activeSecondaryLocales.includes("ko") && koPara) && !sPara) return null;

                                return (
                                  <div
                                    key={pIdx}
                                    className="droplet-card bg-amber-50/40 dark:bg-amber-950/20 p-4 sm:p-5 border border-amber-200/60 dark:border-amber-900/40 space-y-2.5 shadow-2xs"
                                  >
                                    {primaryLang !== "ko" ? (
                                      <>
                                        {/* Main Language Paragraph ON TOP */}
                                        {fPara && <RenderFormattedCommentary text={fPara} />}

                                        {showBilingual && activeSecondaryLocales.includes("ko") && koPara && (
                                          <div className="pt-2 border-t border-amber-200/40 dark:border-amber-900/30 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                                            <span className="font-bold text-slate-700 dark:text-slate-300 mr-1">{uiPrimary.koreanSourceLabel || "Korean Original:"}</span>
                                            <RenderFormattedCommentary text={koPara} isSecondary />
                                          </div>
                                        )}

                                        {/* Secondary Language Paragraph UNDERNEATH */}
                                        {secondTransLang && secondTransLang !== "ko" && sPara && sPara !== fPara && (
                                          <div className="pt-2 border-t border-amber-200/30 dark:border-amber-900/20">
                                            <RenderFormattedCommentary text={sPara} isSecondary />
                                          </div>
                                        )}
                                      </>
                                    ) : (
                                      <>
                                        {/* Korean Commentary Paragraph ON TOP */}
                                        <RenderFormattedCommentary text={koPara} />

                                        {/* Secondary Language Paragraphs UNDERNEATH */}
                                        {showBilingual && activeSecondaryLocales.map((secCode) => {
                                          const completeSecondaryParagraphs = parasList.length > 0 && parasList.every((paragraph) => !!paragraph[secCode]?.trim());
                                          const secPara = completeSecondaryParagraphs ? pObj[secCode] : (pIdx === 0 ? art.i18n[secCode]?.explanation : "");
                                          if (!secPara || secPara === koPara) return null;
                                          const langMeta = ANCHOR_LANGUAGES.find(a => a.code === secCode);
                                          return (
                                            <div key={secCode} className="pt-2 border-t border-amber-200/40 dark:border-amber-900/30">
                                              {activeSecondaryLocales.length > 1 && (
                                                <div className="text-[11px] font-bold text-amber-800 dark:text-amber-400 mb-1">
                                                  [{langMeta?.native || secCode}]
                                                </div>
                                              )}
                                              <RenderFormattedCommentary text={secPara} isSecondary />
                                            </div>
                                          );
                                        })}
                                      </>
                                    )}
                                  </div>
                                );
                              })
                            ) : (
                              // Fallback using splitCommentaryParagraphs
                              (() => {
                                const koParas = splitCommentaryParagraphs(koTrans?.explanation || "");
                                const firstParas = isDualMode && firstTrans?.explanation ? splitCommentaryParagraphs(firstTrans.explanation) : [];
                                const secondParas = isTriMode && secondTrans?.explanation ? splitCommentaryParagraphs(secondTrans.explanation) : [];
                                return (
                                  <div className="space-y-3.5">
                                    {koParas.map((para, pIdx) => {
                                      const fPara = firstParas[pIdx] || (pIdx === koParas.length - 1 ? firstParas.slice(pIdx).join("\n\n") : "");
                                      const sPara = secondParas[pIdx] || (pIdx === koParas.length - 1 ? secondParas.slice(pIdx).join("\n\n") : "");
                                      return (
                                        <div
                                          key={pIdx}
                                          className="bg-amber-50/40 dark:bg-amber-950/20 p-5 rounded-2xl border border-amber-200/60 dark:border-amber-900/40 space-y-2.5 shadow-2xs"
                                        >
                                          <RenderFormattedCommentary text={para} />
                                          {isDualMode && fPara && fPara !== para && (
                                            <div className="pt-2 border-t border-amber-200/40 dark:border-amber-900/30">
                                              <RenderFormattedCommentary text={fPara} isSecondary />
                                            </div>
                                          )}
                                          {isTriMode && sPara && sPara !== para && sPara !== fPara && (
                                            <div className="pt-1.5 border-t border-amber-200/30 dark:border-amber-900/20 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                                              <RenderFormattedCommentary text={sPara} isSecondary />
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                );
                              })()
                            )}
                          </div>
                        </div>
                      );
                    })()}

                  {/* Details Section: Structured Tables, Meanings, Lists, & Text rendered cleanly */}
                  {hasDetails && (
                    <div className="pt-2 space-y-4">
                      {hasStructured ? (
                        <div className="space-y-4">
                          {validStructured.map((block, idx) => {
                            if (block.type === "table") {
                              return (
                                <RenderExampleTable
                                  key={idx}
                                  table={block}
                                  firstTransLang={firstTransLang}
                                  secondTransLang={secondTransLang}
                                  isDualMode={isDualMode}
                                  primaryLang={primaryLang}
                                  wordMeanings={mergedWordMeanings}
                                  noteTranslations={mergedNoteTranslations}
                                />
                              );
                            }
                            if (block.type === "list") {
                              return (
                                <RenderExampleList
                                  key={idx}
                                  list={block}
                                  firstTransLang={firstTransLang}
                                  secondTransLang={secondTransLang}
                                  isDualMode={isDualMode}
                                  wordMeanings={mergedWordMeanings}
                                />
                              );
                            }
                            if (block.type === "text") {
                              return (
                                <RenderExampleText
                                  key={idx}
                                  text={block}
                                  firstTransLang={firstTransLang}
                                  secondTransLang={secondTransLang}
                                  isDualMode={isDualMode}
                                  noteTranslations={mergedNoteTranslations}
                                  primaryLang={primaryLang}
                                />
                              );
                            }
                            return null;
                          })}
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {art.details?.map((detail, idx) => (
                            <div
                              key={idx}
                              className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap bg-white dark:bg-slate-800/90 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs"
                            >
                              {formatPhoneticLengthMark(detail)}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      </main>
      {/* Footer Info */}
      <footer className="text-center py-6 text-xs text-slate-400 dark:text-slate-500 space-y-1">
        <p>{UI_TEXTS[primaryLang]?.badge || UI_TEXTS.en.badge}</p>
        <p className="font-mono text-[11px]">LIFE.HELP · 89</p>
      </footer>
    </div>
  );
}
