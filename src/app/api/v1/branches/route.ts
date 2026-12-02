import { NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { branches } from "@/db/schema";
import { requireOrganization, requirePermission, getEffectiveBranchId } from "@/lib/tenant";
import { ok, fail, handleApiError, parseJsonBody } from "@/lib/api";
import { checkLimit } from "@/lib/subscriptions";
import { audit } from "@/lib/security";
import { z } from "zod";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const ctx = await requireOrganization();
    const scopedBranchId = getEffectiveBranchId(ctx);
    const conds = [eq(branches.organizationId, ctx.organizationId)];
    if (scopedBranchId) conds.push(eq(branches.id, scopedBranchId));
    const rows = await db.select().from(branches).where(and(...conds));
    return ok(rows);
  } catch (e) {
    return handleApiError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requirePermission("branches.manage");
    const body = await parseJsonBody(req);
    const input = z
      .object({
        nameAr: z.string().trim().min(2).max(200),
        nameEn: z.string().trim().max(200).optional(),
        code: z.string().trim().min(1).max(32),
        city: z.string().trim().max(120).optional(),
        governorate: z.string().trim().max(120).optional(),
        address: z.string().trim().max(500).optional(),
        phone: z.string().trim().max(30).optional(),
      })
      .parse(body);

    const lim = await checkLimit(ctx.organizationId, "branches");
    if (!lim.allowed) {
      return fail("PLAN_LIMIT", `تجاوزت حد الفروع (${lim.used}/${lim.max}) — رقِّ خطتك`, 403);
    }

    const ex = await db
      .select({ id: branches.id })
      .from(branches)
      .where(and(eq(branches.organizationId, ctx.organizationId), eq(branches.code, input.code)))
      .limit(1);
    if (ex.length) return fail("CODE_TAKEN", "كود الفرع مستخدم", 409);

    const [b] = await db.insert(branches).values({ organizationId: ctx.organizationId, ...input }).returning();
    await audit({
      organizationId: ctx.organizationId,
      userId: ctx.membership.userId,
      action: "branch.create",
      entityType: "branch",
      entityId: b.id,
      newValues: b,
    });
    return ok(b, null, 201);
  } catch (e) {
    return handleApiError(e);
  }
}
