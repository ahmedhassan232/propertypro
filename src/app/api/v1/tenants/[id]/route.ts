import { NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { tenants, leases, payments } from "@/db/schema";
import { requirePermission, assertBranchRecordAccess } from "@/lib/tenant";
import { ok, fail, handleApiError, assertUuid } from "@/lib/api";

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requirePermission("tenants.view");
    const { id } = await params;
    assertUuid(id, "معرف المستأجر");
    const rows = await db
      .select()
      .from(tenants)
      .where(and(eq(tenants.id, id), eq(tenants.organizationId, ctx.organizationId)))
      .limit(1);
    if (!rows[0]) return fail("NOT_FOUND", "غير موجود", 404);
    assertBranchRecordAccess(ctx, rows[0].branchId);
    const ls = await db
      .select()
      .from(leases)
      .where(and(eq(leases.tenantId, id), eq(leases.organizationId, ctx.organizationId)));
    const ps = await db
      .select()
      .from(payments)
      .where(and(eq(payments.tenantId, id), eq(payments.organizationId, ctx.organizationId)))
      .limit(20);
    return ok({ tenant: rows[0], leases: ls, payments: ps });
  } catch (e) {
    return handleApiError(e);
  }
}
