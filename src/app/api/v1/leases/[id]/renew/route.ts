import { NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { leases, leasePayments, leaseApprovals, units } from "@/db/schema";
import { requirePermission, assertBranchRecordAccess } from "@/lib/tenant";
import { isoDateSchema } from "@/lib/validation";
import { ok, fail, handleApiError, assertUuid, parseJsonBody } from "@/lib/api";
import { audit } from "@/lib/security";
import { toCents, fromCents } from "@/lib/money";
import { z } from "zod";

function parseIsoDateParts(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return { year: y, month: m, day: d };
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requirePermission("leases.create");
    const { id } = await params;
    assertUuid(id, "معرف العقد");
    const body = await parseJsonBody(req);
    const { endDate, monthlyRent } = z
      .object({
        endDate: isoDateSchema,
        monthlyRent: z.coerce.number().positive().optional(),
      })
      .parse(body);

    const rows = await db
      .select()
      .from(leases)
      .where(and(eq(leases.id, id), eq(leases.organizationId, ctx.organizationId)))
      .limit(1);
    const lease = rows[0];
    if (!lease) return fail("NOT_FOUND", "غير موجود", 404);
    assertBranchRecordAccess(ctx, lease.branchId);

    if (!["active", "approved", "expiring"].includes(lease.status)) {
      return fail("INVALID_STATE", "يمكن تجديد العقود المعتمدة أو النشطة فقط", 409);
    }
    if (endDate <= String(lease.endDate)) {
      return fail("INVALID_DATES", "تاريخ التجديد يجب أن يكون بعد تاريخ انتهاء العقد الحالي", 422);
    }

    const rentCents = toCents(monthlyRent ?? lease.monthlyRent);
    const s = parseIsoDateParts(String(lease.endDate));
    const e = parseIsoDateParts(endDate);
    const months = Math.max(0, Math.min(60, (e.year - s.year) * 12 + (e.month - s.month)));
    const dueDay = Math.min(lease.dueDay || 1, 28);

    const updated = await db.transaction(async (tx) => {
      const [u] = await tx
        .update(leases)
        .set({
          endDate,
          monthlyRent: fromCents(rentCents),
          status: "active",
          version: lease.version + 1,
          updatedAt: new Date(),
        })
        .where(and(eq(leases.id, id), eq(leases.organizationId, ctx.organizationId)))
        .returning();

      await tx
        .update(units)
        .set({ status: "occupied", currentTenantId: lease.tenantId, updatedAt: new Date() })
        .where(and(eq(units.id, lease.unitId), eq(units.organizationId, ctx.organizationId)));

      const extra = Array.from({ length: months }).map((_, i) => {
        const d = new Date(Date.UTC(s.year, s.month + i, dueDay));
        return {
          organizationId: ctx.organizationId,
          leaseId: id,
          dueDate: d.toISOString().slice(0, 10),
          amount: fromCents(rentCents),
          paidAmount: "0.00",
          status: "due" as const,
        };
      });
      if (extra.length) {
        await tx.insert(leasePayments).values(extra);
      }

      await tx.insert(leaseApprovals).values({
        organizationId: ctx.organizationId,
        leaseId: id,
        action: "renew",
        fromStatus: lease.status,
        toStatus: "active",
        comment: `تجديد حتى ${endDate}`,
        actorId: ctx.membership.userId,
      });

      return u;
    });

    await audit({
      organizationId: ctx.organizationId,
      userId: ctx.membership.userId,
      action: "lease.renew",
      entityType: "lease",
      entityId: id,
      oldValues: lease,
      newValues: updated,
    });
    return ok(updated);
  } catch (e) {
    return handleApiError(e);
  }
}
