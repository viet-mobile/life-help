import { learnConfig } from "@/lib/learn/config";
import { PASSAGE_KO } from "@/lib/learn/content/listening/passages-ko";
import { passageText } from "@/lib/learn/listen/segments";
import { checkAnswer, describeAnswer, validateResponse } from "@/lib/learn/domain/answers";
import {
  computePlacement,
  nextDiagnosticQuestion,
  type DiagnosticAnswer,
} from "@/lib/learn/domain/diagnostic";
import {
  applyAttempt,
  applyDiagnosticResult,
  applyLessonCompletion,
} from "@/lib/learn/domain/engine";
import { levelForXp } from "@/lib/learn/domain/level";
import { buildPath } from "@/lib/learn/domain/path";
import { dueSkills } from "@/lib/learn/domain/srs";
import { toPublicQuestion, loadIndex, bankIndexEntries } from "@/lib/learn/content/repository";
import { indexContent } from "@/lib/learn/content/indexer";
import { FREE_ACCESS, accessibleBundle, buildAccessPlan, resolveAccess, type Access, type AccessPlan } from "@/lib/learn/domain/access";
import type { LearnLocale } from "@/lib/learn/i18n";
import type { ContentIndex } from "@/lib/learn/content/indexer";
import type {
  AnswerValue,
  ContentBundle,
  EngineDelta,
  EngineResult,
  Grade,
  PlayerState,
  PublicQuestion,
  Question,
  Site,
  StudentProfile,
} from "@/lib/learn/types";
import { isGoal } from "@/lib/learn/types";
import { isLevelOf, siteConfig } from "@/lib/learn/sites";
import { LearnError } from "./errors";
import type { LearnStore } from "./store";
import { parsePlayerState } from "./stateCodec";

/** Guests have no server-side attempt record, so the attempt counter is proven with an HMAC the server issued after the previous wrong answer
 *  (a client cannot claim "3rd attempt" to obtain the answer key). Without LEARN_ATTEMPT_SECRET (production) a guest is always treated as on attempt 1. */
export async function attemptProof(questionId: string, sessionId: string, attemptNo: number): Promise<string> {
  return hmacProof(`${questionId}|${sessionId}|${attemptNo}`);
}
async function hmacProof(message: string): Promise<string> {
  const secret = process.env.LEARN_ATTEMPT_SECRET ?? "";
  if (!secret) return "";
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(mac)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
/** Proof that hint `level` of a question was served in a session (issued with the hint itself, by the hint call or by a wrong attempt).
 *  Hint N+1 is only served against the proof of hint N, so a client cannot ask for hint 2 without having been given hint 1.
 *  Like attemptProof it needs LEARN_ATTEMPT_SECRET; without it (local / test) the ladder is not enforced. */
export async function hintProof(questionId: string, sessionId: string, level: number): Promise<string> {
  return hmacProof(`hint|${questionId}|${sessionId}|${level}`);
}
import { cardBack, cardFront, isReviewMode, questionMode, type ReviewMode } from "@/lib/learn/reviewModes";

/**
 * Who is calling. Authenticated students have their state loaded from the
 * store; guests (demo mode) carry their own state in the request.
 */
export interface Actor {
  userId: string | null;
  guestState?: unknown;
  /** Presentation language of this request (Korean when absent). It never changes grading, XP or mastery. */
  locale?: LearnLocale;
  secondaryLocale?: LearnLocale;
  secondaryLocales?: LearnLocale[];
}

export interface ServiceDeps {
  store: LearnStore | null;
  now?: () => Date;
  newId?: () => string;
}

const SESSION_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;
const PLANS = new WeakMap<ContentBundle, AccessPlan>();

export class LearnService {
  constructor(private deps: ServiceDeps) {}

  private now() {
    return this.deps.now ? this.deps.now() : new Date();
  }
  private newId() {
    return this.deps.newId ? this.deps.newId() : crypto.randomUUID();
  }

  private requireStore(actor: Actor): LearnStore | null {
    if (!actor.userId) return null;
    if (!this.deps.store) throw new LearnError("store_unavailable", 503);
    return this.deps.store;
  }

  /**
   * Free / Premium for this learner on this site, from the STORED entitlement only (guests are always Free). Nothing the client sends -
   * state, flags, query, locale - takes part in this decision.
   */
  async getAccess(actor: Actor, site: Site): Promise<Access> {
    if (!actor.userId || !this.deps.store) return FREE_ACCESS;
    return resolveAccess(await this.deps.store.getEntitlements(actor.userId), site, this.now());
  }

  /** The canonical free / premium plan of a site (memoised per canonical bundle object). */
  async accessPlan(site: Site): Promise<AccessPlan> {
    // canonical bundle (same object every call) + the bank's ids/skills from the small index asset: the plan never needs bank answers or text
    const { bundle } = await loadIndex(site, { bank: site === "english" ? false : undefined });
    let plan = PLANS.get(bundle);
    if (!plan) PLANS.set(bundle, (plan = buildAccessPlan(bundle.catalog, [...bundle.questions, ...(await bankIndexEntries(site))])));
    return plan;
  }

  private premiumDenied(access: Access): never {
    throw new LearnError(access.status === "expired" ? "premium_expired" : "premium_required", 403);
  }

  async getState(actor: Actor, site: Site): Promise<PlayerState> {
    const store = this.requireStore(actor);
    if (store && actor.userId) return store.loadState(actor.userId, site, this.now());
    return parsePlayerState(actor.guestState, site);
  }

  /**
   * The student's state plus the curriculum for THEIR grade, in THEIR language. Every entry point goes through this, so the path, the
   * placement pool, the skills and the quests are always computed over the same grade-scoped content (scopeToGrade).
   */
  private async load(actor: Actor, site: Site) {
    const state = await this.getState(actor, site);
    const grade: Grade = state.profile?.grade ?? "M1";
    const { bundle: full } = await loadIndex(site, { grade, locale: actor.locale ?? "ko" });
    // Server-authoritative access: a non-Premium learner's bundle simply has no premium question (and no premium teaching text), so no
    // code path below can hand one out. Locale only changes presentation, never this filter.
    const [access, plan] = await Promise.all([this.getAccess(actor, site), this.accessPlan(site)]);
    const bundle = accessibleBundle(full, plan, access);
    return { state, grade, bundle, full, index: indexContent(bundle), access, plan };
  }

  /* ------------------------------ onboarding ------------------------------ */

  async saveOnboarding(
    actor: Actor,
    site: Site,
    input: { nickname: unknown; grade: unknown; goal: unknown; avatar: unknown },
  ): Promise<PlayerState> {
    const nickname = typeof input.nickname === "string" ? input.nickname.trim() : "";
    if (nickname.length < 2 || nickname.length > 16 || /[<>&"'`\\]/.test(nickname)) {
      throw new LearnError("invalid_nickname");
    }
    if (!isLevelOf(site, input.grade)) throw new LearnError("invalid_grade"); // a school grade on math / english, K1..K10 on korean
    if (!isGoal(input.goal)) throw new LearnError("invalid_goal");
    const avatar = typeof input.avatar === "string" && /^[a-z]{2,12}$/.test(input.avatar) ? input.avatar : "fox";
    const profile: StudentProfile = { nickname, grade: input.grade, goal: input.goal, avatar, onboardingDone: true };

    const store = this.requireStore(actor);
    if (store && actor.userId) {
      await store.saveProfile(actor.userId, site, profile);
      return store.loadState(actor.userId, site, this.now());
    }
    const state = parsePlayerState(actor.guestState, site);
    return { ...state, profile };
  }

  /* ------------------------------ diagnostic ------------------------------ */

  /**
   * One step of the adaptive placement test. Stateless on the server: the
   * client sends the answers so far; we grade the newest answer, pick the next
   * question, and when finished compute the placement and persist it.
   */
  async diagnosticStep(
    actor: Actor,
    site: Site,
    body: { history: DiagnosticAnswer[]; answer?: { questionId: string; value: unknown } },
  ) {
    const { state, grade, bundle, index } = await this.load(actor, site);

    const history: DiagnosticAnswer[] = (body.history ?? [])
      .filter((h) => index.questions.get(h.questionId)?.role === "diagnostic")
      .slice(0, learnConfig.diagnostic.maxQuestions)
      .map((h) => ({ questionId: h.questionId, correct: h.correct === true }));

    let lastCorrect: boolean | null = null;
    if (body.answer) {
      const q = bundle.questions.find((x) => x.id === body.answer!.questionId && x.role === "diagnostic");
      if (!q) throw new LearnError("unknown_question", 404);
      if (history.some((h) => h.questionId === q.id)) throw new LearnError("already_answered", 409);
      const bad = validateResponse(q, body.answer.value);
      if (bad) throw new LearnError(bad);
      lastCorrect = checkAnswer(q, body.answer.value as AnswerValue);
      history.push({ questionId: q.id, correct: lastCorrect });
    }

    const next = nextDiagnosticQuestion(grade, history, index);
    const nextFull = next ? bundle.questions.find((q) => q.id === next.id) : null;
    if (nextFull) {
      return {
        lastCorrect,
        next: toPublicQuestion(nextFull),
        answered: history.length,
        total: Math.min(learnConfig.diagnostic.maxQuestions, index.bundle.questions.filter((q) => q.role === "diagnostic").length),
        done: false as const,
      };
    }

    // Finished: place the student.
    const placement = computePlacement(grade, history, index);
    const result = applyDiagnosticResult(state, index, placement, this.now());
    const store = this.requireStore(actor);
    if (store && actor.userId) {
      await store.commitState(actor.userId, site, result.state, result.events);
    }
    return { lastCorrect, next: null, answered: history.length, done: true as const, state: result.state, delta: result.delta, placement };
  }

  /* ------------------------------- sessions ------------------------------- */

  private pickPractice(bundle: ContentBundle, skillIds: string[], count: number, seed: string, mode?: ReviewMode): Question[] {
    const pool = bundle.questions.filter(
      (q) => skillIds.includes(q.skillId) && q.role !== "diagnostic" && q.status === "PUBLISHED" && (!mode || questionMode(q) === mode),
    );
    // Deterministic shuffle keyed by the session id: stable within a session.
    const keyed = pool.map((q) => ({ q, k: hash(`${seed}:${q.id}`) }));
    keyed.sort((a, b) => a.k - b.k);
    // Prefer breadth: round-robin over skills.
    const bySkill = new Map<string, Question[]>();
    for (const { q } of keyed) bySkill.set(q.skillId, [...(bySkill.get(q.skillId) ?? []), q]);
    const out: Question[] = [];
    while (out.length < count && [...bySkill.values()].some((l) => l.length)) {
      for (const list of bySkill.values()) {
        const q = list.shift();
        if (q && out.length < count) out.push(q);
      }
    }
    return out;
  }

  async startSession(
    actor: Actor,
    site: Site,
    input: { kind: "lesson" | "review" | "practice"; lessonId?: string; skillId?: string; mode?: ReviewMode },
  ) {
    const { state, bundle, full, index, access, plan } = await this.load(actor, site);
    const sessionId = this.newId();
    const now = this.now();
    let questions: Question[] = [];
    let lessonId: string | null = null;
    let premiumLocked = 0;
    let wantedSkills: string[] = [];

    if (input.kind === "lesson") {
      const found = input.lessonId ? index.lessons.get(input.lessonId) : undefined;
      if (!found) throw new LearnError("unknown_lesson", 404);
      const node = buildPath(state, index).find((n) => n.lessonId === found.lesson.id);
      if (!node || node.status === "locked") throw new LearnError("lesson_locked", 403);
      if (plan.lessonTier.get(found.lesson.id) === "PREMIUM" && access.tier !== "PREMIUM") this.premiumDenied(access);
      lessonId = found.lesson.id;
      const ids = [...found.lesson.questionIds, ...(found.lesson.challengeId ? [found.lesson.challengeId] : [])];
      questions = ids
        .map((id) => bundle.questions.find((q) => q.id === id))
        .filter((q): q is Question => !!q && q.status === "PUBLISHED");
      // a PARTIAL lesson for a free learner: its free items only (the bundle holds no premium payload); the rest needs Premium
      if (access.tier !== "PREMIUM") premiumLocked = ids.filter((id) => plan.questionTier.get(id) === "PREMIUM").length;
    } else if (input.kind === "review") {
      const due = dueSkills(state.mastery, now).filter((m) => index.skills.has(m.skillId));
      if (due.length === 0) throw new LearnError("nothing_to_review", 409);
      wantedSkills = due.map((d) => d.skillId);
      questions = this.pickPractice(bundle, wantedSkills, learnConfig.quest.reviewTarget + 2, sessionId, input.mode);
    } else if (input.mode && !input.skillId) {
      // a review mode over everything the learner has already reached (never a locked lesson's skill)
      const open = new Set(buildPath(state, index).filter((n) => n.status !== "locked").flatMap((n) => index.lessons.get(n.lessonId)?.lesson.skillIds ?? []));
      wantedSkills = [...open];
      questions = this.pickPractice(bundle, wantedSkills, learnConfig.quest.solveTarget, sessionId, input.mode);
    } else {
      const skillId = input.skillId && index.skills.has(input.skillId) ? input.skillId : null;
      if (!skillId) throw new LearnError("unknown_skill", 404);
      wantedSkills = [skillId];
      questions = this.pickPractice(bundle, wantedSkills, learnConfig.quest.solveTarget, sessionId, input.mode);
    }
    if (questions.length === 0) {
      // free learner out of free problems for these skills (the 100 per grade are used up): this is the subscription gate, not an empty bank
      if (access.tier !== "PREMIUM" && wantedSkills.length > 0) {
        const skills = new Set(wantedSkills);
        for (const q of full.questions) if (skills.has(q.skillId) && plan.questionTier.get(q.id) === "PREMIUM") this.premiumDenied(access);
      }
      throw new LearnError("no_questions", 409);
    }

    const store = this.requireStore(actor);
    if (store && actor.userId) {
      await store.createSession({ id: sessionId, userId: actor.userId, site, kind: input.kind, lessonId });
    }
    const secLocales = (actor.secondaryLocales && actor.secondaryLocales.length > 0
      ? actor.secondaryLocales
      : actor.secondaryLocale
      ? [actor.secondaryLocale]
      : []
    )
      .filter((l) => l !== (actor.locale ?? siteConfig(site).presentationLocale))
      .slice(0, 4);

    const secBundles = await Promise.all(
      secLocales.map(async (secLoc) => {
        try {
          const b = (await loadIndex(site, { locale: secLoc, grade: state.profile?.grade })).bundle;
          return { locale: secLoc, bundle: b };
        } catch {
          return null;
        }
      })
    );
    const validSecBundles = secBundles.filter((x): x is { locale: LearnLocale; bundle: ContentBundle } => x !== null);
    const primarySecBundle = validSecBundles[0]?.bundle ?? null;

    return {
      sessionId,
      kind: input.kind,
      lessonId,
      premiumLocked,
      questions: questions.map((q) => {
        const secQ = primarySecBundle?.questions.find((sq) => sq.id === q.id);
        const secList = validSecBundles
          .map((vb) => {
            const sq = vb.bundle.questions.find((x) => x.id === q.id);
            return sq ? { locale: vb.locale, q: sq } : null;
          })
          .filter((x): x is { locale: LearnLocale; q: Question } => x !== null);
        return toPublicQuestion(q, secQ, secList);
      }),
    };
  }

  /* ------------------------------- attempts ------------------------------- */

  /** Flashcard fronts for the skills the learner has reached. No session, no XP, no mastery change; the back is fetched with `revealCard`. */
  async startCards(actor: Actor, site: Site, input: { skillId?: string; count?: number }) {
    const { state, bundle, index } = await this.load(actor, site);
    const open = new Set(buildPath(state, index).filter((n) => n.status !== "locked").flatMap((n) => index.lessons.get(n.lessonId)?.lesson.skillIds ?? []));
    const skills = input.skillId ? (open.has(input.skillId) ? [input.skillId] : []) : [...open];
    const count = Math.min(40, Math.max(1, Math.floor(input.count ?? 12)));
    const seed = this.newId();
    const pool = bundle.questions
      .filter((q) => skills.includes(q.skillId) && q.status === "PUBLISHED" && q.role !== "diagnostic" && cardFront(q) !== null)
      .map((q) => ({ q, k: hash(`${seed}:${q.id}`) }))
      .sort((a, b) => a.k - b.k);
    const seen = new Set<string>();
    const cards: { id: string; front: string; audioText?: string }[] = [];
    for (const { q } of pool) {
      const front = cardFront(q)!;
      if (seen.has(front)) continue; // one card per word
      seen.add(front);
      cards.push({ id: q.id, front, ...(q.audioText ? { audioText: q.audioText } : {}) });
      if (cards.length >= count) break;
    }
    if (cards.length === 0) throw new LearnError("no_questions", 409);
    return { cards };
  }

  async revealCard(actor: Actor, site: Site, body: { questionId: string }) {
    const { bundle: full } = await loadIndex(site, { locale: actor.locale ?? "ko", bankQuestionId: body.questionId });
    const [access, plan] = await Promise.all([this.getAccess(actor, site), this.accessPlan(site)]);
    if (plan.questionTier.get(body.questionId) === "PREMIUM" && access.tier !== "PREMIUM") this.premiumDenied(access);
    const q = full.questions.find((x) => x.id === body.questionId);
    const back = q && q.status === "PUBLISHED" && q.role !== "diagnostic" && cardFront(q) !== null ? cardBack(q) : null;
    if (!q || back === null) throw new LearnError("unknown_question", 404);
    return { back };
  }

  async requestHint(actor: Actor, site: Site, body: { questionId: string; level: number; sessionId?: string; prevProof?: string }) {
    const { bundle: full } = await loadIndex(site, { locale: actor.locale ?? "ko", bankQuestionId: body.questionId });
    const [access, plan] = await Promise.all([this.getAccess(actor, site), this.accessPlan(site)]);
    if (plan.questionTier.get(body.questionId) === "PREMIUM" && access.tier !== "PREMIUM") this.premiumDenied(access);
    const bundle = accessibleBundle(full, plan, access);
    const q = bundle.questions.find((x) => x.id === body.questionId);
    if (!q || q.status !== "PUBLISHED" || q.role === "diagnostic") throw new LearnError("unknown_question", 404);
    const level = Math.floor(body.level);
    if (!(level >= 1 && level <= q.hints.length)) throw new LearnError("no_more_hints", 409);
    const sid = typeof body.sessionId === "string" && SESSION_ID_RE.test(body.sessionId) ? body.sessionId : "";
    if (level >= 2 && process.env.LEARN_ATTEMPT_SECRET) {
      // hint N needs the proof issued with hint N-1 (same question and session)
      const expected = sid ? await hintProof(q.id, sid, level - 1) : "";
      if (!expected || body.prevProof !== expected) throw new LearnError("hint_locked", 409);
    }
    let secondaryHint: string | undefined;
    if (actor.secondaryLocale && actor.secondaryLocale !== (actor.locale ?? siteConfig(site).presentationLocale)) {
      try {
        const { bundle: secFull } = await loadIndex(site, { locale: actor.secondaryLocale, bankQuestionId: body.questionId });
        const secQ = secFull.questions.find((x) => x.id === body.questionId);
        secondaryHint = secQ?.hints[level - 1];
      } catch {
        /* optional secondary */
      }
    }
    return { level, hint: q.hints[level - 1], secondaryHint, hasMore: level < q.hints.length, ...(sid ? { hintProof: await hintProof(q.id, sid, level) } : {}) };
  }

  async submitAttempt(
    actor: Actor,
    site: Site,
    body: {
      questionId: string;
      sessionId: string;
      answer: unknown;
      attemptNo?: number;
      /** HMAC issued with the previous wrong answer (guests only) */
      attemptProof?: string;
      hintsUsed?: number;
      timeMs?: number;
      isReview?: boolean;
      seenIds?: string[];
    },
  ) {
    if (typeof body.sessionId !== "string" || !SESSION_ID_RE.test(body.sessionId)) {
      throw new LearnError("invalid_session");
    }
    const { state, bundle, index, access, plan } = await this.load(actor, site);
    if (plan.questionTier.get(body.questionId) === "PREMIUM" && access.tier !== "PREMIUM") this.premiumDenied(access);
    const q = bundle.questions.find((x) => x.id === body.questionId);
    if (!q || q.status !== "PUBLISHED" || q.role === "diagnostic") throw new LearnError("unknown_question", 404);
    const bad = validateResponse(q, body.answer);
    if (bad) throw new LearnError(bad);

    const now = this.now();
    const store = this.requireStore(actor);
    let attemptNo = clampInt(body.attemptNo, 1, 3, 1);
    if (!(store && actor.userId) && attemptNo > 1) {
      // guest: the claimed attempt number only counts when the server itself issued the proof for the previous attempt
      const expected = await attemptProof(body.questionId, body.sessionId, attemptNo - 1);
      const trusted = process.env.NODE_ENV !== "production" && !process.env.LEARN_ATTEMPT_SECRET;
      if (!trusted && (!expected || body.attemptProof !== expected)) attemptNo = 1;
    }
    let sessionLessonId: string | null = null;
    if (store && actor.userId) {
      const session = await store.getSession(actor.userId, body.sessionId);
      if (!session || session.site !== site) throw new LearnError("invalid_session", 403);
      sessionLessonId = session.lessonId;
      // Authoritative attempt count comes from what was actually recorded.
      const summary = await store.sessionSummary(actor.userId, body.sessionId);
      const prior = summary.questions[q.id];
      if (prior?.correct || prior?.revealed) throw new LearnError("already_resolved", 409);
      attemptNo = (prior?.attempts ?? 0) + 1;
    }

    const correct = checkAnswer(q, body.answer as AnswerValue);
    const reveal = !correct && attemptNo >= 3;
    const skillDue = dueSkills(state.mastery, now).some((m) => m.skillId === q.skillId);

    const result = applyAttempt(
      state,
      index,
      {
        questionId: q.id,
        sessionId: body.sessionId,
        attemptNo,
        correct,
        hintsUsed: clampInt(body.hintsUsed, 0, q.hints.length, 0),
        timeMs: clampInt(body.timeMs, 0, 3_600_000, 0),
        isReview: body.isReview === true && skillDue,
        revealed: reveal,
        answer: (Array.isArray(body.answer) ? body.answer.join(",") : String(body.answer)).slice(0, 200),
      },
      now,
    );

    if (store && actor.userId) {
      await store.commit(actor.userId, site, result, { sessionId: body.sessionId, lessonId: sessionLessonId });
    }

    let secQ: Question | undefined;
    if (actor.secondaryLocale && actor.secondaryLocale !== (actor.locale ?? siteConfig(site).presentationLocale)) {
      try {
        const { bundle: secFull } = await loadIndex(site, { locale: actor.secondaryLocale, bankQuestionId: body.questionId });
        secQ = secFull.questions.find((x) => x.id === body.questionId);
      } catch {
        /* optional secondary */
      }
    }

    // Wrong answers escalate: small hint -> concrete hint -> worked explanation + similar question.
    let feedback: { hint?: string; secondaryHint?: string; hintLevel?: number; hintProof?: string; explanation?: string; secondaryExplanation?: string; answer?: string; passageKo?: string[]; audioAnswer?: string } = {};
    // canonical Korean of an English reading passage: only once the question is solved or revealed (it would help answer it)
    const passage = q.site === "english" ? passageText(q.prompt) : null;
    const passageKo = passage ? PASSAGE_KO[passage] : undefined;
    let followUp: PublicQuestion | null = null;
    if (correct) {
      feedback = { explanation: q.explanation, secondaryExplanation: secQ?.explanation, ...(passageKo ? { passageKo: [...passageKo] } : {}), ...(q.audioAnswer ? { audioAnswer: q.audioAnswer } : {}) };
    } else if (reveal) {
      feedback = { explanation: q.explanation, secondaryExplanation: secQ?.explanation, answer: describeAnswer(q), ...(passageKo ? { passageKo: [...passageKo] } : {}), ...(q.audioAnswer ? { audioAnswer: q.audioAnswer } : {}) };
      followUp = this.pickFollowUp(bundle, index, q, body.seenIds ?? []);
    } else {
      const level = Math.min(attemptNo, q.hints.length);
      if (level >= 1) feedback = { hint: q.hints[level - 1], secondaryHint: secQ?.hints[level - 1], hintLevel: level, hintProof: (await hintProof(q.id, body.sessionId, level)) || undefined };
    }

    const attemptProofOut = !correct && !reveal && !(store && actor.userId) ? await attemptProof(q.id, body.sessionId, attemptNo) : undefined;
    return {
      correct,
      attemptNo,
      ...(attemptProofOut ? { attemptProof: attemptProofOut } : {}),
      revealed: reveal,
      feedback,
      followUp,
      delta: result.delta,
      state: result.state,
    };
  }

  private pickFollowUp(bundle: ContentBundle, index: ContentIndex, q: Question, seenIds: string[]) {
    void index;
    const seen = new Set(seenIds);
    const candidates = bundle.questions
      .filter(
        (x) =>
          x.id !== q.id &&
          !seen.has(x.id) &&
          x.status === "PUBLISHED" &&
          x.role === "variant" &&
          x.skillId === q.skillId &&
          (q.family ? x.family === q.family : true),
      )
      .sort((a, b) => Math.abs(a.difficulty - q.difficulty) - Math.abs(b.difficulty - q.difficulty) || a.id.localeCompare(b.id));
    return candidates[0] ? toPublicQuestion(candidates[0]) : null;
  }

  /* ---------------------------- lesson completion ---------------------------- */

  async completeLesson(
    actor: Actor,
    site: Site,
    body: { sessionId: string; lessonId: string; firstTryCorrect?: number },
  ): Promise<{ state: PlayerState; delta: EngineDelta; stars: number; accuracy: number }> {
    if (typeof body.sessionId !== "string" || !SESSION_ID_RE.test(body.sessionId)) {
      throw new LearnError("invalid_session");
    }
    const { state, index, access, plan } = await this.load(actor, site);
    if (plan.lessonTier.get(body.lessonId) !== "FREE" && plan.lessonTier.has(body.lessonId) && access.tier !== "PREMIUM") this.premiumDenied(access);
    const found = index.lessons.get(body.lessonId);
    if (!found) throw new LearnError("unknown_lesson", 404);
    const total = found.lesson.questionIds.length + (found.lesson.challengeId ? 1 : 0);
    const now = this.now();
    const store = this.requireStore(actor);

    let firstTryCorrect = clampInt(body.firstTryCorrect, 0, total, 0);
    if (store && actor.userId) {
      const session = await store.getSession(actor.userId, body.sessionId);
      if (!session || session.site !== site || session.kind !== "lesson" || session.lessonId !== body.lessonId) {
        throw new LearnError("invalid_session", 403);
      }
      if (session.completedAt) {
        // Retried request after a lost response: report the current state, award nothing.
        const current = await store.loadState(actor.userId, site, now);
        const done = current.lessons[body.lessonId];
        return {
          state: current,
          delta: {
            xp: 0,
            coins: 0,
            levelBefore: levelForXp(current.totalXp),
            levelAfter: levelForXp(current.totalXp),
            newAchievements: [],
            questCompleted: false,
            streakIncreased: false,
          },
          stars: done?.stars ?? 0,
          accuracy: done?.bestAccuracy ?? 0,
        };
      }
      const summary = await store.sessionSummary(actor.userId, body.sessionId);
      const ids = [...found.lesson.questionIds, ...(found.lesson.challengeId ? [found.lesson.challengeId] : [])];
      // Every lesson question must have been resolved (answered right, or shown the answer).
      const unresolved = ids.filter((id) => {
        const s = summary.questions[id];
        return !s || !(s.correct || s.revealed);
      });
      if (unresolved.length > 0) throw new LearnError("lesson_incomplete", 409);
      firstTryCorrect = ids.filter((id) => summary.questions[id]?.firstTryCorrect).length;
    }

    const result: EngineResult = applyLessonCompletion(
      state,
      index,
      { lessonId: body.lessonId, sessionId: body.sessionId, firstTryCorrect, total },
      now,
    );
    if (store && actor.userId) {
      await store.commit(actor.userId, site, result, { sessionId: body.sessionId, lessonId: body.lessonId });
      await store.markSessionComplete(actor.userId, body.sessionId, now);
    }
    const progress = result.state.lessons[body.lessonId];
    return {
      state: result.state,
      delta: result.delta,
      stars: progress?.stars ?? 0,
      accuracy: firstTryCorrect / total,
    };
  }
}

function clampInt(v: unknown, min: number, max: number, fallback: number) {
  return typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.floor(v))) : fallback;
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
