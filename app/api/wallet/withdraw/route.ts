import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { appendLedgerEntry, getLedgerEntries } from "@/lib/wallet-store";
import { reconcileWalletLedger, type LedgerEntry, type PaymentMethod } from "@/lib/wallet-ledger";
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
  await setServerRequestContext(account, { endpoint: "/api/wallet/withdraw" });

  let method: PaymentMethod = "wire";
  let amountCents = 0;

  try {
    const body = (await request.json().catch(() => ({}))) as {
      amountDollars?: number;
      method?: PaymentMethod;
      destination?: string;
    };

    const amountDollars = Number(body.amountDollars);
    if (!Number.isFinite(amountDollars) || amountDollars < 1 || amountDollars > 100_000) {
      return NextResponse.json(
        { error: "Enter a withdrawal amount between $1.00 and $100,000.00." },
        { status: 400 }
      );
    }

    method = body.method === "card" ? "card" : "wire";
    amountCents = Math.round(amountDollars * 100);

    const existing = await getLedgerEntries();
    const current = reconcileWalletLedger(existing);

    if (amountCents > current.summary.balanceCents) {
      return NextResponse.json(
        { error: "Insufficient wallet balance for this withdrawal." },
        { status: 400 }
      );
    }

    const entry: LedgerEntry = {
      id: `txn_${randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase()}`,
      type: "withdrawal",
      method,
      description: method === "wire" ? "Bank wire payout" : "Instant card payout",
      destination:
        body.destination?.trim() ||
        (method === "wire" ? "Mercury Checking ·••• 4821" : "Visa Commercial ·••• 7742"),
      amountCents,
      // Pro & Enterprise wire payouts are fee-waived (no fee schedule attached).
      feeSchedule: method === "wire" ? null : { rateBps: 150, currency: "USD" },
      status: "settled",
      createdAt: new Date().toISOString(),
    };

    const updatedEntries = await appendLedgerEntry(entry);
    const wallet = reconcileWalletLedger(updatedEntries);

    await logInfo("Wallet withdrawal settled", {
      transactionId: entry.id,
      method,
      amountCents,
      balanceCents: wallet.summary.balanceCents,
    });
    await flushTelemetry();

    return NextResponse.json({ transaction: entry, ...wallet }, { status: 200 });
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));

    await logError("Wallet withdrawal failed during ledger reconciliation", {
      error,
      endpoint: "/api/wallet/withdraw",
      method,
      amountCents,
    });
    await captureServerError(error, {
      endpoint: "/api/wallet/withdraw",
      method,
      amountCents,
    });
    await flushTelemetry();

    return NextResponse.json(
      { error: "Withdrawal failed during settlement reconciliation. Please try again later." },
      { status: 500 }
    );
  }
}
