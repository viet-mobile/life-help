import { NextResponse } from "next/server";
import { confirmCardEscrow } from "@/lib/service/escrow";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      pgOrderId?: string;
      pgPaymentKey?: string;
      paidAmount?: number;
      providerEventId?: string;
    };

    if (!body.pgOrderId || !body.pgPaymentKey || typeof body.paidAmount !== "number") {
      return NextResponse.json(
        { error: "pgOrderId, pgPaymentKey, and paidAmount are required" },
        { status: 400 },
      );
    }

    // In production with TOSS_PAYMENTS_SECRET_KEY / STRIPE_SECRET_KEY, verify with PG server here before calling confirmCardEscrow.
    const order = await confirmCardEscrow({
      pgOrderId: body.pgOrderId,
      pgPaymentKey: body.pgPaymentKey,
      paidAmount: body.paidAmount,
      providerEventId: body.providerEventId,
    });

    return NextResponse.json({ ok: true, order });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Card confirmation failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
