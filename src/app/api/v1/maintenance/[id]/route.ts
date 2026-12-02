import { NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { maintenanceRequests } from "@/db/schema";
import {
  requirePermission,
  assertBranchRecordAccess,
  assertOrgMemberUser,
  assertOrgEntityExists,
} from "@/lib/tenant";
import { maintenanceUpdateSchema } from "@/lib/validation";
import { ok, fail, handleApiError, assertUuid, parseJsonBody } from "@/lib/api";
import { audit } from "@/lib/security";
import { toCents, fromCents } from "@/lib/money";

const NEXT: Record<string, string> = {
  submitted: "reviewed",
  reviewed: "assigned",
  assigned: "in_progress",
  in_progress: "awaiting_approval",
  awaiting_approval: "completed",
  completed: "closed",
};

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requirePermission("maintenance.view");
    const { id } = await params;
    assertUuid(id, "معرف البلاغ");
    const rows = await db
      .select()
      .from(maintenanceRequests)
      .where(and(eq(maintenanceRequests.id, id), eq(maintenanceRequests.organizationId, ctx.organizationId)))
      .limit(1);
    if (!rows[0]) return fail("NOT_FOUND", "غير موجود", 404);
    assertBranchRecordAccess(ctx, rows[0].branchId);
    return ok(rows[0]);
  } catch (e) {
    return handleApiError(e);
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requirePermission("maintenance.manage");
    const { id } = await params;
    assertUuid(id, "معرف البلاغ");
    const body = await parseJsonBody(req);
    const input = maintenanceUpdateSchema.parse(body);

    const rows = await db
      .select()
      .from(maintenanceRequests)
      .where(and(eq(maintenanceRequests.id, id), eq(maintenanceRequests.organizationId, ctx.organizationId)))
      .limit(1);
    if (!rows[0]) return fail("NOT_FOUND", "غير موجود", 404);
    assertBranchRecordAccess(ctx, rows[0].branchId);

    const patch: Partial<typeof maintenanceRequests.$inferInsert> = { updatedAt: new Date() };
    if (input.action === "advance") {
      const nxt = NEXT[rows[0].status];
      if (!nxt) return fail("INVALID_STATE", "لا يمكن التقدم من هذه الحالة", 409);
      patch.status = nxt;
      if (nxt === "completed" || nxt === "closed") patch.completedAt = new Date();
    } else {
      if (input.assignedTo) await assertOrgMemberUser(ctx.organizationId, input.assignedTo, ctx);
      if (input.vendorId) await assertOrgEntityExists(ctx.organizationId, "vendor", input.vendorId, ctx);
      if (input.status !== undefined) {
        patch.status = input.status;
        if (input.status === "completed" || input.status === "closed") patch.completedAt = new Date();
      }
      if (input.assignedTo !== undefined) patch.assignedTo = input.assignedTo;
      if (input.vendorId !== undefined) patch.vendorId = input.vendorId;
      if (input.priority !== undefined) patch.priority = input.priority;
      if (input.estimatedCost !== undefined) patch.estimatedCost = fromCents(toCents(input.estimatedCost));
      if (input.actualCost !== undefined) patch.actualCost = fromCents(toCents(input.actualCost));
      if (input.ownerApproval !== undefined) patch.ownerApproval = input.ownerApproval;
    }

    const [u] = await db
      .update(maintenanceRequests)
      .set(patch)
      .where(and(eq(maintenanceRequests.id, id), eq(maintenanceRequests.organizationId, ctx.organizationId)))
      .returning();

    await audit({
      organizationId: ctx.organizationId,
      userId: ctx.membership.userId,
      action: "maintenance.update",
      entityType: "maintenance_request",
      entityId: id,
      oldValues: rows[0],
      newValues: u,
    });
    return ok(u);
  } catch (e) {
    return handleApiError(e);
  }
}
