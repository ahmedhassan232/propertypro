import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth";
import { ORG_COOKIE } from "@/lib/tenant";

export async function POST() {
  await destroySession();
  const res = NextResponse.json({ success: true, data: { ok: true } });
  res.cookies.delete(ORG_COOKIE);
  return res;
}
