import { notFound } from "next/navigation";
import { isKnownServiceSlug } from "@/lib/support/knownService";
import { SupportServiceView } from "@/components/support/SupportServiceView";
import type { Metadata } from "next";
import { services } from "@/lib/services";
import { serviceMetadata } from "@/lib/i18n/serviceMetadata";

export async function generateMetadata({ params }: { params: Promise<{ service: string }> }): Promise<Metadata> {
  return serviceMetadata((await params).service);
}

export function generateStaticParams() {
  return services.map((service) => ({
    service: service.slug,
  }));
}

export default async function ServicePage({
  params,
  searchParams,
}: {
  params: Promise<{ service: string }>;
  searchParams?: Promise<{ tab?: string }>;
}) {
  const { service: slug } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  if (!isKnownServiceSlug(slug)) notFound();
  return (
    <SupportServiceView
      slug={slug}
      initialTab={resolvedSearchParams?.tab === "provider" ? "provider" : "seeker"}
    />
  );
}