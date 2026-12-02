import { NextRequest } from "next/server";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import { users, verificationTokens, sessions } from "@/db/schema";
import { ok, fail, handleApiError, parseJsonBody } from "@/lib/api";
import { hashPassword, getRequestMeta } from "@/lib/auth";
import { checkRateLimitOrThrow, audit } from "@/lib/security";
import { z } from "zod";

export async function POST(req: NextRequest) {
  try {
    const meta = await getRequestMeta();
    checkRateLimitOrThrow(`reset:${meta.ip}`, 10, 60_000);
    const body = await parseJsonBody(req);
    const { token, password } = z
      .object({ token: z.string().trim().min(10), password: z.string().min(8).max(128) })
      .parse(body);

    const newHash = await hashPassword(password);

    const userId = await db.transaction(async (tx) => {
      const [consumed] = await tx
        .update(verificationTokens)
        .set({ consumedAt: new Date() })
        .where(
          and(
            eq(verificationTokens.token, token),
            eq(verificationTokens.type, "password_reset"),
            isNull(verificationTokens.consumedAt),
            gt(verificationTokens.expiresAt, new Date())
          )
        )
        .returning();
      if (!consumed) return null;

      const [updatedUser] = await tx
        .update(users)
        .set({ passwordHash: newHash, updatedAt: new Date() })
        .where(eq(users.email, consumed.identifier))
        .returning({ id: users.id });
      if (!updatedUser) return null;

      await tx.update(sessions).set({ revokedAt: new Date() }).where(eq(sessions.userId, updatedUser.id));
      return updatedUser.id;
    });

    if (!userId) {
      return fail("INVALID_TOKEN", "رابط غير صالح أو منتهي", 400);
    }

    await audit({
      userId,
      action: "auth.password_reset",
      entityType: "user",
      entityId: userId,
      ip: meta.ip,
      ua: meta.ua,
    });
    return ok({ reset: true });
  } catch (e) {
    return handleApiError(e);
  }
}
