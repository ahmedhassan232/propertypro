import { NextRequest } from "next/server";
import { and, eq, ilike, or, count, desc } from "drizzle-orm";
import { db } from "@/db";
import { properties } from "@/db/schema";
import {
  requirePermission,
  getEffectiveBranchId,
  resolveBranchIdForWrite,
  assertOrgEntityExists,
} from "@/lib/tenant";
import { propertySchema } from "@/lib/validation";
import { ok, fail, paginated, handleApiError, getPagination, parseJsonBody } from "@/lib/api";
import { checkLimit } from "@/lib/subscriptions";
import { audit } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requirePermission("properties.view");
    const { page, pageSize, offset } = getPagination(req.nextUrl);
    const q = req.nextUrl.searchParams.get("q") || "";
    const gov = req.nextUrl.searchParams.get("governorate") || "";
    const type = req.nextUrl.searchParams.get("type") || "";
    const scopedBranchId = getEffectiveBranchId(ctx);

    const conds = [eq(properties.organizationId, ctx.organizationId)];
    if (scopedBranchId) conds.push(eq(properties.branchId, scopedBranchId));
    if (q) {
      const searchCond = or(
        ilike(properties.nameAr, `%${q}%`),
        ilike(properties.code, `%${q}%`),
        ilike(properties.city, `%${q}%`)
      );
      if (searchCond) conds.push(searchCond);
    }
    if (gov) conds.push(eq(properties.governorate, gov));
    if (type) conds.push(eq(properties.type, type));
    const where = and(...conds);
    const rows = await db
      .select()
      .from(properties)
      .where(where)
      .orderBy(desc(properties.createdAt))
      .limit(pageSize)
      .offset(offset);
    const [t] = await db.select({ c: count() }).from(properties).where(where);
    return paginated(rows, Number(t?.c || 0), page, pageSize);
  } catch (e) {
    return handleApiError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requirePermission("properties.create");
    const body = await parseJsonBody(req);
    const input = propertySchema.parse(body);

    const lim = await checkLimit(ctx.organizationId, "properties");
    if (!lim.allowed) {
      return fail("PLAN_LIMIT", `تجاوزت حد العقارات (${lim.used}/${lim.max}) — رقِّ خطتك`, 403);
    }

    const branchId = await resolveBranchIdForWrite(ctx, input.branchId);
    if (input.primaryOwnerId) {
      await assertOrgEntityExists(ctx.organizationId, "owner", input.primaryOwnerId, ctx);
    }

    const ex = await db
      .select({ id: properties.id })
      .from(properties)
      .where(and(eq(properties.organizationId, ctx.organizationId), eq(properties.code, input.code)))
      .limit(1);
    if (ex.length) return fail("CODE_TAKEN", "كود العقار مستخدم مسبقاً", 409);

    const [row] = await db
      .insert(properties)
      .values({
        organizationId: ctx.organizationId,
        branchId,
        code: input.code,
        nameAr: input.nameAr,
        nameEn: input.nameEn || null,
        type: input.type,
        purpose: input.purpose,
        status: input.status,
        description: input.description || null,
        governorate: input.governorate,
        city: input.city,
        district: input.district || null,
        street: input.street || null,
        buildingNo: input.buildingNo || null,
        constructionYear: input.constructionYear || null,
        floors: input.floors,
        primaryOwnerId: input.primaryOwnerId || null,
        createdBy: ctx.membership.userId,
      })
      .returning();

    await audit({
      organizationId: ctx.organizationId,
      userId: ctx.membership.userId,
      action: "property.create",
      entityType: "property",
      entityId: row.id,
      newValues: row,
    });
    return ok(row, null, 201);
  } catch (e) {
    return handleApiError(e);
  }
}
