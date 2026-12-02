import { NextResponse } from "next/server";
import { completeAndReleaseEscrow } from "@/lib/service/escrow";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      requestId?: string;
      actorKind?: "CUSTOMER" | "SYSTEM" | "ADMIN";
    };

    if (!body.requestId) {
      return NextResponse.json({ error: "requestId is required" }, { status: 400 });
    }

    const actorKind = body.actorKind === "ADMIN" || body.actorKind === "SYSTEM" ? body.actorKind : "CUSTOMER";
    const order = await completeAndReleaseEscrow({
      requestId: body.requestId,
      actorKind,
    });

    return NextResponse.json({ ok: true, order });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Escrow release failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
