"use client";

import Link from "next/link";
import { useLearner } from "@/components/learn/LearnerProvider";
import standardUiTranslations from "@/lib/standards/ui-translations.json";

type StdUiEntry = {
  officialBadge?: string;
  entryTitle?: string;
  entryDesc?: string;
  entryCta?: string;
  entryCount?: string;
  title?: string;
  subtitle?: string;
};
const STD_UI = standardUiTranslations as Record<string, StdUiEntry>;

function getEntryLabels(loc: string | null | undefined) {
  const raw = (loc || "ko").trim();
  const lower = raw.toLowerCase();
  const resolved =
    STD_UI[raw] ||
    (lower === "zh-tw" || lower === "zt" ? STD_UI["zh-Hant"] : undefined) ||
    (lower === "zh-cn" || lower === "zh" || lower === "zs" ? STD_UI["zh-Hans"] : undefined) ||
    Object.entries(STD_UI).find(([k]) => k.toLowerCase() === lower)?.[1] ||
    STD_UI.en ||
    STD_UI.ko;
  const fallback = STD_UI.en || STD_UI.ko;
  return {
    badge: resolved.officialBadge || fallback.officialBadge || "Official NIKL Regulations",
    title: resolved.entryTitle || resolved.title || fallback.entryTitle || "",
    desc: resolved.entryDesc || resolved.subtitle || fallback.entryDesc || "",
    cta: resolved.entryCta || fallback.entryCta || "View Standards →",
    count: resolved.entryCount || fallback.entryCount || "56 Articles",
  };
}

export function KoreanStandardsEntry() {
  const { href, locale, isBilingual, secondaryLocales } = useLearner();
  const label = getEntryLabels(locale);

  const secLoc = secondaryLocales?.[0] || "";
  const secLabel = isBilingual && secLoc && secLoc !== locale ? getEntryLabels(secLoc) : null;

  return (
    <Link
      href={href("/standards")}
      className="l-card l-stack border border-indigo-200 dark:border-indigo-900 bg-gradient-to-r from-indigo-50/70 via-white to-purple-50/50 dark:from-indigo-950/40 dark:via-slate-900 dark:to-purple-950/30 hover:border-indigo-400 dark:hover:border-indigo-700 transition shadow-2xs group"
      style={{ textDecoration: "none", color: "inherit" }}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
            {label.badge}
            {secLabel && secLabel.badge !== label.badge && (
              <span className="opacity-80 font-normal ml-1">· {secLabel.badge}</span>
            )}
          </span>
          <span className="text-xs text-slate-400 font-mono">{label.count}</span>
        </div>
        <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 group-hover:translate-x-1 transition-transform">
          {label.cta}
        </span>
      </div>

      <h2 className="l-h2 text-indigo-950 dark:text-indigo-100 flex flex-col gap-1">
        <span>{label.title}</span>
        {secLabel && secLabel.title !== label.title && (
          <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
            {secLabel.title}
          </span>
        )}
      </h2>

      <p className="l-muted text-xs leading-relaxed">
        <span>{label.desc}</span>
        {secLabel && secLabel.desc !== label.desc && (
          <span className="block mt-1 text-[11px] text-slate-400">
            {secLabel.desc}
          </span>
        )}
      </p>
    </Link>
  );
}
