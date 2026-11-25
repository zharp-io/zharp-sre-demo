import { NextRequest, NextResponse } from "next/server";
import { removeSessionById } from "@/lib/session-store";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const sessionId = request.cookies.get("pulsepay_sid")?.value;
  if (sessionId) {
    await removeSessionById(sessionId);
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.delete("pulsepay_sid");
  return response;
}
