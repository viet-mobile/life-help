import { dispatchEmergencyCall, sendWebPushNotification, type PushPayload } from "./pushDispatcher";
import type { ServiceDb } from "./db";
import { isSecret, newSecret, sha256Hex } from "./credentials";
import { ServiceError } from "./errors";
import { normalizeServiceSlug } from "./catalog";
import type { Translator } from "./translate";

/* eslint-disable @typescript-eslint/no-explicit-any */
export type ActorKind = "CUSTOMER" | "HELPER";
export type TranslationStatus = "NONE" | "OK" | "FAILED" | "SAME_LANGUAGE";

export interface MessageView {
  id: string;
  seq: number;
  requestId: string;
  senderKind: "CUSTOMER" | "HELPER" | "ADMIN" | "SYSTEM";
  /** The original text exactly as written. */
  body: string;
  sourceLocale: string;
  createdAt: string;
  own: boolean;
  translation: { locale: string; text: string } | null;
  translationStatus: TranslationStatus;
}

export interface RegionInput { country: string; sido?: string | null; gungu?: string | null }
export interface CreateRequestInput {
  serviceSlug: unknown; country: unknown; sido: unknown; gungu?: unknown; address: unknown; description: unknown; locale: unknown; selectedOptions?: unknown;
  preferredHelperId?: unknown; durationPlan?: unknown; quotedPriceKrw?: unknown;
}

const DAY_MS = 86_400_000;
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const strings = (v: unknown, max: number, each: number) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").map((x) => x.trim().slice(0, each)).filter(Boolean).slice(0, max) : []);
const cleanRates = (raw: unknown): Record<string, number> => {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const slug = normalizeServiceSlug(k);
    const n = typeof v === "number" ? Math.round(v) : typeof v === "string" ? Math.round(Number(v)) : NaN;
    if (slug && Number.isFinite(n) && n > 0 && n <= 10_000_000) out[slug] = n;
  }
  return out;
};

/**
 * Orchestrates the svc_* database functions: turns raw credentials into hashes, creates credentials, adds machine translations
 * (cache beside the originals) and nothing else. Authorization, matching, state transitions and notifications all live in SQL.
 */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const uuidOrNull = (v: unknown): string | null => (typeof v === "string" && UUID_RE.test(v) ? v.toLowerCase() : null);

export class ServiceCore {
  /** (message|request, locale) -> time of the last failed translation: do not hammer a provider that just said no. */
  private failures = new Map<string, number>();

  constructor(
    private db: ServiceDb,
    private translator: Translator,
    private now: () => number = Date.now,
    private failureCooldownMs = 60_000,
  ) {}

  private async hash(raw: string | null | undefined): Promise<string | null> {
    return isSecret(raw) ? sha256Hex(raw) : null;
  }
  private async helperCred(raw: string | null | undefined): Promise<string> {
    return (await this.hash(raw)) ?? ""; // "" is rejected by the database as FORBIDDEN
  }

  /* ---------------------------------------------------------------- customer */

  async createRequest(credRaw: string | null, input: CreateRequestInput) {
    const slug = normalizeServiceSlug(input.serviceSlug);
    const locale = text(input.locale, 16);
    if (!slug || !locale) throw new ServiceError("INVALID_INPUT");
    const credential = isSecret(credRaw) ? credRaw : newSecret(); // a new anonymous customer gets a new credential
    const token = newSecret(); // the recovery LINK credential (shareable; exchanged for a session by claim)
    const session = newSecret(); // this browser's session credential (HttpOnly cookie)
    const quoted = typeof input.quotedPriceKrw === "number" && Number.isFinite(input.quotedPriceKrw) && input.quotedPriceKrw > 0 ? Math.round(input.quotedPriceKrw) : null;
    const out = await this.db.rpc<{ request: any; eligibleHelpers: number }>("svc_c_create_request", {
      p_cred: await sha256Hex(credential),
      p_token: await sha256Hex(token),
      p_session: await sha256Hex(session),
      p_locale: locale,
      p_service: slug,
      p_country: text(input.country, 2).toUpperCase(),
      p_sido: text(input.sido, 60),
      p_gungu: text(input.gungu, 60),
      p_address: text(input.address, 300),
      p_description: text(input.description, 2000),
      p_options: strings(input.selectedOptions, 20, 80),
      p_preferred_helper: uuidOrNull(input.preferredHelperId),
      p_duration_plan: text(input.durationPlan, 64) || null,
      p_quoted_price_krw: quoted,
    });

    if (out?.request?.id) {
      void dispatchEmergencyCall(this.db, out.request.id, {
        serviceSlug: slug,
        sido: text(input.sido, 60),
        gungu: text(input.gungu, 60),
      });
    }

    return { ...out, token, session, credential: isSecret(credRaw) ? null : credential };
  }

  async getCustomerRequest(credRaw: string | null, tokenRaw: string | null, id: string) {
    return this.db.rpc<{ request: any; events: any[] }>("svc_c_get_request", { p_cred: await this.hash(credRaw), p_token: await this.hash(tokenRaw), p_request: id });
  }
  /** Exchanges the recovery link credential for a new browser session. Any failure (unknown, wrong, expired, revoked) is NOT_FOUND. */
  async claimRequest(id: string, linkRaw: unknown) {
    if (!isSecret(linkRaw)) throw new ServiceError("NOT_FOUND");
    const session = newSecret();
    const out = await this.db.rpc<{ request: any }>("svc_c_claim", { p_request: id, p_link: await sha256Hex(linkRaw), p_session: await sha256Hex(session) });
    return { ...out, session };
  }
  /** Owner (customer credential) only: a new recovery link replaces the old one; existing sessions keep working. */
  async rotateLink(credRaw: string | null, id: string) {
    const token = newSecret();
    const out = await this.db.rpc<{ linkExpiresAt: string }>("svc_c_rotate_link", { p_cred: await this.hash(credRaw), p_request: id, p_new_link: await sha256Hex(token) });
    return { ...out, token };
  }
  async revokeLink(credRaw: string | null, id: string) { return this.db.rpc<any>("svc_c_revoke_link", { p_cred: await this.hash(credRaw), p_request: id }); }
  /** Ends the recovery link and every browser session of the request. */
  async revokeAllAccess(credRaw: string | null, id: string) { return this.db.rpc<any>("svc_c_revoke_all_access", { p_cred: await this.hash(credRaw), p_request: id }); }
  async adminRotateLink(admin: string, id: string) {
    const token = newSecret();
    const out = await this.db.rpc<{ linkExpiresAt: string }>("svc_a_rotate_link", { p_admin: admin, p_request: id, p_new_link: await sha256Hex(token) });
    return { ...out, token };
  }
  async adminRevokeLink(admin: string, id: string) { return this.db.rpc<any>("svc_a_revoke_link", { p_admin: admin, p_request: id }); }
  async adminRevokeAllAccess(admin: string, id: string) { return this.db.rpc<any>("svc_a_revoke_all_access", { p_admin: admin, p_request: id }); }
  async listCustomerRequests(credRaw: string | null) {
    return this.db.rpc<any[]>("svc_c_list_requests", { p_cred: await this.hash(credRaw) });
  }
  async cancelCustomerRequest(credRaw: string | null, tokenRaw: string | null, id: string) {
    return this.db.rpc<any>("svc_c_cancel_request", { p_cred: await this.hash(credRaw), p_token: await this.hash(tokenRaw), p_request: id });
  }

  async listPublicHelpers(serviceSlug: unknown, country?: unknown, sido?: unknown, gungu?: unknown) {
    const slug = normalizeServiceSlug(serviceSlug);
    if (!slug) throw new ServiceError("INVALID_INPUT");
    return this.db.rpc<any[]>("svc_c_list_helpers", {
      p_service: slug,
      p_country: text(country, 2).toUpperCase() || null,
      p_sido: text(sido, 60) || null,
      p_gungu: text(gungu, 60) || null,
    });
  }

  /* ------------------------------------------------------------------ helper */

  /** Registers an applicant (PENDING). Requires a valid inviteCode from an APPROVED helper or an active admin invite code. */
  async registerHelper(input: { name: unknown; primaryLocale: unknown; spokenLocales?: unknown; services: unknown; regions: unknown; email?: unknown; inviteCode?: unknown; serviceRates?: unknown }) {
    const capabilities = [...new Set(strings(input.services, 30, 64).map(normalizeServiceSlug).filter((s): s is string => !!s))];
    const regions = (Array.isArray(input.regions) ? input.regions : []).slice(0, 50).map((r: any) => ({
      country: text(r?.country ?? "KR", 2).toUpperCase(), sido: text(r?.sido, 60) || null, gungu: text(r?.gungu, 60) || null,
    }));
    const credential = newSecret();
    const helper = await this.db.rpc<any>("svc_h_register", {
      p_cred: await sha256Hex(credential),
      p_expires: new Date(this.now() + 90 * DAY_MS).toISOString(),
      p_name: text(input.name, 60),
      p_primary_locale: text(input.primaryLocale, 16),
      p_spoken: strings(input.spokenLocales, 20, 16),
      p_capabilities: capabilities,
      p_regions: regions,
      p_email: text(input.email, 120) || null,
      p_invite_code: text(input.inviteCode, 32).toUpperCase(),
      p_service_rates: cleanRates(input.serviceRates),
    });
    return { helper, credential };
  }
  async helperMe(credRaw: string | null) {
    return this.db.rpc<any>("svc_h_me", { p_cred: await this.helperCred(credRaw) });
  }
  async setAvailable(credRaw: string | null, available: boolean) {
    return this.db.rpc<any>("svc_h_set_available", { p_cred: await this.helperCred(credRaw), p_available: !!available });
  }
  async updateHelperProfile(credRaw: string | null, patch: { name?: unknown; primaryLocale?: unknown; spokenLocales?: unknown; services?: unknown; regions?: unknown; serviceRates?: unknown }) {
    const caps = patch.services === undefined ? null : [...new Set(strings(patch.services, 30, 64).map(normalizeServiceSlug).filter((s): s is string => !!s))];
    return this.db.rpc<any>("svc_h_update_profile", {
      p_cred: await this.helperCred(credRaw),
      p_name: patch.name === undefined ? null : text(patch.name, 60),
      p_primary_locale: patch.primaryLocale === undefined ? null : text(patch.primaryLocale, 16),
      p_spoken: patch.spokenLocales === undefined ? null : strings(patch.spokenLocales, 20, 16),
      p_capabilities: caps,
      p_regions: patch.regions === undefined ? null : (patch.regions as any[]).map((r) => ({ country: text(r?.country ?? "KR", 2).toUpperCase(), sido: text(r?.sido, 60) || null, gungu: text(r?.gungu, 60) || null })),
      p_service_rates: patch.serviceRates === undefined ? null : cleanRates(patch.serviceRates),
    });
  }
  async listHelperRequests(credRaw: string | null) {
    const cred = await this.helperCred(credRaw);
    const me = await this.db.rpc<any>("svc_h_me", { p_cred: cred });
    const out = await this.db.rpc<{ available: any[]; mine: any[] }>("svc_h_list_requests", { p_cred: cred });
    let budget = 8;
    for (const r of [...out.available, ...out.mine]) budget -= (await this.describe(r, me.primaryLocale, budget)) ? 1 : 0;
    return out;
  }
  async getHelperRequest(credRaw: string | null, id: string) {
    const cred = await this.helperCred(credRaw);
    const me = await this.db.rpc<any>("svc_h_me", { p_cred: cred });
    const r = await this.db.rpc<any>("svc_h_get_request", { p_cred: cred, p_request: id });
    await this.describe(r, me.primaryLocale, 1);
    return r;
  }
  async helperAction(action: "accept" | "start" | "complete", credRaw: string | null, id: string) {
    const fn = { accept: "svc_h_accept", start: "svc_h_start_request", complete: "svc_h_complete_request" }[action];
    return this.db.rpc<any>(fn, { p_cred: await this.helperCred(credRaw), p_request: id });
  }

  async getHelperPushSettings(credRaw: string | null) {
    return this.db.rpc<{
      quietStart: string;
      quietEnd: string;
      quietEnabled: boolean;
      allowCallsWhileBusy: boolean;
      contactPhone: string | null;
      hasPushSubscription: boolean;
      deviceCount: number;
      subscriptions: Array<{ endpoint: string; p256dh: string; auth: string }>;
    }>("svc_h_get_push_settings", { p_cred: await this.helperCred(credRaw) });
  }

  async updateHelperPushSettings(credRaw: string | null, patch: {
    quietEnabled?: boolean;
    quietStart?: string;
    quietEnd?: string;
    allowCallsWhileBusy?: boolean;
    contactPhone?: string | null;
  }) {
    return this.db.rpc<any>("svc_h_update_push_settings", {
      p_cred: await this.helperCred(credRaw),
      p_quiet_enabled: patch.quietEnabled === undefined ? null : !!patch.quietEnabled,
      p_quiet_start: patch.quietStart === undefined ? null : text(patch.quietStart, 10),
      p_quiet_end: patch.quietEnd === undefined ? null : text(patch.quietEnd, 10),
      p_allow_busy: patch.allowCallsWhileBusy === undefined ? null : !!patch.allowCallsWhileBusy,
      p_phone: patch.contactPhone !== undefined ? (text(patch.contactPhone, 32) || null) : null,
    });
  }

  async registerPushSubscription(credRaw: string | null, input: {
    endpoint: string;
    p256dh: string;
    auth: string;
    userAgent?: string;
  }) {
    return this.db.rpc<{ ok: boolean; helperId: string }>("svc_h_register_push", {
      p_cred: await this.helperCred(credRaw),
      p_endpoint: text(input.endpoint, 2048),
      p_p256dh: text(input.p256dh, 512),
      p_auth: text(input.auth, 512),
      p_ua: text(input.userAgent, 500) || null,
    });
  }

  async unregisterPushSubscription(credRaw: string | null, endpoint: string) {
    return this.db.rpc<{ ok: boolean }>("svc_h_unregister_push", {
      p_cred: await this.helperCred(credRaw),
      p_endpoint: text(endpoint, 2048),
    });
  }

  async testPushNotification(credRaw: string | null) {
    const cred = await this.helperCred(credRaw);
    const settings = await this.db.rpc<any>("svc_h_get_push_settings", { p_cred: cred });
    const payload: PushPayload = {
      title: "🔔 [LIFE.HELP] 기사 호출 알림 테스트",
      body: "스마트폰 잠금화면 실시간 알림이 정상 작동 중입니다. 고객의 긴급 수리 접수 시 즉시 호출됩니다.",
      serviceSlug: "test",
      sido: "전국",
      gungu: "서비스망",
      requestId: "test",
      url: "/tech/workspace",
      urgent: true,
    };
    let dispatched = 0;
    if (Array.isArray(settings?.subscriptions)) {
      for (const sub of settings.subscriptions) {
        await sendWebPushNotification(sub, payload);
        dispatched++;
      }
    }
    return { ok: true, dispatched, settings };
  }

  /* -------------------------------------------------------------------- chat */

  async sendMessage(kind: ActorKind, credRaw: string | null, tokenRaw: string | null, id: string, body: unknown, locale: unknown, clientId?: unknown) {
    const m = await this.db.rpc<any>("svc_msg_send", {
      p_kind: kind, p_cred: kind === "HELPER" ? await this.helperCred(credRaw) : await this.hash(credRaw), p_token: await this.hash(tokenRaw),
      p_request: id, p_body: text(body, 2000), p_locale: text(locale, 16), p_client_id: uuidOrNull(clientId),
    });
    return { ...m, own: true, translation: null, translationStatus: "NONE" as TranslationStatus } as MessageView;
  }
  async listMessages(kind: ActorKind, credRaw: string | null, tokenRaw: string | null, id: string, after: number, readerLocale: string) {
    const rows = await this.db.rpc<any[]>("svc_msg_list", {
      p_kind: kind, p_cred: kind === "HELPER" ? await this.helperCred(credRaw) : await this.hash(credRaw), p_token: await this.hash(tokenRaw),
      p_request: id, p_after: after, p_target_locale: readerLocale,
    });
    return this.withTranslations(rows, kind, readerLocale);
  }

  /** Adds the cached or fresh machine translation to messages written by someone else in another language. Originals are never touched. */
  private async withTranslations(rows: any[], reader: ActorKind | "ADMIN", locale: string): Promise<MessageView[]> {
    let budget = 8;
    // First pass: everything that needs no provider call is decided right away; the messages that do need one are translated CONCURRENTLY.
    // (They used to be translated one after the other, so a list answer could wait up to 8 x the provider timeout - well over the polling
    // window - before the receiver saw even the messages that needed no translation.)
    const pending: Array<{ slot: number; m: any; base: Omit<MessageView, "translation" | "translationStatus">; key: string }> = [];
    const views: MessageView[] = [];
    for (const m of rows) {
      const own = m.senderKind === reader;
      const base = { id: m.id, seq: Number(m.seq), requestId: m.requestId, senderKind: m.senderKind, body: m.body, sourceLocale: m.sourceLocale, createdAt: m.createdAt, own };
      if (own) { views.push({ ...base, translation: null, translationStatus: "NONE" }); continue; }
      if (m.sourceLocale === locale) { views.push({ ...base, translation: null, translationStatus: "SAME_LANGUAGE" }); continue; }
      if (m.translation) { views.push({ ...base, translation: { locale, text: m.translation }, translationStatus: "OK" }); continue; }
      const key = `M:${m.id}:${locale}`;
      const last = this.failures.get(key);
      if (budget <= 0 || (last !== undefined && this.now() - last < this.failureCooldownMs)) { views.push({ ...base, translation: null, translationStatus: "FAILED" }); continue; }
      budget -= 1;
      pending.push({ slot: views.length, m, base, key });
      views.push({ ...base, translation: null, translationStatus: "FAILED" }); // replaced below
    }
    await Promise.all(pending.map(async ({ slot, m, base, key }) => {
      const res = await this.translator.translate(m.body, m.sourceLocale, locale);
      if (res.ok) {
        // the cache write is best effort: a genuine translation is shown even when it could not be stored (it is fetched again next time)
        await this.db.rpc("svc_translation_put", { p_entity: "MESSAGE", p_id: m.id, p_target: locale, p_body: res.text, p_provider: res.provider }).catch(() => undefined);
        views[slot] = { ...base, translation: { locale, text: res.text }, translationStatus: "OK" };
      } else {
        this.failures.set(key, this.now());
      }
    }));
    return views;
  }

  /** Adds `descriptionTranslation` to a request for a reader whose language differs from the customer's. True if a provider call was made. */
  private async describe(r: any, locale: string, budget: number): Promise<boolean> {
    if (!r || r.sourceLocale === locale) { if (r) r.descriptionTranslation = null; return false; }
    const cached = await this.db.rpc<string | null>("svc_request_translation", { p_request: r.id, p_target: locale });
    if (cached) { r.descriptionTranslation = { locale, text: cached, status: "OK" }; return false; }
    const key = `R:${r.id}:${locale}`;
    const last = this.failures.get(key);
    if (budget <= 0 || (last !== undefined && this.now() - last < this.failureCooldownMs)) { r.descriptionTranslation = { locale, text: null, status: "FAILED" }; return false; }
    const res = await this.translator.translate(r.description, r.sourceLocale, locale);
    if (res.ok) {
      await this.db.rpc("svc_translation_put", { p_entity: "REQUEST", p_id: r.id, p_target: locale, p_body: res.text, p_provider: res.provider });
      r.descriptionTranslation = { locale, text: res.text, status: "OK" };
    } else {
      this.failures.set(key, this.now());
      r.descriptionTranslation = { locale, text: null, status: "FAILED" };
    }
    return true;
  }

  /* ---------------------------------------------------------- notifications */

  async notifications(kind: ActorKind, credRaw: string | null, after: number) {
    return this.db.rpc<any[]>("svc_notifications_list", { p_kind: kind, p_cred: kind === "HELPER" ? await this.helperCred(credRaw) : await this.hash(credRaw), p_after: after });
  }
  async markNotificationsRead(kind: ActorKind, credRaw: string | null, upTo: number) {
    return this.db.rpc<number>("svc_notifications_mark_read", { p_kind: kind, p_cred: kind === "HELPER" ? await this.helperCred(credRaw) : await this.hash(credRaw), p_up_to: upTo });
  }

  /* ------------------------------------------------------------------- admin */
  // The caller has verified the signed admin session; `admin` is that verified identity.

  async adminListRequests(status: string | null) {
    const list = await this.db.rpc<any[]>("svc_a_list_requests", { p_status: status, p_limit: 200 });
    for (const r of list.filter((x) => x.sourceLocale !== "ko").slice(0, 8)) await this.describe(r, "ko", 1);
    return list;
  }
  async adminGetRequest(id: string) {
    const out = await this.db.rpc<any>("svc_a_get_request", { p_request: id });
    await this.describe(out.request, "ko", 1);
    return out;
  }
  async adminListHelpers(status: string | null) {
    return this.db.rpc<any[]>("svc_a_list_helpers", { p_status: status });
  }
  async adminSetHelperStatus(admin: string, helperId: string, status: string) {
    return this.db.rpc<any>("svc_a_set_helper_status", { p_admin: admin, p_helper: helperId, p_status: status });
  }
  async adminUpdateHelper(admin: string, helperId: string, patch: { services?: unknown; regions?: unknown }) {
    const caps = patch.services === undefined ? null : [...new Set(strings(patch.services, 30, 64).map(normalizeServiceSlug).filter((s): s is string => !!s))];
    const regions = patch.regions === undefined ? null : (patch.regions as any[]).map((r) => ({ country: text(r?.country ?? "KR", 2).toUpperCase(), sido: text(r?.sido, 60) || null, gungu: text(r?.gungu, 60) || null }));
    return this.db.rpc<any>("svc_a_update_helper", { p_admin: admin, p_helper: helperId, p_capabilities: caps, p_regions: regions });
  }
  async adminAssign(admin: string, id: string, helperId: string) {
    return this.db.rpc<any>("svc_a_assign", { p_admin: admin, p_request: id, p_helper: helperId });
  }
  async adminCancel(admin: string, id: string) {
    return this.db.rpc<any>("svc_a_cancel_request", { p_admin: admin, p_request: id });
  }
  async adminSendMessage(admin: string, id: string, body: unknown, locale: unknown, clientId?: unknown) {
    const m = await this.db.rpc<any>("svc_a_msg_send", { p_admin: admin, p_request: id, p_body: text(body, 2000), p_locale: text(locale, 16), p_client_id: uuidOrNull(clientId) });
    return { ...m, own: true, translation: null, translationStatus: "NONE" as TranslationStatus } as MessageView;
  }
  async adminListMessages(id: string, after: number, readerLocale: string) {
    const rows = await this.db.rpc<any[]>("svc_a_msg_list", { p_request: id, p_after: after, p_target_locale: readerLocale });
    return this.withTranslations(rows, "ADMIN", readerLocale);
  }
  async adminNotifications(after: number) {
    return this.db.rpc<any[]>("svc_a_notifications_list", { p_after: after });
  }
  async adminListInviteCodes(admin: string) {
    return this.db.rpc<any[]>("svc_a_list_invite_codes", { p_admin: admin });
  }
  async adminCreateInviteCode(admin: string, code?: unknown, label?: unknown) {
    const cleanCode = text(code, 32).toUpperCase();
    const cleanLabel = text(label, 80);
    return this.db.rpc<any>("svc_a_create_invite_code", { p_admin: admin, p_code: cleanCode || null, p_label: cleanLabel || null });
  }
  async adminToggleInviteCode(admin: string, id: string, active: boolean) {
    return this.db.rpc<any>("svc_a_toggle_invite_code", { p_admin: admin, p_id: id, p_active: active });
  }
  async adminListStaff(admin: string) {
    return this.db.rpc<any[]>("svc_a_list_staff", { p_admin: admin });
  }
  async adminCreateStaff(admin: string, input: { displayName: unknown; role: unknown; allowedCountries?: unknown; allowedLanguages?: unknown }) {
    const credential = newSecret();
    const staff = await this.db.rpc<any>("svc_a_create_staff", {
      p_admin: admin,
      p_cred: await sha256Hex(credential),
      p_expires: new Date(this.now() + 90 * DAY_MS).toISOString(),
      p_name: text(input.displayName, 60),
      p_role: text(input.role, 32).toUpperCase(),
      p_countries: strings(input.allowedCountries, 50, 4).map((c) => c.toUpperCase()),
      p_languages: strings(input.allowedLanguages, 50, 16),
    });
    return { staff, credential };
  }
  async adminUpdateStaff(admin: string, staffId: string, patch: { status?: unknown; role?: unknown; allowedCountries?: unknown; allowedLanguages?: unknown }) {
    return this.db.rpc<any>("svc_a_update_staff", {
      p_admin: admin,
      p_staff: staffId,
      p_status: patch.status === undefined ? null : text(patch.status, 32).toUpperCase(),
      p_role: patch.role === undefined ? null : text(patch.role, 32).toUpperCase(),
      p_countries: patch.allowedCountries === undefined ? null : strings(patch.allowedCountries, 50, 4).map((c) => c.toUpperCase()),
      p_languages: patch.allowedLanguages === undefined ? null : strings(patch.allowedLanguages, 50, 16),
    });
  }

  /* --------------------------------------------------------- staff/counselor */

  async staffMe(credRaw: string | null) {
    return this.db.rpc<any>("svc_s_me", { p_cred: await this.helperCred(credRaw) });
  }
  async staffListRequests(credRaw: string | null, status: string | null) {
    const list = await this.db.rpc<any[]>("svc_s_list_requests", { p_cred: await this.helperCred(credRaw), p_status: status });
    for (const r of list.filter((x) => x.sourceLocale !== "ko").slice(0, 8)) await this.describe(r, "ko", 1);
    return list;
  }
  async staffGetRequest(credRaw: string | null, id: string) {
    const out = await this.db.rpc<any>("svc_s_get_request", { p_cred: await this.helperCred(credRaw), p_request: id });
    await this.describe(out.request, "ko", 1);
    return out;
  }
  async staffListMessages(credRaw: string | null, id: string, after: number, readerLocale: string) {
    const rows = await this.db.rpc<any[]>("svc_s_msg_list", { p_cred: await this.helperCred(credRaw), p_request: id, p_after: after, p_target_locale: readerLocale });
    return this.withTranslations(rows, "ADMIN", readerLocale);
  }
  async staffSendMessage(credRaw: string | null, id: string, body: unknown, locale: unknown, clientId?: unknown) {
    const m = await this.db.rpc<any>("svc_s_msg_send", { p_cred: await this.helperCred(credRaw), p_request: id, p_body: text(body, 2000), p_locale: text(locale, 16), p_client_id: uuidOrNull(clientId) });
    return { ...m, own: true, translation: null, translationStatus: "NONE" as TranslationStatus } as MessageView;
  }
  async staffListHelpers(credRaw: string | null, status: string | null) {
    return this.db.rpc<any[]>("svc_s_list_helpers", { p_cred: await this.helperCred(credRaw), p_status: status });
  }
  async staffSetHelperStatus(credRaw: string | null, helperId: string, status: string) {
    return this.db.rpc<any>("svc_s_set_helper_status", { p_cred: await this.helperCred(credRaw), p_helper: helperId, p_status: status });
  }
  async staffAssign(credRaw: string | null, requestId: string, helperId: string) {
    return this.db.rpc<any>("svc_s_assign", { p_cred: await this.helperCred(credRaw), p_request: requestId, p_helper: helperId });
  }
  async staffListInviteCodes(credRaw: string | null) {
    return this.db.rpc<any[]>("svc_s_list_invite_codes", { p_cred: await this.helperCred(credRaw) });
  }
  async staffCreateInviteCode(credRaw: string | null, code?: unknown, label?: unknown) {
    const cleanCode = text(code, 32).toUpperCase();
    const cleanLabel = text(label, 80);
    return this.db.rpc<any>("svc_s_create_invite_code", { p_cred: await this.helperCred(credRaw), p_code: cleanCode || null, p_label: cleanLabel || null });
  }
  async staffToggleInviteCode(credRaw: string | null, id: string, active: boolean) {
    return this.db.rpc<any>("svc_s_toggle_invite_code", { p_cred: await this.helperCred(credRaw), p_id: id, p_active: active });
  }
}
