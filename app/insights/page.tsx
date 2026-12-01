import { Metadata } from "next";
import { headers } from "next/headers";
import { DailyInsightsCatalog } from "@/components/insights/DailyInsightsCatalog";
import { resolveLanguageFromHeaders } from "@/lib/i18n/siteMetadata";
import { getCatalogI18n } from "@/lib/learn/dailyInsights/catalogI18n";

export async function generateMetadata(): Promise<Metadata> {
  // Follows the visitor's language (same dictionary as the page body) instead of fixed Korean.
  const i18n = getCatalogI18n(resolveLanguageFromHeaders(await headers()) || "ko");
  return { title: `${i18n.catalogTitle} · LIFE.HELP`, description: i18n.catalogSubtitle };
}

export default function InsightsPage() {
  return <DailyInsightsCatalog initialDomain="korean" />;
}
