import { NextRequest } from "next/server";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { invitations, memberships, users } from "@/db/schema";
import { requireAuthentication, getRequestMeta } from "@/lib/auth";
import { ok, fail, handleApiError, parseJsonBody } from "@/lib/api";
import { ORG_COOKIE } from "@/lib/tenant";
import { checkLimit } from "@/lib/subscriptions";
import { audit } from "@/lib/security";
import { z } from "zod";

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuthentication();
    const meta = await getRequestMeta();
    const body = await parseJsonBody(req);
    const { token } = z.object({ token: z.string().trim().min(10) }).parse(body);

    const [inv] = await db
      .select()
      .from(invitations)
      .where(and(eq(invitations.token, token), eq(invitations.status, "pending"), gt(invitations.expiresAt, new Date())))
      .limit(1);
    if (!inv) {
      return fail("INVALID", "دعوة غير صالحة أو منتهية", 400);
    }

    const uRows = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
    if (!uRows[0] || uRows[0].email.toLowerCase() !== inv.email.toLowerCase()) {
      return fail("EMAIL_MISMATCH", "الدعوة لبريد مختلف — سجّل بنفس البريد المدعو", 403);
    }

    const existing = await db
      .select()
      .from(memberships)
      .where(and(eq(memberships.organizationId, inv.organizationId), eq(memberships.userId, user.id)))
      .limit(1);

    if (!existing.length) {
      const lim = await checkLimit(inv.organizationId, "users");
      if (!lim.allowed) {
        return fail("PLAN_LIMIT", `تم الوصول للحد الأقصى للمستخدمين (${lim.used}/${lim.max})`, 403);
      }
    }

    const acceptedOrgId = await db.transaction(async (tx) => {
      const [claimed] = await tx
        .update(invitations)
        .set({ status: "accepted", acceptedAt: new Date() })
        .where(
          and(
            eq(invitations.id, inv.id),
            eq(invitations.status, "pending"),
            gt(invitations.expiresAt, new Date())
          )
        )
        .returning();
      if (!claimed) return null;

      if (!existing.length) {
        await tx.insert(memberships).values({
          organizationId: claimed.organizationId,
          userId: user.id,
          role: claimed.role,
          branchId: claimed.branchId,
        });
      } else if (!existing[0].isActive) {
        await tx
          .update(memberships)
          .set({ isActive: true, role: claimed.role, branchId: claimed.branchId })
          .where(eq(memberships.id, existing[0].id));
      }
      return claimed.organizationId;
    });

    if (!acceptedOrgId) {
      return fail("INVALID", "دعوة غير صالحة أو مستخدمة مسبقاً", 409);
    }

    await audit({
      organizationId: acceptedOrgId,
      userId: user.id,
      action: "invitation.accept",
      entityType: "invitation",
      entityId: inv.id,
      ip: meta.ip,
      ua: meta.ua,
    });

    const res = ok({ accepted: true, organizationId: acceptedOrgId });
    res.cookies.set(ORG_COOKIE, acceptedOrgId, {
      path: "/",
      maxAge: 31536000,
      sameSite: "lax",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
    });
    return res;
  } catch (e) {
    return handleApiError(e);
  }
}
