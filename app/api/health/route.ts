import { NextResponse } from "next/server";
import { getLedgerEntries } from "@/lib/wallet-store";
import { reconcileWalletLedger } from "@/lib/wallet-ledger";
import { captureServerError, flushTelemetry, logError } from "@/lib/telemetry";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const entries = await getLedgerEntries();
    const { summary } = reconcileWalletLedger(entries);

    return NextResponse.json(
      {
        status: "ok",
        service: process.env.ZHARP_SERVICE || "pulsepay-api",
        release: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || "local",
        ledger: {
          transactionCount: summary.transactionCount,
          balanceCents: summary.balanceCents,
        },
        timestamp: new Date().toISOString(),
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store, max-age=0" },
      }
    );
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));

    await logError("Health check failed during wallet ledger reconciliation", {
      error,
      endpoint: "/api/health",
    });
    await captureServerError(error, {
      endpoint: "/api/health",
      check: "wallet_ledger_reconciliation",
    });
    await flushTelemetry();

    return NextResponse.json(
      {
        status: "error",
        service: process.env.ZHARP_SERVICE || "pulsepay-api",
        message: "Wallet ledger reconciliation check failed",
        timestamp: new Date().toISOString(),
      },
      {
        status: 500,
        headers: { "Cache-Control": "no-store, max-age=0" },
      }
    );
  }
}
