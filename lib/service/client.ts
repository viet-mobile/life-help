"use client";

import type { SvcHelper, SvcInviteCode, SvcMessage, SvcNotification, SvcPublicHelper, SvcRequest, SvcEvent, SvcStaff, HelperPushSettings } from "./clientTypes";
export type { HelperPushSettings };
import type { ServicePaymentRecord, HelperEarningsSummary, AdminRevenueSummary } from "./paymentSettlement";

export class ApiError extends Error {
  constructor(readonly code: string, readonly status: number) {
    super(code);
  }
}

/** Reads (GET) are cut off after this long. A request that never answers must fail, so the caller (the polling loop) can recover. */
export const READ_TIMEOUT_MS = 15_000;

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  // only reads are timed out here: a write that is cut off client-side may still have been stored, and is retried by its own idempotency key
  const signal = method === "GET" ? AbortSignal.timeout(READ_TIMEOUT_MS) : undefined;
  try {
    res = await fetch(`/api/svc${path}`, {
      ...(signal ? { signal } : {}),
      method,
      credentials: "same-origin",
      cache: "no-store",
      headers: { ...(body !== undefined ? { "content-type": "application/json" } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (e) {
    throw new ApiError((e as { name?: string })?.name === "TimeoutError" ? "TIMEOUT" : "NETWORK", 0);
  }
  // the body read is part of the request: a response whose body stalls must not hang the caller either
  const data = (await res.json().catch(() => { if (signal?.aborted) throw new ApiError("TIMEOUT", 0); return {}; })) as Record<string, unknown>;
  if (!res.ok) throw new ApiError(String(data.error ?? "INTERNAL"), res.status);
  return data as T;
}

export type ChatKind = "CUSTOMER" | "HELPER" | "ADMIN";
const chatBase = (kind: ChatKind, id: string) => (kind === "CUSTOMER" ? `/c/requests/${id}` : kind === "HELPER" ? `/h/requests/${id}` : `/a/requests/${id}`);

export const chatApi = {
  list: (kind: ChatKind, id: string, after: number, locale: string) =>
    call<{ messages: SvcMessage[] }>("GET", `${chatBase(kind, id)}/messages?after=${after}&locale=${encodeURIComponent(locale)}`).then((r) => r.messages),
  send: (kind: ChatKind, id: string, body: string, locale: string, clientId?: string) =>
    call<{ message: SvcMessage }>("POST", `${chatBase(kind, id)}/messages`, { body, locale, clientId }).then((r) => r.message),
};

export const customerApi = {
  create: (input: { serviceSlug: string; country: string; sido: string; gungu: string; address: string; description: string; locale: string; selectedOptions: string[]; preferredHelperId?: string; durationPlan?: string; quotedPriceKrw?: number }) =>
    call<{ request: SvcRequest; eligibleHelpers: number; token: string }>("POST", "/c/requests", input),
  helpers: (serviceSlug: string, opts?: { country?: string; sido?: string; gungu?: string }) => {
    const qs = new URLSearchParams({ service: serviceSlug });
    if (opts?.country) qs.set("country", opts.country);
    if (opts?.sido) qs.set("sido", opts.sido);
    if (opts?.gungu) qs.set("gungu", opts.gungu);
    return call<{ helpers: SvcPublicHelper[] }>("GET", `/c/helpers?${qs.toString()}`).then((r) => r.helpers);
  },
  /** One-time exchange of the link token for an HttpOnly cookie; the token is never kept in JS-readable storage. */
  claim: (id: string, token: string) => call<{ request: SvcRequest }>("POST", `/c/requests/${id}/claim`, { token }).then((r) => r.request),
  list: () => call<{ requests: SvcRequest[] }>("GET", "/c/requests").then((r) => r.requests),
  get: (id: string) => call<{ request: SvcRequest; events: SvcEvent[] }>("GET", `/c/requests/${id}`),
  cancel: (id: string) => call<{ request: SvcRequest }>("POST", `/c/requests/${id}/cancel`, {}).then((r) => r.request),
  notifications: (after: number) => call<{ notifications: SvcNotification[] }>("GET", `/c/notifications?after=${after}`).then((r) => r.notifications),
};

export const helperApi = {
  register: (input: { name: string; email?: string; primaryLocale: string; spokenLocales: string[]; services: string[]; regions: Array<{ country: string; sido: string; gungu: string }>; inviteCode?: string; serviceRates?: Record<string, number> }) =>
    call<{ helper: SvcHelper; credential: string }>("POST", "/h/register", input),
  login: (credential: string) => call<{ helper: SvcHelper }>("POST", "/h/login", { credential }),
  logout: () => call<{ ok: true }>("POST", "/h/logout", {}),
  me: () => call<{ helper: SvcHelper | null }>("GET", "/h/me").then((r) => r.helper),
  update: (patch: { name?: string; primaryLocale?: string; spokenLocales?: string[]; services?: string[]; regions?: Array<{ country: string; sido: string; gungu: string }>; serviceRates?: Record<string, number> }) =>
    call<{ helper: SvcHelper }>("PATCH", "/h/me", patch).then((r) => r.helper),
  setAvailable: (available: boolean) => call<{ helper: SvcHelper }>("POST", "/h/available", { available }).then((r) => r.helper),
  requests: () => call<{ available: SvcRequest[]; mine: SvcRequest[] }>("GET", "/h/requests"),
  act: (id: string, action: "accept" | "start" | "complete") => call<{ request: SvcRequest }>("POST", `/h/requests/${id}/${action}`, {}).then((r) => r.request),
  notifications: (after: number) => call<{ notifications: SvcNotification[] }>("GET", `/h/notifications?after=${after}`).then((r) => r.notifications),
  getPushSettings: () => call<{ settings: HelperPushSettings }>("GET", "/h/push/settings").then((r) => r.settings),
  updatePushSettings: (patch: Partial<HelperPushSettings>) =>
    call<{ settings: HelperPushSettings }>("POST", "/h/push/settings", patch).then((r) => r.settings),
  registerPush: (input: { endpoint: string; p256dh: string; auth: string; userAgent?: string }) =>
    call<{ ok: boolean }>("POST", "/h/push/subscribe", input),
  unregisterPush: (endpoint: string) =>
    call<{ ok: boolean }>("POST", "/h/push/unsubscribe", { endpoint }),
  testPush: () => call<{ ok: boolean; dispatched: number }>("POST", "/h/push/test", {}),
};

export const adminApi = {
  requests: (status?: string) => call<{ requests: SvcRequest[] }>("GET", `/a/requests${status ? `?status=${status}` : ""}`).then((r) => r.requests),
  request: (id: string) => call<{ request: SvcRequest; events: SvcEvent[]; eligibleHelpers: string[] }>("GET", `/a/requests/${id}`),
  helpers: (status?: string) => call<{ helpers: SvcHelper[] }>("GET", `/a/helpers${status ? `?status=${status}` : ""}`).then((r) => r.helpers),
  setHelperStatus: (id: string, status: string) => call<{ helper: SvcHelper }>("POST", `/a/helpers/${id}/status`, { status }).then((r) => r.helper),
  assign: (requestId: string, helperId: string) => call<{ request: SvcRequest }>("POST", `/a/requests/${requestId}/assign`, { helperId }).then((r) => r.request),
  cancel: (requestId: string) => call<{ request: SvcRequest }>("POST", `/a/requests/${requestId}/cancel`, {}).then((r) => r.request),
  notifications: (after: number) => call<{ notifications: SvcNotification[] }>("GET", `/a/notifications?after=${after}`).then((r) => r.notifications),
  inviteCodes: () => call<{ inviteCodes: SvcInviteCode[] }>("GET", "/a/invite-codes").then((r) => r.inviteCodes),
  createInviteCode: (input: { code?: string; label?: string }) =>
    call<{ inviteCode: SvcInviteCode }>("POST", "/a/invite-codes", input).then((r) => r.inviteCode),
  toggleInviteCode: (id: string, isActive: boolean) =>
    call<{ inviteCode: SvcInviteCode }>("PATCH", `/a/invite-codes/${id}`, { isActive }).then((r) => r.inviteCode),
  staff: () => call<{ staff: SvcStaff[] }>("GET", "/a/staff").then((r) => r.staff),
  createStaff: (input: { displayName: string; role: "COUNTRY_ADMIN" | "COUNSELOR"; allowedCountries: string[]; allowedLanguages: string[] }) =>
    call<{ staff: SvcStaff; credential: string }>("POST", "/a/staff", input),
  updateStaff: (id: string, patch: { status?: "ACTIVE" | "SUSPENDED" | "DISABLED"; role?: "COUNTRY_ADMIN" | "COUNSELOR"; allowedCountries?: string[]; allowedLanguages?: string[] }) =>
    call<{ staff: SvcStaff }>("PATCH", `/a/staff/${id}`, patch).then((r) => r.staff),
};

export const staffApi = {
  login: (credential: string) => call<{ staff: SvcStaff }>("POST", "/s/login", { credential }).then((r) => r.staff),
  logout: () => call<{ ok: true }>("POST", "/s/logout", {}),
  me: () => call<{ staff: SvcStaff | null }>("GET", "/s/me").then((r) => r.staff),
  requests: (status?: string) => call<{ requests: SvcRequest[] }>("GET", `/s/requests${status ? `?status=${status}` : ""}`).then((r) => r.requests),
  request: (id: string) => call<{ request: SvcRequest; events: SvcEvent[] }>("GET", `/s/requests/${id}`),
  messages: (id: string, after: number, locale: string) =>
    call<{ messages: SvcMessage[] }>("GET", `/s/requests/${id}/messages?after=${after}&locale=${encodeURIComponent(locale)}`).then((r) => r.messages),
  sendMessage: (id: string, body: string, locale: string, clientId?: string) =>
    call<{ message: SvcMessage }>("POST", `/s/requests/${id}/messages`, { body, locale, clientId }).then((r) => r.message),
  helpers: (status?: string) => call<{ helpers: SvcHelper[] }>("GET", `/s/helpers${status ? `?status=${status}` : ""}`).then((r) => r.helpers),
  setHelperStatus: (id: string, status: string) => call<{ helper: SvcHelper }>("POST", `/s/helpers/${id}/status`, { status }).then((r) => r.helper),
  assign: (requestId: string, helperId: string) => call<{ request: SvcRequest }>("POST", `/s/requests/${requestId}/assign`, { helperId }).then((r) => r.request),
  inviteCodes: () => call<{ inviteCodes: SvcInviteCode[] }>("GET", "/s/invite-codes").then((r) => r.inviteCodes),
  createInviteCode: (input: { code?: string; label?: string }) =>
    call<{ inviteCode: SvcInviteCode }>("POST", "/s/invite-codes", input).then((r) => r.inviteCode),
  toggleInviteCode: (id: string, isActive: boolean) =>
    call<{ inviteCode: SvcInviteCode }>("PATCH", `/s/invite-codes/${id}`, { isActive }).then((r) => r.inviteCode),
};

export const paymentApi = {
  get: (requestId: string) => call<{ payment: ServicePaymentRecord }>("GET", `/c/requests/${requestId}/payment`).then((r) => r.payment),
  pay: (requestId: string, method: "CARD" | "EASY_PAY" | "TRANSFER", referralCode?: string) =>
    call<{ payment: ServicePaymentRecord }>("POST", `/c/requests/${requestId}/pay`, { method, referralCode }).then((r) => r.payment),
  confirm: (requestId: string) => call<{ payment: ServicePaymentRecord }>("POST", `/c/requests/${requestId}/confirm`, {}).then((r) => r.payment),
  helperEarnings: () => call<{ earnings: HelperEarningsSummary }>("GET", "/h/earnings").then((r) => r.earnings),
  adminRevenue: () => call<{ revenue: AdminRevenueSummary }>("GET", "/a/revenue").then((r) => r.revenue),
};
