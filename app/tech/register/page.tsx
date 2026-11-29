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
      {/* Top Bar */}
      <header className="mx-auto flex w-full max-w-xl items-center justify-between pb-4">
        <Link
          href="/"
          onClick={navigateToMainHome}
          className="text-xl font-extrabold text-blue-400 hover:text-blue-300 transition cursor-pointer flex items-center gap-2"
          title="LIFE.HELP 메인 홈으로 이동"
        >
          <BrandLogo portal="tech" size="md" priority />
          <span className="rounded-md bg-blue-900/60 px-2 py-0.5 text-xs font-bold text-white border border-blue-700/50">
            {t("tech.helperPortal")}
            {isBilingual && activeSecondaryLocales.map((l) => {
              const sec = translate(l, "tech.helperPortal");
              if (!sec || sec === t("tech.helperPortal")) return null;
              return ` · ${sec}`;
            })}
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href="/"
            onClick={navigateToMainHome}
            className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-300 hover:text-white hover:border-slate-700 transition"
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
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 px-3 py-1 text-xs font-black text-amber-400">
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

        <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-bold text-slate-400 pt-2">
          <Link
            href="/tech/login"
            className="hover:text-blue-400 transition inline-flex items-center gap-1"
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
          <span className="text-slate-600">·</span>
          <Link
            href="/tech"
            className="hover:text-blue-400 transition inline-flex items-center gap-1"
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
