import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { locales } from "@/messages/registry";

export const runtime = "nodejs";

type Person = { name: string; role: string; story: string };
type Entry = { code: string; country: string; country_en?: string; male: Person; female: Person };

async function readLocaleFile(locale: string, requestUrl: string): Promise<Entry[]> {
  let assets: Fetcher | undefined;
  try {
    assets = getCloudflareContext().env.ASSETS;
  } catch {
    // The local Next.js dev server does not always have a Cloudflare context.
  }
  if (assets) {
    const response = await assets.fetch(new URL(`/rolemodels-data/${locale}.json`, requestUrl));
    if (!response.ok) throw new Error(`Role model asset unavailable: ${locale}`);
    return response.json() as Promise<Entry[]>;
  }
  const file = path.join(process.cwd(), "public", "rolemodels-data", `${locale}.json`);
  return JSON.parse(await readFile(file, "utf8")) as Entry[];
}

export async function GET(request: Request) {
  const requested = new URL(request.url).searchParams.get("locale") ?? "en";
  const locale = locales.includes(requested as (typeof locales)[number]) ? requested : "en";
  const [korean, translated] = await Promise.all([
    readLocaleFile("ko", request.url),
    readLocaleFile(locale, request.url).catch(() => []),
  ]);
  const byCode = new Map(translated.map((entry) => [entry.code, entry]));
  const missing = korean.filter((entry) => !byCode.has(entry.code));
  for (const entry of missing) byCode.set(entry.code, entry);
  return NextResponse.json(
    { items: korean.map(({ code }) => byCode.get(code)!), translatedCount: translated.length, fallbackCount: missing.length },
    { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" } },
  );
}
