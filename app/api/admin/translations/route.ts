import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { SYS_SESSION_COOKIE, verifySysSessionToken } from "@/lib/auth/sysSession";
import { locales } from "@/messages/registry";

export const runtime = "nodejs";

type SourceKind = "messages" | "learn" | "standards" | "standards-ui" | "daily-tips";

const VALID_SOURCES: SourceKind[] = ["messages", "learn", "standards", "standards-ui", "daily-tips"];

function isValidLocale(loc: string): boolean {
  return loc === "ko" || loc === "en" || (locales as readonly string[]).includes(loc);
}

function flattenObject(obj: unknown, prefix = "", out: Record<string, string> = {}): Record<string, string> {
  if (typeof obj === "string") {
    if (prefix) out[prefix] = obj;
    return out;
  }
  if (Array.isArray(obj)) {
    obj.forEach((item, idx) => flattenObject(item, prefix ? `${prefix}[${idx}]` : `[${idx}]`, out));
    return out;
  }
  if (obj && typeof obj === "object") {
    for (const [k, v] of Object.entries(obj)) {
      const nextKey = prefix ? `${prefix}.${k}` : k;
      flattenObject(v, nextKey, out);
    }
  }
  return out;
}

function setNestedValue(obj: Record<string, unknown>, dottedKey: string, val: string): void {
  const parts = dottedKey.split(".");
  let cur: Record<string, unknown> = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const p = parts[i];
    if (!cur[p] || typeof cur[p] !== "object" || Array.isArray(cur[p])) {
      cur[p] = {};
    }
    cur = cur[p] as Record<string, unknown>;
  }
  cur[parts[parts.length - 1]] = val;
}

async function readPublicOrRepoJson(
  publicPath: string | null,
  repoRelPath: string,
  requestUrl: string,
): Promise<Record<string, unknown>> {
  if (publicPath) {
    try {
      const assets = getCloudflareContext().env.ASSETS;
      if (assets) {
        const res = await assets.fetch(new URL(publicPath, requestUrl));
        if (res.ok) return (await res.json()) as Record<string, unknown>;
      }
    } catch {
      // Local Node fallback
    }
  }
  const fullPath = path.join(process.cwd(), repoRelPath);
  const raw = await readFile(fullPath, "utf8");
  return JSON.parse(raw) as Record<string, unknown>;
}

async function loadSourceForLocale(
  source: SourceKind,
  locale: string,
  requestUrl: string,
): Promise<{ data: Record<string, unknown>; repoPath: string | null }> {
  if (source === "messages") {
    const repoPath = `messages/${locale}.json`;
    return { data: await readPublicOrRepoJson(null, repoPath, requestUrl), repoPath };
  }
  if (source === "learn") {
    const repoPath = `lib/learn/i18n/locales/${locale}.json`;
    return { data: await readPublicOrRepoJson(null, repoPath, requestUrl), repoPath };
  }
  if (source === "standards") {
    const repoPath = `public/standards/translations/${locale}.json`;
    const publicPath = `/standards/translations/${encodeURIComponent(locale)}.json`;
    const data = await readPublicOrRepoJson(publicPath, repoPath, requestUrl).catch(() => ({}));
    return { data, repoPath };
  }
  if (source === "standards-ui") {
    const repoPath = "lib/standards/ui-translations.json";
    const all = await readPublicOrRepoJson(null, repoPath, requestUrl);
    return { data: (all[locale] as Record<string, unknown>) || {}, repoPath };
  }
  // daily-tips
  const repoPath = `public/daily-tips/${locale}.json`;
  const publicPath = `/daily-tips/${encodeURIComponent(locale)}.json`;
  const data = await readPublicOrRepoJson(publicPath, repoPath, requestUrl).catch(() => ({}));
  return { data, repoPath };
}

export async function GET(req: NextRequest) {
  const cookieStore = await cookies();
  const session = await verifySysSessionToken(cookieStore.get(SYS_SESSION_COOKIE)?.value);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sp = req.nextUrl.searchParams;
  const locale = sp.get("locale") || "gu";
  const source = (sp.get("source") || "messages") as SourceKind;
  const query = (sp.get("q") || "").trim().toLowerCase();
  const onlyUntranslated = sp.get("untranslated") === "1";
  const limit = Math.min(300, Math.max(20, Number(sp.get("limit") || "120")));

  if (!isValidLocale(locale) || !VALID_SOURCES.includes(source)) {
    return NextResponse.json({ error: "Invalid locale or source" }, { status: 400 });
  }

  try {
    const [targetRes, enRes, koRes] = await Promise.all([
      loadSourceForLocale(source, locale, req.url),
      loadSourceForLocale(source, "en", req.url).catch(() => ({ data: {}, repoPath: null })),
      loadSourceForLocale(source, "ko", req.url).catch(() => ({ data: {}, repoPath: null })),
    ]);

    const flatTarget = flattenObject(targetRes.data);
    const flatEn = flattenObject(enRes.data);
    const flatKo = flattenObject(koRes.data);

    const allKeys = Array.from(new Set([...Object.keys(flatEn), ...Object.keys(flatTarget)]));
    const entries: Array<{ key: string; value: string; en: string; ko: string; suspect: boolean }> = [];

    for (const key of allKeys) {
      const value = flatTarget[key] ?? "";
      const enVal = flatEn[key] ?? "";
      const koVal = flatKo[key] ?? "";
      const suspect =
        locale !== "en" &&
        locale !== "ko" &&
        (!value.trim() || (enVal.length > 3 && value.trim() === enVal.trim()));

      if (onlyUntranslated && !suspect) continue;
      if (query) {
        const hay = `${key} ${value} ${enVal} ${koVal}`.toLowerCase();
        if (!hay.includes(query)) continue;
      }
      entries.push({ key, value, en: enVal, ko: koVal, suspect });
    }

    const suspectCount = entries.filter((e) => e.suspect).length;
    return NextResponse.json({
      locale,
      source,
      totalKeys: allKeys.length,
      matchedCount: entries.length,
      suspectCount,
      entries: entries.slice(0, limit),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load translations" },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  const cookieStore = await cookies();
  const session = await verifySysSessionToken(cookieStore.get(SYS_SESSION_COOKIE)?.value);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { locale?: string; source?: SourceKind; updates?: Record<string, string> };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const locale = body.locale || "";
  const source = body.source || "messages";
  const updates = body.updates || {};

  if (!isValidLocale(locale) || !VALID_SOURCES.includes(source) || typeof updates !== "object") {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const updateEntries = Object.entries(updates).filter(([, v]) => typeof v === "string");
  if (updateEntries.length === 0) {
    return NextResponse.json({ ok: true, updatedCount: 0 });
  }

  try {
    if (source === "standards-ui") {
      const fullPath = path.join(process.cwd(), "lib/standards/ui-translations.json");
      const all = JSON.parse(await readFile(fullPath, "utf8")) as Record<string, Record<string, unknown>>;
      all[locale] = all[locale] || {};
      for (const [k, v] of updateEntries) {
        setNestedValue(all[locale], k, v);
      }
      await writeFile(fullPath, JSON.stringify(all, null, 2) + "\n", "utf8");
      return NextResponse.json({ ok: true, updatedCount: updateEntries.length, storage: "disk" });
    }

    const { data, repoPath } = await loadSourceForLocale(source, locale, req.url);
    if (!repoPath) {
      return NextResponse.json({ error: "Target file not writable" }, { status: 400 });
    }
    const nextData = { ...data };
    for (const [k, v] of updateEntries) {
      setNestedValue(nextData, k, v);
    }
    const fullPath = path.join(process.cwd(), repoPath);
    await writeFile(fullPath, JSON.stringify(nextData, null, 2) + "\n", "utf8");
    return NextResponse.json({ ok: true, updatedCount: updateEntries.length, storage: "disk" });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Write failed (read-only runtime)",
        readonlyRuntime: true,
        patch: { locale, source, updates },
      },
      { status: 500 },
    );
  }
}
