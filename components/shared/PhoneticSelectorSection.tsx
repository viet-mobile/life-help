"use client";

import { useEffect, useState } from "react";
import {
  DEFAULT_PHONETIC_PREFS,
  PHONETIC_CHANGE_EVENT,
  readPhoneticPrefs,
  writePhoneticPrefs,
  type JaPhoneticMode,
  type KoPhoneticMode,
  type NonLatinPhoneticMode,
  type PhoneticPrefs,
  type ZhPhoneticMode,
} from "@/lib/i18n/phonetics";

interface Props {
  isKo: boolean;
}

const BTN_BASE = "px-1.5 py-0.5 rounded-md text-[10px] font-bold transition cursor-pointer border whitespace-nowrap shrink-0";
const BTN_ON = "bg-blue-600 border-blue-600 text-white shadow-2xs";
const BTN_OFF = "bg-white dark:bg-slate-800 border-blue-200 dark:border-blue-700 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-700";

const ZH_HANS_CODES = new Set(["zh-Hans", "zh", "zs"]);
const ZH_HANT_CODES = new Set(["zh-Hant", "zt"]);
const YUE_CODES = new Set(["yue"]);
const NON_LATIN_CODES = new Set([
  "gu", "el", "ne", "ru", "mr", "ml", "mn", "my", "bn", "si",
  "ar", "am", "ur", "uk", "fa", "arz", "kk", "kn", "km", "ta",
  "th", "te", "pa", "he", "hi", "ka", "bg", "tg", "as", "az",
  "mk", "ps", "sd", "sr", "uz",
]);

export function usePhoneticPrefs() {
  const [prefs, setPrefs] = useState<PhoneticPrefs>(DEFAULT_PHONETIC_PREFS);

  useEffect(() => {
    setPrefs(readPhoneticPrefs());
    const onChange = () => setPrefs(readPhoneticPrefs());
    window.addEventListener(PHONETIC_CHANGE_EVENT, onChange);
    return () => window.removeEventListener(PHONETIC_CHANGE_EVENT, onChange);
  }, []);

  const updatePrefs = (patch: Partial<PhoneticPrefs>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    writePhoneticPrefs(next);
  };

  return { prefs, updatePrefs };
}

interface InlinePhoneticButtonsProps {
  langCode: string;
  isKo: boolean;
  prefs: PhoneticPrefs;
  onUpdate: (patch: Partial<PhoneticPrefs>) => void;
}

export function InlinePhoneticButtons({ langCode, isKo, prefs, onUpdate }: InlinePhoneticButtonsProps) {
  const zhKey: "zhHans" | "zhHant" | "yue" | null = ZH_HANS_CODES.has(langCode)
    ? "zhHans"
    : ZH_HANT_CODES.has(langCode)
      ? "zhHant"
      : YUE_CODES.has(langCode)
        ? "yue"
        : null;

  if (zhKey) {
    const opts: Array<[Exclude<ZhPhoneticMode, "none">, string]> = [
      ["pinyin", isKo ? "병음" : "Pinyin"],
      ["bopomofo", isKo ? "보포모포" : "ㄅㄆㄇㄈ"],
    ];
    return (
      <div className="flex items-center gap-1 shrink-0" data-no-ruby="1">
        {opts.map(([mode, label]) => {
          const active = prefs[zhKey] === mode;
          return (
            <button
              key={mode}
              type="button"
              data-testid={`phonetic-${zhKey}-${mode}`}
              aria-pressed={active}
              onClick={(e) => {
                e.stopPropagation();
                onUpdate({ [zhKey]: active ? "none" : mode });
              }}
              className={`${BTN_BASE} ${active ? BTN_ON : BTN_OFF}`}
            >
              {label}
            </button>
          );
        })}
      </div>
    );
  }

  if (langCode === "ja") {
    const opts: Array<[Exclude<JaPhoneticMode, "none">, string]> = [
      ["furigana", isKo ? "히라가나" : "ふりがな"],
      ["romaji", isKo ? "로마자" : "Romaji"],
    ];
    return (
      <div className="flex items-center gap-1 shrink-0" data-no-ruby="1">
        {opts.map(([mode, label]) => {
          const active = prefs.ja === mode;
          return (
            <button
              key={mode}
              type="button"
              data-testid={`phonetic-ja-${mode}`}
              aria-pressed={active}
              onClick={(e) => {
                e.stopPropagation();
                onUpdate({ ja: active ? "none" : mode });
              }}
              className={`${BTN_BASE} ${active ? BTN_ON : BTN_OFF}`}
            >
              {label}
            </button>
          );
        })}
      </div>
    );
  }

  if (langCode === "ko") {
    const active = prefs.ko === "romanization";
    return (
      <div className="flex items-center gap-1 shrink-0" data-no-ruby="1">
        <button
          type="button"
          data-testid="phonetic-ko-romanization"
          aria-pressed={active}
          onClick={(e) => {
            e.stopPropagation();
            onUpdate({ ko: active ? "none" : "romanization" });
          }}
          className={`${BTN_BASE} ${active ? BTN_ON : BTN_OFF}`}
        >
          {isKo ? "로마자" : "Roman"}
        </button>
      </div>
    );
  }

  if (NON_LATIN_CODES.has(langCode)) {
    const active = prefs.nonLatin === "romanization";
    return (
      <div className="flex items-center gap-1 shrink-0" data-no-ruby="1">
        <button
          type="button"
          data-testid={`phonetic-nonlatin-${langCode}`}
          aria-pressed={active}
          onClick={(e) => {
            e.stopPropagation();
            onUpdate({ nonLatin: active ? "none" : "romanization" });
          }}
          className={`${BTN_BASE} ${active ? BTN_ON : BTN_OFF}`}
        >
          {isKo ? "로마자" : "Roman"}
        </button>
      </div>
    );
  }

  return null;
}

export function PhoneticSelectorSection({ isKo }: Props) {
  const { prefs, updatePrefs: update } = usePhoneticPrefs();

  return (
    <div className="mt-2.5 pt-2.5 border-t border-slate-100 space-y-2" data-testid="phonetic-selector-section" data-no-ruby="1">
      <p className="text-[11px] font-black text-slate-700 flex items-center gap-1">
        <span>🔤</span>
        <span>{isKo ? "발음 · 로마자 보조 표기 (글자 위 표시)" : "Pronunciation & Romanization (Ruby)"}</span>
      </p>

      {/* Chinese: Pinyin / Bopomofo */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-slate-600 shrink-0">{isKo ? "중국어" : "Chinese"}</span>
        <div className="flex items-center gap-1 flex-wrap justify-end">
          {([
            ["none", isKo ? "끄기" : "Off"],
            ["pinyin", isKo ? "병음" : "Pinyin"],
            ["bopomofo", isKo ? "보포모포" : "ㄅㄆㄇㄈ"],
          ] as Array<[ZhPhoneticMode, string]>).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              data-testid={`phonetic-zh-${mode}`}
              onClick={() => update({ zhHans: mode, zhHant: mode, yue: mode })}
              className={`${BTN_BASE} ${prefs.zhHans === mode ? BTN_ON : BTN_OFF}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Japanese: Furigana / Romaji */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-slate-600 shrink-0">{isKo ? "일본어" : "Japanese"}</span>
        <div className="flex items-center gap-1 flex-wrap justify-end">
          {([
            ["none", isKo ? "끄기" : "Off"],
            ["furigana", isKo ? "히라가나" : "ふりがな"],
            ["romaji", isKo ? "로마자" : "Romaji"],
          ] as Array<[JaPhoneticMode, string]>).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              data-testid={`phonetic-ja-${mode}`}
              onClick={() => update({ ja: mode })}
              className={`${BTN_BASE} ${prefs.ja === mode ? BTN_ON : BTN_OFF}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Korean: Romanization */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-slate-600 shrink-0">{isKo ? "한글" : "Korean"}</span>
        <div className="flex items-center gap-1 flex-wrap justify-end">
          {([
            ["none", isKo ? "끄기" : "Off"],
            ["romanization", isKo ? "로마자" : "Roman"],
          ] as Array<[KoPhoneticMode, string]>).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              data-testid={`phonetic-ko-${mode}`}
              onClick={() => update({ ko: mode })}
              className={`${BTN_BASE} ${prefs.ko === mode ? BTN_ON : BTN_OFF}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Other Non-Latin Scripts: Romanization */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-slate-600 shrink-0">{isKo ? "기타 비라틴" : "Other Scripts"}</span>
        <div className="flex items-center gap-1 flex-wrap justify-end">
          {([
            ["none", isKo ? "끄기" : "Off"],
            ["romanization", isKo ? "로마자 표기" : "Roman"],
          ] as Array<[NonLatinPhoneticMode, string]>).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              data-testid={`phonetic-nonlatin-${mode}`}
              onClick={() => update({ nonLatin: mode })}
              className={`${BTN_BASE} ${prefs.nonLatin === mode ? BTN_ON : BTN_OFF}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
