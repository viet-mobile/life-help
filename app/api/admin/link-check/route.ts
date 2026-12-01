import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SYS_SESSION_COOKIE, verifySysSessionToken } from "@/lib/auth/sysSession";

export async function POST(req: NextRequest) {
  const cookieStore = await cookies();
  const session = await verifySysSessionToken(cookieStore.get(SYS_SESSION_COOKIE)?.value);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { urls?: string[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const urls = Array.isArray(body.urls) ? body.urls.slice(0, 30) : [];
  const results = await Promise.all(
    urls.map(async (url) => {
      try {
        const parsed = new URL(url);
        if (!parsed.hostname.endsWith("life.help") && parsed.hostname !== "localhost") {
          return { url, status: 400, ok: false, error: "Disallowed host" };
        }
        const res = await fetch(url, { method: "HEAD", redirect: "follow" });
        return { url, status: res.status, ok: res.ok };
      } catch (err) {
        return { url, status: 0, ok: false, error: err instanceof Error ? err.message : "Fetch failed" };
      }
    }),
  );

  return NextResponse.json({ results });
}
