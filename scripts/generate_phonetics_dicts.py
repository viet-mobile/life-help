#!/usr/bin/env python3
"""
generate_phonetics_dicts.py
Builds lightweight static phonetic dictionaries for:
  - public/phonetics/zh.json (Hanzi word/char -> Pinyin with tone marks)
  - public/phonetics/ja.json (Kanji word/char -> Hiragana reading)
Uses macOS CoreFoundation CFStringTokenizer via Swift ($0 cost, offline).
"""

import json
import re
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public" / "phonetics"
KANJI_RE = re.compile(r"[\u4e00-\u9fff\u3400-\u4dbf]+")


def collect_strings(obj, out: list[str]):
    if isinstance(obj, str):
        out.append(obj)
    elif isinstance(obj, list):
        for x in obj:
            collect_strings(x, out)
    elif isinstance(obj, dict):
        for v in obj.values():
            collect_strings(v, out)


def extract_zh_tokens() -> list[str]:
    tokens = set()
    for fname in ("zh-Hans.json", "zh-Hant.json", "yue.json"):
        p = ROOT / "messages" / fname
        if not p.exists():
            continue
        texts: list[str] = []
        collect_strings(json.loads(p.read_text(encoding="utf-8")), texts)
        for t in texts:
            for w in KANJI_RE.findall(t):
                tokens.add(w)
                for ch in w:
                    tokens.add(ch)
    # Also include learn i18n zh files if present
    for fname in ("zh-Hans.ts", "zh-Hant.ts", "zh.ts"):
        p = ROOT / "lib" / "learn" / "i18n" / fname
        if p.exists():
            for w in KANJI_RE.findall(p.read_text(encoding="utf-8")):
                tokens.add(w)
                for ch in w:
                    tokens.add(ch)
    for extra in (ROOT / "messages" / "registry.ts", ROOT / "lib" / "learn" / "dailyInsights" / "multilingualPopover89.json"):
        if extra.exists():
            for w in KANJI_RE.findall(extra.read_text(encoding="utf-8")):
                tokens.add(w)
                for ch in w:
                    tokens.add(ch)
    for dt_name in ("zh-Hans.json", "zh-Hant.json", "yue.json"):
        for p2 in (ROOT / "public" / "daily-tips").glob(dt_name):
            for w in KANJI_RE.findall(p2.read_text(encoding="utf-8")):
                tokens.add(w)
                for ch in w:
                    tokens.add(ch)
    for cp in range(0x4E00, 0x9FFF + 1):
        tokens.add(chr(cp))
    return sorted(tokens)


def extract_ja_tokens() -> list[str]:
    tokens = set()
    p = ROOT / "messages" / "ja.json"
    if p.exists():
        texts: list[str] = []
        collect_strings(json.loads(p.read_text(encoding="utf-8")), texts)
        for t in texts:
            for w in KANJI_RE.findall(t):
                tokens.add(w)
                for ch in w:
                    tokens.add(ch)
    ja_ts = ROOT / "lib" / "learn" / "i18n" / "ja.ts"
    if ja_ts.exists():
        for w in KANJI_RE.findall(ja_ts.read_text(encoding="utf-8")):
            tokens.add(w)
            for ch in w:
                tokens.add(ch)
    # Also sample daily-tips ja.json if present
    for p2 in (ROOT / "public" / "learn-content" / "daily-tips").glob("ja.json"):
        for w in KANJI_RE.findall(p2.read_text(encoding="utf-8")):
            tokens.add(w)
            for ch in w:
                tokens.add(ch)
    for extra in (ROOT / "messages" / "registry.ts", ROOT / "lib" / "learn" / "dailyInsights" / "multilingualPopover89.json"):
        if extra.exists():
            for w in KANJI_RE.findall(extra.read_text(encoding="utf-8")):
                tokens.add(w)
                for ch in w:
                    tokens.add(ch)
    for p2 in (ROOT / "public" / "daily-tips").glob("ja.json"):
        for w in KANJI_RE.findall(p2.read_text(encoding="utf-8")):
            tokens.add(w)
            for ch in w:
                tokens.add(ch)
    for cp in range(0x4E00, 0x9FFF + 1):
        tokens.add(chr(cp))
    return sorted(tokens)


SWIFT_HELPER = r'''
import Foundation

let args = CommandLine.arguments
let mode = args[1]
let inPath = args[2]
let outPath = args[3]

let raw = try String(contentsOfFile: inPath, encoding: .utf8)
let lines = raw.components(separatedBy: .newlines).filter { !$0.isEmpty }
var result: [String: String] = [:]

if mode == "zh" {
    for word in lines {
        let m = NSMutableString(string: word)
        CFStringTransform(m, nil, kCFStringTransformToLatin, false)
        let pinyin = (m as String).trimmingCharacters(in: .whitespacesAndNewlines)
        if !pinyin.isEmpty && pinyin != word {
            result[word] = pinyin
        }
    }
} else if mode == "ja" {
    let jaLocale = Locale(identifier: "ja") as CFLocale
    for word in lines {
        let cfStr = word as CFString
        let tok = CFStringTokenizerCreate(nil, cfStr, CFRangeMake(0, CFStringGetLength(cfStr)), kCFStringTokenizerUnitWord, jaLocale)
        var hira = ""
        while CFStringTokenizerAdvanceToNextToken(tok) != [] {
            if let latin = CFStringTokenizerCopyCurrentTokenAttribute(tok, kCFStringTokenizerAttributeLatinTranscription) as? String {
                let m = NSMutableString(string: latin)
                CFStringTransform(m, nil, kCFStringTransformLatinHiragana, false)
                hira += (m as String)
            }
        }
        hira = hira.trimmingCharacters(in: .whitespacesAndNewlines)
        if !hira.isEmpty && hira != word {
            result[word] = hira
        }
    }
}

let jsonData = try JSONSerialization.data(withJSONObject: result, options: [.sortedKeys])
try jsonData.write(to: URL(fileURLWithPath: outPath))
'''


def run_swift(mode: str, words: list[str], out_path: Path):
    with tempfile.TemporaryDirectory() as tmp:
        td = Path(tmp)
        swift_file = td / "gen.swift"
        in_file = td / "in.txt"
        swift_file.write_text(SWIFT_HELPER, encoding="utf-8")
        in_file.write_text("\n".join(words), encoding="utf-8")
        subprocess.run(["swift", str(swift_file), mode, str(in_file), str(out_path)], check=True)


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    zh_words = extract_zh_tokens()
    ja_words = extract_ja_tokens()
    zh_out = OUT_DIR / "zh.json"
    ja_out = OUT_DIR / "ja.json"
    run_swift("zh", zh_words, zh_out)
    run_swift("ja", ja_words, ja_out)
    print(f"Generated {zh_out} ({len(zh_words)} tokens, {zh_out.stat().st_size} bytes)")
    print(f"Generated {ja_out} ({len(ja_words)} tokens, {ja_out.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
