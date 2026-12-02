import { NextResponse } from "next/server";
import {
  AUTO_RELEASE_HOURS,
  PG_FEE_BORNE_BY,
  calculateEscrowBreakdown,
  createEscrowCheckout,
  getEscrowAdminClient,
  resolveServicePrice,
  type EscrowPaymentMethod,
} from "@/lib/service/escrow";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const serviceSlug = searchParams.get("serviceSlug")?.trim() || "";
    const helperId = searchParams.get("helperId")?.trim() || null;
    const invitedCount = Number(searchParams.get("invitedCount") || "0") || 0;

    if (!serviceSlug) {
      return NextResponse.json({ error: "serviceSlug is required" }, { status: 400 });
    }

    const db = getEscrowAdminClient();
    const price = await resolveServicePrice(db, serviceSlug, helperId);
    const breakdown = calculateEscrowBreakdown(price.amount, invitedCount);
    return NextResponse.json({
      serviceSlug,
      helperId,
      currency: price.currency,
      priceSource: price.source,
      autoReleaseHours: AUTO_RELEASE_HOURS,
      pgFeeBorneBy: PG_FEE_BORNE_BY,
      escrowNotice: `결제 금액은 LIFE.HELP 에스크로에 안전 보관되며, 서비스 완료 후 고객 확인 시(미확인 시 ${AUTO_RELEASE_HOURS}시간 후) 제공자에게 자동 정산됩니다.`,
      ...breakdown,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to resolve service price";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      requestId?: string;
      customerId?: string;
      helperId?: string | null;
      serviceSlug?: string;
      paymentMethod?: EscrowPaymentMethod;
      invitedCount?: number;
      pgProvider?: string;
    };

    if (!body.requestId || !body.customerId || !body.serviceSlug) {
      return NextResponse.json(
        { error: "requestId, customerId, and serviceSlug are required" },
        { status: 400 },
      );
    }

    const paymentMethod: EscrowPaymentMethod =
      body.paymentMethod === "TRANSFER" ? "TRANSFER" : "CARD";

    const result = await createEscrowCheckout({
      requestId: body.requestId,
      customerId: body.customerId,
      helperId: body.helperId ?? null,
      serviceSlug: body.serviceSlug,
      paymentMethod,
      invitedCount: body.invitedCount ?? 0,
      pgProvider: body.pgProvider,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create escrow checkout";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
