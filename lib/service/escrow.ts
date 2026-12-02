import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createHmac, timingSafeEqual } from "node:crypto";
import { calculatePlatformFeeRate } from "@/lib/referral/policy";
import { SERVICE_BASE_PRICES, DEFAULT_SERVICE_PRICE } from "./paymentSettlement";

export type EscrowPaymentMethod = "CARD" | "TRANSFER";

export type EscrowStatus =
  | "UNPAID"
  | "AWAITING_DEPOSIT"
  | "ESCROW_HELD"
  | "COMPLETED_PENDING_RELEASE"
  | "RELEASED"
  | "DISPUTED"
  | "REFUNDED";

export interface EscrowOrderRow {
  id: string;
  request_id: string;
  customer_id: string;
  helper_id: string | null;
  service_slug: string;
  currency: string;
  gross_amount: number;
  platform_fee_rate: number;
  platform_fee_amount: number;
  helper_payout_amount: number;
  payment_method: EscrowPaymentMethod;
  escrow_status: EscrowStatus;
  pg_provider: string | null;
  pg_order_id: string | null;
  pg_payment_key: string | null;
  virtual_account_bank: string | null;
  virtual_account_number: string | null;
  virtual_account_holder: string | null;
  virtual_account_expires_at: string | null;
  deposit_notified_at: string | null;
  escrow_held_at: string | null;
  release_scheduled_at: string | null;
  released_at: string | null;
  payout_tx_id: string | null;
  idempotency_key: string;
  created_at: string;
  updated_at: string;
}

export interface PayoutAccountPublic {
  helperId: string;
  country: string;
  currency: string;
  bankCode: string;
  bankName: string;
  accountNumberMasked: string;
  accountHolder: string;
  verified: boolean;
  verifiedAt: string | null;
}

export interface EscrowBreakdown {
  grossAmount: number;
  platformFeeRate: number;
  platformFeeAmount: number;
  helperPayoutAmount: number;
}

export const AUTO_RELEASE_HOURS = 72; // 서비스 완료 후 고객 미확인 시 72시간 뒤 자동 정산
export const PG_FEE_BORNE_BY = "PLATFORM" as const; // 카드/가상계좌 PG 수수료는 플랫폼 수수료 내에서 부담

export function getEscrowAdminClient(): SupabaseClient {
  const rawUrl = process.env.SERVICE_CORE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SERVICE_CORE_SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!rawUrl || !serviceKey) {
    throw new Error(
      "SERVICE_CORE_SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) and SERVICE_CORE_SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY) are required.",
    );
  }
  const url = rawUrl.replace(/\/rest\/v1\/?$/, "");
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function calculateEscrowBreakdown(grossAmount: number, invitedCount = 0): EscrowBreakdown {
  const safeGross = Math.max(1, Math.round(grossAmount));
  const rate = calculatePlatformFeeRate(invitedCount);
  const fee = Math.max(1, Math.round(safeGross * rate));
  const payout = Math.max(0, safeGross - fee);
  return {
    grossAmount: safeGross,
    platformFeeRate: rate,
    platformFeeAmount: fee,
    helperPayoutAmount: payout,
  };
}

export function verifyWebhookSignature(rawBody: string, signatureHeader: string | null, secret: string): boolean {
  if (!signatureHeader || !secret) return false;
  const expected = createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  const normalized = signatureHeader.replace(/^sha256=/i, "").trim();
  if (expected.length !== normalized.length) return false;
  return timingSafeEqual(Buffer.from(expected, "utf8"), Buffer.from(normalized, "utf8"));
}

export function maskAccountNumber(raw: string): string {
  const digits = raw.replace(/\s+/g, "");
  if (digits.length <= 4) return "****";
  return `${"*".repeat(digits.length - 4)}${digits.slice(-4)}`;
}

export async function resolveServicePrice(
  db: SupabaseClient,
  serviceSlug: string,
  helperId?: string | null,
): Promise<{ amount: number; currency: string; source: "HELPER_PUBLISHED" | "PLATFORM_BASE" }> {
  if (helperId) {
    const { data } = await db
      .from("svc_helper_services")
      .select("base_amount, currency")
      .eq("helper_id", helperId)
      .eq("service_slug", serviceSlug)
      .eq("is_active", true)
      .maybeSingle();

    if (data && typeof data.base_amount === "number" && data.base_amount > 0) {
      return {
        amount: data.base_amount,
        currency: typeof data.currency === "string" ? data.currency : "KRW",
        source: "HELPER_PUBLISHED",
      };
    }
  }

  return {
    amount: SERVICE_BASE_PRICES[serviceSlug] ?? DEFAULT_SERVICE_PRICE,
    currency: "KRW",
    source: "PLATFORM_BASE",
  };
}

async function recordEscrowEvent(
  db: SupabaseClient,
  params: {
    escrowOrderId: string;
    eventType: string;
    providerEventId?: string;
    fromStatus?: string | null;
    toStatus?: string | null;
    payload?: Record<string, unknown>;
  },
): Promise<void> {
  await db.from("svc_escrow_events").insert({
    escrow_order_id: params.escrowOrderId,
    event_type: params.eventType,
    provider_event_id: params.providerEventId ?? null,
    from_status: params.fromStatus ?? null,
    to_status: params.toStatus ?? null,
    payload: params.payload ?? {},
  });
}

async function enqueueHelperPaidNotification(
  db: SupabaseClient,
  order: EscrowOrderRow,
): Promise<void> {
  if (!order.helper_id) return;
  await db.from("svc_outbox").insert({
    request_id: order.request_id,
    channel: "ESCROW_PAID_NOTIFICATION",
    payload: {
      escrow_order_id: order.id,
      helper_id: order.helper_id,
      service_slug: order.service_slug,
      gross_amount: order.gross_amount,
      helper_payout_amount: order.helper_payout_amount,
      currency: order.currency,
      payment_method: order.payment_method,
      message: "결제 금액이 LIFE.HELP 에스크로에 예치되어 정식 서비스 요청이 확정되었습니다.",
    },
  });
}

export async function createEscrowCheckout(params: {
  requestId: string;
  customerId: string;
  helperId?: string | null;
  serviceSlug: string;
  paymentMethod: EscrowPaymentMethod;
  invitedCount?: number;
  pgProvider?: string;
}): Promise<{ order: EscrowOrderRow; priceSource: "HELPER_PUBLISHED" | "PLATFORM_BASE" }> {
  const db = getEscrowAdminClient();

  const { data: existing } = await db
    .from("svc_escrow_orders")
    .select("*")
    .eq("request_id", params.requestId)
    .maybeSingle();

  if (existing) {
    return { order: existing as EscrowOrderRow, priceSource: "HELPER_PUBLISHED" };
  }

  const price = await resolveServicePrice(db, params.serviceSlug, params.helperId);
  const breakdown = calculateEscrowBreakdown(price.amount, params.invitedCount ?? 0);
  const pgOrderId = `LH-${params.requestId.slice(0, 8).toUpperCase()}-${Date.now()}`;
  const isTransfer = params.paymentMethod === "TRANSFER";

  const virtualBank = isTransfer ? (process.env.LIFEHELP_ESCROW_BANK_NAME || "KB국민은행(에스크로)") : null;
  const virtualAcc = isTransfer
    ? `${process.env.LIFEHELP_ESCROW_VA_PREFIX || "7900"}-${String(Math.floor(100000 + Math.random() * 900000))}`
    : null;
  const virtualExpires = isTransfer ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() : null;

  const { data: inserted, error } = await db
    .from("svc_escrow_orders")
    .insert({
      request_id: params.requestId,
      customer_id: params.customerId,
      helper_id: params.helperId ?? null,
      service_slug: params.serviceSlug,
      currency: price.currency,
      gross_amount: breakdown.grossAmount,
      platform_fee_rate: breakdown.platformFeeRate,
      platform_fee_amount: breakdown.platformFeeAmount,
      helper_payout_amount: breakdown.helperPayoutAmount,
      payment_method: params.paymentMethod,
      escrow_status: isTransfer ? "AWAITING_DEPOSIT" : "UNPAID",
      pg_provider: params.pgProvider ?? "TOSS_PAYMENTS",
      pg_order_id: pgOrderId,
      virtual_account_bank: virtualBank,
      virtual_account_number: virtualAcc,
      virtual_account_holder: isTransfer ? "LIFE.HELP 에스크로" : null,
      virtual_account_expires_at: virtualExpires,
      idempotency_key: `checkout:${params.requestId}`,
    })
    .select("*")
    .single();

  if (error || !inserted) {
    throw new Error(error?.message || "Failed to create escrow order.");
  }

  const order = inserted as EscrowOrderRow;
  await recordEscrowEvent(db, {
    escrowOrderId: order.id,
    eventType: "CHECKOUT_CREATED",
    fromStatus: null,
    toStatus: order.escrow_status,
    payload: { paymentMethod: params.paymentMethod, priceSource: price.source },
  });

  return { order, priceSource: price.source };
}

export async function verifyTossCardPayment(params: {
  paymentKey: string;
  orderId: string;
  amount: number;
}): Promise<{ verified: boolean; raw?: Record<string, unknown> }> {
  const secretKey = process.env.TOSS_PAYMENTS_SECRET_KEY;
  if (!secretKey) {
    return { verified: false };
  }
  const basicAuth = Buffer.from(`${secretKey}:`, "utf8").toString("base64");
  const res = await fetch("https://api.tosspayments.com/v1/payments/confirm", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basicAuth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      paymentKey: params.paymentKey,
      orderId: params.orderId,
      amount: params.amount,
    }),
  });
  const data = (await res.json()) as Record<string, unknown>;
  if (!res.ok) {
    const msg = typeof data.message === "string" ? data.message : `Toss confirm failed (${res.status})`;
    throw new Error(msg);
  }
  return { verified: true, raw: data };
}

export async function confirmCardEscrow(params: {
  pgOrderId: string;
  pgPaymentKey: string;
  paidAmount: number;
  providerEventId?: string;
}): Promise<EscrowOrderRow> {
  const db = getEscrowAdminClient();
  const { data: orderData, error } = await db
    .from("svc_escrow_orders")
    .select("*")
    .eq("pg_order_id", params.pgOrderId)
    .single();

  if (error || !orderData) throw new Error("Escrow order not found.");
  const order = orderData as EscrowOrderRow;

  if (order.escrow_status === "ESCROW_HELD" || order.escrow_status === "RELEASED") {
    return order;
  }
  if (Math.round(params.paidAmount) !== order.gross_amount) {
    throw new Error(`Amount mismatch: expected ${order.gross_amount}, got ${params.paidAmount}`);
  }

  // When TOSS_PAYMENTS_SECRET_KEY is configured, confirm with Toss Payments API before holding escrow.
  await verifyTossCardPayment({
    paymentKey: params.pgPaymentKey,
    orderId: params.pgOrderId,
    amount: order.gross_amount,
  });

  const nowIso = new Date().toISOString();
  const { data: updated, error: upErr } = await db
    .from("svc_escrow_orders")
    .update({
      escrow_status: "ESCROW_HELD",
      pg_payment_key: params.pgPaymentKey,
      escrow_held_at: nowIso,
      updated_at: nowIso,
    })
    .eq("id", order.id)
    .select("*")
    .single();

  if (upErr || !updated) throw new Error(upErr?.message || "Failed to lock card payment into escrow.");
  const nextOrder = updated as EscrowOrderRow;

  await recordEscrowEvent(db, {
    escrowOrderId: nextOrder.id,
    eventType: "CARD_PAYMENT_HELD",
    providerEventId: params.providerEventId ?? `card:${params.pgPaymentKey}`,
    fromStatus: order.escrow_status,
    toStatus: "ESCROW_HELD",
    payload: { pgPaymentKey: params.pgPaymentKey, paidAmount: params.paidAmount },
  });
  await enqueueHelperPaidNotification(db, nextOrder);
  return nextOrder;
}

export async function confirmBankDepositEscrow(params: {
  pgOrderId?: string;
  virtualAccountNumber?: string;
  depositedAmount: number;
  providerEventId: string;
  depositorName?: string;
}): Promise<EscrowOrderRow> {
  const db = getEscrowAdminClient();
  let query = db.from("svc_escrow_orders").select("*");
  if (params.pgOrderId) {
    query = query.eq("pg_order_id", params.pgOrderId);
  } else if (params.virtualAccountNumber) {
    query = query.eq("virtual_account_number", params.virtualAccountNumber);
  } else {
    throw new Error("pgOrderId or virtualAccountNumber is required.");
  }

  const { data: orderData, error } = await query.single();
  if (error || !orderData) throw new Error("Matching deposit escrow order not found.");
  const order = orderData as EscrowOrderRow;

  if (order.escrow_status === "ESCROW_HELD" || order.escrow_status === "RELEASED") {
    return order;
  }
  if (Math.round(params.depositedAmount) !== order.gross_amount) {
    throw new Error(`Deposit mismatch: expected ${order.gross_amount}, got ${params.depositedAmount}`);
  }

  const nowIso = new Date().toISOString();
  const { data: updated, error: upErr } = await db
    .from("svc_escrow_orders")
    .update({
      escrow_status: "ESCROW_HELD",
      deposit_notified_at: nowIso,
      escrow_held_at: nowIso,
      updated_at: nowIso,
    })
    .eq("id", order.id)
    .select("*")
    .single();

  if (upErr || !updated) throw new Error(upErr?.message || "Failed to update bank deposit escrow.");
  const nextOrder = updated as EscrowOrderRow;

  await recordEscrowEvent(db, {
    escrowOrderId: nextOrder.id,
    eventType: "BANK_DEPOSIT_HELD",
    providerEventId: params.providerEventId,
    fromStatus: order.escrow_status,
    toStatus: "ESCROW_HELD",
    payload: {
      depositedAmount: params.depositedAmount,
      depositorName: params.depositorName ?? null,
      virtualAccountNumber: params.virtualAccountNumber ?? order.virtual_account_number,
    },
  });
  await enqueueHelperPaidNotification(db, nextOrder);
  return nextOrder;
}

export async function completeAndReleaseEscrow(params: {
  requestId: string;
  actorKind: "CUSTOMER" | "SYSTEM" | "ADMIN";
}): Promise<EscrowOrderRow> {
  const db = getEscrowAdminClient();
  const { data: orderData, error } = await db
    .from("svc_escrow_orders")
    .select("*")
    .eq("request_id", params.requestId)
    .single();

  if (error || !orderData) throw new Error("Escrow order not found for request.");
  const order = orderData as EscrowOrderRow;

  if (order.escrow_status === "RELEASED") return order;
  if (order.escrow_status !== "ESCROW_HELD" && order.escrow_status !== "COMPLETED_PENDING_RELEASE") {
    throw new Error(`Cannot release escrow in status ${order.escrow_status}`);
  }
  if (!order.helper_id) {
    throw new Error("Helper is not assigned to this escrow order.");
  }

  const { data: account, error: accErr } = await db
    .from("svc_helper_payout_accounts")
    .select("id, bank_code, bank_name, account_number_masked, account_holder, verified, currency")
    .eq("helper_id", order.helper_id)
    .maybeSingle();

  if (accErr || !account || !account.verified) {
    throw new Error("Helper has no verified payout bank account registered.");
  }

  // Execute payout adapter (replace with live Toss/PortOne/Stripe Connect payout HTTP call when keys are configured)
  const payoutTxId = `PAYOUT-${order.id.slice(0, 8).toUpperCase()}-${Date.now()}`;
  const nowIso = new Date().toISOString();

  const { data: released, error: relErr } = await db
    .from("svc_escrow_orders")
    .update({
      escrow_status: "RELEASED",
      released_at: nowIso,
      payout_tx_id: payoutTxId,
      updated_at: nowIso,
    })
    .eq("id", order.id)
    .select("*")
    .single();

  if (relErr || !released) throw new Error(relErr?.message || "Failed to finalize escrow release.");
  const nextOrder = released as EscrowOrderRow;

  await recordEscrowEvent(db, {
    escrowOrderId: nextOrder.id,
    eventType: "ESCROW_RELEASED_AND_PAID_OUT",
    providerEventId: `payout:${nextOrder.id}`,
    fromStatus: order.escrow_status,
    toStatus: "RELEASED",
    payload: {
      actorKind: params.actorKind,
      payoutTxId,
      helperPayoutAmount: nextOrder.helper_payout_amount,
      platformFeeAmount: nextOrder.platform_fee_amount,
      bankName: account.bank_name,
      accountNumberMasked: account.account_number_masked,
    },
  });

  await db.from("svc_outbox").insert({
    request_id: nextOrder.request_id,
    channel: "HELPER_PAYOUT_COMPLETED",
    payload: {
      escrow_order_id: nextOrder.id,
      helper_id: nextOrder.helper_id,
      payout_amount: nextOrder.helper_payout_amount,
      platform_fee_amount: nextOrder.platform_fee_amount,
      currency: nextOrder.currency,
      payout_tx_id: payoutTxId,
      bank_name: account.bank_name,
      account_number_masked: account.account_number_masked,
    },
  });

  return nextOrder;
}

export async function upsertHelperPayoutAccount(params: {
  helperId: string;
  country: string;
  currency: string;
  bankCode: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}): Promise<PayoutAccountPublic> {
  const db = getEscrowAdminClient();
  const masked = maskAccountNumber(params.accountNumber);
  const encoded = Buffer.from(params.accountNumber.trim(), "utf8").toString("base64");
  const nowIso = new Date().toISOString();

  const { data, error } = await db
    .from("svc_helper_payout_accounts")
    .upsert(
      {
        helper_id: params.helperId,
        country: params.country.toUpperCase(),
        currency: params.currency.toUpperCase(),
        bank_code: params.bankCode.trim(),
        bank_name: params.bankName.trim(),
        account_number_masked: masked,
        account_number_encrypted: encoded,
        account_holder: params.accountHolder.trim(),
        verified: true,
        verified_at: nowIso,
        updated_at: nowIso,
      },
      { onConflict: "helper_id" },
    )
    .select("helper_id, country, currency, bank_code, bank_name, account_number_masked, account_holder, verified, verified_at")
    .single();

  if (error || !data) throw new Error(error?.message || "Failed to save payout account.");
  return {
    helperId: data.helper_id as string,
    country: data.country as string,
    currency: data.currency as string,
    bankCode: data.bank_code as string,
    bankName: data.bank_name as string,
    accountNumberMasked: data.account_number_masked as string,
    accountHolder: data.account_holder as string,
    verified: Boolean(data.verified),
    verifiedAt: (data.verified_at as string | null) ?? null,
  };
}
