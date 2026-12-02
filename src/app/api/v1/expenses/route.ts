import { NextRequest } from "next/server";
import { and, eq, count, desc } from "drizzle-orm";
import { db } from "@/db";
import { expenses, units } from "@/db/schema";
import {
  requirePermission,
  getEffectiveBranchId,
  resolveBranchIdForWrite,
  assertOrgEntityExists,
} from "@/lib/tenant";
import { expenseSchema } from "@/lib/validation";
import { paginated, ok, fail, handleApiError, getPagination, parseJsonBody } from "@/lib/api";
import { nextDocNumber, audit } from "@/lib/security";
import { toCents, fromCents } from "@/lib/money";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requirePermission("expenses.manage");
    const { page, pageSize, offset } = getPagination(req.nextUrl);
    const scopedBranchId = getEffectiveBranchId(ctx);
    const conds = [eq(expenses.organizationId, ctx.organizationId)];
    if (scopedBranchId) conds.push(eq(expenses.branchId, scopedBranchId));
    const where = and(...conds);
    const rows = await db.select().from(expenses).where(where).orderBy(desc(expenses.createdAt)).limit(pageSize).offset(offset);
    const [t] = await db.select({ c: count() }).from(expenses).where(where);
    return paginated(rows, Number(t?.c || 0), page, pageSize);
  } catch (e) {
    return handleApiError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requirePermission("expenses.manage");
    const body = await parseJsonBody(req);
    const input = expenseSchema.parse(body);

    if (input.propertyId) await assertOrgEntityExists(ctx.organizationId, "property", input.propertyId, ctx);
    if (input.unitId) await assertOrgEntityExists(ctx.organizationId, "unit", input.unitId, ctx);
    if (input.propertyId && input.unitId) {
      const [unit] = await db
        .select({ propertyId: units.propertyId })
        .from(units)
        .where(and(eq(units.id, input.unitId), eq(units.organizationId, ctx.organizationId)))
        .limit(1);
      if (!unit || unit.propertyId !== input.propertyId) {
        return fail("INVALID_RELATION", "الوحدة لا تتبع العقار المحدد", 422);
      }
    }
    const branchId = await resolveBranchIdForWrite(ctx, input.branchId);

    const [row] = await db
      .insert(expenses)
      .values({
        organizationId: ctx.organizationId,
        branchId,
        expenseNumber: nextDocNumber("EXP"),
        category: input.category,
        vendor: input.vendor || null,
        amount: fromCents(toCents(input.amount)),
        date: input.date,
        propertyId: input.propertyId || null,
        unitId: input.unitId || null,
        notes: input.notes || null,
        createdBy: ctx.membership.userId,
      })
      .returning();

    await audit({
      organizationId: ctx.organizationId,
      userId: ctx.membership.userId,
      action: "expense.create",
      entityType: "expense",
      entityId: row.id,
      newValues: row,
    });
    return ok(row, null, 201);
  } catch (e) {
    return handleApiError(e);
  }
}
