import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { findUserByEmail } from "@/lib/users";
import { flushTelemetry, logInfo, setServerRequestContext } from "@/lib/telemetry";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as {
    email?: string;
    password?: string;
  };

  const email = (body.email ?? "").trim().toLowerCase();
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

  await setServerRequestContext(account);

  await logInfo("User signed in to treasury wallet", {
    userId: account.id,
    workspaceId: account.workspace.id,
  });
  await flushTelemetry();

  const sessionId = `sess_${randomUUID().replace(/-/g, "").slice(0, 16)}`;

  const response = NextResponse.json(
    {
      user: {
        id: account.id,
        email: account.email,
        name: account.name,
        role: account.role,
        workspaceName: account.workspace.name,
        plan: account.workspace.plan,
        defaultBankAccount: account.workspace.defaultBankAccount,
      },
    },
    { status: 200 }
  );

  response.cookies.set("pulsepay_sid", sessionId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 4,
  });

  response.cookies.set("pulsepay_uid", account.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 4,
  });

  return response;
}
