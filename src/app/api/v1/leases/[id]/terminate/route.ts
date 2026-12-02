import { NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { leases, leaseApprovals, units } from "@/db/schema";
import { requirePermission, assertBranchRecordAccess } from "@/lib/tenant";
import { ok, fail, handleApiError, assertUuid, parseJsonBody } from "@/lib/api";
import { audit } from "@/lib/security";
import { z } from "zod";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requirePermission("leases.terminate");
    const { id } = await params;
    assertUuid(id, "معرف العقد");
    const body = await parseJsonBody(req);
    const { reason } = z.object({ reason: z.string().trim().min(3, "سبب الإنهاء مطلوب").max(500) }).parse(body);

    const rows = await db
      .select()
      .from(leases)
      .where(and(eq(leases.id, id), eq(leases.organizationId, ctx.organizationId)))
      .limit(1);
    const lease = rows[0];
    if (!lease) return fail("NOT_FOUND", "غير موجود", 404);
    assertBranchRecordAccess(ctx, lease.branchId);

    if (!["active", "approved", "expiring"].includes(lease.status)) {
      return fail("INVALID_STATE", "لا يمكن الإنهاء من هذه الحالة", 409);
    }

    const updated = await db.transaction(async (tx) => {
      const [u] = await tx
        .update(leases)
        .set({ status: "terminated", terminatedAt: new Date(), terminationReason: reason, updatedAt: new Date() })
        .where(and(eq(leases.id, id), eq(leases.organizationId, ctx.organizationId)))
        .returning();

      await tx
        .update(units)
        .set({ status: "vacant", currentTenantId: null, updatedAt: new Date() })
        .where(and(eq(units.id, lease.unitId), eq(units.organizationId, ctx.organizationId)));

      await tx.insert(leaseApprovals).values({
        organizationId: ctx.organizationId,
        leaseId: id,
        action: "terminate",
        fromStatus: lease.status,
        toStatus: "terminated",
        comment: reason,
        actorId: ctx.membership.userId,
      });

      return u;
    });

    await audit({
      organizationId: ctx.organizationId,
      userId: ctx.membership.userId,
      action: "lease.terminate",
      entityType: "lease",
      entityId: id,
      oldValues: lease,
      newValues: updated,
    });
    return ok(updated);
  } catch (e) {
    return handleApiError(e);
  }
}
