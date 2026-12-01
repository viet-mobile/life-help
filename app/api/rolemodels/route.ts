import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { locales } from "@/messages/registry";

export const runtime = "nodejs";

type Person = { name: string; role: string; story: string };
type Entry = { code: string; country: string; country_en?: string; male: Person; female: Person };

async function readLocaleFile(locale: string): Promise<Entry[]> {
  const file = path.join(process.cwd(), "public", "rolemodels-data", `${locale}.json`);
  return JSON.parse(await readFile(file, "utf8")) as Entry[];
}

export async function GET(request: Request) {
  const requested = new URL(request.url).searchParams.get("locale") ?? "en";
  const locale = locales.includes(requested as (typeof locales)[number]) ? requested : "en";
  const [korean, translated] = await Promise.all([
    readLocaleFile("ko"),
    readLocaleFile(locale).catch(() => []),
  ]);
  const byCode = new Map(translated.map((entry) => [entry.code, entry]));
  const missing = korean.filter((entry) => !byCode.has(entry.code));
  for (const entry of missing) byCode.set(entry.code, entry);
  return NextResponse.json(
    { items: korean.map(({ code }) => byCode.get(code)!), translatedCount: translated.length, fallbackCount: missing.length },
    { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" } },
  );
}
