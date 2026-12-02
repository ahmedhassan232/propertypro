import { NextRequest } from "next/server";
import { and, eq, count, desc } from "drizzle-orm";
import { db } from "@/db";
import { leads } from "@/db/schema";
import { requirePermission, getEffectiveBranchId, resolveBranchIdForWrite } from "@/lib/tenant";
import { leadSchema } from "@/lib/validation";
import { paginated, ok, handleApiError, getPagination, parseJsonBody } from "@/lib/api";
import { audit } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requirePermission("leads.view");
    const { page, pageSize, offset } = getPagination(req.nextUrl);
    const status = req.nextUrl.searchParams.get("status");
    const scopedBranchId = getEffectiveBranchId(ctx);

    const conds = [eq(leads.organizationId, ctx.organizationId)];
    if (scopedBranchId) conds.push(eq(leads.branchId, scopedBranchId));
    if (status) conds.push(eq(leads.status, status));
    const where = and(...conds);
    const rows = await db.select().from(leads).where(where).orderBy(desc(leads.createdAt)).limit(pageSize).offset(offset);
    const [t] = await db.select({ c: count() }).from(leads).where(where);
    return paginated(rows, Number(t?.c || 0), page, pageSize);
  } catch (e) {
    return handleApiError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requirePermission("leads.manage");
    const body = await parseJsonBody(req);
    const input = leadSchema.parse(body);
    const branchId = await resolveBranchIdForWrite(ctx, input.branchId);

    const [row] = await db
      .insert(leads)
      .values({
        organizationId: ctx.organizationId,
        branchId,
        fullName: input.fullName,
        phone: input.phone,
        email: input.email ? input.email.toLowerCase() : null,
        source: input.source,
        status: input.status,
        interestType: input.interestType,
        budgetMin: String(input.budgetMin),
        budgetMax: String(input.budgetMax),
        preferredCity: input.preferredCity || null,
        notes: input.notes || null,
        createdBy: ctx.membership.userId,
      })
      .returning();

    await audit({
      organizationId: ctx.organizationId,
      userId: ctx.membership.userId,
      action: "lead.create",
      entityType: "lead",
      entityId: row.id,
      newValues: { id: row.id, fullName: row.fullName, status: row.status },
    });
    return ok(row, null, 201);
  } catch (e) {
    return handleApiError(e);
  }
}
