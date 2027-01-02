"use client";

import { purchasePlan, restoreStorePurchases } from "@/lib/billing/purchases";
import { useState } from "react";
import Link from "next/link";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { translate, type Locale } from "@/messages";
import { navigateToMainHome } from "@/lib/navigation";
import {
  SUBSCRIPTION_PLANS,
  type SubscriptionPlanId,
  type BillingCycle,
} from "@/lib/learn/domain/subscription";
import { useIsNativeApp } from "@/lib/platform/nativeApp";
import { ReferralCard } from "@/components/shared/ReferralCard";

export default function PaymentPage() {
  const { locale, setLocale, t, isBilingual, secondaryLocales } = useLocale();
  // All page copy lives in messages/*.json under payment.ui.* (89 languages); bilingual mode adds each secondary language below/after the primary text.
  const tx = (k: string) => t(`payment.ui.${k}`);
  const secLocales: Locale[] = isBilingual ? secondaryLocales.filter((l) => l !== locale) : [];
  const richOf = (loc: Locale, k: string) => {
    const raw = translate(loc, `payment.ui.${k}`);
    return raw.split(/(<b>.*?<\/b>)/g).map((part, i) =>
      part.startsWith("<b>") ? <strong key={i}>{part.slice(3, -4)}</strong> : <span key={i}>{part}</span>
    );
  };
  /** Block text: primary language, then each secondary language as a muted line. */
  const Bi = ({ k }: { k: string }) => (
    <>
      {richOf(locale, k)}
      {secLocales.map((l) => {
        const same = translate(l, `payment.ui.${k}`) === translate(locale, `payment.ui.${k}`);
        return same ? null : <span key={l} className="mt-0.5 block text-[0.92em] font-medium opacity-70">{richOf(l, k)}</span>;
      })}
    </>
  );
  /** Short inline text: "primary · secondary". */
  const bi = (k: string) => {
    const primary = tx(k);
    const extra = secLocales.map((l) => translate(l, `payment.ui.${k}`)).filter((x) => x && x !== primary);
    return [primary, ...extra].join(" · ");
  };
  const isKorean = locale === "ko";
  const [copied, setCopied] = useState(false);

  const accountNumber = "1002-080-001919";
  const native = useIsNativeApp(); // subscribe/restore work only in the store apps; bank transfer is web only
  const [restoring, setRestoring] = useState(false);
  const [restoreToast, setRestoreToast] = useState("");

  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlanId>("basic");
  const [billingCycle] = useState<BillingCycle>("monthly");
  const priceKrw = SUBSCRIPTION_PLANS[selectedPlan].monthlyPriceKrw;

  const handleCopyAccount = () => {
    navigator.clipboard.writeText(accountNumber.replace(/-/g, ""));
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const flash = (key: string, ms = 4500) => {
    setRestoreToast(bi(key));
    setTimeout(() => setRestoreToast(""), ms);
  };

  const handleRestorePurchases = async () => {
    setRestoring(true);
    try {
      const r = await restoreStorePurchases();
      flash(r === "ok" ? "restoreOk" : r === "unavailable" ? "storeOnly" : r === "signin" ? "signInFirst" : "restoreNone", 3500);
    } finally {
      setRestoring(false);
    }
  };

  const handleSubscribe = async () => {
    const r = await purchasePlan(selectedPlan, billingCycle);
    if (r === "cancelled") return;
    flash(r === "ok" ? "purchaseOk" : r === "unavailable" ? "storeOnly" : r === "signin" ? "signInFirst" : "purchaseFail");
  };

  return (
    <main className="min-h-screen bg-slate-50 flex flex-col justify-between">
      {/* Header Navigation */}
      <header className="border-b border-slate-200 bg-white sticky top-0 z-20 shadow-xs">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-4 sm:px-5 sm:py-3.5">
          <Link
            href="/"
            onClick={navigateToMainHome}
            className="inline-flex items-center shrink-0 hover:opacity-80 transition cursor-pointer"
            title={t("payment.backHome")}
          >
            <BrandLogo size="md" priority />
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {!native && <ReferralCard compact />}
            <Link
              href="/chat"
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:text-slate-900 shadow-2xs transition active:scale-[0.98] hidden sm:inline-block cursor-pointer"
            >
              💬 {t("payment.liveChatBtn")}
            </Link>
            <LanguageSwitcher locale={locale} onChange={setLocale} />
          </div>
        </div>
      </header>

      {/* Main Payment & Subscription Content */}
      <div className="mx-auto my-8 w-full max-w-2xl px-4 sm:px-6 space-y-6">
        {/* Toast Alerts */}
        {copied && (
          <div className="fixed top-16 right-6 z-50 rounded-2xl border border-emerald-500 bg-slate-900 px-4 py-3 text-xs font-bold text-emerald-300 shadow-2xl animate-fade-in flex items-center gap-2">
            <span>✓</span>
            <span>{t("payment.copySuccessToast")}</span>
          </div>
        )}
        {restoreToast && (
          <div className="fixed top-16 right-6 z-50 rounded-2xl border border-indigo-500 bg-slate-900 px-4 py-3 text-xs font-bold text-indigo-300 shadow-2xl animate-fade-in flex items-center gap-2">
            <span>ℹ️</span>
            <span>{restoreToast}</span>
          </div>
        )}

        {/* 1. Free Tier Quota Announcement */}
        <div className="rounded-3xl border border-emerald-300 bg-linear-to-br from-emerald-50 via-teal-50/50 to-white p-5 sm:p-6 shadow-md space-y-2">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-black text-white uppercase tracking-wider">
              {bi("freeBadge")}
            </span>
            <span className="text-xs font-bold text-emerald-800">
              <Bi k="freeScope" />
            </span>
          </div>
          <h2 className="text-base sm:text-lg font-black text-slate-900">
            <Bi k="freeHeadline" />
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            <Bi k="freeBody" />
          </p>
        </div>

        {/* 2. Subscription Plans Selection */}
        <div className="rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-xl space-y-6">
          <div className="text-center space-y-1.5">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900">
              <Bi k="plansTitle" />
            </h1>
            <p className="text-xs sm:text-sm font-medium text-slate-500">
              <Bi k="plansSubtitle" />
            </p>
          </div>

          {/* Plan Toggle Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Basic Plan Card */}
            <div
              onClick={() => setSelectedPlan("basic")}
              className={`rounded-2xl border-2 p-5 cursor-pointer transition relative space-y-3 ${
                selectedPlan === "basic"
                  ? "border-blue-600 bg-blue-50/50 shadow-md ring-2 ring-blue-500/20"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className="flex justify-between items-start">
                <span className="font-extrabold text-blue-900 text-sm">
                  {bi("basicName")}
                </span>
                <span className="text-xs font-bold text-blue-600 bg-blue-100 px-2.5 py-0.5 rounded-full">
                  {bi("basicTag")}
                </span>
              </div>
              <div>
                <span className="text-2xl font-black text-slate-900">₩{SUBSCRIPTION_PLANS.basic.monthlyPriceKrw.toLocaleString()}</span>
                <span className="text-xs font-bold text-slate-500"> {tx("perMonth")}</span>
              </div>
              <ul className="text-xs text-slate-600 space-y-1.5 pt-1">
                <li className="flex items-center gap-1.5">
                  <span className="text-emerald-600 font-bold">✓</span>
                  <span><Bi k="basicF1" /></span>
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-emerald-600 font-bold">✓</span>
                  <span><Bi k="basicF2" /></span>
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-emerald-600 font-bold">✓</span>
                  <span><Bi k="basicF3" /></span>
                </li>
              </ul>
            </div>

            {/* Pro Unlimited Plan Card */}
            <div
              onClick={() => setSelectedPlan("pro")}
              className={`rounded-2xl border-2 p-5 cursor-pointer transition relative space-y-3 ${
                selectedPlan === "pro"
                  ? "border-purple-600 bg-purple-50/50 shadow-md ring-2 ring-purple-500/20"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className="flex justify-between items-start">
                <span className="font-extrabold text-purple-900 text-sm">
                  {bi("proName")}
                </span>
                <span className="text-xs font-bold text-purple-600 bg-purple-100 px-2.5 py-0.5 rounded-full">
                  {bi("proTag")}
                </span>
              </div>
              <div>
                <span className="text-2xl font-black text-slate-900">₩{SUBSCRIPTION_PLANS.pro.monthlyPriceKrw.toLocaleString()}</span>
                <span className="text-xs font-bold text-slate-500"> {tx("perMonth")}</span>
              </div>
              <ul className="text-xs text-slate-600 space-y-1.5 pt-1">
                <li className="flex items-center gap-1.5">
                  <span className="text-purple-600 font-bold">✓</span>
                  <span><Bi k="proF1" /></span>
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-purple-600 font-bold">✓</span>
                  <span><Bi k="proF2" /></span>
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-purple-600 font-bold">✓</span>
                  <span><Bi k="proF3" /></span>
                </li>
              </ul>
            </div>
          </div>

          {/* 3. In-App Purchase & Restore Purchases (store apps only: the web cannot take this payment) */}
          {native && (
          <div className="space-y-3 pt-2">
            <button
              type="button"
              onClick={handleSubscribe}
              className={`w-full flex items-center justify-center gap-2 rounded-2xl py-4 text-sm font-black text-white shadow-md transition active:scale-[0.98] cursor-pointer ${
                selectedPlan === "basic"
                  ? "bg-gradient-to-r from-blue-600 to-indigo-600 hover:brightness-105"
                  : "bg-gradient-to-r from-purple-600 to-pink-600 hover:brightness-105"
              }`}
            >
              <span>💳</span>
              <span>
                {bi(selectedPlan === "basic" ? "subscribeBasic" : "subscribePro")} (₩{priceKrw.toLocaleString()} {tx("perMonth")})
              </span>
            </button>

            <button
              type="button"
              onClick={handleRestorePurchases}
              disabled={restoring}
              className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              <span>🔄</span>
              <span>{restoring ? bi("restoring") : bi("restore")}</span>
            </button>

            <p className="text-[11px] text-slate-400 text-center leading-normal">
              <Bi k="cancelNote" />
            </p>
          </div>
          )}
        </div>

        {!native && (
          <>
        {/* 4. Bank Transfer Alternative */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="font-extrabold text-xs text-slate-500 uppercase tracking-wider">
              {bi("bankTitle")}
            </span>
            <span className="text-xs font-bold text-slate-700">{tx("bankLine")}</span>
          </div>
          <div className="flex justify-between items-center text-xs">
            <span className="font-bold text-slate-500">{tx("holderPrefix")} {t("payment.accountHolder")}</span>
            <button
              type="button"
              onClick={handleCopyAccount}
              className="rounded-lg bg-slate-100 px-3 py-1 font-bold text-slate-700 hover:bg-slate-200 transition cursor-pointer"
            >
              {tx("copyAccount")}
            </button>
          </div>
        </div>

        {/* 5. Viral Referral Program Card */}
        <ReferralCard />
          </>
        )}

        {/* Navigation Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <Link
            href="/chat"
            className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-700 px-5 py-3.5 text-xs sm:text-sm font-black text-white shadow-md transition text-center cursor-pointer"
          >
            <span>💬</span>
            <span>{t("payment.liveChatBtn")}</span>
          </Link>

          <Link
            href="/"
            onClick={navigateToMainHome}
            className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200/90 bg-white px-5 py-3.5 text-xs sm:text-sm font-black text-slate-700 hover:bg-slate-50 transition text-center cursor-pointer"
          >
            <span>🏠</span>
            <span>{t("payment.homeBtn")}</span>
          </Link>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-400">
        LIFE.HELP · {t("payment.supportCenter")}
      </footer>
    </main>
  );
}
