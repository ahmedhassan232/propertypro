import { NextRequest } from "next/server";
import { and, eq, count, desc } from "drizzle-orm";
import { db } from "@/db";
import { salesDeals, installments, units } from "@/db/schema";
import {
  requirePermission,
  getEffectiveBranchId,
  resolveBranchIdForWrite,
  assertOrgEntityExists,
} from "@/lib/tenant";
import { salesDealSchema } from "@/lib/validation";
import { paginated, ok, handleApiError, getPagination, parseJsonBody } from "@/lib/api";
import { nextDocNumber, audit } from "@/lib/security";
import { toCents, fromCents, subMoney, calcPctAmount, splitInstallments } from "@/lib/money";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requirePermission("sales.view");
    const { page, pageSize, offset } = getPagination(req.nextUrl);
    const scopedBranchId = getEffectiveBranchId(ctx);
    const conds = [eq(salesDeals.organizationId, ctx.organizationId)];
    if (scopedBranchId) conds.push(eq(salesDeals.branchId, scopedBranchId));
    const where = and(...conds);
    const rows = await db.select().from(salesDeals).where(where).orderBy(desc(salesDeals.createdAt)).limit(pageSize).offset(offset);
    const [t] = await db.select({ c: count() }).from(salesDeals).where(where);
    return paginated(rows, Number(t?.c || 0), page, pageSize);
  } catch (e) {
    return handleApiError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requirePermission("sales.manage");
    const body = await parseJsonBody(req);
    const input = salesDealSchema.parse(body);

    if (input.propertyId) await assertOrgEntityExists(ctx.organizationId, "property", input.propertyId, ctx);
    if (input.unitId) await assertOrgEntityExists(ctx.organizationId, "unit", input.unitId, ctx);
    if (input.propertyId && input.unitId) {
      const [unit] = await db
        .select({ propertyId: units.propertyId })
        .from(units)
        .where(and(eq(units.id, input.unitId), eq(units.organizationId, ctx.organizationId)))
        .limit(1);
      if (!unit || unit.propertyId !== input.propertyId) {
        return handleApiError(Object.assign(new Error("unit_property_mismatch"), {
          status: 422,
          code: "INVALID_RELATION",
          message: "الوحدة لا تتبع العقار المحدد",
        }));
      }
    }
    const branchId = await resolveBranchIdForWrite(ctx, input.branchId);

    const totalPriceStr = fromCents(toCents(input.totalPrice));
    const depositStr = fromCents(toCents(input.deposit));
    const commissionAmountStr = calcPctAmount(totalPriceStr, input.commissionPct);

    const deal = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(salesDeals)
        .values({
          organizationId: ctx.organizationId,
          branchId,
          dealNumber: nextDocNumber("SAL"),
          propertyId: input.propertyId || null,
          unitId: input.unitId || null,
          buyerName: input.buyerName,
          buyerPhone: input.buyerPhone,
          type: input.type,
          totalPrice: totalPriceStr,
          deposit: depositStr,
          status: input.type === "installment" ? "reserved" : "offer",
          brokerName: input.brokerName || null,
          commissionPct: String(input.commissionPct || 0),
          commissionAmount: commissionAmountStr,
          notes: input.notes || null,
          createdBy: ctx.membership.userId,
        })
        .returning();

      if (input.type === "installment") {
        const restStr = subMoney(totalPriceStr, depositStr);
        const restCents = toCents(restStr);
        if (restCents > 0) {
          const n = 12;
          const parts = splitInstallments(restStr, n);
          const now = new Date();
          const instRows = parts.map((amt, i) => {
            const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + i + 1, Math.min(now.getUTCDate(), 28)));
            return {
              organizationId: ctx.organizationId,
              dealId: created.id,
              dueDate: d.toISOString().slice(0, 10),
              amount: amt,
              paidAmount: "0.00",
              status: "due" as const,
            };
          });
          await tx.insert(installments).values(instRows);
        }
      }

      return created;
    });

    await audit({
      organizationId: ctx.organizationId,
      userId: ctx.membership.userId,
      action: "sales.create",
      entityType: "sales_deal",
      entityId: deal.id,
      newValues: deal,
    });
    return ok(deal, null, 201);
  } catch (e) {
    return handleApiError(e);
  }
}
