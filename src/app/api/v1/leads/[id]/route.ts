import { NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { leads, leadActivities } from "@/db/schema";
import { requirePermission, assertBranchRecordAccess, assertOrgMemberUser } from "@/lib/tenant";
import { leadUpdateSchema } from "@/lib/validation";
import { ok, fail, handleApiError, assertUuid, parseJsonBody } from "@/lib/api";
import { audit } from "@/lib/security";

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requirePermission("leads.view");
    const { id } = await params;
    assertUuid(id, "معرف العميل");
    const rows = await db
      .select()
      .from(leads)
      .where(and(eq(leads.id, id), eq(leads.organizationId, ctx.organizationId)))
      .limit(1);
    if (!rows[0]) return fail("NOT_FOUND", "غير موجود", 404);
    assertBranchRecordAccess(ctx, rows[0].branchId);
    const acts = await db
      .select()
      .from(leadActivities)
      .where(and(eq(leadActivities.leadId, id), eq(leadActivities.organizationId, ctx.organizationId)));
    return ok({ lead: rows[0], activities: acts });
  } catch (e) {
    return handleApiError(e);
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requirePermission("leads.manage");
    const { id } = await params;
    assertUuid(id, "معرف العميل");
    const body = await parseJsonBody(req);
    const input = leadUpdateSchema.parse(body);

    const rows = await db
      .select()
      .from(leads)
      .where(and(eq(leads.id, id), eq(leads.organizationId, ctx.organizationId)))
      .limit(1);
    if (!rows[0]) return fail("NOT_FOUND", "غير موجود", 404);
    assertBranchRecordAccess(ctx, rows[0].branchId);

    if (input.assignedTo) {
      await assertOrgMemberUser(ctx.organizationId, input.assignedTo, ctx);
    }

    const patch: Partial<typeof leads.$inferInsert> = { updatedAt: new Date() };
    if (input.status !== undefined) patch.status = input.status;
    if (input.assignedTo !== undefined) patch.assignedTo = input.assignedTo;
    if (input.score !== undefined) patch.score = input.score;
    if (input.notes !== undefined) patch.notes = input.notes;
    if (input.nextFollowUpAt !== undefined) patch.nextFollowUpAt = input.nextFollowUpAt ? new Date(input.nextFollowUpAt) : null;
    if (input.lastContactAt !== undefined) patch.lastContactAt = input.lastContactAt ? new Date(input.lastContactAt) : null;
    if (input.budgetMin !== undefined) patch.budgetMin = String(input.budgetMin);
    if (input.budgetMax !== undefined) patch.budgetMax = String(input.budgetMax);
    if (input.status === "won") patch.convertedAt = new Date();

    const updated = await db.transaction(async (tx) => {
      const [u] = await tx
        .update(leads)
        .set(patch)
        .where(and(eq(leads.id, id), eq(leads.organizationId, ctx.organizationId)))
        .returning();
      await tx.insert(leadActivities).values({
        organizationId: ctx.organizationId,
        leadId: id,
        type: "status_change",
        title: `تحديث: ${input.status || "تعديل"}`,
        description: input.note || null,
        createdBy: ctx.membership.userId,
      });
      return u;
    });

    await audit({
      organizationId: ctx.organizationId,
      userId: ctx.membership.userId,
      action: "lead.update",
      entityType: "lead",
      entityId: id,
      oldValues: rows[0],
      newValues: updated,
    });
    return ok(updated);
  } catch (e) {
    return handleApiError(e);
  }
}
