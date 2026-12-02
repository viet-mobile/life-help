/**
 * RevenueCat webhook event -> store-subscription action. Pure (no I/O) so the mapping is unit-tested.
 * The app user id RevenueCat reports must be the learning Supabase user id (the app calls Purchases.logIn(userId) before any purchase);
 * anonymous ids ("$RCAnonymousID:...") cannot be attributed to an account and are ignored.
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PRODUCT = /^help\.life\.study\.(basic|pro)\.(monthly|annual)$/;

export interface RevenueCatEvent {
  id?: string;
  type?: string;
  app_user_id?: string;
  original_app_user_id?: string;
  aliases?: string[];
  product_id?: string;
  store?: string;
  expiration_at_ms?: number | null;
  event_timestamp_ms?: number;
  original_transaction_id?: string;
  transaction_id?: string;
  cancel_reason?: string;
  environment?: string;
}

export type StoreStatus = "active" | "cancelled" | "grace" | "expired" | "refunded";

export interface StoreAction {
  eventId: string;
  eventType: string;
  userId: string;
  store: "app_store" | "play_store" | "other";
  originalTransactionId: string;
  productId: string;
  plan: "basic" | "pro";
  cycle: "monthly" | "annual";
  status: StoreStatus;
  periodEnd: string | null;
  eventAt: string;
}

export type Mapped = { kind: "apply"; action: StoreAction } | { kind: "ignore"; reason: string };

export function resolveUserId(e: RevenueCatEvent): string | null {
  for (const id of [e.app_user_id, e.original_app_user_id, ...(e.aliases ?? [])]) if (id && UUID.test(id)) return id.toLowerCase();
  return null;
}

/** "help.life.study.basic.monthly" or the Google Play form "help.life.study.basic.monthly:base-plan". */
export function parseProduct(productId: string | undefined): { plan: "basic" | "pro"; cycle: "monthly" | "annual"; productId: string } | null {
  const base = String(productId ?? "").split(":")[0];
  const m = PRODUCT.exec(base);
  return m ? { plan: m[1] as "basic" | "pro", cycle: m[2] as "monthly" | "annual", productId: base } : null;
}

function storeOf(s: string | undefined): StoreAction["store"] {
  return s === "APP_STORE" || s === "MAC_APP_STORE" ? "app_store" : s === "PLAY_STORE" ? "play_store" : "other";
}

export function mapRevenueCatEvent(e: RevenueCatEvent): Mapped {
  const type = String(e.type ?? "");
  if (!e.id || !type) return { kind: "ignore", reason: "malformed" };
  if (type === "TEST") return { kind: "ignore", reason: "test" };
  const product = parseProduct(e.product_id);
  if (!product) return { kind: "ignore", reason: "unknown_product" };
  const userId = resolveUserId(e);
  if (!userId) return { kind: "ignore", reason: "anonymous_user" };
  const txn = e.original_transaction_id || e.transaction_id;
  if (!txn) return { kind: "ignore", reason: "no_transaction" };

  let status: StoreStatus;
  switch (type) {
    case "INITIAL_PURCHASE":
    case "RENEWAL":
    case "PRODUCT_CHANGE":
    case "UNCANCELLATION":
    case "SUBSCRIPTION_EXTENDED":
      status = "active";
      break;
    case "BILLING_ISSUE":
    case "SUBSCRIPTION_PAUSED":
      status = "grace"; // access continues to expiration_at_ms (RevenueCat already includes the store's grace period there)
      break;
    case "CANCELLATION":
      // CUSTOMER_SUPPORT = refunded through the store; anything else = auto-renew switched off, access runs to the period end.
      status = e.cancel_reason === "CUSTOMER_SUPPORT" ? "refunded" : "cancelled";
      break;
    case "EXPIRATION":
      status = "expired";
      break;
    default:
      return { kind: "ignore", reason: `unhandled_${type.toLowerCase()}` };
  }
  const periodEnd = typeof e.expiration_at_ms === "number" && Number.isFinite(e.expiration_at_ms) ? new Date(e.expiration_at_ms).toISOString() : null;
  const eventAt = new Date(typeof e.event_timestamp_ms === "number" ? e.event_timestamp_ms : Date.now()).toISOString();
  return {
    kind: "apply",
    action: {
      eventId: e.id, eventType: type, userId, store: storeOf(e.store), originalTransactionId: txn,
      productId: product.productId, plan: product.plan, cycle: product.cycle, status, periodEnd, eventAt,
    },
  };
}

/** Constant-time string compare for the shared webhook secret. */
export function safeEqual(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}
