"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { buildPath } from "@/lib/learn/domain/path";
import type { Course } from "@/lib/learn/types";
import type { LearnLocale } from "@/lib/learn/i18n";
import { currentSemester, hasSemesters, semesterOf, type Semester } from "@/lib/learn/content/semesters";
import { previousLevel } from "@/lib/learn/korean-grades";
import { courseTopic } from "@/lib/learn/korean-bands";
import { BandChip } from "./BandChip";
import { OfficialGradeChip } from "./OfficialGradeChip";
import { useLearner } from "./LearnerProvider";
import { getCourseTheme } from "@/lib/learn/courseThemes";
import { getKoreanCanonicalCourse } from "@/lib/learn/korean-themes";
import { KoreanTraditionalPattern } from "./KoreanTraditionalPattern";
import { HangeulCalligraphyIcon } from "./HangeulCalligraphyIcon";
import { getSituationalBadge } from "@/lib/learn/content/dialogues/i18n";

const SEMESTER_KEY = "learn:semester";

export function CoursePath({ course }: { course: Course }) {
  const { state, index, t, href, access, plan, site, locale, secondaryLocale, secondaryIndex, secondaryIndices = [], secondaryTranslatorsMap = {}, tSecondary, isBilingual } = useLearner();
  const currentCourse = index.bundle?.catalog?.courses?.find((c) => c.id === course.id) || course;
  
  const secCourses: Array<{ locale: LearnLocale; course: Course; t: typeof tSecondary }> = useMemo(() => {
    if (!isBilingual) return [];
    if (secondaryIndices && secondaryIndices.length > 0) {
      return secondaryIndices
        .map((si) => {
          const sc = si.index.bundle?.catalog?.courses?.find((c) => c.id === currentCourse.id);
          const tr = secondaryTranslatorsMap[si.locale] ?? tSecondary;
          return sc ? { locale: si.locale, course: sc, t: tr } : null;
        })
        .filter((x): x is { locale: LearnLocale; course: Course; t: typeof tSecondary } => x !== null);
    }
    if (secondaryIndex) {
      const sc = secondaryIndex.bundle?.catalog?.courses?.find((c) => c.id === currentCourse.id);
      return sc ? [{ locale: (secondaryLocale || "ko") as LearnLocale, course: sc, t: tSecondary }] : [];
    }
    return [];
  }, [isBilingual, secondaryIndices, secondaryIndex, currentCourse.id, secondaryTranslatorsMap, tSecondary, secondaryLocale]);
  const split = hasSemesters(site) && currentCourse.units.some((u) => u.lessons.some((l) => semesterOf(site, l.id) !== 0));
  // first paint is semester 1 (same on server and client); the effect then picks the remembered / current semester
  const [semester, setSemester] = useState<1 | 2>(1);
  useEffect(() => {
    let saved: string | null = null;
    try { saved = window.localStorage.getItem(SEMESTER_KEY); } catch { /* storage unavailable */ }
    setSemester(saved === "1" ? 1 : saved === "2" ? 2 : currentSemester());
  }, []);
  const pick = (n: 1 | 2) => {
    setSemester(n);
    try { window.localStorage.setItem(SEMESTER_KEY, String(n)); } catch { /* storage unavailable */ }
  };
  const visible = (id: string) => !split || semesterOf(site, id) === semester;
  const nodes = new Map(buildPath(state, index).map((n) => [n.lessonId, n]));
  // when Premium is switched off (every item Free) the Free / Premium chips would only be noise
  const showTier = plan.courses.some((c) => c.premiumUnits > 0);
  const theme = getCourseTheme(site, currentCourse.id, currentCourse.grade);
  const koCourse = site === "korean" ? getKoreanCanonicalCourse(currentCourse.id) : undefined;
  const isSituational = currentCourse.id.includes("situational");
  const sitBadgePrimary = isSituational ? getSituationalBadge(currentCourse.id, locale) : undefined;
  const sitBadgeSecondary = isSituational && secondaryLocale ? getSituationalBadge(currentCourse.id, secondaryLocale) : undefined;

  const rawWorld = currentCourse.world.name;
  const rawTitle = currentCourse.title;
  const rawTagline = currentCourse.world.tagline;
  const rawBadge = sitBadgePrimary || theme?.badge;

  const primaryWorld = locale === "ko" && koCourse ? koCourse.world : rawWorld;
  const primaryTitle = locale === "ko" && koCourse ? koCourse.title : rawTitle;
  const primaryTagline = locale === "ko" && koCourse ? koCourse.tagline : rawTagline;
  const primaryBadge = locale === "ko" && koCourse ? koCourse.badge : rawBadge;

  return (
    <section className="l-stack" aria-labelledby={`c-${currentCourse.id}`}>
      <div
        className="l-card l-card-accent"
        style={{
          background: theme ? theme.bg : undefined,
          color: theme ? theme.titleColor : undefined,
          borderColor: theme ? theme.borderColor : undefined,
          boxShadow: theme ? "0 12px 32px -6px rgba(0, 0, 0, 0.16)" : undefined,
          borderRadius: "14px 3px 14px 3px",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {theme?.patternType && <KoreanTraditionalPattern type={theme.patternType} />}
        <div style={{ position: "relative", zIndex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
            {site === "korean" && currentCourse.id === "korean-k1" ? (
              <span className="inline-flex items-center justify-center w-11 h-11 rounded-[12px_3px_12px_3px] bg-white/20 border border-white/30 backdrop-blur-xs shadow-xs" title="훈민정음 한글">
                <HangeulCalligraphyIcon size={30} className="w-7 h-7 object-contain drop-shadow" />
              </span>
            ) : (
              <div style={{ fontSize: "2.4rem" }} aria-hidden="true">{currentCourse.world.emoji}</div>
            )}
            {theme && (
              <span
                style={{
                  fontSize: "0.78rem",
                  fontWeight: 700,
                  padding: "4px 10px",
                  borderRadius: "10px 3px 10px 3px",
                  background: theme.badgeBg,
                  color: theme.badgeText,
                  backdropFilter: "blur(6px)",
                  letterSpacing: "0.02em",
                }}
              >
                {primaryBadge}
                {isBilingual && (
                  sitBadgeSecondary && sitBadgeSecondary !== primaryBadge ? (
                    <span style={{ opacity: 0.85, marginLeft: 6 }}>· {sitBadgeSecondary}</span>
                  ) : koCourse && koCourse.badge !== primaryBadge ? (
                    <span style={{ opacity: 0.85, marginLeft: 6 }}>· {koCourse.badge}</span>
                  ) : null
                )}
              </span>
            )}
          </div>
          <h2 id={`c-${currentCourse.id}`} className="l-h1" style={{ margin: "4px 0 6px 0", color: theme ? theme.titleColor : undefined }}>
            <div>{primaryWorld}</div>
            {isBilingual && koCourse && koCourse.world !== primaryWorld && secCourses.length === 0 && (
              <div style={{ fontSize: "0.82em", fontWeight: 700, opacity: 0.88, marginTop: 2, color: theme ? theme.subColor : undefined }}>
                {koCourse.world}
              </div>
            )}
            {secCourses.map(({ locale: secLoc, course: sc }) => (
              <div key={secLoc || sc.id} style={{ fontSize: "0.75em", fontWeight: 400, opacity: 0.9, marginTop: "0.2rem", color: theme ? theme.subColor : undefined }}>
                {secCourses.length > 1 && secLoc && (
                  <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded mr-1.5" style={{ background: "rgba(255,255,255,0.2)", color: "#ffffff" }}>
                    {secLoc}
                  </span>
                )}
                {sc.world.name}
              </div>
            ))}
          </h2>
          <p style={{ fontWeight: 600, fontSize: "1rem", color: theme ? theme.subColor : undefined, margin: 0 }}>
            <span>
              {primaryTagline ? `${primaryTagline} · ` : ""}
              {primaryTitle}
            </span>
            {isBilingual && koCourse && koCourse.title !== primaryTitle && secCourses.length === 0 && (
              <span style={{ display: "block", fontSize: "0.82em", fontWeight: 500, opacity: 0.88, marginTop: 2 }}>
                {koCourse.title}
              </span>
            )}
            {secCourses.map(({ locale: secLoc, course: sc }) => (
              <span key={secLoc || sc.id} style={{ display: "block", fontSize: "0.9em", opacity: 0.9, marginTop: "0.15rem", color: theme ? theme.subColor : undefined }}>
                {secCourses.length > 1 && secLoc && (
                  <span className="text-[10px] uppercase font-bold px-1 py-0.5 rounded mr-1.5" style={{ background: "rgba(255,255,255,0.2)", color: "#ffffff" }}>
                    {secLoc}
                  </span>
                )}
                {sc.world.tagline} · {sc.title}
              </span>
            ))}
          </p>
          {site === "korean" && (
            <p style={{ marginTop: 8, color: theme ? theme.subColor : undefined }} data-testid="course-official">
              <OfficialGradeChip level={course.grade} t={t} />
              {previousLevel(course.grade) && <span> · {t("korean.official.prev", { level: courseTopic(t(`grade.${previousLevel(course.grade)}` as never)) })}</span>}
            </p>
          )}
        </div>
      </div>
      {split && (
        <div role="tablist" aria-label={t("semester.title")} className="l-options" style={{ gridTemplateColumns: "1fr 1fr" }} data-testid="semester-tabs">
          {([1, 2] as const).map((n) => (
            <button key={n} type="button" role="tab" aria-selected={semester === n} data-selected={semester === n} data-testid={`semester-${n}`} className="l-option" onClick={() => pick(n)} style={{ borderRadius: "14px 3px 14px 3px" }}>
              <span>{t(`semester.${n}` as never)}</span>
              {secCourses.map(({ locale: secLoc, t: secT }) => (
                <span key={secLoc} style={{ display: "block", fontSize: "0.8em", opacity: 0.85 }}>
                  {secT(`semester.${n}` as never)}
                </span>
              ))}
            </button>
          ))}
        </div>
      )}
      {split && currentCourse.units.every((u) => u.lessons.every((l) => !visible(l.id))) && <div className="l-panel l-panel-hint" role="status">{t("semester.empty")}</div>}
      {currentCourse.units.map((unit) => {
        const visibleLessons = unit.lessons.filter((lesson) => visible(lesson.id));
        if (split && visibleLessons.length === 0) return null;
        return (
          <div key={unit.id} className="l-stack">
            <h3 className="l-h2">
              <div>{t("learn.unit")} · {unit.title}</div>
              {secCourses.map(({ locale: secLoc, course: sc, t: secT }) => {
                const su = sc.units.find((u) => u.id === unit.id);
                if (!su) return null;
                return (
                  <div key={secLoc || sc.id} style={{ fontSize: "0.8em", fontWeight: 400, opacity: 0.85, marginTop: "0.15rem" }}>
                    
                    {secT("learn.unit")} · {su.title}
                  </div>
                );
              })}
            </h3>
            <ol className="l-path">
              {visibleLessons.map((lesson) => {
                const node = nodes.get(lesson.id);
                const tier = plan.lessonTier.get(lesson.id) ?? "PREMIUM";
                const premium = tier !== "FREE";
                const premiumLocked = tier === "PREMIUM" && access.tier !== "PREMIUM";
                const status = node?.status ?? "locked";
                const icon = premiumLocked ? "💎" : status === "done" ? "✅" : status === "current" ? "▶️" : "🔒";
                const inner = (
                  <>
                    <span className="l-node-ico" aria-hidden="true">{icon}</span>
                    <span style={{ flex: 1 }}>
                      <strong>{lesson.title}</strong>
                      {secCourses.map(({ locale: secLoc, course: sc }) => {
                        const sl = sc.units.find((u) => u.id === unit.id)?.lessons.find((l) => l.id === lesson.id);
                        if (!sl) return null;
                        return (
                          <span key={secLoc || sc.id} style={{ display: "block", fontSize: "0.88em", fontWeight: 400, opacity: 0.85 }}>
                            
                            {sl.title}
                          </span>
                        );
                      })}
                      {site === "korean" && <> <BandChip lessonId={lesson.id} t={t} /></>}
                      
                      {showTier && " "}
                      {showTier && <span className="l-tier" data-tier={tier.toLowerCase()} data-testid={`tier-${lesson.id}`}>{tier === "PARTIAL" ? `${t("premium.free")} + ${t("premium.premium")}` : t(premium ? "premium.premium" : "premium.free")}</span>}
                      <br />
                      <span className="l-muted">
                        {status === "done" ? (
                          <>
                            <span>{node?.placedOut && !node.stars ? t("learn.lesson.placed") : `${"★".repeat(node?.stars ?? 0)}${"☆".repeat(3 - (node?.stars ?? 0))} ${t("learn.lesson.done")}`}</span>
                            {secCourses.map(({ locale: secLoc, t: secT }) => (
                              <span key={secLoc} style={{ opacity: 0.85, marginLeft: "0.3rem" }}>
                                
                                ({secT(node?.placedOut && !node.stars ? "learn.lesson.placed" : "learn.lesson.done")})
                              </span>
                            ))}
                          </>
                        ) : status === "current" ? (
                          <>
                            <span>{t("learn.lesson.current")}</span>
                            {secCourses.map(({ locale: secLoc, t: secT }) => (
                              <span key={secLoc} style={{ opacity: 0.85, marginLeft: "0.3rem" }}>
                                
                                ({secT("learn.lesson.current")})
                              </span>
                            ))}
                          </>
                        ) : (
                          <>
                            <span>{t("learn.lesson.locked")}</span>
                            {secCourses.map(({ locale: secLoc, t: secT }) => (
                              <span key={secLoc} style={{ opacity: 0.85, marginLeft: "0.3rem" }}>
                                
                                ({secT("learn.lesson.locked")})
                              </span>
                            ))}
                          </>
                        )}
                      </span>
                    </span>
                    {premiumLocked ? (
                      <span className="l-chip">
                        <span>{t("premium.locked")}</span>
                        {secCourses.map(({ locale: secLoc, t: secT }) => (
                          <span key={secLoc} style={{ display: "block", fontSize: "0.75em", opacity: 0.85 }}>
                            
                            {secT("premium.locked")}
                          </span>
                        ))}
                      </span>
                    ) : status !== "locked" && (
                      <span className="l-chip">
                        <span>{status === "done" ? t("learn.lesson.replay") : t("learn.lesson.start")}</span>
                        {secCourses.map(({ locale: secLoc, t: secT }) => (
                          <span key={secLoc} style={{ display: "block", fontSize: "0.75em", opacity: 0.85 }}>
                            
                            {status === "done" ? secT("learn.lesson.replay") : secT("learn.lesson.start")}
                          </span>
                        ))}
                      </span>
                    )}
                  </>
                );
                return (
                  <li key={lesson.id}>
                    {premiumLocked ? (
                      <Link className="l-node" data-status="premium" href={href(`/lesson/${lesson.id}`)}>{inner}</Link>
                    ) : status === "locked" ? (
                      <div className="l-node" data-status={status} aria-disabled="true">{inner}</div>
                    ) : (
                      <Link className="l-node" data-status={status} href={href(`/lesson/${lesson.id}`)}>{inner}</Link>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        );
      })}
    </section>
  );
}
