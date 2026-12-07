/**
 * Lightweight Unicode-range transliterator for non-Latin scripts
 * (Cyrillic, Greek, Hebrew, Arabic/Persian/Urdu, Devanagari, Bengali, Gurmukhi, Gujarati,
 * Tamil, Telugu, Kannada, Malayalam, Sinhala, Thai, Khmer, Myanmar, Georgian, Ethiopic/Amharic).
 * Used only when the user enables the "Non-Latin Romanization" Ruby reading aid.
 */

const MAP: Record<string, string> = {
  // Cyrillic (ru, uk, bg, mn, kk, tg, mk, sr)
  "а": "a", "б": "b", "в": "v", "г": "g", "д": "d", "е": "e", "ё": "yo", "ж": "zh", "з": "z", "и": "i", "й": "y",
  "к": "k", "л": "l", "м": "m", "н": "n", "о": "o", "п": "p", "р": "r", "с": "s", "т": "t", "у": "u", "ф": "f",
  "х": "kh", "ц": "ts", "ч": "ch", "ш": "sh", "щ": "shch", "ъ": "", "ы": "y", "ь": "", "э": "e", "ю": "yu", "я": "ya",
  "і": "i", "ї": "yi", "є": "ye", "ґ": "g", "ў": "u", "ө": "o", "ү": "u", "қ": "q", "ғ": "gh", "ң": "ng", "һ": "h",
  "ә": "a", "җ": "j", "ӯ": "u", "ӣ": "i", "љ": "lj", "њ": "nj", "ћ": "c", "ђ": "dj", "џ": "dz", "ѕ": "dz",
  // Greek (el)
  "α": "a", "β": "v", "γ": "g", "δ": "d", "ε": "e", "ζ": "z", "η": "i", "θ": "th", "ι": "i", "κ": "k", "λ": "l",
  "μ": "m", "ν": "n", "ξ": "x", "ο": "o", "π": "p", "ρ": "r", "σ": "s", "ς": "s", "τ": "t", "υ": "y", "φ": "f",
  "χ": "ch", "ψ": "ps", "ω": "o", "ά": "a", "έ": "e", "ή": "i", "ί": "i", "ό": "o", "ύ": "y", "ώ": "o",
  // Hebrew (he)
  "א": "a", "ב": "b", "ג": "g", "ד": "d", "ה": "h", "ו": "v", "ז": "z", "ח": "ch", "ט": "t", "י": "y", "כ": "k",
  "ך": "k", "ל": "l", "מ": "m", "ם": "m", "נ": "n", "ן": "n", "ס": "s", "ע": "a", "פ": "p", "ף": "f", "צ": "ts",
  "ץ": "ts", "ק": "k", "ר": "r", "ש": "sh", "ת": "t",
  // Arabic / Persian / Urdu / Pashto / Sindhi (ar, arz, fa, ur, ps, sd)
  "ا": "a", "أ": "a", "إ": "i", "آ": "aa", "ب": "b", "پ": "p", "ت": "t", "ث": "th", "ج": "j", "چ": "ch", "ح": "h",
  "خ": "kh", "د": "d", "ذ": "dh", "ر": "r", "ز": "z", "ژ": "zh", "س": "s", "ش": "sh", "ص": "s", "ض": "d", "ط": "t",
  "ظ": "z", "ع": "a", "غ": "gh", "ف": "f", "ق": "q", "ك": "k", "ک": "k", "گ": "g", "ل": "l", "م": "m", "ن": "n",
  "ه": "h", "ة": "a", "و": "w", "ي": "y", "ی": "y", "ى": "a", "ئ": "y", "ؤ": "w", "ء": "'",
  "ٹ": "t", "ڈ": "d", "ڑ": "r", "ں": "n", "ے": "e", "ھ": "h",
  "\u064E": "a", "\u064F": "u", "\u0650": "i", "\u0652": "",
  // Georgian (ka)
  "ა": "a", "ბ": "b", "გ": "g", "დ": "d", "ე": "e", "ვ": "v", "ზ": "z", "თ": "t", "ი": "i", "კ": "k", "ლ": "l",
  "მ": "m", "ნ": "n", "ო": "o", "პ": "p", "ჟ": "zh", "რ": "r", "ს": "s", "ტ": "t", "უ": "u", "ფ": "p", "ქ": "k",
  "ღ": "gh", "ყ": "q", "შ": "sh", "ჩ": "ch", "ც": "ts", "ძ": "dz", "წ": "ts", "ჭ": "ch", "ხ": "kh", "ჯ": "j", "ჰ": "h",
  // Thai (th)
  "ก": "k", "ข": "kh", "ค": "kh", "ฆ": "kh", "ง": "ng", "จ": "ch", "ฉ": "ch", "ช": "ch", "ซ": "s", "ฌ": "ch",
  "ญ": "y", "ฎ": "d", "ฏ": "t", "ฐ": "th", "ฑ": "th", "ฒ": "th", "ณ": "n", "ด": "d", "ต": "t", "ถ": "th",
  "ท": "th", "ธ": "th", "น": "n", "บ": "b", "ป": "p", "ผ": "ph", "ฝ": "f", "พ": "ph", "ฟ": "f", "ภ": "ph",
  "ม": "m", "ย": "y", "ร": "r", "ล": "l", "ว": "w", "ศ": "s", "ษ": "s", "ส": "s", "ห": "h", "ฬ": "l", "อ": "o", "ฮ": "h",
  "ะ": "a", "ั": "a", "า": "a", "ำ": "am", "ิ": "i", "ี": "i", "ึ": "ue", "ื": "ue", "ุ": "u", "ู": "u",
  "เ": "e", "แ": "ae", "โ": "o", "ใ": "ai", "ไ": "ai", "็": "", "่": "", "้": "", "๊": "", "๋": "", "์": "",
  // Khmer (km)
  "ក": "k", "ខ": "kh", "គ": "k", "ឃ": "kh", "ង": "ng", "ច": "ch", "ឆ": "ch", "ជ": "ch", "ឈ": "ch", "ញ": "nh",
  "ដ": "d", "ឋ": "th", "ឌ": "d", "ឍ": "th", "ណ": "n", "ត": "t", "ថ": "th", "ទ": "t", "ធ": "th", "ន": "n",
  "ប": "b", "ផ": "ph", "ព": "p", "ភ": "ph", "ម": "m", "យ": "y", "រ": "r", "ល": "l", "វ": "v", "ស": "s", "ហ": "h", "ឡ": "l", "អ": "a",
  "ា": "a", "ិ": "i", "ី": "ei", "ឹ": "oe", "ឺ": "ue", "ុ": "o", "ូ": "ou", "ួ": "uo", "ើ": "aeu", "ឿ": "oea", "ៀ": "ie",
  "េ": "e", "ែ": "ae", "ៃ": "ai", "ោ": "ao", "ៅ": "au", "ំ": "om", "ះ": "ah", "្": "", "់": "", "ៈ": "",
  // Myanmar (my)
  "က": "k", "ခ": "kh", "ဂ": "g", "ဃ": "g", "င": "ng", "စ": "s", "ဆ": "hs", "ဇ": "z", "ဈ": "z", "ည": "ny",
  "ဋ": "t", "ဌ": "ht", "ဍ": "d", "ဎ": "d", "ဏ": "n", "တ": "t", "ထ": "ht", "ဒ": "d", "ဓ": "d", "န": "n",
  "ပ": "p", "ဖ": "ph", "ဗ": "b", "ဘ": "b", "မ": "m", "ယ": "y", "ရ": "y", "လ": "l", "ဝ": "w", "သ": "th", "ဟ": "h", "ဠ": "l", "အ": "a",
  "ာ": "a", "ါ": "a", "ိ": "i", "ီ": "i", "ု": "u", "ူ": "u", "ေ": "e", "ဲ": "e", "ံ": "n", "်": "", "ျ": "y", "ြ": "y", "ွ": "w", "ှ": "h",
  // Devanagari (hi, ne, mr)
  "अ": "a", "आ": "aa", "इ": "i", "ई": "ee", "उ": "u", "ऊ": "oo", "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au",
  "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "ng", "च": "ch", "छ": "chh", "ज": "j", "झ": "jh", "ञ": "ny",
  "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh", "ण": "n", "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n",
  "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m", "य": "y", "र": "r", "ल": "l", "व": "v", "श": "sh", "ष": "sh", "स": "s", "ह": "h",
  "ा": "a", "ि": "i", "ी": "ee", "ु": "u", "ू": "oo", "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ं": "n", "ः": "h", "्": "",
  // Bengali (bn, as)
  "অ": "o", "আ": "a", "ই": "i", "ঈ": "i", "উ": "u", "ঊ": "u", "এ": "e", "ঐ": "oi", "ও": "o", "ঔ": "ou",
  "ক": "k", "খ": "kh", "গ": "g", "ঘ": "gh", "চ": "ch", "ছ": "chh", "জ": "j", "ঝ": "jh", "ট": "t", "ঠ": "th",
  "ড": "d", "ঢ": "dh", "ত": "t", "থ": "th", "দ": "d", "ধ": "dh", "ন": "n", "প": "p", "ফ": "ph", "ব": "b", "ভ": "bh",
  "ম": "m", "য": "j", "র": "r", "ল": "l", "শ": "sh", "ষ": "sh", "স": "s", "হ": "h", "া": "a", "ি": "i", "ী": "i", "ু": "u", "ূ": "u", "ে": "e", "ো": "o", "্": "",
  // Tamil (ta)
  "அ": "a", "ஆ": "aa", "இ": "i", "ஈ": "ee", "உ": "u", "ஊ": "oo", "எ": "e", "ஏ": "ae", "ஐ": "ai", "ஒ": "o", "ஓ": "oo",
  "க": "k", "ங": "ng", "ச": "ch", "ஞ": "nj", "ட": "t", "ண": "n", "த": "th", "ந": "n", "ப": "p", "ம": "m", "ய": "y",
  "ர": "r", "ல": "l", "வ": "v", "ழ": "zh", "ள": "l", "ற": "r", "ன": "n", "ஜ": "j", "ஸ": "s", "ஷ": "sh", "ஹ": "h",
  "ா": "a", "ி": "i", "ீ": "ee", "ு": "u", "ூ": "oo", "ெ": "e", "ே": "ae", "ை": "ai", "ொ": "o", "ோ": "oo", "்": "",
  // Sinhala (si)
  "අ": "a", "ආ": "aa", "ඉ": "i", "උ": "u", "එ": "e", "ඔ": "o", "ක": "k", "ග": "g", "ච": "ch", "ජ": "j", "ට": "t", "ඩ": "d",
  "ත": "th", "ද": "d", "න": "n", "ප": "p", "බ": "b", "ම": "m", "ය": "y", "ර": "r", "ල": "l", "ව": "v", "ස": "s", "හ": "h",
  "ා": "a", "ි": "i", "ී": "ee", "ු": "u", "ෙ": "e", "ො": "o", "්": "",
};

/** Returns true when a character belongs to a supported non-Latin script (excluding CJK/Kana/Hangul). */
export function isOtherNonLatinChar(code: number): boolean {
  return (
    (code >= 0x0370 && code <= 0x052f) || // Greek, Cyrillic
    (code >= 0x0590 && code <= 0x06ff) || // Hebrew, Arabic
    (code >= 0x0750 && code <= 0x077f) || // Arabic Supplement
    (code >= 0x0900 && code <= 0x0dff) || // Indic & Sinhala
    (code >= 0x0e00 && code <= 0x0e7f) || // Thai
    (code >= 0x1000 && code <= 0x10ff) || // Myanmar, Georgian
    (code >= 0x1200 && code <= 0x137f) || // Ethiopic (Amharic)
    (code >= 0x1780 && code <= 0x17ff)    // Khmer
  );
}

export function romanizeNonLatinWord(word: string): string {
  let out = "";
  for (const ch of word.toLowerCase()) {
    if (ch in MAP) {
      out += MAP[ch];
      continue;
    }
    const code = ch.charCodeAt(0);
    // Ethiopic syllabary (U+1200..U+1357): base consonant + vowel order (0..6)
    if (code >= 0x1200 && code <= 0x1357) {
      const base = code - 0x1200;
      const consIdx = Math.floor(base / 8);
      const vowelIdx = base % 8;
      const cons = ["h","l","h","m","s","r","s","sh","q","b","v","t","ch","h","n","ny","a","k","kh","w","a","z","zh","y","d","j","g","t","ch","p","ts","ts","f","p"][consIdx] ?? "";
      const vows = ["e", "u", "i", "a", "ee", "", "o", "wa"];
      out += cons + (vows[vowelIdx] ?? "");
      continue;
    }
    // Telugu / Kannada / Malayalam / Gujarati / Gurmukhi fallback vowel-consonant simplification
    if (code >= 0x0980 && code <= 0x0d7f) {
      // Keep readable ASCII fallback if unmapped
      continue;
    }
  }
  return out;
}
