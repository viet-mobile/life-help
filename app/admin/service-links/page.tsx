import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import ServiceLinkAudit from "@/components/admin/ServiceLinkAudit";
import { SYS_SESSION_COOKIE, verifySysSessionToken } from "@/lib/auth/sysSession";

export const dynamic = "force-dynamic";

export default async function AdminServiceLinksPage() {
  const cookieStore = await cookies();
  const session = await verifySysSessionToken(cookieStore.get(SYS_SESSION_COOKIE)?.value);
  if (!session) redirect("/admin/login");

  return <ServiceLinkAudit />;
}
