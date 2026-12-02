import { NextRequest } from "next/server";
import { and, eq, count, desc, inArray } from "drizzle-orm";
import { db } from "@/db";
import { leases, leasePayments, units, properties, tenants } from "@/db/schema";
import {
  requirePermission,
  getEffectiveBranchId,
  resolveBranchIdForWrite,
  assertBranchRecordAccess,
  assertOrgEntityExists,
} from "@/lib/tenant";
import { leaseSchema } from "@/lib/validation";
import { paginated, ok, fail, handleApiError, getPagination, parseJsonBody } from "@/lib/api";
import { nextDocNumber, audit } from "@/lib/security";
import { toCents, fromCents } from "@/lib/money";

export const dynamic = "force-dynamic";

function parseIsoDateParts(iso: string): { year: number; month: number; day: number } {
  const [y, m, d] = iso.split("-").map(Number);
  return { year: y, month: m, day: d };
}

function monthsBetween(startIso: string, endIso: string): number {
  const s = parseIsoDateParts(startIso);
  const e = parseIsoDateParts(endIso);
  const months = (e.year - s.year) * 12 + (e.month - s.month) + 1;
  return Math.max(1, Math.min(months, 120));
}

const FREQUENCY_MONTHS: Record<string, number> = {
  monthly: 1,
  quarterly: 3,
  semi_annual: 6,
  annual: 12,
};

export async function GET(req: NextRequest) {
  try {
    const ctx = await requirePermission("leases.view");
    const { page, pageSize, offset } = getPagination(req.nextUrl);
    const status = req.nextUrl.searchParams.get("status");
    const scopedBranchId = getEffectiveBranchId(ctx);

    const conds = [eq(leases.organizationId, ctx.organizationId)];
    if (scopedBranchId) conds.push(eq(leases.branchId, scopedBranchId));
    if (status) conds.push(eq(leases.status, status));
    const where = and(...conds);
    const rows = await db.select().from(leases).where(where).orderBy(desc(leases.createdAt)).limit(pageSize).offset(offset);
    const [t] = await db.select({ c: count() }).from(leases).where(where);
    return paginated(rows, Number(t?.c || 0), page, pageSize);
  } catch (e) {
    return handleApiError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requirePermission("leases.create");
    const body = await parseJsonBody(req);
    const input = leaseSchema.parse(body);

    const [[p], [u], [tn]] = await Promise.all([
      db
        .select()
        .from(properties)
        .where(and(eq(properties.id, input.propertyId), eq(properties.organizationId, ctx.organizationId)))
        .limit(1),
      db
        .select()
        .from(units)
        .where(and(eq(units.id, input.unitId), eq(units.organizationId, ctx.organizationId)))
        .limit(1),
      db
        .select()
        .from(tenants)
        .where(and(eq(tenants.id, input.tenantId), eq(tenants.organizationId, ctx.organizationId)))
        .limit(1),
    ]);

    if (!p || !u || !tn) {
      return fail("NOT_FOUND", "عقار/وحدة/مستأجر غير موجود", 404);
    }
    if (u.propertyId !== p.id) {
      return fail("INVALID_RELATION", "الوحدة لا تتبع العقار المحدد", 422);
    }
    if (p.branchId && u.branchId && p.branchId !== u.branchId) {
      return fail("INVALID_RELATION", "الوحدة لا تتبع فرع العقار المحدد", 422);
    }
    assertBranchRecordAccess(ctx, p.branchId);
    assertBranchRecordAccess(ctx, u.branchId);
    assertBranchRecordAccess(ctx, tn.branchId);
    const branchId = await resolveBranchIdForWrite(ctx, input.branchId ?? p.branchId);
    if (p.branchId && branchId && p.branchId !== branchId) {
      return fail("INVALID_RELATION", "الفرع المحدد لا يتطابق مع فرع العقار", 422);
    }

    if (input.ownerId) {
      await assertOrgEntityExists(ctx.organizationId, "owner", input.ownerId, ctx);
    }

    if (input.endDate <= input.startDate) {
      return fail("INVALID_DATES", "تاريخ النهاية يجب أن يكون بعد البداية", 422);
    }

    if (u.status === "occupied" || u.status === "sold") {
      return fail("UNIT_UNAVAILABLE", "الوحدة مشغولة أو مباعة حالياً", 409);
    }

    const activeConflict = await db
      .select({ id: leases.id })
      .from(leases)
      .where(
        and(
          eq(leases.organizationId, ctx.organizationId),
          eq(leases.unitId, u.id),
          inArray(leases.status, ["active", "approved"])
        )
      )
      .limit(1);
    if (activeConflict.length) {
      return fail("LEASE_CONFLICT", "يوجد عقد معتمد أو نشط قائم على هذه الوحدة", 409);
    }

    const contractNumber = nextDocNumber("CNT");
    const step = FREQUENCY_MONTHS[input.paymentFrequency] ?? 1;
    const totalMonths = monthsBetween(input.startDate, input.endDate);
    const startParts = parseIsoDateParts(input.startDate);
    const dueDay = Math.min(input.dueDay, 28);
    const monthlyCents = toCents(input.monthlyRent);

    const lease = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(leases)
        .values({
          organizationId: ctx.organizationId,
          branchId,
          contractNumber,
          propertyId: input.propertyId,
          unitId: input.unitId,
          tenantId: input.tenantId,
          ownerId: input.ownerId || p.primaryOwnerId,
          startDate: input.startDate,
          endDate: input.endDate,
          monthlyRent: fromCents(monthlyCents),
          deposit: fromCents(toCents(input.deposit)),
          paymentFrequency: input.paymentFrequency,
          dueDay,
          graceDays: input.graceDays,
          notes: input.notes || null,
          status: "draft",
          createdBy: ctx.membership.userId,
        })
        .returning();

      const sched: Array<typeof leasePayments.$inferInsert> = [];
      for (let m = 0; m < totalMonths; m += step) {
        const coveredMonths = Math.min(step, totalMonths - m);
        const dueDate = new Date(Date.UTC(startParts.year, startParts.month - 1 + m, dueDay));
        sched.push({
          organizationId: ctx.organizationId,
          leaseId: created.id,
          dueDate: dueDate.toISOString().slice(0, 10),
          amount: fromCents(monthlyCents * coveredMonths),
          paidAmount: "0.00",
          status: "due",
        });
      }
      if (sched.length) {
        await tx.insert(leasePayments).values(sched);
      }
      return created;
    });

    await audit({
      organizationId: ctx.organizationId,
      userId: ctx.membership.userId,
      action: "lease.create",
      entityType: "lease",
      entityId: lease.id,
      newValues: lease,
    });
    return ok(lease, null, 201);
  } catch (e) {
    return handleApiError(e);
  }
}
