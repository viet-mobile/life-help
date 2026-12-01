import type { LearnLocale } from "@/lib/learn/i18n";
import { siteConfig } from "@/lib/learn/sites";
import type { ContentBundle, Course, Lesson, Question, Unit } from "@/lib/learn/types";
import { mergeOverlays, type ContentOverlay } from "./overlay";
import { loadOverlayAsset } from "./assets";
import {
  getSituationalCourseI18n,
  getSituationalLessonTitle,
  getSituationalUnitTitle,
} from "./dialogues/i18n";
import type { SituationCategory } from "./dialogues/types";

export { mergeOverlays, type ContentOverlay } from "./overlay";

/**
 * The overlay for (locale, site), on top of the canonical bundle (written in the site's presentation locale). One layer, no fallback:
 * every locale ships a complete overlay (scripts/learn/build-content-assets.mjs refuses an overlay that leaves a learner-facing
 * canonical string untranslated), so a learner never sees another language's instructions.
 */
export async function overlayFor(locale: LearnLocale, site: ContentBundle["catalog"]["site"]): Promise<ContentOverlay | null> {
  const presentation = siteConfig(site).presentationLocale;
  if (locale === presentation) return null;
  try {
    return (await loadOverlayAsset(site, locale)) ?? null;
  } catch {
    // If the overlay for this locale is not yet generated, fall back to English overlay or canonical bundle
    if (locale !== "en") {
      try {
        return (await loadOverlayAsset(site, "en")) ?? null;
      } catch {
        return null;
      }
    }
    return null;
  }
}

/** Pure: returns the same object for a locale without an overlay (Korean), otherwise a localised copy. */
export function localizeBundle(bundle: ContentBundle, ov: ContentOverlay | null, locale?: LearnLocale): ContentBundle {
  if (!ov && !locale) return bundle;
  const lesson = (l: Lesson): Lesson => {
    const o = ov?.lessons?.[l.id];
    let title = o ? o.title : l.title;
    if (locale && (l.id.startsWith("lesson-en-dlg-") || l.id.startsWith("lesson-ko-dlg-"))) {
      const dlgId = l.id.replace(/^lesson-/, "");
      const sitTitle = getSituationalLessonTitle(dlgId, locale);
      if (sitTitle) title = sitTitle;
    }
    return {
      ...l,
      title,
      concept: o?.concept ?? l.concept,
      example: o?.example ?? l.example,
    };
  };
  const unit = (u: Unit): Unit => {
    let title = ov?.units?.[u.id] ?? u.title;
    if (locale && u.id.includes("unit-standalone-") && u.id.includes("-")) {
      const cat = u.id.split("-").pop() as SituationCategory;
      const sitTitle = getSituationalUnitTitle(cat, locale);
      if (sitTitle) title = sitTitle;
    } else if (locale && u.id.startsWith("unit-situational-")) {
      const sitCourse = getSituationalCourseI18n(u.id, locale);
      if (sitCourse?.world) title = `💬 ${sitCourse.world}`;
    }
    return { ...u, title, lessons: u.lessons.map(lesson) };
  };
  const course = (c: Course): Course => {
    const o = ov?.courses?.[c.id];
    let cTitle = o?.title ?? c.title;
    let worldName = o?.world?.name ?? c.world.name;
    let worldTagline = o?.world?.tagline ?? c.world.tagline;
    if (locale && c.id.includes("situational")) {
      const sitCourse = getSituationalCourseI18n(c.id, locale);
      if (sitCourse) {
        cTitle = sitCourse.title;
        worldName = sitCourse.world;
        worldTagline = sitCourse.tagline;
      }
    }
    return {
      ...c,
      title: cTitle,
      world: { ...c.world, name: worldName, tagline: worldTagline },
      units: c.units.map(unit),
    };
  };
  const question = (q: Question): Question => {
    const o = ov?.questions?.[q.id];
    if (!o) return q;
    return {
      ...q,
      prompt: o.prompt ?? q.prompt,
      latex: o.latex ?? q.latex,
      options: q.options?.map((opt) => ({ ...opt, text: o.options?.[opt.id] ?? opt.text })),
      hints: o.hints && o.hints.length === q.hints.length ? o.hints : q.hints,
      explanation: o.explanation ?? q.explanation,
    };
  };
  return {
    ...bundle,
    catalog: {
      ...bundle.catalog,
      skills: bundle.catalog.skills.map((s) => ({ ...s, title: ov?.skills?.[s.id] ?? s.title })),
      courses: bundle.catalog.courses.map(course),
    },
    questions: bundle.questions.map(question),
  };
}

const memo = new WeakMap<ContentBundle, Map<LearnLocale, Promise<ContentBundle>>>();
/** Memoised per source bundle object, so a request never re-copies the whole curriculum. */
export function localizedBundle(bundle: ContentBundle, locale: LearnLocale): Promise<ContentBundle> {
  const presentation = siteConfig(bundle.catalog.site).presentationLocale;
  if (locale === presentation) {
    const hasSituational = bundle.catalog.courses.some((c) => c.id.includes("situational"));
    if (hasSituational) {
      return Promise.resolve(localizeBundle(bundle, null, locale));
    }
    return Promise.resolve(bundle);
  }
  let per = memo.get(bundle);
  if (!per) memo.set(bundle, (per = new Map()));
  let hit = per.get(locale);
  if (!hit) per.set(locale, (hit = overlayFor(locale, bundle.catalog.site).then((ov) => localizeBundle(bundle, ov, locale))));
  return hit;
}
