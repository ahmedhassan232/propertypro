import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { createHmac, timingSafeEqual } from "crypto";
import { db } from "@/db";
import { payments } from "@/db/schema";
import { ok, fail } from "@/lib/api";

function verifyPaymobHmac(raw: string, headerSig: string | null, secret: string): boolean {
  if (!headerSig) return false;
  const expected = createHmac("sha512", secret).update(raw).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(headerSig.trim().toLowerCase(), "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

// Paymob webhook — verifies HMAC when configured, idempotent by provider ref.
export async function POST(req: NextRequest) {
  const secret = process.env.PAYMOB_SECRET_KEY;
  if (!secret) {
    return ok({ received: true, processed: false, reason: "not_configured" });
  }

  const raw = await req.text();
  const sig = req.headers.get("x-paymob-signature") || req.nextUrl.searchParams.get("hmac");
  if (!verifyPaymobHmac(raw, sig, secret)) {
    return fail("INVALID_SIGNATURE", "توقيع غير صالح", 401);
  }

  let body: Record<string, unknown> = {};
  try {
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return fail("INVALID_JSON", "بيانات غير صالحة", 400);
  }

  const obj = body.obj as { order?: { id?: unknown }; success?: boolean } | undefined;
  const ref = String(obj?.order?.id || body.reference || "");
  if (ref) {
    const rows = await db.select({ id: payments.id }).from(payments).where(eq(payments.providerRef, ref)).limit(1);
    if (rows.length) {
      return ok({ received: true, processed: false, reason: "duplicate" });
    }
  }

  return ok({ received: true, processed: false, reason: "unmatched_order" });
}
