"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLearner } from "./LearnerProvider";
import {
  CATEGORY_INFO,
  getAllSituationalDialogues,
  getCategoryList,
  type SituationCategory,
  type SituationalDialogue,
} from "@/lib/learn/content/dialogues";
import {
  CATEGORIES_I18N,
  KOREAN_LANDMARKS_I18N,
  HUB_UI_TEXTS,
  ALL_DIALOGUE_TITLES,
} from "@/lib/learn/content/dialogues/i18n";

type Gloss = Record<string, string>;
const glossCache: Record<string, Gloss | null> = {};

/** Learner-language glosses for the Korean dialogues (/dialogue-i18n/<locale>.json); null while loading or when the locale has none. */
function useDialogueGloss(locale: string, enabled: boolean): Gloss | null {
  const [gloss, setGloss] = useState<Gloss | null>(() => glossCache[locale] ?? null);
  useEffect(() => {
    if (!enabled || locale === "ko" || locale === "en") { setGloss(null); return; }
    if (glossCache[locale] !== undefined) { setGloss(glossCache[locale]); return; }
    let active = true;
    fetch(`/dialogue-i18n/${locale}.json`)
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .then((d) => { glossCache[locale] = d; if (active) setGloss(d); });
    return () => { active = false; };
  }, [locale, enabled]);
  return gloss;
}

export function SituationalDialoguesHub() {
  const { site, href, locale, isBilingual, secondaryLocale } = useLearner();
  const [selectedCat, setSelectedCat] = useState<SituationCategory | "all">("all");

  const gloss = useDialogueGloss(locale || "en", site === "korean");

  if (site !== "english" && site !== "korean") return null;

  const isKorean = site === "korean";
  const categories = getCategoryList();
  const allDialogues = getAllSituationalDialogues(site);

  const loc = locale || "en";
  const secLoc = secondaryLocale || "ko";

  const ui = HUB_UI_TEXTS[loc as keyof typeof HUB_UI_TEXTS] || (isKorean ? HUB_UI_TEXTS.ko : HUB_UI_TEXTS.en);
  const secUi = isBilingual && secLoc ? (HUB_UI_TEXTS[secLoc as keyof typeof HUB_UI_TEXTS] || null) : null;

  const filtered =
    selectedCat === "all"
      ? allDialogues
      : allDialogues.filter((d) => d.category === selectedCat);

  return (
    <section
      className="l-card l-stack"
      style={{
        marginTop: "1.5rem",
        marginBottom: "1.5rem",
        background: isKorean
          ? "linear-gradient(135deg, rgba(236, 253, 245, 0.85) 0%, rgba(240, 253, 250, 0.85) 100%)"
          : "linear-gradient(135deg, rgba(238, 242, 255, 0.85) 0%, rgba(245, 243, 255, 0.85) 100%)",
        border: isKorean ? "1px solid rgba(16, 185, 129, 0.4)" : "1px solid rgba(99, 102, 241, 0.4)",
        borderRadius: "18px",
        padding: "1.5rem",
        boxShadow: "0 4px 20px rgba(0, 0, 0, 0.06)",
      }}
      aria-labelledby="situational-dialogues-title"
    >
      {/* Subject Distinct Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem", flexWrap: "wrap" }}>
            <span
              style={{
                fontSize: "0.72rem",
                fontWeight: 800,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                padding: "2px 8px",
                borderRadius: "4px",
                backgroundColor: isKorean ? "rgba(5, 150, 105, 0.15)" : "rgba(79, 70, 229, 0.15)",
                color: isKorean ? "#059669" : "#4f46e5",
              }}
            >
              {isKorean ? ui.k_badge : ui.badge}
              {secUi && (
                <span style={{ opacity: 0.8, marginLeft: 6, fontWeight: 700 }}>
                  · {isKorean ? secUi.k_badge : secUi.badge}
                </span>
              )}
            </span>
            <span style={{ fontSize: "0.8rem", color: "#64748b" }}>
              {isKorean ? ui.k_sub : ui.sub}
              {secUi && (
                <span style={{ opacity: 0.85, marginLeft: 6 }}>
                  · {isKorean ? secUi.k_sub : secUi.sub}
                </span>
              )}
            </span>
          </div>

          <h2 id="situational-dialogues-title" className="l-h2" style={{ margin: 0, display: "flex", alignItems: "flex-start", gap: "0.5rem" }}>
            <span style={{ marginTop: 2 }}>{isKorean ? "🏛️" : "🧭"}</span>
            <div>
              <span>{isKorean ? ui.k_title : ui.title}</span>
              {secUi && (
                <span style={{ display: "block", fontSize: "0.82em", fontWeight: 700, color: isKorean ? "#047857" : "#4338ca", marginTop: 2 }}>
                  {isKorean ? secUi.k_title : secUi.title}
                </span>
              )}
            </div>
          </h2>
          <div className="l-muted" style={{ margin: "0.35rem 0 0 0", fontSize: "0.92rem", lineHeight: 1.5 }}>
            <p style={{ margin: 0 }}>{isKorean ? ui.k_desc : ui.desc}</p>
            {secUi && (
              <p style={{ margin: "0.25rem 0 0 0", fontSize: "0.85rem", opacity: 0.85 }}>
                {isKorean ? secUi.k_desc : secUi.desc}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* 4 Unique Gameplay Pillars Banner */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: "0.75rem",
          margin: "1rem 0",
          padding: "1rem",
          backgroundColor: "rgba(255, 255, 255, 0.85)",
          borderRadius: "12px",
          border: isKorean ? "1px solid rgba(16, 185, 129, 0.25)" : "1px solid rgba(99, 102, 241, 0.25)",
        }}
      >
        {isKorean ? (
          <>
            <div style={{ display: "flex", gap: "0.5rem", alignItems: "flex-start" }}>
              <span style={{ fontSize: "1.3rem" }}>🏛️</span>
              <div>
                <strong style={{ fontSize: "0.85rem", color: "#065f46", display: "block" }}>
                  {ui.kp1_title}
                  {secUi && <span style={{ fontSize: "0.8em", fontWeight: 600, opacity: 0.85, display: "block" }}>{secUi.kp1_title}</span>}
                </strong>
                <p style={{ margin: 0, fontSize: "0.76rem", color: "#64748b" }}>
                  {ui.kp1_desc}
                  {secUi && <span style={{ display: "block", opacity: 0.85 }}>{secUi.kp1_desc}</span>}
                </p>
              </div>
            </div>
            <div style={{ display: "flex", gap: "0.5rem", alignItems: "flex-start" }}>
              <span style={{ fontSize: "1.3rem" }}>🪕</span>
              <div>
                <strong style={{ fontSize: "0.85rem", color: "#065f46", display: "block" }}>
                  {ui.kp2_title}
                  {secUi && <span style={{ fontSize: "0.8em", fontWeight: 600, opacity: 0.85, display: "block" }}>{secUi.kp2_title}</span>}
                </strong>
                <p style={{ margin: 0, fontSize: "0.76rem", color: "#64748b" }}>
                  {ui.kp2_desc}
                  {secUi && <span style={{ display: "block", opacity: 0.85 }}>{secUi.kp2_desc}</span>}
                </p>
              </div>
            </div>
            <div style={{ display: "flex", gap: "0.5rem", alignItems: "flex-start" }}>
              <span style={{ fontSize: "1.3rem" }}>📜</span>
              <div>
                <strong style={{ fontSize: "0.85rem", color: "#065f46", display: "block" }}>
                  {ui.kp3_title}
                  {secUi && <span style={{ fontSize: "0.8em", fontWeight: 600, opacity: 0.85, display: "block" }}>{secUi.kp3_title}</span>}
                </strong>
                <p style={{ margin: 0, fontSize: "0.76rem", color: "#64748b" }}>
                  {ui.kp3_desc}
                  {secUi && <span style={{ display: "block", opacity: 0.85 }}>{secUi.kp3_desc}</span>}
                </p>
              </div>
            </div>
            <div style={{ display: "flex", gap: "0.5rem", alignItems: "flex-start" }}>
              <span style={{ fontSize: "1.3rem" }}>🎖️</span>
              <div>
                <strong style={{ fontSize: "0.85rem", color: "#065f46", display: "block" }}>
                  {ui.kp4_title}
                  {secUi && <span style={{ fontSize: "0.8em", fontWeight: 600, opacity: 0.85, display: "block" }}>{secUi.kp4_title}</span>}
                </strong>
                <p style={{ margin: 0, fontSize: "0.76rem", color: "#64748b" }}>
                  {ui.kp4_desc}
                  {secUi && <span style={{ display: "block", opacity: 0.85 }}>{secUi.kp4_desc}</span>}
                </p>
              </div>
            </div>
          </>
        ) : (
          <>
            <div style={{ display: "flex", gap: "0.5rem", alignItems: "flex-start" }}>
              <span style={{ fontSize: "1.3rem" }}>🛫</span>
              <div>
                <strong style={{ fontSize: "0.85rem", color: "#3730a3", display: "block" }}>
                  {ui.p1_title}
                  {secUi && <span style={{ fontSize: "0.8em", fontWeight: 600, opacity: 0.85, display: "block" }}>{secUi.p1_title}</span>}
                </strong>
                <p style={{ margin: 0, fontSize: "0.76rem", color: "#64748b" }}>
                  {ui.p1_desc}
                  {secUi && <span style={{ display: "block", opacity: 0.85 }}>{secUi.p1_desc}</span>}
                </p>
              </div>
            </div>
            <div style={{ display: "flex", gap: "0.5rem", alignItems: "flex-start" }}>
              <span style={{ fontSize: "1.3rem" }}>⚡</span>
              <div>
                <strong style={{ fontSize: "0.85rem", color: "#3730a3", display: "block" }}>
                  {ui.p2_title}
                  {secUi && <span style={{ fontSize: "0.8em", fontWeight: 600, opacity: 0.85, display: "block" }}>{secUi.p2_title}</span>}
                </strong>
                <p style={{ margin: 0, fontSize: "0.76rem", color: "#64748b" }}>
                  {ui.p2_desc}
                  {secUi && <span style={{ display: "block", opacity: 0.85 }}>{secUi.p2_desc}</span>}
                </p>
              </div>
            </div>
            <div style={{ display: "flex", gap: "0.5rem", alignItems: "flex-start" }}>
              <span style={{ fontSize: "1.3rem" }}>🎫</span>
              <div>
                <strong style={{ fontSize: "0.85rem", color: "#3730a3", display: "block" }}>
                  {ui.p3_title}
                  {secUi && <span style={{ fontSize: "0.8em", fontWeight: 600, opacity: 0.85, display: "block" }}>{secUi.p3_title}</span>}
                </strong>
                <p style={{ margin: 0, fontSize: "0.76rem", color: "#64748b" }}>
                  {ui.p3_desc}
                  {secUi && <span style={{ display: "block", opacity: 0.85 }}>{secUi.p3_desc}</span>}
                </p>
              </div>
            </div>
            <div style={{ display: "flex", gap: "0.5rem", alignItems: "flex-start" }}>
              <span style={{ fontSize: "1.3rem" }}>🎖️</span>
              <div>
                <strong style={{ fontSize: "0.85rem", color: "#3730a3", display: "block" }}>
                  {ui.p4_title}
                  {secUi && <span style={{ fontSize: "0.8em", fontWeight: 600, opacity: 0.85, display: "block" }}>{secUi.p4_title}</span>}
                </strong>
                <p style={{ margin: 0, fontSize: "0.76rem", color: "#64748b" }}>
                  {ui.p4_desc}
                  {secUi && <span style={{ display: "block", opacity: 0.85 }}>{secUi.p4_desc}</span>}
                </p>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Category Filter Chips */}
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", margin: "0.5rem 0 1rem 0" }}>
        <button
          type="button"
          onClick={() => setSelectedCat("all")}
          style={{
            padding: "0.4rem 0.9rem",
            borderRadius: "20px",
            border: selectedCat === "all"
              ? isKorean ? "1.5px solid #059669" : "1.5px solid #4f46e5"
              : "1px solid #cbd5e1",
            backgroundColor: selectedCat === "all"
              ? isKorean ? "#059669" : "#4f46e5"
              : "#ffffff",
            color: selectedCat === "all" ? "#ffffff" : "#334155",
            fontWeight: selectedCat === "all" ? 600 : 400,
            cursor: "pointer",
            fontSize: "0.85rem",
            transition: "all 0.15s ease",
          }}
        >
          {isKorean ? `${ui.k_all_filter} (${allDialogues.length})` : `${ui.all_filter} (${allDialogues.length})`}
          {secUi && (
            <span style={{ opacity: 0.85, marginLeft: 4, fontSize: "0.85em" }}>
              / {isKorean ? secUi.k_all_filter : secUi.all_filter}
            </span>
          )}
        </button>
        {categories.map((cat) => {
          const isSelected = selectedCat === cat.id;
          const catDef = CATEGORIES_I18N[cat.id as keyof typeof CATEGORIES_I18N];
          const catNamePrimary = catDef ? (catDef[loc as keyof typeof catDef]?.name || catDef.en.name) : (isKorean ? cat.nameKo : cat.nameEn);
          const catNameSec = secUi && catDef ? (catDef[secLoc as keyof typeof catDef]?.name || catDef.ko.name) : null;

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCat(cat.id)}
              style={{
                padding: "0.4rem 0.9rem",
                borderRadius: "20px",
                border: isSelected
                  ? isKorean ? "1.5px solid #059669" : "1.5px solid #4f46e5"
                  : "1px solid #cbd5e1",
                backgroundColor: isSelected
                  ? isKorean ? "#059669" : "#4f46e5"
                  : "#ffffff",
                color: isSelected ? "#ffffff" : "#334155",
                fontWeight: isSelected ? 600 : 400,
                cursor: "pointer",
                fontSize: "0.85rem",
                display: "flex",
                alignItems: "center",
                gap: "0.35rem",
                transition: "all 0.15s ease",
              }}
            >
              <span>{cat.emoji}</span>
              <span>{catNamePrimary}</span>
              {catNameSec && catNameSec !== catNamePrimary && (
                <span style={{ opacity: 0.82, fontSize: "0.82em" }}>
                  · {catNameSec}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Dialogue Cards Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))",
          gap: "1.1rem",
        }}
      >
        {filtered.map((dlg) => (
          <DialogueCard
            key={dlg.id}
            dlg={dlg}
            href={href}
            site={site}
            isKorean={isKorean}
            locale={loc}
            gloss={gloss}
            secondaryLocale={secLoc}
            isBilingual={isBilingual}
            ui={ui}
            secUi={secUi}
          />
        ))}
      </div>
    </section>
  );
}

function DialogueCard({
  dlg,
  href,
  site,
  isKorean,
  locale,
  gloss,
  secondaryLocale,
  isBilingual,
  ui,
  secUi,
}: {
  dlg: SituationalDialogue;
  href: (path: string) => string;
  site: string;
  isKorean: boolean;
  locale: string;
  gloss: Gloss | null;
  secondaryLocale: string;
  isBilingual: boolean;
  ui: any;
  secUi: any;
}) {
  const lessonPath = href(`/lesson/lesson-${dlg.id}`);
  const catInfo = CATEGORY_INFO[dlg.category];
  const displayImage = dlg.imageUrl || catInfo?.imageUrl;
  // Korean is the target language here. For non-English learner locales, keep Korean visible as the fallback until a gloss is loaded.
  const learnerLang = isKorean && locale !== "ko" && locale !== "en";

  const catDef = CATEGORIES_I18N[dlg.category as keyof typeof CATEGORIES_I18N];
  const korLandmarkDef = KOREAN_LANDMARKS_I18N[dlg.category as keyof typeof KOREAN_LANDMARKS_I18N];

  // Resolve Landmark / Gateway
  const primaryLandmark = isKorean
    ? (korLandmarkDef?.[locale as keyof typeof korLandmarkDef]?.name || (learnerLang ? korLandmarkDef?.ko.name : korLandmarkDef?.en.name) || dlg.locationKo)
    : (catDef?.[locale as keyof typeof catDef]?.landmark || catDef?.en.landmark || dlg.locationEn);

  const secLandmark = isBilingual && secondaryLocale
    ? (isKorean
        ? (korLandmarkDef?.[secondaryLocale as keyof typeof korLandmarkDef]?.name || korLandmarkDef?.ko.name)
        : (catDef?.[secondaryLocale as keyof typeof catDef]?.landmark || catDef?.ko.landmark))
    : null;

  // Resolve Phase
  const phaseStep = Math.min(5, Math.max(1, dlg.difficulty));
  const primaryPhaseName = isKorean
    ? (korLandmarkDef?.[locale as keyof typeof korLandmarkDef]?.phases[phaseStep - 1] || (learnerLang ? korLandmarkDef?.ko.phases[phaseStep - 1] : korLandmarkDef?.en.phases[phaseStep - 1]) || "기단 다지기")
    : (catDef?.[locale as keyof typeof catDef]?.phases[phaseStep - 1] || catDef?.en.phases[phaseStep - 1] || "Takeoff Roll");

  const secPhaseName = isBilingual && secondaryLocale
    ? (isKorean
        ? (korLandmarkDef?.[secondaryLocale as keyof typeof korLandmarkDef]?.phases[phaseStep - 1] || korLandmarkDef?.ko.phases[phaseStep - 1])
        : (catDef?.[secondaryLocale as keyof typeof catDef]?.phases[phaseStep - 1] || catDef?.ko.phases[phaseStep - 1]))
    : null;

  const progressPct = phaseStep * 20;

  // Resolve Dialogue Title
  const titles = ALL_DIALOGUE_TITLES[dlg.id];
  // Korean site, learner locale not ko/en: show the learner's language first and the Korean original beneath (never English).
  const primaryTitle = learnerLang
    ? gloss?.[`${dlg.id}.title`] || titles?.[locale as keyof typeof titles] || dlg.titleKo
    : titles?.[locale as keyof typeof titles] || (isKorean ? dlg.titleKo : dlg.titleEn);
  const secTitle = learnerLang
    ? dlg.titleKo
    : isBilingual && secondaryLocale
      ? (titles?.[secondaryLocale as keyof typeof titles] || (isKorean ? dlg.titleEn : dlg.titleKo))
      : (isKorean ? dlg.titleEn : dlg.titleKo);
  const firstTurnGloss = learnerLang ? gloss?.[`${dlg.id}.t0`] : dlg.turns[0]?.translation;

  return (
    <div
      style={{
        backgroundColor: "#ffffff",
        border: isKorean ? "1px solid #d1fae5" : "1px solid #e0e7ff",
        borderRadius: "14px",
        padding: "1rem",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div>
        {displayImage && (
          <div
            style={{
              borderRadius: "10px",
              overflow: "hidden",
              marginBottom: "0.75rem",
              height: "140px",
              backgroundColor: isKorean ? "#f0fdf4" : "#f5f3ff",
              position: "relative",
            }}
          >
            <img
              src={displayImage}
              alt={primaryTitle}
              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
              loading="lazy"
            />
            {/* Subject Heritage Badge Overlay */}
            <div
              style={{
                position: "absolute",
                top: 8,
                left: 8,
                backgroundColor: "rgba(15, 23, 42, 0.85)",
                backdropFilter: "blur(4px)",
                color: isKorean ? "#34d399" : "#818cf8",
                fontSize: "0.72rem",
                fontWeight: 700,
                padding: "3px 8px",
                borderRadius: "6px",
                display: "flex",
                alignItems: "center",
                gap: 4,
                maxWidth: "90%",
              }}
            >
              <span>{isKorean ? "🏛️" : "🛫"}</span>
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {primaryLandmark}
                {secLandmark && secLandmark !== primaryLandmark && (
                  <span style={{ opacity: 0.8, marginLeft: 4 }}>· {secLandmark}</span>
                )}
              </span>
            </div>
          </div>
        )}

        {/* Phase & Grade Scope */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
          <span
            style={{
              fontSize: "0.75rem",
              fontWeight: 700,
              padding: "0.2rem 0.55rem",
              borderRadius: "6px",
              backgroundColor: isKorean ? "rgba(16, 185, 129, 0.12)" : "rgba(99, 102, 241, 0.12)",
              color: isKorean ? "#047857" : "#4338ca",
            }}
          >
            {isKorean ? `${ui.k_phase_prefix} ${phaseStep}: ${primaryPhaseName}` : `${ui.phase_prefix} ${phaseStep}: ${primaryPhaseName}`}
            {secPhaseName && secPhaseName !== primaryPhaseName && (
              <span style={{ opacity: 0.85, marginLeft: 4 }}>· {secPhaseName}</span>
            )}
          </span>
          <span style={{ fontSize: "0.75rem", color: "#64748b", fontWeight: 600 }}>
            {dlg.gradeScope}
          </span>
        </div>

        {/* Mini Progress Bar */}
        <div style={{ marginBottom: "0.75rem" }}>
          <div
            style={{
              height: 5,
              borderRadius: 3,
              backgroundColor: "#f1f5f9",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${progressPct}%`,
                background: isKorean
                  ? "linear-gradient(90deg, #10b981 0%, #059669 100%)"
                  : "linear-gradient(90deg, #38bdf8 0%, #6366f1 100%)",
                borderRadius: 3,
                transition: "width 0.3s ease",
              }}
            />
          </div>
        </div>

        <h3 style={{ margin: "0 0 0.3rem 0", fontSize: "1rem", fontWeight: 700, color: "#1e293b", lineHeight: 1.35 }}>
          {primaryTitle}
        </h3>
        {secTitle && secTitle !== primaryTitle && (
          <p style={{ margin: 0, fontSize: "0.85rem", color: "#64748b", fontStyle: "italic", lineHeight: 1.35 }}>
            {secTitle}
          </p>
        )}

        {/* Preview of first turn */}
        {dlg.turns[0] && (
          <div
            style={{
              marginTop: "0.75rem",
              padding: "0.5rem 0.75rem",
              backgroundColor: isKorean ? "#f0fdf4" : "#f8fafc",
              borderRadius: "8px",
              fontSize: "0.82rem",
              color: "#334155",
              border: isKorean ? "1px solid #d1fae5" : "1px solid #e2e8f0",
              lineHeight: 1.4,
            }}
          >
            <strong style={{ color: isKorean ? "#065f46" : "#312e81" }}>
              {dlg.turns[0].speakerRole ?? dlg.turns[0].speaker}:
            </strong>{" "}
            “{dlg.turns[0].text}”
            {firstTurnGloss && (
              <span style={{ display: "block", marginTop: "0.2rem", fontSize: "0.78rem", color: "#64748b" }}>
                {firstTurnGloss}
              </span>
            )}
          </div>
        )}
      </div>

      <div style={{ marginTop: "1rem", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
        <span style={{ fontSize: "0.75rem", color: "#64748b" }}>
          {isKorean ? ui.k_card_footer_badge : ui.card_footer_badge}
          {secUi && (
            <span style={{ opacity: 0.85, marginLeft: 4 }}>
              · {isKorean ? secUi.k_card_footer_badge : secUi.card_footer_badge}
            </span>
          )}
        </span>
        <Link
          href={lessonPath}
          style={{
            display: "inline-block",
            padding: "0.45rem 1rem",
            backgroundColor: isKorean ? "#059669" : "#4f46e5",
            color: "#ffffff",
            borderRadius: "8px",
            textDecoration: "none",
            fontSize: "0.85rem",
            fontWeight: 700,
            textAlign: "center",
            boxShadow: isKorean ? "0 2px 6px rgba(5, 150, 105, 0.25)" : "0 2px 6px rgba(79, 70, 229, 0.25)",
          }}
        >
          {isKorean ? ui.k_cta : ui.cta}
        </Link>
      </div>
    </div>
  );
}
