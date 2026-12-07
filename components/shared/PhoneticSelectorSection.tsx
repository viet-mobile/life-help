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

const BTN_BASE = "px-2 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer border";
const BTN_ON = "bg-indigo-600 border-indigo-600 text-white shadow-2xs";
const BTN_OFF = "bg-white border-slate-200 text-slate-600 hover:bg-slate-50";

export function PhoneticSelectorSection({ isKo }: Props) {
  const [prefs, setPrefs] = useState<PhoneticPrefs>(DEFAULT_PHONETIC_PREFS);

  useEffect(() => {
    setPrefs(readPhoneticPrefs());
    const onChange = () => setPrefs(readPhoneticPrefs());
    window.addEventListener(PHONETIC_CHANGE_EVENT, onChange);
    return () => window.removeEventListener(PHONETIC_CHANGE_EVENT, onChange);
  }, []);

  const update = (patch: Partial<PhoneticPrefs>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    writePhoneticPrefs(next);
  };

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
              onClick={() => update({ zh: mode })}
              className={`${BTN_BASE} ${prefs.zh === mode ? BTN_ON : BTN_OFF}`}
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
            ["romanization", isKo ? "로마자 표기" : "Roman (A-Z)"],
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
