import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { memberships, users, invitations } from "@/db/schema";
import { requirePermission, resolveBranchIdForWrite } from "@/lib/tenant";
import { ROLE_TEMPLATES } from "@/lib/permissions";
import { checkLimit } from "@/lib/subscriptions";
import { ok, fail, handleApiError, parseJsonBody } from "@/lib/api";
import { audit } from "@/lib/security";
import { z } from "zod";
import { randomBytes } from "crypto";

export const dynamic = "force-dynamic";

const PRIVILEGED_ROLES = new Set(["owner", "admin"]);

export async function GET() {
  try {
    const ctx = await requirePermission("users.manage");
    const rows = await db
      .select({ membership: memberships, user: users })
      .from(memberships)
      .innerJoin(users, eq(memberships.userId, users.id))
      .where(eq(memberships.organizationId, ctx.organizationId));
    // mask sensitive: never expose passwordHash or mfaSecret
    return ok(
      rows.map((r) => ({
        id: r.user.id,
        name: r.user.name,
        email: r.user.email,
        phone: r.user.phone,
        role: r.membership.role,
        branchId: r.membership.branchId,
        isActive: r.membership.isActive,
        joinedAt: r.membership.joinedAt,
      }))
    );
  } catch (e) {
    return handleApiError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requirePermission("users.invite");
    const body = await parseJsonBody(req);
    const input = z
      .object({
        email: z.string().trim().email(),
        role: z.string().trim().default("read_only"),
        branchId: z.string().uuid().optional().nullable(),
      })
      .parse(body);

    if (!ROLE_TEMPLATES[input.role]) {
      return fail("INVALID_ROLE", "الدور المحدد غير صالح", 422);
    }

    // Prevent privilege escalation: only owner/admin can invite owner/admin roles
    if (PRIVILEGED_ROLES.has(input.role) && !PRIVILEGED_ROLES.has(ctx.role)) {
      return fail("FORBIDDEN", "غير مصرح بدعوة هذا الدور", 403);
    }

    const lim = await checkLimit(ctx.organizationId, "users");
    if (!lim.allowed) {
      return fail("PLAN_LIMIT", `تجاوزت حد المستخدمين (${lim.used}/${lim.max}) — رقِّ خطتك`, 403);
    }

    const branchId = await resolveBranchIdForWrite(ctx, input.branchId);
    const token = randomBytes(32).toString("hex");

    const [inv] = await db
      .insert(invitations)
      .values({
        organizationId: ctx.organizationId,
        email: input.email.toLowerCase(),
        role: input.role,
        branchId,
        token,
        expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000),
        invitedBy: ctx.membership.userId,
      })
      .returning();

    await audit({
      organizationId: ctx.organizationId,
      userId: ctx.membership.userId,
      action: "user.invite",
      entityType: "invitation",
      entityId: inv.id,
      newValues: { email: inv.email, role: inv.role, branchId: inv.branchId },
    });
    return ok({ inviteLink: `/invite?token=${inv.token}`, invitation: inv }, null, 201);
  } catch (e) {
    return handleApiError(e);
  }
}
