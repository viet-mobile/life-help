import { beforeEach, describe, expect, it } from "vitest";
import { FREE_PER_GRADE, FREE_SITES, buildAccessPlan, freeCount, resolveAccess, accessibleBundle, type EntitlementRecord } from "@/lib/learn/domain/access";
import { loadIndex } from "@/lib/learn/content/repository";
import { MemoryLearnStore } from "@/lib/learn/server/memoryStore";
import { LearnService, type Actor } from "@/lib/learn/server/service";
import { SITES, type ContentBundle, type Grade, type Question, type Site } from "@/lib/learn/types";

/**
 * Free / Premium on canonical content, enforced on the server: the first 100 problems of every grade are free (math, english, korean,
 * physics, chemistry); the rest need the monthly in-app subscription. Entitlements here are records the database would hold
 * (subscription / admin grant / promotion), and every check runs through the real LearnService.
 */
const NOW = new Date("2026-10-08T03:00:00Z");
const key = (q: Question) => (q.answer.kind === "choice" ? q.answer.id : q.answer.kind === "numeric" ? String(q.answer.value) : q.answer.kind === "text" ? q.answer.accepted[0] : q.answer.ids);
const canonical = async (site: Site): Promise<ContentBundle> => (await loadIndex(site)).bundle;
const grant = (over: Partial<EntitlementRecord> = {}): EntitlementRecord => ({ scope: "all", source: "grant", startsAt: "2026-01-01T00:00:00Z", expiresAt: null, revokedAt: null, ...over });

const GATED_SITES = SITES.filter((s) => s === "math" || s === "english" || s === "korean");

describe("100 free problems per grade", () => {
  it("freeCount: min(100, n); nothing is gated site-wide by default", () => {
    expect([20, 100, 101, 2400].map((n) => freeCount(n))).toEqual([20, 100, 100, 100]);
    expect(FREE_PER_GRADE).toBe(100);
    expect(FREE_SITES.size).toBe(0);
  });
  it.each(GATED_SITES)("%s: every grade gives exactly 100 problems free (or all of them when it has fewer), the rest premium", async (site) => {
    const b = await canonical(site);
    const plan = buildAccessPlan(b.catalog, b.questions);
    const byGrade = new Map<string, { free: number; total: number }>();
    for (const c of plan.courses) {
      const g = byGrade.get(c.grade) ?? { free: 0, total: 0 };
      g.free += c.freeUnits; g.total += c.totalUnits; byGrade.set(c.grade, g);
      expect(c.freeUnits + c.premiumUnits, c.courseId).toBe(c.totalUnits);
    }
    for (const [grade, g] of byGrade) expect(g.free, `${site} ${grade}`).toBe(Math.min(FREE_PER_GRADE, g.total));
    expect([...byGrade.values()].some((g) => g.total > FREE_PER_GRADE), "some grade has premium problems").toBe(true);
    // placement items are always free
    for (const q of b.questions.filter((x) => x.role === "diagnostic")) expect(plan.questionTier.get(q.id)).toBe("FREE");
  });
  it.each(["physics", "chemistry"] as const)("%s: fewer than 100 problems per grade, so everything is free", async (site) => {
    const b = await canonical(site);
    const plan = buildAccessPlan(b.catalog, b.questions);
    expect([...plan.questionTier.values()].every((t) => t === "FREE")).toBe(true);
  });
  it("the boundary is computed on canonical ids, so every locale has exactly the same free set", async () => {
    const plan = buildAccessPlan((await canonical("math")).catalog, (await canonical("math")).questions);
    const ur = await loadIndex("math", { locale: "ur" });
    expect(buildAccessPlan(ur.bundle.catalog, ur.bundle.questions).questionTier).toEqual(plan.questionTier);
  });
});

describe("entitlement resolution (server-side records only)", () => {
  it("active / expired / revoked / not yet started / other scope", () => {
    expect(resolveAccess([], "math", NOW)).toEqual({ tier: "FREE", status: "none" });
    expect(resolveAccess([grant()], "math", NOW).tier).toBe("PREMIUM");
    expect(resolveAccess([grant({ expiresAt: "2026-10-01T00:00:00Z" })], "math", NOW)).toMatchObject({ tier: "FREE", status: "expired" });
    expect(resolveAccess([grant({ revokedAt: "2026-05-01T00:00:00Z" })], "math", NOW).tier).toBe("FREE");
    expect(resolveAccess([grant({ startsAt: "2027-01-01T00:00:00Z" })], "math", NOW).tier).toBe("FREE");
    expect(resolveAccess([grant({ scope: "korean" })], "math", NOW).tier).toBe("FREE");
    expect(resolveAccess([grant({ scope: "korean" })], "korean", NOW).tier).toBe("PREMIUM");
    for (const source of ["subscription", "one_time_purchase", "promotion", "grant"] as const) expect(resolveAccess([grant({ source })], "math", NOW).source).toBe(source);
  });
});

describe.each(GATED_SITES)("server-authoritative premium payload protection: %s", (site) => {
  let store: MemoryLearnStore;
  let svc: LearnService;
  const user: Actor = { userId: "u-premium-test", locale: "en" };
  beforeEach(() => {
    store = new MemoryLearnStore();
    let n = 0;
    svc = new LearnService({ store, now: () => NOW, newId: () => `session-${String(++n).padStart(4, "0")}` });
  });
  const premiumQuestion = async () => {
    const plan = await svc.accessPlan(site);
    const { bundle } = await loadIndex(site);
    const q = bundle.questions.find((x) => plan.questionTier.get(x.id) === "PREMIUM")!;
    return { q, plan, bundle };
  };

  it("free learner: hint and attempt on a premium problem are refused", async () => {
    const { q } = await premiumQuestion();
    await expect(svc.requestHint(user, site, { questionId: q.id, level: 1 })).rejects.toMatchObject({ code: "premium_required", status: 403 });
    await expect(svc.submitAttempt(user, site, { questionId: q.id, sessionId: "session-forged-01", answer: "a" })).rejects.toMatchObject({ code: "premium_required" });
  });

  it("free learners receive no premium question in their bundle; Premium receives everything", async () => {
    const { bundle, plan } = await premiumQuestion();
    const free = accessibleBundle(bundle, plan, { tier: "FREE", status: "none" });
    expect(free.questions.length).toBeLessThan(bundle.questions.length);
    expect(free.questions.every((q) => plan.questionTier.get(q.id) === "FREE")).toBe(true);
    expect(accessibleBundle(bundle, plan, { tier: "PREMIUM", status: "active" })).toBe(bundle);
  });

  it("locale switching and client-held flags cannot bypass access", async () => {
    const { q } = await premiumQuestion();
    for (const locale of ["ko", "ur", "ar", "sw", "mr", "ja"] as const) {
      await expect(svc.requestHint({ ...user, locale }, site, { questionId: q.id, level: 1 })).rejects.toMatchObject({ code: "premium_required" });
    }
    const forged = { site, premium: true, access: { tier: "PREMIUM", status: "active" }, entitlement: "PREMIUM", profile: { nickname: "x", grade: "E3", goal: "habit", avatar: "fox" } };
    expect((await svc.getAccess({ userId: null, guestState: forged }, site)).tier).toBe("FREE");
  });

  it("active subscription opens premium problems; expiry closes them again (progress kept); renewal restores", async () => {
    const { q } = await premiumQuestion();
    store.entitlements.set(user.userId!, [grant({ source: "subscription", expiresAt: "2026-12-31T00:00:00Z" })]);
    await expect(svc.requestHint(user, site, { questionId: q.id, level: 1 })).resolves.toBeTruthy();
    store.entitlements.set(user.userId!, [grant({ source: "subscription", expiresAt: "2026-10-01T00:00:00Z" })]);
    await expect(svc.requestHint(user, site, { questionId: q.id, level: 1 })).rejects.toMatchObject({ code: "premium_expired", status: 403 });
    store.entitlements.set(user.userId!, [grant({ expiresAt: "2026-10-01T00:00:00Z" }), grant({ source: "subscription", startsAt: "2026-10-05T00:00:00Z", expiresAt: null })]);
    await expect(svc.requestHint(user, site, { questionId: q.id, level: 1 })).resolves.toBeTruthy();
  });
});
