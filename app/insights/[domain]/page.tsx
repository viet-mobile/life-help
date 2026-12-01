import { Metadata } from "next";
import { headers } from "next/headers";
import { resolveLanguageFromHeaders } from "@/lib/i18n/siteMetadata";
import { translate, type Locale } from "@/messages";
import { getInsightLocaleData } from "@/lib/learn/dailyInsights/localesData";
import { getCatalogI18n } from "@/lib/learn/dailyInsights/catalogI18n";
import { DailyInsightsCatalog } from "@/components/insights/DailyInsightsCatalog";
import { DomainType } from "@/lib/learn/dailyInsights/types";

interface PageProps {
  params: Promise<{ domain: string }>;
}

const VALID_DOMAINS: DomainType[] = ["korean", "english", "math", "physics", "chemistry", "life"];

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { domain } = await params;
  // Title/description follow the visitor's language (same catalog dictionary the page body uses), never hard-coded Korean.
  const lang = resolveLanguageFromHeaders(await headers()) || "ko";
  const i18n = getCatalogI18n(lang);
  const key = `customer.domain_${domain}`;
  const fromDict = (getInsightLocaleData(lang)?.ui_labels?.domain_names ?? {})[domain] as string | undefined;
  const translated = VALID_DOMAINS.includes(domain as DomainType) ? (fromDict || translate(lang as Locale, key)) : "";
  const domainLabel = translated && translated !== key ? translated : domain;
  return {
    title: `${domainLabel} · ${i18n.catalogTitle} · LIFE.HELP`,
    description: i18n.catalogSubtitle,
  };
}

export default async function DomainInsightsPage({ params }: PageProps) {
  const { domain } = await params;
  const initialDomain: DomainType = VALID_DOMAINS.includes(domain as DomainType)
    ? (domain as DomainType)
    : "korean";

  return <DailyInsightsCatalog initialDomain={initialDomain} />;
}
