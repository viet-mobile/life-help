import { NextResponse } from "next/server";
import { confirmBankDepositEscrow, verifyWebhookSignature } from "@/lib/service/escrow";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const webhookSecret = process.env.BANK_DEPOSIT_WEBHOOK_SECRET || "";
    const sig = request.headers.get("x-lifehelp-signature");

    if (webhookSecret && !verifyWebhookSignature(rawBody, sig, webhookSecret)) {
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
    }

    const body = JSON.parse(rawBody) as {
      pgOrderId?: string;
      virtualAccountNumber?: string;
      depositedAmount?: number;
      providerEventId?: string;
      depositorName?: string;
    };

    if (typeof body.depositedAmount !== "number" || !body.providerEventId) {
      return NextResponse.json(
        { error: "depositedAmount and providerEventId are required" },
        { status: 400 },
      );
    }

    const order = await confirmBankDepositEscrow({
      pgOrderId: body.pgOrderId,
      virtualAccountNumber: body.virtualAccountNumber,
      depositedAmount: body.depositedAmount,
      providerEventId: body.providerEventId,
      depositorName: body.depositorName,
    });

    return NextResponse.json({ ok: true, order });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Bank deposit webhook failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
