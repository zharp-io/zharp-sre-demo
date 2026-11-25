import { NextResponse } from "next/server";
import { getLedgerEntries } from "@/lib/wallet-store";
import { reconcileWalletLedger } from "@/lib/wallet-ledger";
import { captureServerError, flushTelemetry, logError } from "@/lib/telemetry";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const entries = await getLedgerEntries();
    const wallet = reconcileWalletLedger(entries);

    return NextResponse.json(wallet, {
      status: 200,
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));

    await logError("Failed to load reconciled wallet ledger", {
      error,
      endpoint: "/api/wallet",
    });
    await captureServerError(error, { endpoint: "/api/wallet" });
    await flushTelemetry();

    return NextResponse.json(
      { error: "Unable to load wallet balance. Ledger reconciliation failed." },
      { status: 500 }
    );
  }
}
