import type { ContentBundle, Course, Question, SiteCatalog } from "@/lib/learn/types";

/**
 * Free / Premium, decided on CANONICAL content (never on a translated copy, so every locale has the same boundary).
 *
 * Unit = one problem (question), counted per course (one grade / level) in curriculum order: lesson items first (a lesson's core questions
 * + its challenge, lesson by lesson), then the course's remaining practice problems grouped by skill in the same lesson order.
 *   FREE = the first FREE_PER_GRADE (100) problems of every course, PREMIUM = the rest (a course with <= 100 problems is entirely free).
 * Placement items (role "diagnostic", never served with hints / explanations) are always FREE and do not count toward the 100, so
 * everyone gets the full placement. A lesson whose items straddle the boundary is PARTIAL: a free learner plays its free items and then
 * reaches the Premium gate. Anything not attributable to a course fails closed to PREMIUM.
 * Premium = the monthly in-app subscription (see subscription.ts).
 *
 * Pure: the server uses it to decide what a learner may receive (authoritative); the browser uses it only for badges and locks.
 */
export type Tier = "FREE" | "PREMIUM";
export type LessonTier = Tier | "PARTIAL";

export interface CourseSplit { courseId: string; grade: string; totalUnits: number; freeUnits: number; premiumUnits: number; lessons: number }
export interface AccessPlan {
  lessonTier: Map<string, LessonTier>;
  questionTier: Map<string, Tier>;
  courses: CourseSplit[];
}

const lessonsOf = (c: Course) => c.units.flatMap((u) => u.lessons);
const itemsOf = (l: { questionIds: string[]; challengeId?: string }) => [...l.questionIds, ...(l.challengeId ? [l.challengeId] : [])];

/** Free problems per grade (course) for every learning site: math, english, korean, physics, chemistry. */
export const FREE_PER_GRADE = 100;

/**
 * Sites whose whole curriculum is free (nothing gated). Empty in production: every site has the 100-problems-per-grade free tier.
 * The set is mutable only so that tests can exercise the gating rules; production code never writes to it.
 */
export const FREE_SITES: Set<string> = new Set();

export function freeCount(total: number, site?: string): number {
  return site && FREE_SITES.has(site) ? total : Math.min(FREE_PER_GRADE, total);
}

export function buildAccessPlan(catalog: SiteCatalog, questions: Pick<Question, "id" | "skillId" | "role">[]): AccessPlan {
  const lessonTier = new Map<string, LessonTier>();
  const questionTier = new Map<string, Tier>();
  const skillTier = new Map<string, Tier>();
  const courses: CourseSplit[] = [];
  const byId = new Map(questions.map((q) => [q.id, q]));
  const claimedSkills = new Set<string>();
  const gradeFreeUsed = new Map<string, number>(); // the 100 free problems are per GRADE: elective courses of a grade share its budget
  for (const course of catalog.courses) {
    const lessons = lessonsOf(course);
    // Ordered problem list of this course: lesson items, then the other practice problems of the skills this course teaches.
    const ordered: string[] = [];
    const seenId = new Set<string>();
    const push = (id: string) => { if (!seenId.has(id) && !questionTier.has(id)) { seenId.add(id); ordered.push(id); } };
    for (const l of lessons) itemsOf(l).forEach(push);
    const courseSkills: string[] = [];
    for (const l of lessons) for (const sk of l.skillIds) if (!claimedSkills.has(sk) && !courseSkills.includes(sk)) courseSkills.push(sk);
    const skillRank = new Map(courseSkills.map((sk, i) => [sk, i]));
    questions
      .filter((q) => skillRank.has(q.skillId) && q.role !== "diagnostic")
      .map((q, i) => ({ q, i }))
      .sort((x, y) => skillRank.get(x.q.skillId)! - skillRank.get(y.q.skillId)! || x.i - y.i)
      .forEach(({ q }) => push(q.id));
    courseSkills.forEach((sk) => claimedSkills.add(sk));

    const budget = Math.max(0, FREE_PER_GRADE - (gradeFreeUsed.get(course.grade) ?? 0));
    const free = catalog.site && FREE_SITES.has(catalog.site) ? ordered.length : Math.min(budget, ordered.length);
    gradeFreeUsed.set(course.grade, (gradeFreeUsed.get(course.grade) ?? 0) + free);
    let counted = 0;
    for (const id of ordered) {
      if (byId.get(id)?.role === "diagnostic") { questionTier.set(id, "FREE"); continue; }
      questionTier.set(id, counted < free ? "FREE" : "PREMIUM");
      counted++;
    }
    for (const l of lessons) {
      const items = itemsOf(l);
      const freeHere = items.filter((q) => questionTier.get(q) === "FREE").length;
      const tier: LessonTier = freeHere === items.length ? "FREE" : freeHere === 0 ? "PREMIUM" : "PARTIAL";
      lessonTier.set(l.id, tier);
      const skill: Tier = tier === "PREMIUM" ? "PREMIUM" : "FREE"; // a skill taught (even partly) for free keeps its follow-ups free
      for (const s of l.skillIds) if (skillTier.get(s) !== "FREE") skillTier.set(s, skill);
    }
    courses.push({ courseId: course.id, grade: course.grade, totalUnits: ordered.length, freeUnits: free, premiumUnits: ordered.length - free, lessons: lessons.length });
  }
  for (const q of questions) {
    if (questionTier.has(q.id)) continue;
    questionTier.set(q.id, q.role === "diagnostic" ? "FREE" : skillTier.get(q.skillId) ?? "PREMIUM");
  }
  return { lessonTier, questionTier, courses };
}

/** What a learner may receive right now. Decided on the server from a stored entitlement; never from anything the client sends. */
export interface Access {
  tier: Tier;
  /** none: never had Premium; active: Premium now; expired: had Premium that ended (progress is kept, access is not). */
  status: "none" | "active" | "expired";
  source?: EntitlementSource;
  expiresAt?: string | null;
}
export const ENTITLEMENT_SOURCES = ["subscription", "one_time_purchase", "promotion", "grant"] as const;
export type EntitlementSource = (typeof ENTITLEMENT_SOURCES)[number];
export interface EntitlementRecord {
  scope: "all" | "math" | "english" | "korean";
  source: EntitlementSource;
  startsAt: string;
  expiresAt: string | null;
  revokedAt: string | null;
}
export const FREE_ACCESS: Access = { tier: "FREE", status: "none" };

/** Premium for `site` at `now` from the stored records (scope "all" covers every learning site). Pure. */
export function resolveAccess(records: EntitlementRecord[], site: string, now: Date): Access {
  const mine = records.filter((r) => (r.scope === "all" || r.scope === site) && !r.revokedAt && Date.parse(r.startsAt) <= now.getTime());
  const active = mine.find((r) => r.expiresAt === null || Date.parse(r.expiresAt) > now.getTime());
  if (active) return { tier: "PREMIUM", status: "active", source: active.source, expiresAt: active.expiresAt };
  return mine.length ? { tier: "FREE", status: "expired", expiresAt: mine.map((r) => r.expiresAt).sort().at(-1) ?? null } : FREE_ACCESS;
}

/**
 * The content a learner may receive. Premium learners: everything. Everyone else: every lesson stays in the catalog (so the path can show
 * it as Premium), but PREMIUM lessons lose their teaching text and premium questions are removed, so no lesson / review / practice /
 * placement / hint / attempt / follow-up can ever hand out a premium question payload.
 */
export function accessibleBundle<B extends ContentBundle>(bundle: B, plan: AccessPlan, access: Access): B {
  if (access.tier === "PREMIUM") return bundle;
  const locked = (lessonId: string) => plan.lessonTier.get(lessonId) === "PREMIUM";
  return {
    ...bundle,
    catalog: {
      ...bundle.catalog,
      courses: bundle.catalog.courses.map((c) => ({
        ...c,
        units: c.units.map((u) => ({ ...u, lessons: u.lessons.map((l) => (locked(l.id) ? { ...l, concept: "", example: "" } : l)) })),
      })),
    },
    questions: bundle.questions.filter((q) => plan.questionTier.get(q.id) === "FREE"),
  };
}
