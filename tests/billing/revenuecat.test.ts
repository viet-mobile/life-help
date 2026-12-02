import { describe, expect, it } from "vitest";
import { mapRevenueCatEvent, parseProduct, safeEqual } from "@/lib/billing/revenuecat";

const U = "3f2b8c1e-5a47-4d9e-9b1a-0c6d2e7f8a90";
const base = { id: "e1", app_user_id: U, product_id: "help.life.study.basic.monthly", store: "APP_STORE", original_transaction_id: "t1", expiration_at_ms: 1_800_000_000_000, event_timestamp_ms: 1_700_000_000_000 };

describe("mapRevenueCatEvent", () => {
  it("activates on purchase / renewal", () => {
    for (const type of ["INITIAL_PURCHASE", "RENEWAL", "UNCANCELLATION", "PRODUCT_CHANGE"]) {
      const m = mapRevenueCatEvent({ ...base, type });
      expect(m.kind).toBe("apply");
      if (m.kind === "apply") expect(m.action).toMatchObject({ status: "active", plan: "basic", cycle: "monthly", store: "app_store", userId: U });
    }
  });
  it("keeps access until period end when auto-renew is switched off, revokes on a store refund", () => {
    const c = mapRevenueCatEvent({ ...base, type: "CANCELLATION", cancel_reason: "UNSUBSCRIBE" });
    const r = mapRevenueCatEvent({ ...base, type: "CANCELLATION", cancel_reason: "CUSTOMER_SUPPORT" });
    expect(c.kind === "apply" && c.action.status).toBe("cancelled");
    expect(r.kind === "apply" && r.action.status).toBe("refunded");
  });
  it("expires and tolerates the Google Play product form", () => {
    const m = mapRevenueCatEvent({ ...base, type: "EXPIRATION", store: "PLAY_STORE", product_id: "help.life.study.pro.annual:base" });
    expect(m.kind === "apply" && m.action).toMatchObject({ status: "expired", plan: "pro", cycle: "annual", store: "play_store" });
  });
  it("ignores anonymous users, unknown products, tests and unhandled types", () => {
    expect(mapRevenueCatEvent({ ...base, type: "RENEWAL", app_user_id: "$RCAnonymousID:abc" })).toEqual({ kind: "ignore", reason: "anonymous_user" });
    expect(mapRevenueCatEvent({ ...base, type: "RENEWAL", product_id: "other.product" })).toEqual({ kind: "ignore", reason: "unknown_product" });
    expect(mapRevenueCatEvent({ ...base, type: "TEST" })).toEqual({ kind: "ignore", reason: "test" });
    expect(mapRevenueCatEvent({ ...base, type: "NON_RENEWING_PURCHASE" }).kind).toBe("ignore");
  });
  it("attributes through aliases when the current id is anonymous", () => {
    const m = mapRevenueCatEvent({ ...base, type: "INITIAL_PURCHASE", app_user_id: "$RCAnonymousID:abc", aliases: ["$RCAnonymousID:abc", U] });
    expect(m.kind === "apply" && m.action.userId).toBe(U);
  });
});
describe("helpers", () => {
  it("parses products", () => {
    expect(parseProduct("help.life.study.pro.monthly")).toMatchObject({ plan: "pro", cycle: "monthly" });
    expect(parseProduct("help.life.study.gold.monthly")).toBeNull();
  });
  it("compares secrets in constant time semantics", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(safeEqual("abc", "abcd")).toBe(false);
  });
});
