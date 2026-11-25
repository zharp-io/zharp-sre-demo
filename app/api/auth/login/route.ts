import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { findUserByEmail } from "@/lib/users";
import { saveActiveSession, type StoredSession } from "@/lib/session-store";
import { getSessionTaxRegion } from "@/lib/session-metrics";
import {
  captureServerError,
  flushTelemetry,
  logError,
  logInfo,
  setServerUser,
} from "@/lib/telemetry";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  let email = "";

  try {
    const body = (await request.json().catch(() => ({}))) as {
      email?: string;
      password?: string;
    };

    email = (body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const account = findUserByEmail(email);
    if (!account || account.passwordHash !== password) {
      await logInfo("Authentication rejected: invalid credentials", { email });
      await flushTelemetry();
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    await setServerUser({
      id: account.id,
      email: account.email,
      name: account.name,
    });

    const session: StoredSession = {
      sessionId: `sess_${randomUUID().replace(/-/g, "").slice(0, 16)}`,
      userId: account.id,
      email: account.email,
      name: account.name,
      role: account.role,
      workspaceId: account.workspace.id,
      workspaceName: account.workspace.name,
      accountType: account.workspace.accountType,
      billingProfile: account.workspace.billingProfile,
      createdAt: new Date().toISOString(),
    };

    await saveActiveSession(session);

    const taxRegion = getSessionTaxRegion(session);

    await logInfo("Workspace session established", {
      userId: account.id,
      workspaceId: account.workspace.id,
      accountType: account.workspace.accountType,
      taxRegion,
    });
    await flushTelemetry();

    const response = NextResponse.json(
      {
        user: {
          id: account.id,
          email: account.email,
          name: account.name,
          role: account.role,
          workspaceName: account.workspace.name,
          plan: account.workspace.billingProfile?.plan ?? "enterprise",
          taxRegion,
        },
      },
      { status: 200 }
    );

    response.cookies.set("pulsepay_sid", session.sessionId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 2,
    });

    return response;
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));

    await logError("Failed to establish workspace session during login", {
      error,
      email,
      endpoint: "/api/auth/login",
    });
    await captureServerError(error, {
      email,
      endpoint: "/api/auth/login",
    });
    await flushTelemetry();

    return NextResponse.json(
      { error: "Unable to complete sign-in. Please try again later." },
      { status: 500 }
    );
  }
}
