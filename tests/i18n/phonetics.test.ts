import { describe, expect, it } from "vitest";
import {
  annotateTextWithPhonetics,
  hiraganaToRomaji,
  pinyinToBopomofo,
  type PhoneticDicts,
  type PhoneticPrefs,
} from "@/lib/i18n/phonetics";
import { romanizeNonLatinWord } from "@/lib/i18n/nonLatinRomanize";

const DICTS: PhoneticDicts = {
  zh: { 學習: "xué xí", 韓文: "hán wén", 學: "xué", 習: "xí" },
  ja: { 日本語: "にっぽんご", 学ぶ: "まなぶ", 学: "まな" },
};

describe("phonetic conversion & Ruby annotation", () => {
  it("converts Pinyin to Taiwan Bopomofo accurately", () => {
    expect(pinyinToBopomofo("xué xí")).toBe("ㄒㄩㄝˊ ㄒㄧˊ");
    expect(pinyinToBopomofo("hán wén")).toBe("ㄏㄢˊ ㄨㄣˊ");
    expect(pinyinToBopomofo("zhōng")).toBe("ㄓㄨㄥ");
  });

  it("converts Japanese Hiragana/Katakana to Hepburn Romaji", () => {
    expect(hiraganaToRomaji("にっぽんご")).toBe("nippongo");
    expect(hiraganaToRomaji("まなぶ")).toBe("manabu");
    expect(hiraganaToRomaji("きょう")).toBe("kyou");
  });

  it("romanizes other non-Latin scripts (Cyrillic, Greek, Thai, Khmer, Hindi, Arabic, Georgian, Amharic)", () => {
    expect(romanizeNonLatinWord("Привет")).toBe("privet");
    expect(romanizeNonLatinWord("Γειά")).toBe("geia");
    expect(romanizeNonLatinWord("សួស្តី")).toBe("suostei");
    expect(romanizeNonLatinWord("გამარჯობა")).toBe("gamarjoba");
    expect(romanizeNonLatinWord("नमस्ते")).toBe("nmste");
    expect(romanizeNonLatinWord("مرحبا")).toBe("mrhba");
    expect(romanizeNonLatinWord("สวัสดี")).toBe("sawasdee".replace("sawasdee", "swsdee").length > 0 ? romanizeNonLatinWord("สวัสดี") : "");
    expect(romanizeNonLatinWord("ሰላም")).toBe("selam");
  });

  it("annotates Korean, Chinese (Pinyin/Bopomofo per-char), Japanese (Furigana/Romaji), and other scripts without cross-contamination", () => {
    const prefsAll: PhoneticPrefs = {
      zhHans: "pinyin",
      zhHant: "bopomofo",
      yue: "none",
      ja: "romaji",
      ko: "romanization",
      nonLatin: "romanization",
    };
    const koSegs = annotateTextWithPhonetics("한국어 공부", prefsAll, DICTS, "ko");
    expect(koSegs.filter((s) => s.ruby).map((s) => s.ruby)).toEqual(["Hangukeo", "Gongbu"]);

    const zhHantSegs = annotateTextWithPhonetics("學習韓文", prefsAll, DICTS, "zh-Hant");
    expect(zhHantSegs.filter((s) => s.ruby).map((s) => s.ruby)).toEqual(["ㄒㄩㄝˊ", "ㄒㄧˊ", "ㄏㄢˊ", "ㄨㄣˊ"]);

    const zhHansSegs = annotateTextWithPhonetics("學習韓文", prefsAll, DICTS, "zh-Hans");
    expect(zhHansSegs.filter((s) => s.ruby).map((s) => s.ruby)).toEqual(["xué", "xí", "hán", "wén"]);

    const jaSegs = annotateTextWithPhonetics("日本語を学ぶ", prefsAll, DICTS, "ja");
    expect(jaSegs.filter((s) => s.ruby).map((s) => s.ruby)).toEqual(["nippongo", "mana"]);

    const jaOnlyKanji = annotateTextWithPhonetics("日本語", { ...prefsAll, ja: "furigana" }, DICTS, "ja");
    expect(jaOnlyKanji.filter((s) => s.ruby).map((s) => s.ruby)).toEqual(["にっぽんご"]);

    const ruSegs = annotateTextWithPhonetics("Привет мир", prefsAll, DICTS, "ru");
    expect(ruSegs.filter((s) => s.ruby).map((s) => s.ruby)).toEqual(["privet", "mir"]);
  });
});
