"use client";

import { useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useHelper } from "@/lib/helper/HelperContext";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { useLocale, translate, type Locale } from "@/lib/i18n/LocaleContext";
import { navigateToMainHome } from "@/lib/navigation";
import { HelperAuthCard } from "@/components/tech/HelperAuthCard";

export default function TechRegisterPage() {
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
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Logo Box: Principle 1 (Diagonal Rounding) & Principle 2 (h-11 min-h-11 w-11 min-w-11) */}
          <Link
            href="/"
            onClick={navigateToMainHome}
            className="droplet-card inline-flex h-11 min-h-11 w-11 min-w-11 items-center justify-center bg-white p-1 border border-slate-700 shadow-sm transition hover:scale-105 active:scale-95 cursor-pointer shrink-0"
            title={t("tech.helperPortal")}
          >
            <Image
              src="/logos/logo-tech.png"
              alt="TECH LIFE HELP"
              width={40}
              height={40}
              priority
              className="h-full w-full object-contain select-none"
            />
          </Link>

          {/* Portal Title Box: Principle 1 (Diagonal Rounding) & Principle 2 (h-11 min-h-11) */}
          <Link
            href="/"
            onClick={navigateToMainHome}
            className="droplet-pill inline-flex h-11 min-h-11 items-center px-3 bg-blue-900/60 border border-blue-700/60 text-white hover:bg-blue-800 transition cursor-pointer shrink-0 shadow-sm"
            title="LIFE.HELP 메인 홈으로 이동"
          >
            <div className="flex flex-col justify-center leading-tight">
              <span className="font-black text-xs text-white">
                {t("tech.helperPortal")}
              </span>
              {isBilingual && activeSecondaryLocales.map((l) => {
                const sec = translate(l, "tech.helperPortal");
                if (!sec || sec === t("tech.helperPortal")) return null;
                return (
                  <span key={l} className="text-[10px] font-bold text-blue-200">
                    {sec}
                  </span>
                );
              })}
            </div>
          </Link>
        </div>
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
      <div className="mx-auto my-auto w-full max-w-xl py-4 space-y-4">
        <div className="text-center space-y-2">
          <span className="droplet-pill inline-flex min-h-9 items-center gap-1.5 bg-amber-500/15 border border-amber-500/30 px-3.5 py-1 text-xs font-black text-amber-400">
            <span>🎖️</span>
            <span>{t("tech.officialPartners")}</span>
            {isBilingual && activeSecondaryLocales.map((secLoc) => {
              const sec = translate(secLoc, "tech.officialPartners");
              if (!sec || sec === t("tech.officialPartners")) return null;
              return (
                <span key={secLoc} className="opacity-90 font-bold">
                  · {sec}
                </span>
              );
            })}
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            <span>{t("tech.registerTab")}</span>
            {isBilingual && (
              <div className="mt-1 space-y-0.5">
                {activeSecondaryLocales.map((secLoc) => {
                  const secTitle = translate(secLoc, "tech.registerTab");
                  if (!secTitle || secTitle === t("tech.registerTab")) return null;
                  return (
                    <div key={secLoc} className="text-lg sm:text-xl font-bold text-blue-300">
                      {secTitle}
                    </div>
                  );
                })}
              </div>
            )}
          </h1>
          <div className="text-xs sm:text-sm text-slate-300 max-w-lg mx-auto leading-relaxed space-y-1">
            <p>{t("support.providerDesc")}</p>
            {isBilingual && (
              <div className="space-y-0.5">
                {activeSecondaryLocales.map((secLoc) => {
                  const secDesc = translate(secLoc, "support.providerDesc");
                  if (!secDesc || secDesc === t("support.providerDesc")) return null;
                  return (
                    <p key={secLoc} className="text-xs text-slate-400 font-normal leading-relaxed">
                      {secDesc}
                    </p>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <HelperAuthCard
          defaultTab="register"
          onSuccess={() => router.push("/tech/workspace")}
        />

        {/* Bottom Navigation Links: Principle 2: Equal Height (h-10) in row */}
        <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-bold text-slate-400 pt-2">
          <Link
            href="/tech/login"
            className="droplet-btn inline-flex h-10 min-h-10 items-center gap-1.5 px-4 bg-slate-900/80 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition"
          >
            <span>🔑</span>
            <span>{t("tech.loginTab")}</span>
            {isBilingual && activeSecondaryLocales.map((secLoc) => {
              const sec = translate(secLoc, "tech.loginTab");
              if (!sec || sec === t("tech.loginTab")) return null;
              return (
                <span key={secLoc} className="text-slate-500 font-normal">
                  ({sec})
                </span>
              );
            })}
            <span>→</span>
          </Link>
          <Link
            href="/tech"
            className="droplet-btn inline-flex h-10 min-h-10 items-center gap-1.5 px-4 bg-slate-900/80 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition"
          >
            <span>ℹ️</span>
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
            <span>→</span>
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
      </footer>
    </main>
  );
}
