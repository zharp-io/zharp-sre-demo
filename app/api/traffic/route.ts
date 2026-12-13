import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { flushTelemetry, logInfo, logWarn } from "@/lib/telemetry";

export const dynamic = "force-dynamic";

const WORKSPACES = [
  { id: "ws_acme_treasury", name: "Acme Corp Treasury", plan: "enterprise" },
  { id: "ws_pulsepay_treasury", name: "PulsePay Treasury", plan: "pro" },
  { id: "ws_northstar_ops", name: "Northstar Logistics", plan: "business" },
  { id: "ws_meridian_fin", name: "Meridian Health Billing", plan: "enterprise" },
];

const REGIONS = ["iad1", "fra1", "sfo1", "lhr1"];

const EVENTS = [
  {
    message: "Checkout payment authorized",
    op: "checkout.authorize",
    route: "/api/checkout/charge",
    method: "card",
  },
  {
    message: "Treasury ledger reconciled",
    op: "ledger.reconcile",
    route: "/api/wallet",
    method: "ledger",
  },
  {
    message: "ACH deposit settled",
    op: "wallet.deposit",
    route: "/api/wallet/deposit",
    method: "ach",
  },
  {
    message: "Instant card payout cleared",
    op: "wallet.withdraw",
    route: "/api/wallet/withdraw",
    method: "card",
  },
  {
    message: "Settlement webhook delivered",
    op: "webhooks.dispatch",
    route: "/api/webhooks/settlement",
    method: "webhook",
  },
];

function pick<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

export async function GET(request: NextRequest) {
  const startedAt = Date.now();
  const requestId = `req_${randomUUID().replace(/-/g, "").slice(0, 12)}`;
  const region = request.headers.get("x-vercel-id")?.split("::")[0] || pick(REGIONS);
  const ws = pick(WORKSPACES);

  const primary = pick(EVENTS);
  const secondary = pick(EVENTS.filter((e) => e.op !== primary.op));
  const amountCents = (Math.floor(Math.random() * 48) + 2) * 5000;
  const primaryLatencyMs = 28 + Math.floor(Math.random() * 95);

  await logInfo(primary.message, {
    requestId,
    workspaceId: ws.id,
    workspace: ws.name,
    plan: ws.plan,
    operation: primary.op,
    route: primary.route,
    method: primary.method,
    amountCents,
    currency: "USD",
    latencyMs: primaryLatencyMs,
    region,
    status: 200,
  });

  await logInfo(secondary.message, {
    requestId,
    workspaceId: ws.id,
    operation: secondary.op,
    route: secondary.route,
    method: secondary.method,
    latencyMs: 18 + Math.floor(Math.random() * 64),
    region,
    status: 200,
  });

  let eventsEmitted = 2;

  // Occasionally surface a realistic elevated-latency warning so log streams have natural texture.
  if (Math.random() < 0.18) {
    const gatewayLatencyMs = 640 + Math.floor(Math.random() * 380);
    await logWarn("Upstream settlement gateway latency elevated", {
      requestId,
      workspaceId: ws.id,
      provider: "mercury_ach",
      latencyMs: gatewayLatencyMs,
      thresholdMs: 500,
      region,
    });
    eventsEmitted += 1;
  }

  await flushTelemetry();

  return NextResponse.json(
    {
      ok: true,
      service: process.env.ZHARP_SERVICE || "pulsepay-api",
      telemetryConfigured: Boolean(process.env.ZHARP_KEY),
      requestId,
      region,
      eventsEmitted,
      durationMs: Date.now() - startedAt,
      timestamp: new Date().toISOString(),
    },
    {
      status: 200,
      headers: { "Cache-Control": "no-store, max-age=0" },
    }
  );
}
