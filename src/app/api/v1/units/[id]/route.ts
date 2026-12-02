import { NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { units } from "@/db/schema";
import { requirePermission, assertBranchRecordAccess } from "@/lib/tenant";
import { unitUpdateSchema } from "@/lib/validation";
import { ok, fail, handleApiError, assertUuid, parseJsonBody } from "@/lib/api";
import { audit } from "@/lib/security";

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requirePermission("properties.view");
    const { id } = await params;
    assertUuid(id, "معرف الوحدة");
    const rows = await db
      .select()
      .from(units)
      .where(and(eq(units.id, id), eq(units.organizationId, ctx.organizationId)))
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
    const ctx = await requirePermission("units.manage");
    const { id } = await params;
    assertUuid(id, "معرف الوحدة");
    const rows = await db
      .select()
      .from(units)
      .where(and(eq(units.id, id), eq(units.organizationId, ctx.organizationId)))
      .limit(1);
    if (!rows[0]) return fail("NOT_FOUND", "غير موجود", 404);
    assertBranchRecordAccess(ctx, rows[0].branchId);

    const body = await parseJsonBody(req);
    const input = unitUpdateSchema.parse(body);

    const patch: Partial<typeof units.$inferInsert> = { updatedAt: new Date() };
    if (input.unitNumber !== undefined) patch.unitNumber = input.unitNumber;
    if (input.floor !== undefined) patch.floor = input.floor;
    if (input.area !== undefined) patch.area = String(input.area);
    if (input.bedrooms !== undefined) patch.bedrooms = input.bedrooms;
    if (input.bathrooms !== undefined) patch.bathrooms = input.bathrooms;
    if (input.finishing !== undefined) patch.finishing = input.finishing;
    if (input.furnishing !== undefined) patch.furnishing = input.furnishing;
    if (input.rentPrice !== undefined) patch.rentPrice = String(input.rentPrice);
    if (input.salePrice !== undefined) patch.salePrice = String(input.salePrice);
    if (input.deposit !== undefined) patch.deposit = String(input.deposit);
    if (input.status !== undefined) patch.status = input.status;
    if (input.purpose !== undefined) patch.purpose = input.purpose;
    if (input.description !== undefined) patch.description = input.description || null;

    const [u] = await db
      .update(units)
      .set(patch)
      .where(and(eq(units.id, id), eq(units.organizationId, ctx.organizationId)))
      .returning();

    await audit({
      organizationId: ctx.organizationId,
      userId: ctx.membership.userId,
      action: "unit.update",
      entityType: "unit",
      entityId: id,
      oldValues: rows[0],
      newValues: u,
    });
    return ok(u);
  } catch (e) {
    return handleApiError(e);
  }
}
