"use client";

import { useState, useMemo, useEffect } from "react";
import { useHelper } from "@/lib/helper/HelperContext";
import { useLocale, translate, type Locale } from "@/lib/i18n/LocaleContext";
import { services, isTutorService } from "@/lib/services";
import { koreanRegions } from "@/lib/region/regions";
import { getLocalizedSidoList, getLocalizedGunguList } from "@/lib/region/regionLocalization";
import { CANONICAL_SERVICE_SLUGS } from "@/lib/service/catalog";
import { MenuChevronUpDown } from "@/components/learn/MenuChevronUpDown";
import { getInviteCopy } from "@/lib/service/inviteI18n";

interface HelperAuthCardProps {
  defaultTab?: "register" | "login";
  initialServices?: string[];
  onSuccess?: () => void;
}

const ERROR_KEY: Record<string, string> = {
  RATE_LIMITED: "svc.auth.errRate",
  SERVICE_UNAVAILABLE: "svc.auth.errUnavailable",
  FORBIDDEN: "svc.auth.errCode",
  INVALID_INPUT: "svc.auth.errInput",
  INVALID_INVITE_CODE: "INVALID_INVITE_CODE",
};

/**
 * Helper application + sign-in, both against the server. Applying creates a PENDING helper and the server issues the access code
 * (shown ONCE here; only its hash is stored). Nothing is emailed or generated in the browser, and a helper can take requests only
 * after staff approve them.
 */
export function HelperAuthCard({ defaultTab = "register", initialServices, onSuccess }: HelperAuthCardProps) {
  const { locale, secondaryLocale, secondaryLocales, isBilingual, t } = useLocale();
  const { register, verifyAccessKey, refresh } = useHelper();

  const [tab, setTab] = useState<"register" | "login">(defaultTab);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [picked, setPicked] = useState<string[]>(initialServices && initialServices.length > 0 ? initialServices : []);
  const [sido, setSido] = useState(koreanRegions[0]?.name ?? "");
  const [gungu, setGungu] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [serviceRates, setServiceRates] = useState<Record<string, string>>({});
  const [code, setCode] = useState("");
  const [issued, setIssued] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const inviteCopy = useMemo(() => getInviteCopy(locale), [locale]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const q = (params.get("invite") ?? params.get("ref") ?? "").trim().toUpperCase();
    if (q && /^[A-Z0-9-]{4,32}$/.test(q)) {
      setInviteCode(q);
    }
  }, []);

  const activeSecondaryLocales: Locale[] = useMemo(() => {
    if (!isBilingual) return [];
    const list = secondaryLocales.filter((l) => l !== locale);
    if (list.length > 0) return list;
    if (secondaryLocale && secondaryLocale !== locale) return [secondaryLocale];
    if (locale !== "ko") return ["ko" as Locale];
    return [];
  }, [isBilingual, secondaryLocales, secondaryLocale, locale]);

  const canonical = services.filter((s) => CANONICAL_SERVICE_SLUGS.includes(s.slug));
  const localizedSidos = useMemo(() => getLocalizedSidoList(locale, isBilingual), [locale, isBilingual]);
  const localizedGungus = useMemo(() => getLocalizedGunguList(sido, locale, isBilingual), [sido, locale, isBilingual]);
  const fail = (codeKey: string) => setErrorCode(ERROR_KEY[codeKey] ?? "svc.auth.errGeneric");

  const submitRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const cleanInvite = inviteCode.trim().toUpperCase();
    if (!cleanInvite) return setErrorCode("INVALID_INVITE_CODE");
    if (!name.trim() || picked.length === 0) return setErrorCode("svc.auth.errInput");
    setErrorCode(null);
    setBusy(true);
    const parsedRates: Record<string, number> = {};
    for (const slug of picked) {
      const n = Math.round(Number(serviceRates[slug]));
      if (Number.isFinite(n) && n > 0) parsedRates[slug] = n;
    }
    const res = await register({ name: name.trim(), email: email.trim() || undefined, primaryLocale: locale, services: picked, regions: [{ sido, gungu }], inviteCode: cleanInvite, serviceRates: parsedRates });
    setBusy(false);
    if (res.success) setIssued(res.credential);
    else fail(res.error);
  };

  const submitLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setErrorCode(null);
    setBusy(true);
    const res = await verifyAccessKey(code);
    setBusy(false);
    if (res.success) onSuccess?.();
    else fail(res.error);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(issued ?? "");
      setCopied(true);
    } catch {
      /* the code is also on screen to copy by hand */
    }
  };

  if (issued) {
    return (
      <div className="droplet-card border border-slate-800 bg-slate-900/90 p-5 sm:p-6 shadow-2xl text-white" data-testid="helper-code-card">
        <h2 className="text-xl font-black flex items-center gap-2">
          <span>🔑</span>
          <span>{t("svc.auth.codeTitle")}</span>
        </h2>
        {isBilingual && (
          <div className="mt-1 space-y-0.5">
            {activeSecondaryLocales.map((secLoc) => {
              const sec = translate(secLoc, "svc.auth.codeTitle");
              if (!sec || sec === t("svc.auth.codeTitle")) return null;
              return (
                <p key={secLoc} className="text-sm font-bold text-blue-300">
                  {sec}
                </p>
              );
            })}
          </div>
        )}

        <div className="mt-3 droplet-banner border border-amber-500/30 bg-amber-500/10 p-3.5 space-y-1.5">
          <p className="text-xs font-bold text-amber-300">
            {t("svc.auth.codeWarn")}
          </p>
          {isBilingual && (
            <div className="space-y-0.5">
              {activeSecondaryLocales.map((secLoc) => {
                const sec = translate(secLoc, "svc.auth.codeWarn");
                if (!sec || sec === t("svc.auth.codeWarn")) return null;
                return (
                  <p key={secLoc} className="text-[11px] font-normal text-amber-200/90 leading-relaxed">
                    {sec}
                  </p>
                );
              })}
            </div>
          )}
        </div>

        <p data-testid="helper-code" dir="ltr" className="mt-4 break-all droplet-input border border-slate-700 bg-slate-800 p-4 text-center font-mono text-sm font-black tracking-wider select-all text-white">
          {issued}
        </p>

        {/* Action Buttons in same row: Principle 2: Equal Height (min-h-12 h-full) */}
        <div className="mt-4 grid gap-2 sm:grid-cols-2 items-stretch">
          <button
            type="button"
            onClick={copy}
            className="droplet-btn bg-slate-700 hover:bg-slate-600 min-h-12 h-full py-3 text-xs font-black cursor-pointer flex flex-col items-center justify-center gap-0.5 transition"
          >
            <span>{copied ? t("svc.auth.codeCopied") : t("svc.auth.codeCopy")}</span>
            {isBilingual && (
              <span className="text-[10px] font-normal text-slate-300">
                {activeSecondaryLocales
                  .map((secLoc) => translate(secLoc, copied ? "svc.auth.codeCopied" : "svc.auth.codeCopy"))
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            )}
          </button>
          <button
            type="button"
            data-testid="helper-code-saved"
            onClick={async () => { await refresh(); onSuccess?.(); }}
            className="droplet-btn bg-emerald-600 hover:bg-emerald-500 min-h-12 h-full py-3 text-xs font-black cursor-pointer flex flex-col items-center justify-center gap-0.5 transition"
          >
            <span>{t("svc.auth.codeContinue")}</span>
            {isBilingual && (
              <span className="text-[10px] font-normal text-emerald-100">
                {activeSecondaryLocales
                  .map((secLoc) => translate(secLoc, "svc.auth.codeContinue"))
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            )}
          </button>
        </div>

        <div className="mt-3 space-y-1">
          <p className="text-[11px] text-slate-400">
            {t("svc.auth.pendingNote")}
          </p>
          {isBilingual && (
            <div className="space-y-0.5">
              {activeSecondaryLocales.map((secLoc) => {
                const sec = translate(secLoc, "svc.auth.pendingNote");
                if (!sec || sec === t("svc.auth.pendingNote")) return null;
                return (
                  <p key={secLoc} className="text-[10px] text-slate-500 font-normal leading-relaxed">
                    {sec}
                  </p>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="droplet-card border border-slate-800 bg-slate-900/90 p-5 sm:p-6 shadow-2xl text-white">
      {/* Tab Switcher: Principle 2: Equal Height (min-h-12 h-full) in row, Principle 1: Diagonal Rounding */}
      <div className="mb-5 grid grid-cols-2 gap-1.5 bg-slate-950 p-1.5 droplet-card border border-slate-800/80 items-stretch">
        {(["register", "login"] as const).map((k) => {
          const primaryTabLabel = k === "register" ? t("svc.auth.tabRegister") : t("svc.auth.tabLogin");
          const icon = k === "register" ? "📝" : "🔑";
          const isSelected = tab === k;
          return (
            <button
              key={k}
              type="button"
              data-testid={`helper-tab-${k}`}
              onClick={() => { setTab(k); setErrorCode(null); }}
              className={`droplet-btn min-h-12 h-full py-2.5 px-2 text-xs sm:text-sm font-black transition cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                isSelected
                  ? "bg-blue-600 text-white shadow-lg"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-1.5">
                <span>{icon}</span>
                <span>{primaryTabLabel}</span>
              </span>
              {isBilingual && (
                <span className={`text-[11px] font-normal leading-tight ${isSelected ? "text-blue-100" : "text-slate-500"}`}>
                  {activeSecondaryLocales
                    .map((secLoc) => translate(secLoc, k === "register" ? "svc.auth.tabRegister" : "svc.auth.tabLogin"))
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Card Header & Description */}
      <div className="mb-4">
        <h2 className="text-xl font-black">
          {tab === "register" ? t("svc.auth.registerTitle") : t("svc.auth.loginTitle")}
        </h2>
        {isBilingual && (
          <div className="mt-0.5 space-y-0.5">
            {activeSecondaryLocales.map((secLoc) => {
              const secTitle = translate(secLoc, tab === "register" ? "svc.auth.registerTitle" : "svc.auth.loginTitle");
              if (!secTitle || secTitle === (tab === "register" ? t("svc.auth.registerTitle") : t("svc.auth.loginTitle"))) return null;
              return (
                <div key={secLoc} className="text-sm font-bold text-blue-300">
                  {secTitle}
                </div>
              );
            })}
          </div>
        )}
        <p className="mt-1 text-xs text-slate-300">
          {tab === "register" ? t("svc.auth.registerDesc") : t("svc.auth.loginDesc")}
        </p>
        {isBilingual && (
          <div className="mt-0.5 space-y-0.5">
            {activeSecondaryLocales.map((secLoc) => {
              const secDesc = translate(secLoc, tab === "register" ? "svc.auth.registerDesc" : "svc.auth.loginDesc");
              if (!secDesc || secDesc === (tab === "register" ? t("svc.auth.registerDesc") : t("svc.auth.loginDesc"))) return null;
              return (
                <p key={secLoc} className="text-xs text-slate-400 font-normal leading-relaxed">
                  {secDesc}
                </p>
              );
            })}
          </div>
        )}
      </div>

      {/* Error Alert */}
      {errorCode && (
        <div role="alert" data-testid="helper-auth-error" className="mb-4 droplet-card bg-red-950/50 border border-red-800/80 p-3 text-xs font-bold text-red-200 space-y-1">
          <div className="flex items-center gap-1.5">
            <span>⚠️</span>
            <span>{errorCode === "INVALID_INVITE_CODE" ? inviteCopy.errInvalidInviteCode : t(errorCode)}</span>
          </div>
          {isBilingual && errorCode !== "INVALID_INVITE_CODE" && (
            <div className="pl-5 space-y-0.5">
              {activeSecondaryLocales.map((secLoc) => {
                const sec = translate(secLoc, errorCode);
                if (!sec || sec === t(errorCode)) return null;
                return (
                  <p key={secLoc} className="text-[11px] font-normal text-red-300">
                    {sec}
                  </p>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === "login" ? (
        <form onSubmit={submitLogin} className="space-y-4">
          <label className="block text-xs font-bold text-slate-300">
            <span className="flex items-center gap-1.5 flex-wrap">
              <span>{t("svc.auth.loginLabel")}</span>
              {isBilingual && activeSecondaryLocales.map((secLoc) => {
                const sec = translate(secLoc, "svc.auth.loginLabel");
                if (!sec || sec === t("svc.auth.loginLabel")) return null;
                return (
                  <span key={secLoc} className="text-slate-400 font-normal text-[11px]">
                    ({sec})
                  </span>
                );
              })}
            </span>
            <input
              data-testid="helper-code-input"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              autoComplete="off"
              spellCheck={false}
              dir="ltr"
              placeholder={isBilingual && activeSecondaryLocales.length > 0 ? `${t("svc.auth.loginLabel")} · ${activeSecondaryLocales.map(l => translate(l, "svc.auth.loginLabel")).filter(Boolean).join(" · ")}` : t("svc.auth.loginLabel")}
              className="mt-1.5 w-full h-14 min-h-14 droplet-input border border-slate-700 bg-slate-800 p-4 text-center font-mono text-sm font-black text-white outline-none focus:border-blue-500"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            data-testid="helper-login-submit"
            className="w-full min-h-14 droplet-btn-lg bg-emerald-600 hover:bg-emerald-500 py-3.5 sm:py-4 text-sm font-black text-white disabled:opacity-50 cursor-pointer flex flex-col items-center justify-center gap-0.5 shadow-lg transition"
          >
            <span className="text-base font-black">{busy ? t("svc.auth.working") : t("svc.auth.loginSubmit")}</span>
            {isBilingual && !busy && (
              <span className="text-xs font-medium text-emerald-100">
                {activeSecondaryLocales
                  .map((secLoc) => translate(secLoc, "svc.auth.loginSubmit"))
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            )}
          </button>
        </form>
      ) : (
        <form onSubmit={submitRegister} className="space-y-4">
          {/* Invite / Referral Code (Required) */}
          <label className="block text-xs font-bold text-amber-300">
            <span className="flex items-center gap-1.5 flex-wrap">
              <span>🎟️ {inviteCopy.inviteCodeLabel}</span>
            </span>
            <p className="mt-0.5 text-[11px] font-normal text-slate-400">
              {inviteCopy.inviteCodeHint}
            </p>
            <input
              data-testid="helper-invite-code"
              required
              maxLength={32}
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              autoComplete="off"
              spellCheck={false}
              dir="ltr"
              placeholder={inviteCopy.inviteCodePlaceholder}
              className="mt-1.5 w-full h-12 min-h-12 droplet-input border border-amber-500/50 bg-slate-800 px-3.5 font-mono text-sm font-black tracking-wider text-white outline-none focus:border-amber-400"
            />
          </label>

          {/* Helper Name */}
          <label className="block text-xs font-bold text-slate-300">
            <span className="flex items-center gap-1.5 flex-wrap">
              <span>{t("svc.auth.name")}</span>
              {isBilingual && activeSecondaryLocales.map((secLoc) => {
                const sec = translate(secLoc, "svc.auth.name");
                if (!sec || sec === t("svc.auth.name")) return null;
                return (
                  <span key={secLoc} className="text-slate-400 font-normal text-[11px]">
                    ({sec})
                  </span>
                );
              })}
            </span>
            <input
              data-testid="helper-name"
              required
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={isBilingual && activeSecondaryLocales.length > 0 ? `${t("svc.auth.name")} · ${activeSecondaryLocales.map(l => translate(l, "svc.auth.name")).filter(Boolean).join(" · ")}` : t("svc.auth.name")}
              className="mt-1.5 w-full h-12 min-h-12 droplet-input border border-slate-700 bg-slate-800 px-3.5 text-sm text-white outline-none focus:border-blue-500"
            />
          </label>

          {/* Email */}
          <label className="block text-xs font-bold text-slate-300">
            <span className="flex items-center gap-1.5 flex-wrap">
              <span>{t("svc.auth.email")}</span>
              {isBilingual && activeSecondaryLocales.map((secLoc) => {
                const sec = translate(secLoc, "svc.auth.email");
                if (!sec || sec === t("svc.auth.email")) return null;
                return (
                  <span key={secLoc} className="text-slate-400 font-normal text-[11px]">
                    ({sec})
                  </span>
                );
              })}
            </span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              dir="ltr"
              placeholder="example@life.help"
              className="mt-1.5 w-full h-12 min-h-12 droplet-input border border-slate-700 bg-slate-800 px-3.5 text-sm text-white outline-none focus:border-blue-500"
            />
          </label>

          {/* Available Services: Principle 2: Equal Height in same row (items-stretch, h-full), Principle 1: Diagonal Rounding */}
          <fieldset>
            <legend className="text-xs font-bold text-slate-300 mb-1">
              <span className="flex items-center gap-1.5 flex-wrap">
                <span>{t("svc.auth.services")}</span>
                {isBilingual && activeSecondaryLocales.map((secLoc) => {
                  const sec = translate(secLoc, "svc.auth.services");
                  if (!sec || sec === t("svc.auth.services")) return null;
                  return (
                    <span key={secLoc} className="text-slate-400 font-normal text-[11px]">
                      ({sec})
                    </span>
                  );
                })}
              </span>
            </legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2 items-stretch">
              {canonical.map((s) => {
                const rawTitle = t(`service.${s.key}`);
                const primaryTitle = rawTitle && !rawTitle.startsWith("service.") ? rawTitle : (locale === "ko" ? s.ko : s.vi);
                const isChecked = picked.includes(s.slug);
                return (
                  <label
                    key={s.slug}
                    className={`droplet-btn flex items-start gap-2.5 p-3 min-h-[58px] h-full text-xs font-bold cursor-pointer transition ${
                      isChecked
                        ? "border-blue-500 bg-blue-950/40 text-white shadow-xs"
                        : "border-slate-700 bg-slate-800/60 text-slate-200 hover:border-slate-600"
                    }`}
                  >
                    <input
                      type="checkbox"
                      data-testid={`helper-service-${s.slug}`}
                      checked={isChecked}
                      onChange={() =>
                        setPicked((cur) =>
                          cur.includes(s.slug) ? cur.filter((x) => x !== s.slug) : [...cur, s.slug]
                        )
                      }
                      className="mt-0.5 h-4 w-4 droplet-checkbox border-slate-600 bg-slate-700 text-blue-600 focus:ring-blue-500 cursor-pointer shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="block font-bold leading-snug">{primaryTitle}</span>
                      {isBilingual && (
                        <div className="mt-0.5 space-y-0.5">
                          {activeSecondaryLocales.map((secLoc) => {
                            const secTitle = translate(secLoc, `service.${s.key}`);
                            if (!secTitle || secTitle === primaryTitle) return null;
                            return (
                              <p key={secLoc} className="text-[11px] text-slate-400 font-normal leading-tight">
                                {secTitle}
                              </p>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* Per-service published pricing (50-min lesson for tutors / per-service rate for all services) */}
          {picked.length > 0 && (
            <div className="droplet-card border border-emerald-500/30 bg-emerald-950/20 p-3.5 space-y-2.5">
              <div>
                <p className="text-xs font-black text-emerald-300">
                  💰 {locale === "ko" ? "서비스별 희망 요금 책정 (고객에게 공개)" : "Your Published Rate per Service (KRW)"}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  {locale === "ko"
                    ? "선생님은 50분 수업 기준, 기타 서비스는 1회 기준 요금을 원화로 입력해 주세요. 등록 후에도 워크스페이스에서 언제든 변경할 수 있습니다."
                    : "Enter your rate in KRW (per 50-min lesson for tutors, per session for other services). Customers see this when choosing a helper."}
                </p>
              </div>
              <div className="space-y-2">
                {picked.map((slug) => {
                  const srv = canonical.find((c) => c.slug === slug);
                  if (!srv) return null;
                  const titleRaw = t(`service.${srv.key}`);
                  const title = titleRaw && !titleRaw.startsWith("service.") ? titleRaw : (locale === "ko" ? srv.ko : srv.vi);
                  const tutor = isTutorService(slug);
                  return (
                    <label key={slug} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-slate-700/80 bg-slate-900/70 px-3 py-2 text-xs">
                      <span className="font-bold text-slate-200">
                        {srv.icon} {title}
                        <span className="ml-1.5 text-[10px] text-emerald-400 font-semibold">
                          ({tutor ? (locale === "ko" ? "50분 수업당" : "per 50-min lesson") : (locale === "ko" ? "1회 기준" : "per service")})
                        </span>
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-slate-400 font-bold">₩</span>
                        <input
                          type="number"
                          min={1000}
                          max={10000000}
                          step={1000}
                          dir="ltr"
                          data-testid={`helper-rate-${slug}`}
                          value={serviceRates[slug] ?? ""}
                          onChange={(e) => setServiceRates((prev) => ({ ...prev, [slug]: e.target.value }))}
                          placeholder={tutor ? "35000" : "50000"}
                          className="w-28 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-right font-mono text-xs font-bold text-white outline-none focus:border-emerald-400"
                        />
                        <span className="text-[11px] text-slate-400">{locale === "ko" ? "원" : "KRW"}</span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Operating Region: Principle 1: Diagonal Asymmetric Rounding, Principle 2: Equal Height (h-12 min-h-12) */}
          <div>
            <div className="text-xs font-bold text-slate-300 mb-1 flex items-center gap-1.5 flex-wrap">
              <span>{t("svc.auth.region")}</span>
              {isBilingual && activeSecondaryLocales.map((secLoc) => {
                const sec = translate(secLoc, "svc.auth.region");
                if (!sec || sec === t("svc.auth.region")) return null;
                return (
                  <span key={secLoc} className="text-slate-400 font-normal text-[11px]">
                    ({sec})
                  </span>
                );
              })}
            </div>
            <div className="mt-1.5 grid gap-2 sm:grid-cols-2 items-stretch">
              {/* Sido Selector Box: Diagonal Asymmetric Rounding & Equal Height */}
              <div className="relative flex items-center h-12 min-h-12 droplet-card border border-slate-700 bg-slate-800 px-3 transition focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500/50">
                <span className="text-sm select-none mr-2 text-slate-400 shrink-0" aria-hidden="true">
                  📍
                </span>
                <select
                  data-testid="helper-sido"
                  aria-label={t("svc.auth.region")}
                  value={sido}
                  onChange={(e) => {
                    setSido(e.target.value);
                    setGungu("");
                  }}
                  className="w-full h-full bg-transparent text-sm font-bold text-white outline-none cursor-pointer appearance-none [-webkit-appearance:none] pr-6"
                >
                  {localizedSidos.map((s) => (
                    <option key={s.key} value={s.ko} className="bg-slate-900 text-white py-1">
                      {s.display}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute right-3 flex items-center">
                  <MenuChevronUpDown className="text-slate-400" />
                </div>
              </div>

              {/* Gungu Selector Box: Diagonal Asymmetric Rounding & Equal Height */}
              <div className="relative flex items-center h-12 min-h-12 droplet-card border border-slate-700 bg-slate-800 px-3 transition focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500/50">
                <span className="text-sm select-none mr-2 text-slate-400 shrink-0" aria-hidden="true">
                  🏘️
                </span>
                <select
                  data-testid="helper-gungu"
                  aria-label={t("svc.auth.region")}
                  value={gungu}
                  onChange={(e) => setGungu(e.target.value)}
                  className="w-full h-full bg-transparent text-sm font-bold text-white outline-none cursor-pointer appearance-none [-webkit-appearance:none] pr-6"
                >
                  <option value="" className="bg-slate-900 text-white py-1">
                    {t("svc.auth.wholeProvince")}
                    {isBilingual && activeSecondaryLocales.map((secLoc) => {
                      const sec = translate(secLoc, "svc.auth.wholeProvince");
                      if (!sec || sec === t("svc.auth.wholeProvince")) return "";
                      return ` (${sec})`;
                    }).join("")}
                  </option>
                  {localizedGungus.map((g) => (
                    <option key={g.key} value={g.ko} className="bg-slate-900 text-white py-1">
                      {g.display}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute right-3 flex items-center">
                  <MenuChevronUpDown className="text-slate-400" />
                </div>
              </div>
            </div>
          </div>

          {/* Register Submit Button */}
          <button
            type="submit"
            disabled={busy}
            data-testid="helper-register-submit"
            className="w-full min-h-14 droplet-btn-lg bg-blue-600 hover:bg-blue-500 py-3.5 sm:py-4 text-sm font-black text-white disabled:opacity-50 cursor-pointer flex flex-col items-center justify-center gap-0.5 shadow-lg transition"
          >
            <span className="text-base font-black">
              {busy ? t("svc.auth.working") : t("svc.auth.registerSubmit")}
            </span>
            {isBilingual && !busy && (
              <span className="text-xs font-semibold text-blue-100">
                {activeSecondaryLocales
                  .map((secLoc) => translate(secLoc, "svc.auth.registerSubmit"))
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
