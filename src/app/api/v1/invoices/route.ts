import { NextRequest } from "next/server";
import { and, eq, count, desc } from "drizzle-orm";
import { db } from "@/db";
import { invoices, leases } from "@/db/schema";
import {
  requirePermission,
  getEffectiveBranchId,
  resolveBranchIdForWrite,
  assertOrgEntityExists,
} from "@/lib/tenant";
import { isoDateSchema } from "@/lib/validation";
import { paginated, ok, fail, handleApiError, getPagination, parseJsonBody } from "@/lib/api";
import { nextDocNumber, audit } from "@/lib/security";
import { toCents, fromCents, addMoney } from "@/lib/money";
import { z } from "zod";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requirePermission("invoices.manage");
    const { page, pageSize, offset } = getPagination(req.nextUrl);
    const scopedBranchId = getEffectiveBranchId(ctx);
    const conds = [eq(invoices.organizationId, ctx.organizationId)];
    if (scopedBranchId) conds.push(eq(invoices.branchId, scopedBranchId));
    const where = and(...conds);
    const rows = await db.select().from(invoices).where(where).orderBy(desc(invoices.createdAt)).limit(pageSize).offset(offset);
    const [t] = await db.select({ c: count() }).from(invoices).where(where);
    return paginated(rows, Number(t?.c || 0), page, pageSize);
  } catch (e) {
    return handleApiError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requirePermission("invoices.manage");
    const body = await parseJsonBody(req);
    const input = z
      .object({
        tenantId: z.string().uuid().optional().nullable(),
        leaseId: z.string().uuid().optional().nullable(),
        amount: z.coerce.number().positive(),
        taxAmount: z.coerce.number().min(0).default(0),
        dueDate: isoDateSchema,
        notes: z.string().trim().max(2000).optional(),
        branchId: z.string().uuid().optional().nullable(),
      })
      .parse(body);

    if (input.tenantId) await assertOrgEntityExists(ctx.organizationId, "tenant", input.tenantId, ctx);
    if (input.leaseId) await assertOrgEntityExists(ctx.organizationId, "lease", input.leaseId, ctx);
    if (input.tenantId && input.leaseId) {
      const [lease] = await db
        .select({ tenantId: leases.tenantId })
        .from(leases)
        .where(and(eq(leases.id, input.leaseId), eq(leases.organizationId, ctx.organizationId)))
        .limit(1);
      if (!lease || lease.tenantId !== input.tenantId) {
        return fail("INVALID_RELATION", "المستأجر لا يتطابق مع عقد الفاتورة", 422);
      }
    }
    const branchId = await resolveBranchIdForWrite(ctx, input.branchId);

    const amountStr = fromCents(toCents(input.amount));
    const taxStr = fromCents(toCents(input.taxAmount));
    const totalStr = addMoney(amountStr, taxStr);

    const [row] = await db
      .insert(invoices)
      .values({
        organizationId: ctx.organizationId,
        branchId,
        invoiceNumber: nextDocNumber("INV"),
        tenantId: input.tenantId || null,
        leaseId: input.leaseId || null,
        amount: amountStr,
        taxAmount: taxStr,
        total: totalStr,
        dueDate: input.dueDate,
        notes: input.notes || null,
      })
      .returning();

    await audit({
      organizationId: ctx.organizationId,
      userId: ctx.membership.userId,
      action: "invoice.create",
      entityType: "invoice",
      entityId: row.id,
      newValues: row,
    });
    return ok(row, null, 201);
  } catch (e) {
    return handleApiError(e);
  }
}
