import { NextRequest } from "next/server";
import { and, eq, desc, notInArray } from "drizzle-orm";
import { db } from "@/db";
import { payments, leasePayments } from "@/db/schema";
import { requirePermission, assertBranchRecordAccess } from "@/lib/tenant";
import { ok, fail, handleApiError, assertUuid } from "@/lib/api";
import { nextDocNumber, audit } from "@/lib/security";
import { toCents, fromCents } from "@/lib/money";

export async function POST(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requirePermission("payments.refund");
    const { id } = await params;
    assertUuid(id, "معرف المدفوعة");

    const rows = await db
      .select()
      .from(payments)
      .where(and(eq(payments.id, id), eq(payments.organizationId, ctx.organizationId)))
      .limit(1);
    const p = rows[0];
    if (!p) return fail("NOT_FOUND", "غير موجود", 404);
    assertBranchRecordAccess(ctx, p.branchId);
    if (p.status === "refunded" || p.status === "reversed" || p.type === "refund") {
      return fail("ALREADY", "تم الاسترداد مسبقاً أو لا يمكن استرداد قيد استرداد", 409);
    }

    const rev = await db.transaction(async (tx) => {
      // Atomic status transition prevents double refund race conditions
      const [marked] = await tx
        .update(payments)
        .set({ status: "refunded" })
        .where(
          and(
            eq(payments.id, id),
            eq(payments.organizationId, ctx.organizationId),
            notInArray(payments.status, ["refunded", "reversed"])
          )
        )
        .returning();
      if (!marked) return null;

      // Reverse lease schedule allocations if applicable
      let toUnallocateCents = toCents(marked.allocatedAmount);
      if (marked.leaseId && marked.direction === "in" && toUnallocateCents > 0) {
        const dues = await tx
          .select()
          .from(leasePayments)
          .where(and(eq(leasePayments.leaseId, marked.leaseId), eq(leasePayments.organizationId, ctx.organizationId)))
          .orderBy(desc(leasePayments.dueDate))
          .for("update");

        for (const d of dues) {
          if (toUnallocateCents <= 0) break;
          const paidCents = toCents(d.paidAmount);
          if (paidCents <= 0) continue;
          const revertCents = Math.min(paidCents, toUnallocateCents);
          toUnallocateCents -= revertCents;
          const nextPaidCents = paidCents - revertCents;
          await tx
            .update(leasePayments)
            .set({
              paidAmount: fromCents(nextPaidCents),
              status: nextPaidCents === 0 ? "due" : "partial",
              paidAt: nextPaidCents === 0 ? null : d.paidAt,
            })
            .where(and(eq(leasePayments.id, d.id), eq(leasePayments.organizationId, ctx.organizationId)));
        }
      }

      const [reversal] = await tx
        .insert(payments)
        .values({
          organizationId: ctx.organizationId,
          branchId: p.branchId,
          paymentNumber: nextDocNumber("RFD"),
          direction: p.direction === "in" ? "out" : "in",
          type: "refund",
          leaseId: p.leaseId,
          tenantId: p.tenantId,
          ownerId: p.ownerId,
          propertyId: p.propertyId,
          unitId: p.unitId,
          amount: p.amount,
          allocatedAmount: "0.00",
          method: p.method,
          status: "completed",
          paidAt: new Date(),
          reference: `refund-of-${p.paymentNumber}`,
          idempotencyKey: `refund-${p.id}`,
          notes: `استرداد للمدفوعة ${p.paymentNumber}`,
          createdBy: ctx.membership.userId,
        })
        .returning();

      return reversal;
    });

    if (!rev) {
      return fail("ALREADY", "تم الاسترداد مسبقاً", 409);
    }

    await audit({
      organizationId: ctx.organizationId,
      userId: ctx.membership.userId,
      action: "payment.refund",
      entityType: "payment",
      entityId: id,
      oldValues: p,
      newValues: rev,
    });
    return ok(rev, null, 201);
  } catch (e) {
    return handleApiError(e);
  }
}
