import { NextResponse } from "next/server";
import { listActiveSessions } from "@/lib/session-store";
import { summarizeActiveSessions } from "@/lib/session-metrics";
import { captureServerError, flushTelemetry, logError } from "@/lib/telemetry";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const sessions = await listActiveSessions();
    const summary = summarizeActiveSessions(sessions);

    return NextResponse.json(
      {
        status: "ok",
        service: process.env.ZHARP_SERVICE || "pulsepay-api",
        release: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || "local",
        sessions: summary,
        timestamp: new Date().toISOString(),
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store, max-age=0" },
      }
    );
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));

    await logError("Health check failed while aggregating active session metrics", {
      error,
      endpoint: "/api/health",
    });
    await captureServerError(error, {
      endpoint: "/api/health",
      check: "session_metrics",
    });
    await flushTelemetry();

    return NextResponse.json(
      {
        status: "error",
        service: process.env.ZHARP_SERVICE || "pulsepay-api",
        message: "Internal health check failure",
        timestamp: new Date().toISOString(),
      },
      {
        status: 500,
        headers: { "Cache-Control": "no-store, max-age=0" },
      }
    );
  }
}
