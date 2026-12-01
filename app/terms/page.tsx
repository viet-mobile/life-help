import type { Metadata } from "next";
import { headers } from "next/headers";
import { LegalPage } from "@/components/legal/LegalPage";
import { getLegalDoc } from "@/lib/legal/documents";
import { resolveLanguageFromHeaders } from "@/lib/i18n/siteMetadata";

export async function generateMetadata(): Promise<Metadata> {
  const lang = resolveLanguageFromHeaders(await headers()) || "ko";
  return { title: `${getLegalDoc("terms", lang).title} | LIFE.HELP` };
}

export default async function TermsPage() {
  const lang = resolveLanguageFromHeaders(await headers()) || "ko";
  return <LegalPage kind="terms" primary={lang} other={{ href: "/privacy", label: getLegalDoc("privacy", lang).title }} />;
}
