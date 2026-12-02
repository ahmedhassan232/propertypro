import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { randomBytes } from "crypto";
import { db } from "@/db";
import { users, verificationTokens } from "@/db/schema";
import { ok, handleApiError, parseJsonBody } from "@/lib/api";
import { getRequestMeta } from "@/lib/auth";
import { checkRateLimitOrThrow } from "@/lib/security";
import { emailAdapter } from "@/lib/integrations";
import { z } from "zod";

export async function POST(req: NextRequest) {
  try {
    const meta = await getRequestMeta();
    checkRateLimitOrThrow(`forgot:${meta.ip}`, 5, 60_000);
    const body = await parseJsonBody(req);
    const { email } = z.object({ email: z.string().trim().email() }).parse(body);
    const normalized = email.toLowerCase();
    const rows = await db.select({ id: users.id }).from(users).where(eq(users.email, normalized)).limit(1);
    // Always return ok to avoid user enumeration
    if (rows[0]) {
      const token = randomBytes(32).toString("hex");
      await db.insert(verificationTokens).values({
        identifier: normalized,
        token,
        type: "password_reset",
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      });
      if (emailAdapter.isConfigured()) {
        const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
        await emailAdapter.send({
          to: normalized,
          subject: "استعادة كلمة المرور — PropertyPro",
          html: `<p>لإعادة تعيين كلمة المرور افتح الرابط التالي:</p><p><a href="${appUrl}/reset-password?token=${token}">تعيين كلمة مرور جديدة</a></p>`,
        });
      }
    }
    return ok({ sent: true });
  } catch (e) {
    return handleApiError(e);
  }
}
