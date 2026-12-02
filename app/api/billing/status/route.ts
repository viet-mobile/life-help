import { createLearnSessionClient } from "@/lib/learn/server/supabase/session";
import { createLearnServiceClient } from "@/lib/learn/server/supabase/service";
import { resolveAccess, type EntitlementRecord } from "@/lib/learn/domain/access";

/**
 * The signed-in learner's own billing state: their account id (the RevenueCat app user id the app must log in with before buying)
 * and whether a Premium entitlement is active now. Read-only, identified only by the verified learning session cookie.
 */
export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export async function GET() {
  const session = await createLearnSessionClient();
  const db = createLearnServiceClient();
  if (!session || !db) return json({ signedIn: false, premium: false, configured: false });
  const { data } = await session.auth.getUser();
  const user = data.user;
  if (!user) return json({ signedIn: false, premium: false, configured: true });
  const { data: rows } = await db.from("learn_entitlements").select("scope, source, starts_at, expires_at, revoked_at").eq("user_id", user.id);
  const records: EntitlementRecord[] = (rows ?? []).map((r) => ({
    scope: r.scope, source: r.source, startsAt: r.starts_at, expiresAt: r.expires_at, revokedAt: r.revoked_at,
  }));
  const access = resolveAccess(records, "all", new Date());
  return json({ signedIn: true, userId: user.id, premium: access.tier === "PREMIUM", expiresAt: access.expiresAt ?? null, configured: true });
}
