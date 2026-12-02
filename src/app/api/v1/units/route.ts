import { NextRequest } from "next/server";
import { and, eq, count, desc } from "drizzle-orm";
import { db } from "@/db";
import { units, properties } from "@/db/schema";
import {
  requirePermission,
  getEffectiveBranchId,
  resolveBranchIdForWrite,
  assertBranchRecordAccess,
} from "@/lib/tenant";
import { unitSchema } from "@/lib/validation";
import { paginated, ok, fail, handleApiError, getPagination, isValidUuid, parseJsonBody } from "@/lib/api";
import { checkLimit } from "@/lib/subscriptions";
import { audit } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requirePermission("properties.view");
    const { page, pageSize, offset } = getPagination(req.nextUrl);
    const propertyId = req.nextUrl.searchParams.get("propertyId");
    const status = req.nextUrl.searchParams.get("status");
    const scopedBranchId = getEffectiveBranchId(ctx);

    const conds = [eq(units.organizationId, ctx.organizationId)];
    if (scopedBranchId) conds.push(eq(units.branchId, scopedBranchId));
    if (propertyId) {
      if (!isValidUuid(propertyId)) return fail("INVALID_ID", "معرف العقار غير صالح", 400);
      conds.push(eq(units.propertyId, propertyId));
    }
    if (status) conds.push(eq(units.status, status));
    const where = and(...conds);
    const rows = await db.select().from(units).where(where).orderBy(desc(units.createdAt)).limit(pageSize).offset(offset);
    const [t] = await db.select({ c: count() }).from(units).where(where);
    return paginated(rows, Number(t?.c || 0), page, pageSize);
  } catch (e) {
    return handleApiError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requirePermission("units.manage");
    const body = await parseJsonBody(req);
    const input = unitSchema.parse(body);

    const lim = await checkLimit(ctx.organizationId, "units");
    if (!lim.allowed) {
      return fail("PLAN_LIMIT", `تجاوزت حد الوحدات (${lim.used}/${lim.max})`, 403);
    }

    const p = await db
      .select()
      .from(properties)
      .where(and(eq(properties.id, input.propertyId), eq(properties.organizationId, ctx.organizationId)))
      .limit(1);
    if (!p[0]) return fail("NOT_FOUND", "العقار غير موجود", 404);
    assertBranchRecordAccess(ctx, p[0].branchId);

    const branchId = await resolveBranchIdForWrite(ctx, input.branchId ?? p[0].branchId);
    if (p[0].branchId && branchId && p[0].branchId !== branchId) {
      return fail("INVALID_RELATION", "الفرع المحدد لا يتطابق مع فرع العقار", 422);
    }

    const [row] = await db
      .insert(units)
      .values({
        organizationId: ctx.organizationId,
        branchId,
        propertyId: input.propertyId,
        unitNumber: input.unitNumber,
        floor: input.floor,
        area: String(input.area),
        bedrooms: input.bedrooms,
        bathrooms: input.bathrooms,
        finishing: input.finishing,
        furnishing: input.furnishing,
        rentPrice: String(input.rentPrice),
        salePrice: String(input.salePrice),
        deposit: String(input.deposit),
        status: input.status,
        purpose: input.purpose,
        description: input.description || null,
      })
      .returning();

    await audit({
      organizationId: ctx.organizationId,
      userId: ctx.membership.userId,
      action: "unit.create",
      entityType: "unit",
      entityId: row.id,
      newValues: row,
    });
    return ok(row, null, 201);
  } catch (e) {
    return handleApiError(e);
  }
}
