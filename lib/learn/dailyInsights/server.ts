import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { DailyInsight, DomainType } from "./types";
import { getDailyInsight } from "./engine";
import { cleanFormulaText } from "./cleanFormula";

type TipOverlayEntry = {
  title?: string;
  summary?: string;
  principle?: string;
  example?: string;
  actionItem?: string;
};

const serverTipsCache = new Map<string, Record<string, TipOverlayEntry>>();

async function loadDailyTipsForLocale(locale: string): Promise<Record<string, TipOverlayEntry>> {
  const cached = serverTipsCache.get(locale);
  if (cached) return cached;
  try {
    let assets: { fetch: (input: RequestInfo | URL) => Promise<Response> } | undefined;
    try {
      assets = getCloudflareContext().env.ASSETS;
    } catch {
      // Local Node dev fallback
    }
    let data: Record<string, TipOverlayEntry> | null = null;
    if (assets) {
      const res = await assets.fetch(new URL(`/daily-tips/${encodeURIComponent(locale)}.json`, "https://life.help"));
      if (res.ok) data = (await res.json()) as Record<string, TipOverlayEntry>;
    }
    if (!data) {
      const file = path.join(process.cwd(), "public", "daily-tips", `${locale}.json`);
      data = JSON.parse(await readFile(file, "utf8")) as Record<string, TipOverlayEntry>;
    }
    if (data && typeof data === "object") {
      serverTipsCache.set(locale, data);
      return data;
    }
  } catch {
    // Fallback gracefully
  }
  return {};
}

function getBaseTipId(id?: string): string {
  if (!id) return "";
  const dm = id.match(/^\d{8}-([a-z]+)-(g\d+|l\d+|all)-(\d+)$/);
  if (dm) return `${dm[1]}-${dm[2]}-${dm[3]}`;
  const m = id.match(/^([a-z]+)-(\d+)$/);
  if (!m) return id;
  const num = parseInt(m[2], 10);
  const baseNum = ((num - 1) % 36) + 1;
  return `${m[1]}-${String(baseNum).padStart(3, "0")}`;
}

export async function getDailyInsightAsync(
  domain: DomainType | string,
  dateOrIndex: Date | number | string = new Date(),
  locale?: string,
  country?: string,
): Promise<DailyInsight> {
  const item = getDailyInsight(domain, dateOrIndex, locale, country);
  if (!locale || locale === "ko") return item;
  const tips = await loadDailyTipsForLocale(locale);
  const baseId = getBaseTipId(item.id);
  const ov = tips[item.id] || (baseId ? tips[baseId] : undefined);
  if (!ov) return item;
  return {
    ...item,
    title: ov.title ? cleanFormulaText(ov.title) : item.title,
    summary: ov.summary ? cleanFormulaText(ov.summary) : item.summary,
    principle: ov.principle ? cleanFormulaText(ov.principle) : item.principle,
    example: ov.example ? cleanFormulaText(ov.example) : item.example,
    actionItem: ov.actionItem ? cleanFormulaText(ov.actionItem) : item.actionItem,
  };
}
