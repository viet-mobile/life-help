import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { locales } from "@/messages/registry";

export const runtime = "nodejs";

type Person = { name: string; role: string; story: string };
type Entry = { code: string; country: string; country_en?: string; male: Person; female: Person };

async function readJsonAsset<T>(assetPath: string, fsSegments: string[], requestUrl: string): Promise<T> {
  let assets: { fetch: typeof fetch } | undefined;
  try {
    assets = getCloudflareContext().env.ASSETS;
  } catch {
    // The local Next.js dev server does not always have a Cloudflare context.
  }
  if (assets) {
    const response = await assets.fetch(new URL(assetPath, requestUrl));
    if (!response.ok) throw new Error(`Asset unavailable: ${assetPath}`);
    return response.json() as Promise<T>;
  }
  const file = path.join(process.cwd(), "public", ...fsSegments);
  return JSON.parse(await readFile(file, "utf8")) as T;
}

async function readLocaleFile(locale: string, requestUrl: string): Promise<Entry[]> {
  return readJsonAsset<Entry[]>(`/rolemodels-data/${locale}.json`, ["rolemodels-data", `${locale}.json`], requestUrl);
}

type CountryOverrideEntry = { code: string; male?: Person; female?: Person };

function countryBucket(slug: string): number {
  const ch = slug[0] ?? "a";
  if (ch <= "e") return 0;
  if (ch <= "l") return 1;
  if (ch <= "r") return 2;
  return 3;
}

async function readCountryOverrides(countrySlug: string, locale: string, requestUrl: string): Promise<Map<string, CountryOverrideEntry>> {
  const safeSlug = countrySlug.toLowerCase().replace(/[^a-z0-9-]/g, "");
  if (!safeSlug || safeSlug === "korea" || safeSlug === "kr") return new Map();
  const bucket = countryBucket(safeSlug);
  const tryLoad = async (loc: string): Promise<CountryOverrideEntry[] | null> => {
    const packed = await readJsonAsset<Record<string, CountryOverrideEntry[]>>(
      `/rolemodels-data/countries-packed/${loc}__${bucket}.json`,
      ["rolemodels-data", "countries-packed", `${loc}__${bucket}.json`],
      requestUrl,
    ).catch(() => null);
    if (packed && Array.isArray(packed[safeSlug])) return packed[safeSlug];
    return readJsonAsset<CountryOverrideEntry[]>(
      `/rolemodels-data/countries/${safeSlug}/${loc}.json`,
      ["rolemodels-data", "countries", safeSlug, `${loc}.json`],
      requestUrl,
    ).catch(() => null);
  };
  const list = (await tryLoad(locale)) ?? (locale !== "en" ? await tryLoad("en") : null) ?? (locale !== "ko" ? await tryLoad("ko") : null);
  if (!Array.isArray(list)) return new Map();
  return new Map(list.map((entry) => [entry.code, entry]));
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const requested = url.searchParams.get("locale") ?? "en";
  const locale = locales.includes(requested as (typeof locales)[number]) ? requested : "en";
  const hostCountry = url.searchParams.get("country") ?? request.headers.get("x-life-country") ?? "";
  const [korean, translated, overrides] = await Promise.all([
    readLocaleFile("ko", request.url),
    readLocaleFile(locale, request.url).catch(() => []),
    readCountryOverrides(hostCountry, locale, request.url),
  ]);
  const byCode = new Map(translated.map((entry) => [entry.code, entry]));
  const missing = korean.filter((entry) => !byCode.has(entry.code));
  for (const entry of missing) byCode.set(entry.code, entry);
  for (const [code, ov] of overrides) {
    const base = byCode.get(code);
    if (!base) continue;
    byCode.set(code, {
      ...base,
      male: ov.male ?? base.male,
      female: ov.female ?? base.female,
    });
  }
  return NextResponse.json(
    { items: korean.map(({ code }) => byCode.get(code)!), translatedCount: translated.length, fallbackCount: missing.length, hostCountry: hostCountry || null },
    { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" } },
  );
}
