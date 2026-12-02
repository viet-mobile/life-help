"use client";

/**
 * In-app purchase client (RevenueCat Capacitor plugin, registered natively as "Purchases").
 * Only works inside the iOS / Android app; on the web `purchasesAvailable()` is false and callers show the "store only" notice.
 * Flow: configure(public SDK key) -> logIn(learning user id) -> getProducts -> purchaseStoreProduct. The server learns the result from
 * the RevenueCat webhook (/api/billing/revenuecat), so after a purchase / restore the caller polls /api/billing/status until premium.
 */
import { SUBSCRIPTION_PLANS, type BillingCycle, type SubscriptionPlanId } from "@/lib/learn/domain/subscription";

interface StoreProduct { identifier: string }
interface PurchasesPlugin {
  configure(o: { apiKey: string; appUserID?: string | null }): Promise<void>;
  logIn(o: { appUserID: string }): Promise<unknown>;
  getProducts(o: { productIdentifiers: string[]; type?: string }): Promise<{ products: StoreProduct[] }>;
  purchaseStoreProduct(o: { product: StoreProduct }): Promise<unknown>;
  restorePurchases(): Promise<unknown>;
}
interface CapacitorLike { isNativePlatform?: () => boolean; getPlatform?: () => string; Plugins?: { Purchases?: PurchasesPlugin } }

const cap = (): CapacitorLike | undefined => (typeof window === "undefined" ? undefined : (window as unknown as { Capacitor?: CapacitorLike }).Capacitor);
const plugin = (): PurchasesPlugin | undefined => (cap()?.isNativePlatform?.() ? cap()?.Plugins?.Purchases : undefined);

export const purchasesAvailable = (): boolean => !!plugin();

export type PurchaseResult = "ok" | "unavailable" | "signin" | "cancelled" | "failed";

let configured = false;
async function ready(): Promise<{ p: PurchasesPlugin; userId: string } | "unavailable" | "signin"> {
  const p = plugin();
  if (!p) return "unavailable";
  const st = (await fetch("/api/billing/status", { cache: "no-store" }).then((r) => r.json()).catch(() => null)) as { signedIn?: boolean; userId?: string } | null;
  if (!st?.signedIn || !st.userId) return "signin";
  if (!configured) {
    const ios = cap()?.getPlatform?.() === "ios";
    const apiKey = ios ? process.env.NEXT_PUBLIC_REVENUECAT_IOS_KEY : process.env.NEXT_PUBLIC_REVENUECAT_ANDROID_KEY; // public SDK keys, safe in the bundle
    if (!apiKey) return "unavailable";
    await p.configure({ apiKey, appUserID: st.userId });
    configured = true;
  }
  await p.logIn({ appUserID: st.userId });
  return { p, userId: st.userId };
}

export function productIdFor(plan: SubscriptionPlanId, cycle: BillingCycle): string {
  const c = SUBSCRIPTION_PLANS[plan];
  // Apple and Google use the same identifiers (help.life.study.{plan}.{cycle}).
  return cycle === "annual" ? c.appleAnnualProductId : c.appleMonthlyProductId;
}

/** Poll the server until the webhook has granted Premium (or give up after ~30 s; the entitlement still arrives later). */
export async function waitForPremium(timeoutMs = 30_000): Promise<boolean> {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const st = (await fetch("/api/billing/status", { cache: "no-store" }).then((r) => r.json()).catch(() => null)) as { premium?: boolean } | null;
    if (st?.premium) return true;
    await new Promise((r) => setTimeout(r, 2000));
  }
  return false;
}

export async function purchasePlan(plan: SubscriptionPlanId, cycle: BillingCycle): Promise<PurchaseResult> {
  const r = await ready();
  if (r === "unavailable" || r === "signin") return r;
  try {
    const id = productIdFor(plan, cycle);
    const { products } = await r.p.getProducts({ productIdentifiers: [id], type: "SUBS" });
    const product = products.find((x) => x.identifier === id || x.identifier.startsWith(`${id}:`));
    if (!product) return "failed";
    await r.p.purchaseStoreProduct({ product });
    await waitForPremium(); // purchase succeeded in the store; the entitlement may land a moment later (webhook), so "ok" either way
    return "ok";
  } catch (e) {
    return (e as { userCancelled?: boolean })?.userCancelled ? "cancelled" : "failed";
  }
}

export async function restoreStorePurchases(): Promise<PurchaseResult> {
  const r = await ready();
  if (r === "unavailable" || r === "signin") return r;
  try {
    await r.p.restorePurchases();
    return (await waitForPremium(10_000)) ? "ok" : "failed"; // nothing to restore -> no entitlement appears
  } catch {
    return "failed";
  }
}
