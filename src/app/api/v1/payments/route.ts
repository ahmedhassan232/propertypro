import { NextRequest } from "next/server";
import { and, eq, count, desc, asc } from "drizzle-orm";
import { db } from "@/db";
import { payments, leases, leasePayments } from "@/db/schema";
import {
  requirePermission,
  getEffectiveBranchId,
  resolveBranchIdForWrite,
  assertBranchRecordAccess,
  assertOrgEntityExists,
} from "@/lib/tenant";
import { paymentSchema } from "@/lib/validation";
import { paginated, ok, fail, handleApiError, getPagination, parseJsonBody } from "@/lib/api";
import { nextDocNumber, newIdempotencyKey, audit } from "@/lib/security";
import { toCents, fromCents } from "@/lib/money";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requirePermission("payments.view");
    const { page, pageSize, offset } = getPagination(req.nextUrl);
    const status = req.nextUrl.searchParams.get("status");
    const scopedBranchId = getEffectiveBranchId(ctx);

    const conds = [eq(payments.organizationId, ctx.organizationId)];
    if (scopedBranchId) conds.push(eq(payments.branchId, scopedBranchId));
    if (status) conds.push(eq(payments.status, status));
    const where = and(...conds);
    const rows = await db.select().from(payments).where(where).orderBy(desc(payments.createdAt)).limit(pageSize).offset(offset);
    const [t] = await db.select({ c: count() }).from(payments).where(where);
    return paginated(rows, Number(t?.c || 0), page, pageSize);
  } catch (e) {
    return handleApiError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requirePermission("payments.create");
    const body = await parseJsonBody(req);
    const input = paymentSchema.parse(body);

    const headerIdem = req.headers.get("idempotency-key")?.trim();
    const idempotencyKey = (headerIdem && headerIdem.length >= 8 ? headerIdem.slice(0, 128) : input.idempotencyKey) || newIdempotencyKey();

    // Idempotent replay check
    const existing = await db
      .select()
      .from(payments)
      .where(and(eq(payments.organizationId, ctx.organizationId), eq(payments.idempotencyKey, idempotencyKey)))
      .limit(1);
    if (existing[0]) {
      return ok(existing[0], { idempotentReplay: true }, 200);
    }

    let leaseRow: typeof leases.$inferSelect | null = null;
    if (input.leaseId) {
      const lr = await db
        .select()
        .from(leases)
        .where(and(eq(leases.id, input.leaseId), eq(leases.organizationId, ctx.organizationId)))
        .limit(1);
      if (!lr[0]) return fail("NOT_FOUND", "العقد غير موجود", 404);
      assertBranchRecordAccess(ctx, lr[0].branchId);
      leaseRow = lr[0];
    }

    if (input.tenantId) await assertOrgEntityExists(ctx.organizationId, "tenant", input.tenantId, ctx);
    if (input.ownerId) await assertOrgEntityExists(ctx.organizationId, "owner", input.ownerId, ctx);
    if (input.propertyId) await assertOrgEntityExists(ctx.organizationId, "property", input.propertyId, ctx);
    if (input.unitId) await assertOrgEntityExists(ctx.organizationId, "unit", input.unitId, ctx);

    if (leaseRow) {
      if (input.tenantId && input.tenantId !== leaseRow.tenantId) {
        return fail("INVALID_RELATION", "المستأجر لا يتطابق مع العقد", 422);
      }
      if (input.ownerId && leaseRow.ownerId && input.ownerId !== leaseRow.ownerId) {
        return fail("INVALID_RELATION", "المالك لا يتطابق مع العقد", 422);
      }
      if (input.propertyId && input.propertyId !== leaseRow.propertyId) {
        return fail("INVALID_RELATION", "العقار لا يتطابق مع العقد", 422);
      }
      if (input.unitId && input.unitId !== leaseRow.unitId) {
        return fail("INVALID_RELATION", "الوحدة لا تتطابق مع العقد", 422);
      }
    }

    const branchId = await resolveBranchIdForWrite(ctx, input.branchId ?? leaseRow?.branchId);
    const paymentNumber = nextDocNumber(input.direction === "in" ? "RCPT" : "PAY");
    const amountCents = toCents(input.amount);

    const created = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(payments)
        .values({
          organizationId: ctx.organizationId,
          branchId,
          paymentNumber,
          direction: input.direction,
          type: input.type,
          leaseId: input.leaseId || null,
          tenantId: input.tenantId || leaseRow?.tenantId || null,
          ownerId: input.ownerId || leaseRow?.ownerId || null,
          propertyId: input.propertyId || leaseRow?.propertyId || null,
          unitId: input.unitId || leaseRow?.unitId || null,
          amount: fromCents(amountCents),
          allocatedAmount: "0.00",
          method: input.method,
          status: "completed",
          dueDate: input.dueDate || null,
          paidAt: new Date(),
          reference: input.reference || null,
          idempotencyKey,
          notes: input.notes || null,
          createdBy: ctx.membership.userId,
        })
        .returning();

      if (input.leaseId && input.direction === "in") {
        let remainingCents = amountCents;
        const dues = await tx
          .select()
          .from(leasePayments)
          .where(and(eq(leasePayments.leaseId, input.leaseId), eq(leasePayments.organizationId, ctx.organizationId)))
          .orderBy(asc(leasePayments.dueDate))
          .for("update");

        for (const d of dues) {
          if (remainingCents <= 0) break;
          const totalDueCents = toCents(d.amount);
          const alreadyPaidCents = toCents(d.paidAmount);
          const needCents = totalDueCents - alreadyPaidCents;
          if (needCents <= 0) continue;

          const allocCents = Math.min(needCents, remainingCents);
          remainingCents -= allocCents;
          const newPaidCents = alreadyPaidCents + allocCents;
          const isFullyPaid = newPaidCents >= totalDueCents;

          await tx
            .update(leasePayments)
            .set({
              paidAmount: fromCents(newPaidCents),
              status: isFullyPaid ? "paid" : "partial",
              paidAt: isFullyPaid ? new Date() : d.paidAt,
            })
            .where(and(eq(leasePayments.id, d.id), eq(leasePayments.organizationId, ctx.organizationId)));
        }

        const allocatedCents = amountCents - remainingCents;
        const [updatedPay] = await tx
          .update(payments)
          .set({ allocatedAmount: fromCents(allocatedCents) })
          .where(and(eq(payments.id, inserted.id), eq(payments.organizationId, ctx.organizationId)))
          .returning();
        return updatedPay;
      }

      return inserted;
    });

    await audit({
      organizationId: ctx.organizationId,
      userId: ctx.membership.userId,
      action: "payment.create",
      entityType: "payment",
      entityId: created.id,
      newValues: created,
    });
    return ok(created, null, 201);
  } catch (e) {
    return handleApiError(e);
  }
}
