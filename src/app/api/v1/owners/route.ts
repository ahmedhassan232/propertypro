import { NextRequest } from "next/server";
import { and, eq, count, desc, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { owners } from "@/db/schema";
import { requirePermission, getEffectiveBranchId, resolveBranchIdForWrite } from "@/lib/tenant";
import { ownerSchema } from "@/lib/validation";
import { paginated, ok, handleApiError, getPagination, parseJsonBody } from "@/lib/api";
import { audit } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requirePermission("owners.view");
    const { page, pageSize, offset } = getPagination(req.nextUrl);
    const q = req.nextUrl.searchParams.get("q") || "";
    const scopedBranchId = getEffectiveBranchId(ctx);

    const conds = [eq(owners.organizationId, ctx.organizationId)];
    if (scopedBranchId) conds.push(eq(owners.branchId, scopedBranchId));
    if (q) {
      const searchCond = or(ilike(owners.fullName, `%${q}%`), ilike(owners.phone, `%${q}%`));
      if (searchCond) conds.push(searchCond);
    }
    const where = and(...conds);
    const rows = await db.select().from(owners).where(where).orderBy(desc(owners.createdAt)).limit(pageSize).offset(offset);
    const [t] = await db.select({ c: count() }).from(owners).where(where);

    const canSeeBank = ["owner", "admin", "financial_manager", "accountant"].includes(ctx.role);
    const masked = rows.map((r) => {
      if (canSeeBank) return r;
      return { ...r, bankAccount: "•••", iban: "•••", nationalId: "•••" };
    });
    return paginated(masked, Number(t?.c || 0), page, pageSize);
  } catch (e) {
    return handleApiError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requirePermission("owners.manage");
    const body = await parseJsonBody(req);
    const input = ownerSchema.parse(body);
    const branchId = await resolveBranchIdForWrite(ctx, input.branchId);

    const [row] = await db
      .insert(owners)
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
        bankName: input.bankName || null,
        bankAccount: input.bankAccount || null,
        commissionPct: String(input.commissionPct),
        notes: input.notes || null,
      })
      .returning();

    await audit({
      organizationId: ctx.organizationId,
      userId: ctx.membership.userId,
      action: "owner.create",
      entityType: "owner",
      entityId: row.id,
      newValues: { id: row.id, fullName: row.fullName, type: row.type },
    });
    return ok(row, null, 201);
  } catch (e) {
    return handleApiError(e);
  }
}
