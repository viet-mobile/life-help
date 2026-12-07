"use client";

import { useEffect, useRef } from "react";
import {
  DEFAULT_PHONETIC_PREFS,
  PHONETIC_CHANGE_EVENT,
  annotateTextWithPhonetics,
  loadPhoneticDicts,
  readPhoneticPrefs,
  type PhoneticDicts,
  type PhoneticPrefs,
} from "@/lib/i18n/phonetics";

const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "INPUT", "SELECT", "OPTION", "CODE", "PRE", "RUBY", "RT", "RP", "SVG"]);
const TARGET_CHAR_RE = /[\uAC00-\uD7A3\u4E00-\u9FFF\u3400-\u4DBF\u0370-\u052F\u0590-\u06FF\u0750-\u077F\u0900-\u0DFF\u0E00-\u0E7F\u1000-\u10FF\u1200-\u137F\u1780-\u17FF]/;

function shouldSkipElement(el: Element | null): boolean {
  let cur: Element | null = el;
  while (cur) {
    if (SKIP_TAGS.has(cur.tagName)) return true;
    if (cur.hasAttribute("data-no-ruby") || cur.hasAttribute("data-lh-ruby")) return true;
    if (cur.classList?.contains("katex")) return true;
    cur = cur.parentElement;
  }
  return false;
}

function unwrapAllRuby() {
  const spans = document.querySelectorAll("span[data-lh-ruby='1']");
  spans.forEach((span) => {
    const orig = span.getAttribute("data-lh-orig") ?? span.textContent ?? "";
    span.replaceWith(document.createTextNode(orig));
  });
}

function annotateNode(textNode: Text, prefs: PhoneticPrefs, dicts: PhoneticDicts) {
  const val = textNode.nodeValue;
  if (!val || !TARGET_CHAR_RE.test(val)) return;
  if (shouldSkipElement(textNode.parentElement)) return;

  const contextLang = textNode.parentElement?.closest("[lang]")?.getAttribute("lang") ?? undefined;
  const segments = annotateTextWithPhonetics(val, prefs, dicts, contextLang);
  if (!segments.some((s) => s.ruby)) return;

  const wrapper = document.createElement("span");
  wrapper.setAttribute("data-lh-ruby", "1");
  wrapper.setAttribute("data-lh-orig", val);

  for (const seg of segments) {
    if (seg.ruby) {
      const ruby = document.createElement("ruby");
      ruby.className = "lh-ruby";
      ruby.appendChild(document.createTextNode(seg.text));
      const rt = document.createElement("rt");
      rt.textContent = seg.ruby;
      ruby.appendChild(rt);
      wrapper.appendChild(ruby);
    } else {
      wrapper.appendChild(document.createTextNode(seg.text));
    }
  }
  textNode.replaceWith(wrapper);
}

function walkAndAnnotate(root: Node, prefs: PhoneticPrefs, dicts: PhoneticDicts) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  let n: Node | null;
  while ((n = walker.nextNode())) {
    nodes.push(n as Text);
  }
  for (const t of nodes) annotateNode(t, prefs, dicts);
}

export function RubyPhoneticManager() {
  const prefsRef = useRef<PhoneticPrefs>(DEFAULT_PHONETIC_PREFS);
  const dictsRef = useRef<PhoneticDicts>({ zh: {}, ja: {} });
  const applyingRef = useRef(false);

  useEffect(() => {
    let observer: MutationObserver | null = null;
    let disposed = false;

    const applyAll = async () => {
      if (disposed || applyingRef.current) return;
      applyingRef.current = true;
      try {
        const prefs = readPhoneticPrefs();
        prefsRef.current = prefs;
        const anyZh = prefs.zhHans !== "none" || prefs.zhHant !== "none" || prefs.yue !== "none";
        const anyActive = anyZh || prefs.ja !== "none" || prefs.ko !== "none" || prefs.nonLatin !== "none";
        observer?.disconnect();
        unwrapAllRuby();
        if (!anyActive) return;

        dictsRef.current = await loadPhoneticDicts(anyZh, prefs.ja !== "none");
        if (disposed) return;
        walkAndAnnotate(document.body, prefs, dictsRef.current);
        observer?.observe(document.body, { childList: true, subtree: true, characterData: true });
      } finally {
        applyingRef.current = false;
      }
    };

    observer = new MutationObserver((mutations) => {
      if (applyingRef.current) return;
      const prefs = prefsRef.current;
      if (prefs.zhHans === "none" && prefs.zhHant === "none" && prefs.yue === "none" && prefs.ja === "none" && prefs.ko === "none" && prefs.nonLatin === "none") return;
      applyingRef.current = true;
      observer?.disconnect();
      try {
        for (const m of mutations) {
          if (m.type === "characterData" && m.target.nodeType === Node.TEXT_NODE) {
            annotateNode(m.target as Text, prefs, dictsRef.current);
          } else if (m.type === "childList") {
            m.addedNodes.forEach((node) => {
              if (node.nodeType === Node.TEXT_NODE) {
                annotateNode(node as Text, prefs, dictsRef.current);
              } else if (node.nodeType === Node.ELEMENT_NODE && !(node as Element).hasAttribute("data-lh-ruby")) {
                walkAndAnnotate(node, prefs, dictsRef.current);
              }
            });
          }
        }
      } finally {
        applyingRef.current = false;
        observer?.observe(document.body, { childList: true, subtree: true, characterData: true });
      }
    });

    void applyAll();
    const onChange = () => void applyAll();
    window.addEventListener(PHONETIC_CHANGE_EVENT, onChange);
    return () => {
      disposed = true;
      observer?.disconnect();
      window.removeEventListener(PHONETIC_CHANGE_EVENT, onChange);
      unwrapAllRuby();
    };
  }, []);

  return null;
}
