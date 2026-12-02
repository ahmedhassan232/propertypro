import { NextRequest } from "next/server";
import { and, eq, count, desc, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { tenants } from "@/db/schema";
import { requirePermission, getEffectiveBranchId, resolveBranchIdForWrite } from "@/lib/tenant";
import { tenantSchema } from "@/lib/validation";
import { paginated, ok, handleApiError, getPagination, parseJsonBody } from "@/lib/api";
import { audit } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requirePermission("tenants.view");
    const { page, pageSize, offset } = getPagination(req.nextUrl);
    const q = req.nextUrl.searchParams.get("q") || "";
    const scopedBranchId = getEffectiveBranchId(ctx);

    const conds = [eq(tenants.organizationId, ctx.organizationId)];
    if (scopedBranchId) conds.push(eq(tenants.branchId, scopedBranchId));
    if (q) {
      const searchCond = or(ilike(tenants.fullName, `%${q}%`), ilike(tenants.phone, `%${q}%`));
      if (searchCond) conds.push(searchCond);
    }
    const where = and(...conds);
    const rows = await db.select().from(tenants).where(where).orderBy(desc(tenants.createdAt)).limit(pageSize).offset(offset);
    const [t] = await db.select({ c: count() }).from(tenants).where(where);
    return paginated(rows, Number(t?.c || 0), page, pageSize);
  } catch (e) {
    return handleApiError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requirePermission("tenants.manage");
    const body = await parseJsonBody(req);
    const input = tenantSchema.parse(body);
    const branchId = await resolveBranchIdForWrite(ctx, input.branchId);

    const [row] = await db
      .insert(tenants)
      .values({
        organizationId: ctx.organizationId,
        branchId,
        fullName: input.fullName,
        type: input.type,
        phone: input.phone,
        email: input.email ? input.email.toLowerCase() : null,
        nationalId: input.nationalId || null,
        address: input.address || null,
        city: input.city || null,
        governorate: input.governorate || null,
        notes: input.notes || null,
      })
      .returning();

    await audit({
      organizationId: ctx.organizationId,
      userId: ctx.membership.userId,
      action: "tenant.create",
      entityType: "tenant",
      entityId: row.id,
      newValues: { id: row.id, fullName: row.fullName, type: row.type },
    });
    return ok(row, null, 201);
  } catch (e) {
    return handleApiError(e);
  }
}
