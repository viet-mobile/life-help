import { createLearnServiceClient } from "@/lib/learn/server/supabase/service";
import { mapRevenueCatEvent, safeEqual, type RevenueCatEvent } from "@/lib/billing/revenuecat";

/**
 * RevenueCat webhook: App Store / Google Play subscription events -> learning Premium entitlements.
 * Server-to-server only: authenticated by the shared secret RevenueCat sends in the Authorization header
 * (REVENUECAT_WEBHOOK_SECRET). Fails closed when the secret or the learning database is not configured.
 * Redelivery is safe: learn_apply_store_event records each event id once and never lets an older event overwrite newer state.
 * Any non-2xx makes RevenueCat retry, so only real failures (database error) return 500.
 */
export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export async function POST(request: Request) {
  const secret = (process.env.REVENUECAT_WEBHOOK_SECRET ?? "").trim();
  if (!secret) return json({ error: "billing_not_configured" }, 503);
  const given = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!given || !safeEqual(given, secret.replace(/^Bearer\s+/i, ""))) return json({ error: "unauthorized" }, 401);

  let event: RevenueCatEvent | undefined;
  try {
    event = ((await request.json()) as { event?: RevenueCatEvent }).event;
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  if (!event) return json({ error: "bad_request" }, 400);

  const mapped = mapRevenueCatEvent(event);
  if (mapped.kind === "ignore") return json({ ok: true, ignored: mapped.reason });

  const db = createLearnServiceClient();
  if (!db) return json({ error: "billing_not_configured" }, 503);
  const a = mapped.action;
  const { data, error } = await db.rpc("learn_apply_store_event", {
    p_event_id: a.eventId, p_event_type: a.eventType, p_user: a.userId, p_store: a.store, p_original_txn: a.originalTransactionId,
    p_product_id: a.productId, p_plan: a.plan, p_cycle: a.cycle, p_status: a.status, p_period_end: a.periodEnd, p_event_at: a.eventAt,
  });
  if (error) return json({ error: "apply_failed" }, 500);
  return json({ ok: true, result: data });
}
