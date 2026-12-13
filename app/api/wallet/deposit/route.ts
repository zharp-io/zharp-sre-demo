import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { appendLedgerEntry } from "@/lib/wallet-store";
import { reconcileWalletLedger, type LedgerEntry } from "@/lib/wallet-ledger";
import { resolveRequestUser } from "@/lib/users";
import {
  captureServerError,
  flushTelemetry,
  logError,
  logInfo,
  setServerRequestContext,
} from "@/lib/telemetry";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const account = resolveRequestUser(request.cookies.get("pulsepay_uid")?.value);
  await setServerRequestContext(account, { endpoint: "/api/wallet/deposit" });

  try {
    const body = (await request.json().catch(() => ({}))) as {
      amountDollars?: number;
      source?: string;
    };

    const amountDollars = Number(body.amountDollars);
    if (!Number.isFinite(amountDollars) || amountDollars < 1 || amountDollars > 100_000) {
      return NextResponse.json(
        { error: "Enter a deposit amount between $1.00 and $100,000.00." },
        { status: 400 }
      );
    }

    const amountCents = Math.round(amountDollars * 100);
    const entry: LedgerEntry = {
      id: `txn_${randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase()}`,
      type: "deposit",
      method: "ach",
      description: "ACH treasury deposit",
      destination: body.source?.trim() || "Mercury Checking ·••• 4821",
      amountCents,
      feeSchedule: { rateBps: 0, currency: "USD" },
      status: "settled",
      createdAt: new Date().toISOString(),
    };

    const entries = await appendLedgerEntry(entry);
    const wallet = reconcileWalletLedger(entries);

    await logInfo("Wallet deposit settled", {
      transactionId: entry.id,
      method: entry.method,
      amountCents,
      balanceCents: wallet.summary.balanceCents,
    });
    await flushTelemetry();

    return NextResponse.json({ transaction: entry, ...wallet }, { status: 200 });
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));

    await logError("Wallet deposit failed during settlement", {
      error,
      endpoint: "/api/wallet/deposit",
    });
    await captureServerError(error, { endpoint: "/api/wallet/deposit" });
    await flushTelemetry();

    return NextResponse.json(
      { error: "Unable to process deposit. Please try again later." },
      { status: 500 }
    );
  }
}
