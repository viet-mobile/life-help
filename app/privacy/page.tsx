import type { Metadata } from "next";
import { headers } from "next/headers";
import { LegalPage } from "@/components/legal/LegalPage";
import { getLegalDoc } from "@/lib/legal/documents";
import { resolveLanguageFromHeaders } from "@/lib/i18n/siteMetadata";

export async function generateMetadata(): Promise<Metadata> {
  const lang = resolveLanguageFromHeaders(await headers()) || "ko";
  return { title: `${getLegalDoc("privacy", lang).title} | LIFE.HELP` };
}

export default async function PrivacyPage() {
  const lang = resolveLanguageFromHeaders(await headers()) || "ko";
  return <LegalPage kind="privacy" primary={lang} other={{ href: "/terms", label: getLegalDoc("terms", lang).title }} />;
}
