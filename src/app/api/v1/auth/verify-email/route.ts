import { NextRequest } from "next/server";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import { users, verificationTokens } from "@/db/schema";
import { ok, fail, handleApiError, parseJsonBody } from "@/lib/api";
import { getRequestMeta } from "@/lib/auth";
import { checkRateLimitOrThrow, audit } from "@/lib/security";
import { z } from "zod";

export async function POST(req: NextRequest) {
  try {
    const meta = await getRequestMeta();
    checkRateLimitOrThrow(`verify:${meta.ip}`, 15, 60_000);
    const body = await parseJsonBody(req);
    const { token } = z.object({ token: z.string().trim().min(10) }).parse(body);

    const verifiedUserId = await db.transaction(async (tx) => {
      const [consumed] = await tx
        .update(verificationTokens)
        .set({ consumedAt: new Date() })
        .where(
          and(
            eq(verificationTokens.token, token),
            eq(verificationTokens.type, "email_verify"),
            isNull(verificationTokens.consumedAt),
            gt(verificationTokens.expiresAt, new Date())
          )
        )
        .returning();
      if (!consumed) return null;

      const [updated] = await tx
        .update(users)
        .set({ emailVerifiedAt: new Date(), updatedAt: new Date() })
        .where(eq(users.email, consumed.identifier))
        .returning({ id: users.id });
      return updated?.id ?? null;
    });

    if (!verifiedUserId) {
      return fail("INVALID_TOKEN", "رمز التحقق غير صالح أو منتهي", 400);
    }

    await audit({
      userId: verifiedUserId,
      action: "auth.email_verified",
      entityType: "user",
      entityId: verifiedUserId,
      ip: meta.ip,
      ua: meta.ua,
    });
    return ok({ verified: true });
  } catch (e) {
    return handleApiError(e);
  }
}
