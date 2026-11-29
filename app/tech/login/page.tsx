"use client";

import { useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useHelper } from "@/lib/helper/HelperContext";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { useLocale, translate, type Locale } from "@/lib/i18n/LocaleContext";
import { navigateToMainHome } from "@/lib/navigation";
import { HelperAuthCard } from "@/components/tech/HelperAuthCard";

export default function TechLoginPage() {
  const router = useRouter();
  const { locale, secondaryLocale, secondaryLocales, isBilingual, t } = useLocale();
  const { isLoggedIn } = useHelper();

  const activeSecondaryLocales: Locale[] = useMemo(() => {
    if (!isBilingual) return [];
    const list = secondaryLocales.filter((l) => l !== locale);
    if (list.length > 0) return list;
    if (secondaryLocale && secondaryLocale !== locale) return [secondaryLocale];
    if (locale !== "ko") return ["ko" as Locale];
    return [];
  }, [isBilingual, secondaryLocales, secondaryLocale, locale]);

  // If already logged in, redirect directly to workspace
  useEffect(() => {
    if (isLoggedIn) {
      router.replace("/tech/workspace");
    }
  }, [isLoggedIn, router]);

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-white flex flex-col justify-between">
      {/* Top Bar: Principle 2: Equal Height (h-11) for all boxes/buttons in row, Principle 1: Diagonal Rounding */}
      <header className="mx-auto flex w-full max-w-xl items-center justify-between gap-2 pb-4">
        <Link
          href="/"
          onClick={navigateToMainHome}
          className="droplet-pill inline-flex h-11 min-h-11 items-center gap-2 px-3 bg-slate-900 border border-slate-800 text-blue-400 hover:text-blue-300 hover:border-slate-700 transition cursor-pointer shrink-0 shadow-sm"
          title="LIFE.HELP 메인 홈으로 이동"
        >
          <div className="relative h-6 w-6 shrink-0 flex items-center justify-center overflow-hidden">
            <BrandLogo portal="tech" size="sm" priority className="h-6 w-6 object-contain" />
          </div>
          <span className="font-bold text-xs text-white">
            {t("tech.helperPortal")}
            {isBilingual && activeSecondaryLocales.map((l) => {
              const sec = translate(l, "tech.helperPortal");
              if (!sec || sec === t("tech.helperPortal")) return null;
              return ` · ${sec}`;
            })}
          </span>
        </Link>
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/"
            onClick={navigateToMainHome}
            className="droplet-btn inline-flex h-11 min-h-11 items-center px-3.5 text-xs font-bold bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition shrink-0 shadow-sm"
          >
            ← {t("common.home")}
            {isBilingual && activeSecondaryLocales.map((l) => {
              const sec = translate(l, "common.home");
              if (!sec || sec === t("common.home")) return null;
              return ` · ${sec}`;
            })}
          </Link>
          <LanguageSwitcher />
        </div>
      </header>

      {/* Auth Card Container */}
      <div className="mx-auto my-auto w-full max-w-xl py-6">
        <HelperAuthCard
          defaultTab="login"
          onSuccess={() => router.push("/tech/workspace")}
        />

        <div className="mt-6 text-center">
          <Link
            href="/tech"
            className="droplet-btn inline-flex h-10 min-h-10 items-center gap-1.5 px-4 bg-slate-900/80 border border-slate-800 text-xs font-bold text-slate-300 hover:text-white hover:border-slate-700 transition"
          >
            <span>←</span>
            <span>{t("tech.backToTechHome")}</span>
            {isBilingual && activeSecondaryLocales.map((secLoc) => {
              const sec = translate(secLoc, "tech.backToTechHome");
              if (!sec || sec === t("tech.backToTechHome")) return null;
              return (
                <span key={secLoc} className="text-slate-500 font-normal">
                  ({sec})
                </span>
              );
            })}
          </Link>
        </div>
      </div>

      {/* Footer */}
      <footer className="mx-auto w-full max-w-xl text-center text-xs text-slate-500 py-4">
        <span>{t("tech.officialPartners")}</span>
        {isBilingual && activeSecondaryLocales.map((secLoc) => {
          const sec = translate(secLoc, "tech.officialPartners");
          if (!sec || sec === t("tech.officialPartners")) return null;
          return ` · ${sec}`;
        }).join("")}
        {" · "}
        <span>{t("tech.hotline")}</span>
        {isBilingual && activeSecondaryLocales.map((secLoc) => {
          const sec = translate(secLoc, "tech.hotline");
          if (!sec || sec === t("tech.hotline")) return null;
          return ` (${sec})`;
        }).join("")}
        {": 010-5757-5757 / 010-5959-5959"}
      </footer>
    </main>
  );
}
