"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useHelper } from "@/lib/helper/HelperContext";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { navigateToMainHome } from "@/lib/navigation";
import { HelperAuthCard } from "@/components/tech/HelperAuthCard";

export default function TechRegisterPage() {
  const router = useRouter();
  const { locale, t, formatBilingual } = useLocale();
  const { isLoggedIn } = useHelper();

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
            {formatBilingual(t("tech.helperPortal"), "헬퍼 포털")}
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href="/"
            onClick={navigateToMainHome}
            className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-300 hover:text-white hover:border-slate-700 transition"
          >
            ← {formatBilingual(t("common.home"), "홈으로")}
          </Link>
          <LanguageSwitcher />
        </div>
      </header>

      {/* Auth Card Container */}
      <div className="mx-auto my-auto w-full max-w-xl py-4 space-y-4">
        <div className="text-center space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 px-3 py-1 text-xs font-black text-amber-400">
            <span>🎖️</span>
            <span>{formatBilingual(t("tech.officialPartners"), "공식 헬퍼 파트너")}</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            {formatBilingual(t("tech.registerTab"), "신규 헬퍼 등록")}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
            {formatBilingual(
              t("support.providerDesc"),
              "100% 자율 일정으로 원하는 지역에서 활동하며 10대 생활·수리 전 분야에서 투명한 수익을 창출하세요."
            )}
          </p>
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
            <span>{formatBilingual(t("tech.loginTab"), "기존 헬퍼 로그인")}</span>
            <span>→</span>
          </Link>
          <span className="text-slate-600">·</span>
          <Link
            href="/tech"
            className="hover:text-blue-400 transition inline-flex items-center gap-1"
          >
            <span>ℹ️</span>
            <span>{formatBilingual(t("tech.backToTechHome"), "헬퍼 메인 소개 페이지")}</span>
            <span>→</span>
          </Link>
        </div>
      </div>

      {/* Footer */}
      <footer className="mx-auto w-full max-w-xl text-center text-xs text-slate-500 py-4">
        {formatBilingual(t("tech.officialPartners"), "LIFE.HELP 헬퍼")} ·{" "}
        {formatBilingual(t("tech.hotline"), "핫라인")}: 010-5757-5757 / 010-5959-5959
      </footer>
    </main>
  );
}
