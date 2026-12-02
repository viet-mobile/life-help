import { NextResponse } from "next/server";
import { getEscrowAdminClient, upsertHelperPayoutAccount } from "@/lib/service/escrow";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const helperId = searchParams.get("helperId")?.trim();
    if (!helperId) {
      return NextResponse.json({ error: "helperId is required" }, { status: 400 });
    }

    const db = getEscrowAdminClient();
    const { data, error } = await db
      .from("svc_helper_payout_accounts")
      .select("helper_id, country, currency, bank_code, bank_name, account_number_masked, account_holder, verified, verified_at")
      .eq("helper_id", helperId)
      .maybeSingle();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ account: data ?? null });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load payout account";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      helperId?: string;
      country?: string;
      currency?: string;
      bankCode?: string;
      bankName?: string;
      accountNumber?: string;
      accountHolder?: string;
    };

    if (
      !body.helperId ||
      !body.bankCode ||
      !body.bankName ||
      !body.accountNumber ||
      !body.accountHolder
    ) {
      return NextResponse.json(
        { error: "helperId, bankCode, bankName, accountNumber, and accountHolder are required" },
        { status: 400 },
      );
    }

    const account = await upsertHelperPayoutAccount({
      helperId: body.helperId,
      country: body.country || "KR",
      currency: body.currency || "KRW",
      bankCode: body.bankCode,
      bankName: body.bankName,
      accountNumber: body.accountNumber,
      accountHolder: body.accountHolder,
    });

    return NextResponse.json({ ok: true, account }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to register payout account";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
