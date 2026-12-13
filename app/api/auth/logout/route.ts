import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete("pulsepay_sid");
  response.cookies.delete("pulsepay_uid");
  return response;
}
