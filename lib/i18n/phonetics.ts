import { romanizeHangulWord } from "@/lib/region/regionLocalization";
import { isOtherNonLatinChar, romanizeNonLatinWord } from "./nonLatinRomanize";

export type ZhPhoneticMode = "none" | "pinyin" | "bopomofo";
export type JaPhoneticMode = "none" | "furigana" | "romaji";
export type KoPhoneticMode = "none" | "romanization";
export type NonLatinPhoneticMode = "none" | "romanization";

export interface PhoneticPrefs {
  zhHans: ZhPhoneticMode;
  zhHant: ZhPhoneticMode;
  yue: ZhPhoneticMode;
  ja: JaPhoneticMode;
  ko: KoPhoneticMode;
  nonLatin: NonLatinPhoneticMode;
}

export const DEFAULT_PHONETIC_PREFS: PhoneticPrefs = {
  zhHans: "none",
  zhHant: "none",
  yue: "none",
  ja: "none",
  ko: "none",
  nonLatin: "none",
};

const STORAGE_KEY = "life_help_phonetic_prefs_v1";
const COOKIE_KEY = "life_help_phonetic_prefs";
export const PHONETIC_CHANGE_EVENT = "life_help_phonetic_change";

export function readPhoneticPrefs(): PhoneticPrefs {
  if (typeof window === "undefined") return DEFAULT_PHONETIC_PREFS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PhoneticPrefs>;
      return normalizePrefs(parsed);
    }
    const m = document.cookie.match(new RegExp(`(?:^|;\\s*)${COOKIE_KEY}=([^;]+)`));
    if (m?.[1]) {
      const parsed = JSON.parse(decodeURIComponent(m[1])) as Partial<PhoneticPrefs>;
      return normalizePrefs(parsed);
    }
  } catch {
    /* ignore */
  }
  return DEFAULT_PHONETIC_PREFS;
}

function normalizePrefs(p: Partial<PhoneticPrefs> & { zh?: ZhPhoneticMode }): PhoneticPrefs {
  const validZh = (v: unknown): ZhPhoneticMode => (v === "pinyin" || v === "bopomofo" ? v : "none");
  const legacyZh = validZh(p.zh);
  return {
    zhHans: p.zhHans !== undefined ? validZh(p.zhHans) : legacyZh,
    zhHant: p.zhHant !== undefined ? validZh(p.zhHant) : legacyZh,
    yue: p.yue !== undefined ? validZh(p.yue) : legacyZh,
    ja: p.ja === "furigana" || p.ja === "romaji" ? p.ja : "none",
    ko: p.ko === "romanization" ? "romanization" : "none",
    nonLatin: p.nonLatin === "romanization" ? "romanization" : "none",
  };
}

export function writePhoneticPrefs(next: PhoneticPrefs) {
  if (typeof window === "undefined") return;
  const clean = normalizePrefs(next);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
    const domainAttr = window.location.hostname.toLowerCase().endsWith("life.help") ? "; domain=.life.help" : "";
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${COOKIE_KEY}=${encodeURIComponent(JSON.stringify(clean))}; Path=/; Max-Age=31536000; SameSite=Lax${domainAttr}${secure}`;
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(PHONETIC_CHANGE_EVENT));
}

/* -------------------------------------------------------------------------- */
/* Pinyin -> Bopomofo (Zhuyin)                                                */
/* -------------------------------------------------------------------------- */

const TONE_MAP: Record<string, [string, number]> = {
  ā: ["a", 1], á: ["a", 2], ǎ: ["a", 3], à: ["a", 4],
  ē: ["e", 1], é: ["e", 2], ě: ["e", 3], è: ["e", 4],
  ī: ["i", 1], í: ["i", 2], ǐ: ["i", 3], ì: ["i", 4],
  ō: ["o", 1], ó: ["o", 2], ǒ: ["o", 3], ò: ["o", 4],
  ū: ["u", 1], ú: ["u", 2], ǔ: ["u", 3], ù: ["u", 4],
  ǖ: ["ü", 1], ǘ: ["ü", 2], ǚ: ["ü", 3], ǜ: ["ü", 4],
};
const TONE_MARKS: Record<number, string> = { 1: "", 2: "ˊ", 3: "ˇ", 4: "ˋ", 5: "˙" };

const INITIALS: Array<[string, string]> = [
  ["zh", "ㄓ"], ["ch", "ㄔ"], ["sh", "ㄕ"],
  ["b", "ㄅ"], ["p", "ㄆ"], ["m", "ㄇ"], ["f", "ㄈ"],
  ["d", "ㄉ"], ["t", "ㄊ"], ["n", "ㄋ"], ["l", "ㄌ"],
  ["g", "ㄍ"], ["k", "ㄎ"], ["h", "ㄏ"],
  ["j", "ㄐ"], ["q", "ㄑ"], ["x", "ㄒ"],
  ["r", "ㄖ"], ["z", "ㄗ"], ["c", "ㄘ"], ["s", "ㄙ"],
];

const STANDALONE: Record<string, string> = {
  zhi: "ㄓ", chi: "ㄔ", shi: "ㄕ", ri: "ㄖ", zi: "ㄗ", ci: "ㄘ", si: "ㄙ",
  yi: "ㄧ", wu: "ㄨ", yu: "ㄩ",
  ye: "ㄧㄝ", yue: "ㄩㄝ", yuan: "ㄩㄢ", yin: "ㄧㄣ", yun: "ㄩㄣ", ying: "ㄧㄥ",
  ya: "ㄧㄚ", yao: "ㄧㄠ", you: "ㄧㄡ", yan: "ㄧㄢ", yang: "ㄧㄤ", yong: "ㄩㄥ",
  wa: "ㄨㄚ", wo: "ㄨㄛ", wai: "ㄨㄞ", wei: "ㄨㄟ", wan: "ㄨㄢ", wen: "ㄨㄣ", wang: "ㄨㄤ", weng: "ㄨㄥ",
};

const FINALS: Record<string, string> = {
  a: "ㄚ", o: "ㄛ", e: "ㄜ", ai: "ㄞ", ei: "ㄟ", ao: "ㄠ", ou: "ㄡ",
  an: "ㄢ", en: "ㄣ", ang: "ㄤ", eng: "ㄥ", er: "ㄦ",
  i: "ㄧ", ia: "ㄧㄚ", ie: "ㄧㄝ", iao: "ㄧㄠ", iou: "ㄧㄡ", iu: "ㄧㄡ",
  ian: "ㄧㄢ", in: "ㄧㄣ", iang: "ㄧㄤ", ing: "ㄧㄥ", iong: "ㄩㄥ",
  u: "ㄨ", ua: "ㄨㄚ", uo: "ㄨㄛ", uai: "ㄨㄞ", uei: "ㄨㄟ", ui: "ㄨㄟ",
  uan: "ㄨㄢ", uen: "ㄨㄣ", un: "ㄨㄣ", uang: "ㄨㄤ", ueng: "ㄨㄥ", ong: "ㄨㄥ",
  ü: "ㄩ", üe: "ㄩㄝ", ue: "ㄩㄝ", üan: "ㄩㄢ", ün: "ㄩㄣ",
};

export function pinyinSyllableToBopomofo(raw: string): string {
  let tone = 5;
  let s = "";
  for (const ch of raw.toLowerCase()) {
    const mapped = TONE_MAP[ch];
    if (mapped) {
      s += mapped[0];
      tone = mapped[1];
    } else {
      s += ch;
    }
  }
  const suffix = TONE_MARKS[tone] ?? "";
  if (STANDALONE[s]) return STANDALONE[s] + suffix;

  let init = "";
  let rest = s;
  for (const [p, b] of INITIALS) {
    if (s.startsWith(p)) {
      init = b;
      rest = s.slice(p.length);
      break;
    }
  }
  if (!init && (s.startsWith("y") || s.startsWith("w"))) {
    return s;
  }
  // Empty rhyme after zh/ch/sh/r/z/c/s + i
  if (rest === "i" && ["ㄓ", "ㄔ", "ㄕ", "ㄖ", "ㄗ", "ㄘ", "ㄙ"].includes(init)) {
    return init + suffix;
  }
  // j/q/x + u* actually represents ü*
  if (["ㄐ", "ㄑ", "ㄒ"].includes(init) && rest.startsWith("u")) {
    rest = "ü" + rest.slice(1);
  }
  const fin = FINALS[rest] ?? rest;
  return init + fin + suffix;
}

export function pinyinToBopomofo(pinyin: string): string {
  return pinyin
    .split(/\s+/)
    .filter(Boolean)
    .map(pinyinSyllableToBopomofo)
    .join(" ");
}

/* -------------------------------------------------------------------------- */
/* Hiragana / Katakana -> Hepburn Romaji                                      */
/* -------------------------------------------------------------------------- */

const KANA_DIGRAPHS: Record<string, string> = {
  きゃ: "kya", きゅ: "kyu", きょ: "kyo",
  しゃ: "sha", しゅ: "shu", しょ: "sho",
  ちゃ: "cha", ちゅ: "chu", ちょ: "cho",
  にゃ: "nya", にゅ: "nyu", にょ: "nyo",
  ひゃ: "hya", ひゅ: "hyu", ひょ: "hyo",
  みゃ: "mya", みゅ: "myu", みょ: "myo",
  りゃ: "rya", りゅ: "ryu", りょ: "ryo",
  ぎゃ: "gya", ぎゅ: "gyu", ぎょ: "gyo",
  じゃ: "ja", じゅ: "ju", じょ: "jo",
  びゃ: "bya", びゅ: "byu", びょ: "byo",
  ぴゃ: "pya", ぴゅ: "pyu", ぴょ: "pyo",
};

const KANA_MONO: Record<string, string> = {
  あ: "a", い: "i", う: "u", え: "e", お: "o",
  か: "ka", き: "ki", く: "ku", け: "ke", こ: "ko",
  さ: "sa", し: "shi", す: "su", せ: "se", そ: "so",
  た: "ta", ち: "chi", つ: "tsu", て: "te", と: "to",
  な: "na", に: "ni", ぬ: "nu", ね: "ne", の: "no",
  は: "ha", ひ: "hi", ふ: "fu", へ: "he", ほ: "ho",
  ま: "ma", み: "mi", む: "mu", め: "me", も: "mo",
  や: "ya", ゆ: "yu", よ: "yo",
  ら: "ra", り: "ri", る: "ru", れ: "re", ろ: "ro",
  わ: "wa", を: "o", ん: "n",
  が: "ga", ぎ: "gi", ぐ: "gu", げ: "ge", ご: "go",
  ざ: "za", じ: "ji", ず: "zu", ぜ: "ze", ぞ: "zo",
  だ: "da", ぢ: "ji", づ: "zu", で: "de", ど: "do",
  ば: "ba", び: "bi", ぶ: "bu", べ: "be", ぼ: "bo",
  ぱ: "pa", ぴ: "pi", ぷ: "pu", ぺ: "pe", ぽ: "po",
  ぁ: "a", ぃ: "i", ぅ: "u", ぇ: "e", ぉ: "o",
};

function toHiragana(input: string): string {
  let out = "";
  for (const ch of input) {
    const code = ch.charCodeAt(0);
    // Katakana U+30A1..U+30F6 -> Hiragana U+3041..U+3096
    if (code >= 0x30a1 && code <= 0x30f6) {
      out += String.fromCharCode(code - 0x60);
    } else {
      out += ch;
    }
  }
  return out;
}

export function hiraganaToRomaji(raw: string): string {
  const s = toHiragana(raw);
  let out = "";
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === "っ") {
      const nextTwo = s.slice(i + 1, i + 3);
      const nextRom = KANA_DIGRAPHS[nextTwo] ?? KANA_MONO[s[i + 1]] ?? "";
      if (nextRom) out += nextRom[0] === "c" ? "t" : nextRom[0];
      i += 1;
      continue;
    }
    if (ch === "ー" && out.length > 0) {
      out += out[out.length - 1];
      i += 1;
      continue;
    }
    const pair = s.slice(i, i + 2);
    if (KANA_DIGRAPHS[pair]) {
      out += KANA_DIGRAPHS[pair];
      i += 2;
      continue;
    }
    out += KANA_MONO[ch] ?? ch;
    i += 1;
  }
  return out;
}

/* -------------------------------------------------------------------------- */
/* Static dictionary loader & segment annotator                              */
/* -------------------------------------------------------------------------- */

export interface PhoneticDicts {
  zh: Record<string, string>;
  ja: Record<string, string>;
}

let cachedDicts: PhoneticDicts = { zh: {}, ja: {} };
let loadingPromise: Promise<PhoneticDicts> | null = null;

export async function loadPhoneticDicts(needZh: boolean, needJa: boolean): Promise<PhoneticDicts> {
  if ((!needZh || Object.keys(cachedDicts.zh).length > 0) && (!needJa || Object.keys(cachedDicts.ja).length > 0)) {
    return cachedDicts;
  }
  if (loadingPromise) return loadingPromise;
  loadingPromise = (async () => {
    try {
      const [zh, ja] = await Promise.all([
        needZh && Object.keys(cachedDicts.zh).length === 0
          ? fetch("/phonetics/zh.json").then((r) => (r.ok ? (r.json() as Promise<Record<string, string>>) : {})).catch(() => ({}))
          : Promise.resolve(cachedDicts.zh),
        needJa && Object.keys(cachedDicts.ja).length === 0
          ? fetch("/phonetics/ja.json").then((r) => (r.ok ? (r.json() as Promise<Record<string, string>>) : {})).catch(() => ({}))
          : Promise.resolve(cachedDicts.ja),
      ]);
      cachedDicts = { zh, ja };
    } finally {
      loadingPromise = null;
    }
    return cachedDicts;
  })();
  return loadingPromise;
}

export interface RubySegment {
  text: string;
  ruby?: string;
}

const TOKEN_RE = /([\uAC00-\uD7A3]+|[\u4E00-\u9FFF\u3400-\u4DBF]+|[\u0370-\u052F\u0590-\u06FF\u0750-\u077F\u0900-\u0DFF\u0E00-\u0E7F\u1000-\u10FF\u1200-\u137F\u1780-\u17FF]+)/g;
const HAS_KANA_RE = /[\u3040-\u30FF]/;

function lookupLongest(word: string, dict: Record<string, string>): Array<{ text: string; reading?: string }> {
  if (dict[word]) return [{ text: word, reading: dict[word] }];
  const out: Array<{ text: string; reading?: string }> = [];
  let i = 0;
  while (i < word.length) {
    let matched = false;
    for (let len = Math.min(6, word.length - i); len >= 1; len--) {
      const sub = word.slice(i, i + len);
      if (dict[sub]) {
        out.push({ text: sub, reading: dict[sub] });
        i += len;
        matched = true;
        break;
      }
    }
    if (!matched) {
      out.push({ text: word[i] });
      i += 1;
    }
  }
  return out;
}

function hasAnyZhPref(prefs: PhoneticPrefs): boolean {
  return prefs.zhHans !== "none" || prefs.zhHant !== "none" || prefs.yue !== "none";
}

function resolveHanMode(
  prefs: PhoneticPrefs,
  input: string,
  contextLang?: string
): { kind: "ja"; mode: Exclude<JaPhoneticMode, "none"> } | { kind: "zh"; mode: Exclude<ZhPhoneticMode, "none"> } | null {
  const cl = (contextLang || "").toLowerCase();
  if (cl === "ja" || cl.startsWith("ja-")) {
    return prefs.ja !== "none" ? { kind: "ja", mode: prefs.ja } : null;
  }
  if (cl === "zh-hant" || cl === "zt" || cl.startsWith("zh-hant-") || cl === "zh-tw" || cl === "zh-hk") {
    return prefs.zhHant !== "none" ? { kind: "zh", mode: prefs.zhHant } : null;
  }
  if (cl === "zh-hans" || cl === "zs" || cl === "zh" || cl.startsWith("zh-hans-") || cl === "zh-cn" || cl === "zh-sg") {
    return prefs.zhHans !== "none" ? { kind: "zh", mode: prefs.zhHans } : null;
  }
  if (cl === "yue" || cl.startsWith("yue-")) {
    return prefs.yue !== "none" ? { kind: "zh", mode: prefs.yue } : null;
  }

  // Fallback when contextLang is neutral (e.g. "en") or omitted
  if (prefs.ja !== "none" && (HAS_KANA_RE.test(input) || !hasAnyZhPref(prefs))) {
    return { kind: "ja", mode: prefs.ja };
  }
  if (prefs.zhHant !== "none" && prefs.zhHans === "none") {
    return { kind: "zh", mode: prefs.zhHant };
  }
  if (prefs.zhHans !== "none") {
    return { kind: "zh", mode: prefs.zhHans };
  }
  if (prefs.yue !== "none") {
    return { kind: "zh", mode: prefs.yue };
  }
  if (prefs.ja !== "none") {
    return { kind: "ja", mode: prefs.ja };
  }
  return null;
}

export function annotateTextWithPhonetics(
  input: string,
  prefs: PhoneticPrefs,
  dicts: PhoneticDicts,
  contextLang?: string
): RubySegment[] {
  if (!input || (!hasAnyZhPref(prefs) && prefs.ja === "none" && prefs.ko === "none" && prefs.nonLatin === "none")) {
    return [{ text: input }];
  }
  const hanMode = resolveHanMode(prefs, input, contextLang);

  const segments: RubySegment[] = [];
  let lastIndex = 0;
  for (const m of input.matchAll(TOKEN_RE)) {
    const idx = m.index ?? 0;
    if (idx > lastIndex) {
      segments.push({ text: input.slice(lastIndex, idx) });
    }
    const token = m[0];
    const firstCode = token.charCodeAt(0);
    if (firstCode >= 0xac00 && firstCode <= 0xd7a3) {
      if (prefs.ko === "romanization") {
        segments.push({ text: token, ruby: romanizeHangulWord(token) });
      } else {
        segments.push({ text: token });
      }
    } else if (isOtherNonLatinChar(firstCode)) {
      if (prefs.nonLatin === "romanization") {
        const rom = romanizeNonLatinWord(token);
        segments.push(rom ? { text: token, ruby: rom } : { text: token });
      } else {
        segments.push({ text: token });
      }
    } else if (hanMode?.kind === "ja") {
      for (const piece of lookupLongest(token, dicts.ja)) {
        if (piece.reading) {
          segments.push({
            text: piece.text,
            ruby: hanMode.mode === "romaji" ? hiraganaToRomaji(piece.reading) : piece.reading,
          });
        } else {
          segments.push({ text: piece.text });
        }
      }
    } else if (hanMode?.kind === "zh") {
      for (const piece of lookupLongest(token, dicts.zh)) {
        if (piece.reading) {
          const chars = Array.from(piece.text);
          const syllables = piece.reading.trim().split(/\s+/).filter(Boolean);
          if (chars.length > 1 && syllables.length === chars.length) {
            for (let k = 0; k < chars.length; k++) {
              const syl = syllables[k];
              segments.push({
                text: chars[k],
                ruby: hanMode.mode === "bopomofo" ? pinyinToBopomofo(syl) : syl,
              });
            }
          } else {
            segments.push({
              text: piece.text,
              ruby: hanMode.mode === "bopomofo" ? pinyinToBopomofo(piece.reading) : piece.reading,
            });
          }
        } else {
          segments.push({ text: piece.text });
        }
      }
    } else {
      segments.push({ text: token });
    }
    lastIndex = idx + token.length;
  }
  if (lastIndex < input.length) {
    segments.push({ text: input.slice(lastIndex) });
  }
  return segments;
}
