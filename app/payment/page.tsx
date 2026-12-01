"use client";

import { useState } from "react";
import Link from "next/link";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { translate, type Locale } from "@/messages";
import { navigateToMainHome } from "@/lib/navigation";
import {
  SUBSCRIPTION_PLANS,
  calculateEffectiveSubscription,
  LEARN_REFERRAL_POLICY,
  type SubscriptionPlanId,
  type BillingCycle,
} from "@/lib/learn/domain/subscription";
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
  const [refCopied, setRefCopied] = useState(false);

  const accountNumber = "1002-080-001919";
  const [restoring, setRestoring] = useState(false);
  const [restoreToast, setRestoreToast] = useState("");

  // Subscription & Referral state
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlanId>("basic");
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("monthly");
  const [referralInput, setReferralInput] = useState("");
  const [appliedReferral, setAppliedReferral] = useState(false);
  const [activeReferralCount, setActiveReferralCount] = useState(0);

  const myReferralCode = "LIFE-STUDY-7788";
  const effectivePricing = calculateEffectiveSubscription(
    selectedPlan,
    billingCycle,
    activeReferralCount
  );

  const handleCopyAccount = () => {
    navigator.clipboard.writeText(accountNumber.replace(/-/g, ""));
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleCopyReferral = () => {
    navigator.clipboard.writeText(myReferralCode);
    setRefCopied(true);
    setTimeout(() => setRefCopied(false), 2500);
  };

  const handleApplyReferral = () => {
    if (!referralInput.trim()) return;
    setAppliedReferral(true);
    setRestoreToast(bi("refAppliedToast"));
    setTimeout(() => setRestoreToast(""), 3500);
  };

  const handleRestorePurchases = async () => {
    setRestoring(true);
    try {
      const cap = (window as unknown as {
        Capacitor?: {
          isNativePlatform?: () => boolean;
          Plugins?: { Purchases?: { restorePurchases: () => Promise<void> } };
        };
      }).Capacitor;
      if (cap?.isNativePlatform?.() && cap.Plugins?.Purchases) {
        await cap.Plugins.Purchases.restorePurchases();
      } else {
        await new Promise((r) => setTimeout(r, 1000));
      }
      setRestoreToast(bi("restoreOk"));
      setTimeout(() => setRestoreToast(""), 3500);
    } catch {
      setRestoreToast(bi("restoreNone"));
      setTimeout(() => setRestoreToast(""), 3500);
    } finally {
      setRestoring(false);
    }
  };

  const handleSubscribe = async () => {
    const plan = SUBSCRIPTION_PLANS[selectedPlan];
    const cap = (window as unknown as {
      Capacitor?: {
        isNativePlatform?: () => boolean;
        getPlatform?: () => string;
        Plugins?: { Purchases?: { purchaseStoreProduct?: (o: { productIdentifier: string }) => Promise<unknown> } };
      };
    }).Capacitor;
    const purchases = cap?.Plugins?.Purchases;
    if (!cap?.isNativePlatform?.() || !purchases?.purchaseStoreProduct) {
      setRestoreToast(bi("storeOnly"));
      setTimeout(() => setRestoreToast(""), 4500);
      return;
    }
    const ios = cap.getPlatform?.() === "ios";
    const productIdentifier = billingCycle === "annual"
      ? (ios ? plan.appleAnnualProductId : plan.googleAnnualProductId)
      : (ios ? plan.appleMonthlyProductId : plan.googleMonthlyProductId);
    try {
      await purchases.purchaseStoreProduct({ productIdentifier });
      setRestoreToast(bi("purchaseOk"));
    } catch {
      setRestoreToast(bi("purchaseFail"));
    }
    setTimeout(() => setRestoreToast(""), 4500);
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
            <ReferralCard compact />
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
        {refCopied && (
          <div className="fixed top-16 right-6 z-50 rounded-2xl border border-indigo-500 bg-slate-900 px-4 py-3 text-xs font-bold text-indigo-300 shadow-2xl animate-fade-in flex items-center gap-2">
            <span>✓</span>
            <span>{bi("refCopiedToast")}</span>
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

          {/* 3. Referral Program & Stacking Discount Box */}
          <div className="rounded-2xl border border-indigo-200 bg-linear-to-br from-indigo-50/70 via-white to-purple-50/50 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                <span>🤝</span>
                <span>{bi("refTitle")}</span>
              </h3>
              <span className="text-[11px] font-bold text-indigo-700 bg-indigo-100 px-2.5 py-0.5 rounded-full">
                {bi("refBadge")}
              </span>
            </div>

            {/* Friend Referral Input (For New Students) */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600">
                <Bi k="refInputLabel" />
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder={tx("refPlaceholder")}
                  value={referralInput}
                  onChange={(e) => setReferralInput(e.target.value)}
                  disabled={appliedReferral}
                  className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-mono font-bold uppercase tracking-wider bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={handleApplyReferral}
                  disabled={appliedReferral || !referralInput.trim()}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50 transition cursor-pointer"
                >
                  {appliedReferral ? tx("refApplied") : tx("refApply")}
                </button>
              </div>
            </div>

            {/* My Referral Code Sharing */}
            <div className="rounded-xl border border-dashed border-indigo-300 bg-white p-3.5 flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold text-slate-500">{bi("myCode")}</p>
                <p className="font-mono text-sm font-black text-indigo-950 tracking-wider">
                  {myReferralCode}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyReferral}
                className="rounded-lg bg-indigo-50 border border-indigo-200 px-3 py-1.5 text-xs font-black text-indigo-700 hover:bg-indigo-100 transition cursor-pointer"
              >
                {refCopied ? tx("copiedCode") : tx("copyCode")}
              </button>
            </div>

            {/* Interactive Referral Count Simulator */}
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="font-bold text-slate-700">{bi("refCountLabel")}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveReferralCount((c) => Math.max(0, c - 1))}
                    className="h-6 w-6 rounded-md bg-white border border-slate-300 font-bold flex items-center justify-center hover:bg-slate-100 cursor-pointer"
                  >
                    -
                  </button>
                  <span className="font-black text-indigo-900 font-mono text-sm w-8 text-center">
                    {activeReferralCount}{tx("refCountUnit")}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveReferralCount((c) => Math.min(999, c + 1))}
                    className="h-6 w-6 rounded-md bg-white border border-slate-300 font-bold flex items-center justify-center hover:bg-slate-100 cursor-pointer disabled:opacity-40"
                    disabled={activeReferralCount >= 999}
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Discount Result */}
              <div className="pt-2 border-t border-slate-200 space-y-1">
                <div className="flex justify-between text-slate-700">
                  <span>{bi("discountRate")}</span>
                  <strong className="text-indigo-600 font-black">
                    {effectivePricing.referralSummary.discountPercent.toFixed(1)}% {tx("discountSuffix")}
                    {effectivePricing.referralSummary.isMaxDiscountReached && ` ${tx("discountMax")}`}
                  </strong>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span>{bi(billingCycle === "annual" ? "finalAnnual" : "finalMonthly")}</span>
                  <strong className="text-slate-900 font-black text-sm">
                    ₩{effectivePricing.finalPriceKrw.toLocaleString()} {tx(billingCycle === "annual" ? "perYear" : "perMonth")}
                  </strong>
                </div>

                {effectivePricing.referralSummary.isMaxDiscountReached && (
                  <div className="mt-2 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-950 text-[11px] font-bold text-center">
                    <Bi k="maxBanner" />
                  </div>
                )}
              </div>
            </div>
          </div>

          <p className="text-[11px] font-medium text-slate-500 leading-relaxed"><Bi k="refNote" /></p>

          {/* 4. In-App Purchase & Restore Purchases Action */}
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
                {bi(selectedPlan === "basic" ? "subscribeBasic" : "subscribePro")} (₩{effectivePricing.finalPriceKrw.toLocaleString()} {tx("perMonth")})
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
        </div>

        {/* 5. Bank Transfer Alternative */}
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

        {/* 6. Viral Referral Program Card */}
        <ReferralCard />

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
