import { NextRequest } from "next/server";
import { and, eq, asc } from "drizzle-orm";
import { db } from "@/db";
import { leases, leasePayments, leaseApprovals } from "@/db/schema";
import { requirePermission, assertBranchRecordAccess } from "@/lib/tenant";
import { ok, fail, handleApiError, assertUuid } from "@/lib/api";

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requirePermission("leases.view");
    const { id } = await params;
    assertUuid(id, "معرف العقد");
    const rows = await db
      .select()
      .from(leases)
      .where(and(eq(leases.id, id), eq(leases.organizationId, ctx.organizationId)))
      .limit(1);
    if (!rows[0]) return fail("NOT_FOUND", "غير موجود", 404);
    assertBranchRecordAccess(ctx, rows[0].branchId);
    const sched = await db
      .select()
      .from(leasePayments)
      .where(and(eq(leasePayments.leaseId, id), eq(leasePayments.organizationId, ctx.organizationId)))
      .orderBy(asc(leasePayments.dueDate));
    const approvals = await db
      .select()
      .from(leaseApprovals)
      .where(and(eq(leaseApprovals.leaseId, id), eq(leaseApprovals.organizationId, ctx.organizationId)))
      .orderBy(asc(leaseApprovals.createdAt));
    return ok({ lease: rows[0], schedule: sched, approvals });
  } catch (e) {
    return handleApiError(e);
  }
}
