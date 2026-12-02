import { NextRequest } from "next/server";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { leases, leaseApprovals, units } from "@/db/schema";
import { requirePermission, assertBranchRecordAccess } from "@/lib/tenant";
import { ok, fail, handleApiError, assertUuid } from "@/lib/api";
import { audit } from "@/lib/security";

const FLOW: Record<string, string> = { draft: "review", review: "approved", approved: "active" };

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requirePermission("leases.approve");
    const { id } = await params;
    assertUuid(id, "معرف العقد");
    const body = (await req.json().catch(() => ({}))) as { comment?: string };
    const comment = typeof body?.comment === "string" ? body.comment.slice(0, 500) : "";

    const rows = await db
      .select()
      .from(leases)
      .where(and(eq(leases.id, id), eq(leases.organizationId, ctx.organizationId)))
      .limit(1);
    const lease = rows[0];
    if (!lease) return fail("NOT_FOUND", "غير موجود", 404);
    assertBranchRecordAccess(ctx, lease.branchId);

    const next = FLOW[lease.status];
    if (!next) {
      return fail("INVALID_STATE", `لا يمكن الاعتماد من حالة ${lease.status}`, 409);
    }

    if (next === "active") {
      const conflicting = await db
        .select({ id: leases.id })
        .from(leases)
        .where(
          and(
            eq(leases.organizationId, ctx.organizationId),
            eq(leases.unitId, lease.unitId),
            eq(leases.status, "active"),
            ne(leases.id, lease.id)
          )
        )
        .limit(1);
      if (conflicting.length) {
        return fail("UNIT_OCCUPIED", "الوحدة مشغولة بعقد نشط آخر", 409);
      }
    }

    const updated = await db.transaction(async (tx) => {
      const patch: Partial<typeof leases.$inferInsert> = { status: next, updatedAt: new Date() };
      if (next === "approved" || next === "active") {
        patch.approvedBy = ctx.membership.userId;
        patch.approvedAt = new Date();
      }
      if (next === "active") {
        await tx
          .update(units)
          .set({ status: "occupied", currentTenantId: lease.tenantId, updatedAt: new Date() })
          .where(and(eq(units.id, lease.unitId), eq(units.organizationId, ctx.organizationId)));
      }
      const [u] = await tx
        .update(leases)
        .set(patch)
        .where(and(eq(leases.id, id), eq(leases.organizationId, ctx.organizationId), eq(leases.status, lease.status)))
        .returning();
      if (!u) {
        throw Object.assign(new Error("concurrent_lease_update"), { status: 409, code: "CONFLICT", message: "تم تعديل حالة العقد بالتزامن" });
      }
      await tx.insert(leaseApprovals).values({
        organizationId: ctx.organizationId,
        leaseId: id,
        action: "approve",
        fromStatus: lease.status,
        toStatus: next,
        comment: comment || null,
        actorId: ctx.membership.userId,
      });
      return u;
    });

    await audit({
      organizationId: ctx.organizationId,
      userId: ctx.membership.userId,
      action: "lease.approve",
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
