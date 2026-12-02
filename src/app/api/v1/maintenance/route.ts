import { NextRequest } from "next/server";
import { and, eq, count, desc } from "drizzle-orm";
import { db } from "@/db";
import { maintenanceRequests, properties, units } from "@/db/schema";
import {
  requirePermission,
  getEffectiveBranchId,
  resolveBranchIdForWrite,
  assertBranchRecordAccess,
  assertOrgEntityExists,
} from "@/lib/tenant";
import { maintenanceSchema } from "@/lib/validation";
import { paginated, ok, fail, handleApiError, getPagination, parseJsonBody } from "@/lib/api";
import { nextDocNumber, audit } from "@/lib/security";
import { toCents, fromCents } from "@/lib/money";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requirePermission("maintenance.view");
    const { page, pageSize, offset } = getPagination(req.nextUrl);
    const status = req.nextUrl.searchParams.get("status");
    const scopedBranchId = getEffectiveBranchId(ctx);
    const conds = [eq(maintenanceRequests.organizationId, ctx.organizationId)];
    if (scopedBranchId) conds.push(eq(maintenanceRequests.branchId, scopedBranchId));
    if (status) conds.push(eq(maintenanceRequests.status, status));
    const where = and(...conds);
    const rows = await db
      .select()
      .from(maintenanceRequests)
      .where(where)
      .orderBy(desc(maintenanceRequests.createdAt))
      .limit(pageSize)
      .offset(offset);
    const [t] = await db.select({ c: count() }).from(maintenanceRequests).where(where);
    return paginated(rows, Number(t?.c || 0), page, pageSize);
  } catch (e) {
    return handleApiError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requirePermission("maintenance.manage");
    const body = await parseJsonBody(req);
    const input = maintenanceSchema.parse(body);

    const [p] = await db
      .select()
      .from(properties)
      .where(and(eq(properties.id, input.propertyId), eq(properties.organizationId, ctx.organizationId)))
      .limit(1);
    if (!p) return fail("NOT_FOUND", "العقار غير موجود", 404);
    assertBranchRecordAccess(ctx, p.branchId);

    if (input.unitId) await assertOrgEntityExists(ctx.organizationId, "unit", input.unitId, ctx);
    if (input.tenantId) await assertOrgEntityExists(ctx.organizationId, "tenant", input.tenantId, ctx);
    if (input.unitId) {
      const [unit] = await db
        .select({ propertyId: units.propertyId })
        .from(units)
        .where(and(eq(units.id, input.unitId), eq(units.organizationId, ctx.organizationId)))
        .limit(1);
      if (!unit || unit.propertyId !== input.propertyId) {
        return fail("INVALID_RELATION", "الوحدة لا تتبع العقار المحدد", 422);
      }
    }
    const branchId = await resolveBranchIdForWrite(ctx, input.branchId ?? p.branchId);

    const [row] = await db
      .insert(maintenanceRequests)
      .values({
        organizationId: ctx.organizationId,
        branchId,
        requestNumber: nextDocNumber("MNT"),
        propertyId: input.propertyId,
        unitId: input.unitId || null,
        tenantId: input.tenantId || null,
        title: input.title,
        description: input.description,
        category: input.category,
        priority: input.priority,
        estimatedCost: fromCents(toCents(input.estimatedCost)),
        slaDueAt: new Date(Date.now() + 72 * 3600 * 1000),
        createdBy: ctx.membership.userId,
      })
      .returning();

    await audit({
      organizationId: ctx.organizationId,
      userId: ctx.membership.userId,
      action: "maintenance.create",
      entityType: "maintenance_request",
      entityId: row.id,
      newValues: row,
    });
    return ok(row, null, 201);
  } catch (e) {
    return handleApiError(e);
  }
}
