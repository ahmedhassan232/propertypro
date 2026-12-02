import { NextRequest } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { properties, units, leases } from "@/db/schema";
import {
  requirePermission,
  assertTenantOwnership,
  assertBranchRecordAccess,
  resolveBranchIdForWrite,
  assertOrgEntityExists,
} from "@/lib/tenant";
import { propertyUpdateSchema } from "@/lib/validation";
import { ok, fail, handleApiError, assertUuid, parseJsonBody } from "@/lib/api";
import { audit } from "@/lib/security";

async function getOne(orgId: string, id: string) {
  const rows = await db
    .select()
    .from(properties)
    .where(and(eq(properties.id, id), eq(properties.organizationId, orgId)))
    .limit(1);
  return rows[0] || null;
}

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requirePermission("properties.view");
    const { id } = await params;
    assertUuid(id, "معرف العقار");
    const row = await getOne(ctx.organizationId, id);
    if (!row) return fail("NOT_FOUND", "غير موجود", 404);
    assertBranchRecordAccess(ctx, row.branchId);
    const u = await db
      .select()
      .from(units)
      .where(and(eq(units.propertyId, id), eq(units.organizationId, ctx.organizationId)));
    return ok({ ...row, units: u });
  } catch (e) {
    return handleApiError(e);
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requirePermission("properties.update");
    const { id } = await params;
    assertUuid(id, "معرف العقار");
    const row = await getOne(ctx.organizationId, id);
    if (!row) return fail("NOT_FOUND", "غير موجود", 404);
    assertTenantOwnership(row.organizationId, ctx.organizationId);
    assertBranchRecordAccess(ctx, row.branchId);

    const body = await parseJsonBody(req);
    const input = propertyUpdateSchema.parse(body);

    const patch: Partial<typeof properties.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (input.nameAr !== undefined) patch.nameAr = input.nameAr;
    if (input.nameEn !== undefined) patch.nameEn = input.nameEn || null;
    if (input.type !== undefined) patch.type = input.type;
    if (input.purpose !== undefined) patch.purpose = input.purpose;
    if (input.status !== undefined) patch.status = input.status;
    if (input.description !== undefined) patch.description = input.description || null;
    if (input.governorate !== undefined) patch.governorate = input.governorate;
    if (input.city !== undefined) patch.city = input.city;
    if (input.district !== undefined) patch.district = input.district || null;
    if (input.street !== undefined) patch.street = input.street || null;
    if (input.buildingNo !== undefined) patch.buildingNo = input.buildingNo || null;
    if (input.floors !== undefined) patch.floors = input.floors;
    if (input.constructionYear !== undefined) patch.constructionYear = input.constructionYear;
    if (input.branchId !== undefined) {
      patch.branchId = await resolveBranchIdForWrite(ctx, input.branchId);
    }
    if (input.primaryOwnerId !== undefined) {
      if (input.primaryOwnerId) {
        await assertOrgEntityExists(ctx.organizationId, "owner", input.primaryOwnerId, ctx);
      }
      patch.primaryOwnerId = input.primaryOwnerId;
    }

    const [updated] = await db
      .update(properties)
      .set(patch)
      .where(and(eq(properties.id, id), eq(properties.organizationId, ctx.organizationId)))
      .returning();

    await audit({
      organizationId: ctx.organizationId,
      userId: ctx.membership.userId,
      action: "property.update",
      entityType: "property",
      entityId: id,
      oldValues: row,
      newValues: updated,
    });
    return ok(updated);
  } catch (e) {
    return handleApiError(e);
  }
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requirePermission("properties.delete");
    const { id } = await params;
    assertUuid(id, "معرف العقار");
    const row = await getOne(ctx.organizationId, id);
    if (!row) return fail("NOT_FOUND", "غير موجود", 404);
    assertBranchRecordAccess(ctx, row.branchId);

    const occupied = await db
      .select({ id: units.id })
      .from(units)
      .where(and(eq(units.propertyId, id), eq(units.organizationId, ctx.organizationId), eq(units.status, "occupied")))
      .limit(1);
    if (occupied.length) {
      return fail("HAS_OCCUPIED", "لا يمكن حذف عقار به وحدات مشغولة", 409);
    }

    const activeLeases = await db
      .select({ id: leases.id })
      .from(leases)
      .where(
        and(
          eq(leases.propertyId, id),
          eq(leases.organizationId, ctx.organizationId),
          inArray(leases.status, ["draft", "review", "approved", "active"])
        )
      )
      .limit(1);
    if (activeLeases.length) {
      return fail("HAS_LEASES", "لا يمكن حذف عقار مرتبط بعقود قائمة", 409);
    }

    await db.delete(properties).where(and(eq(properties.id, id), eq(properties.organizationId, ctx.organizationId)));
    await audit({
      organizationId: ctx.organizationId,
      userId: ctx.membership.userId,
      action: "property.delete",
      entityType: "property",
      entityId: id,
      oldValues: row,
    });
    return ok({ deleted: true });
  } catch (e) {
    return handleApiError(e);
  }
}
