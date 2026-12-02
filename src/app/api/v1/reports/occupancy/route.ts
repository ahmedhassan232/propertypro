import { and, eq, count } from "drizzle-orm";
import { db } from "@/db";
import { units } from "@/db/schema";
import { requirePermission, getEffectiveBranchId } from "@/lib/tenant";
import { ok, handleApiError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const ctx = await requirePermission("reports.view");
    const scopedBranchId = getEffectiveBranchId(ctx);
    const where = scopedBranchId
      ? and(eq(units.organizationId, ctx.organizationId), eq(units.branchId, scopedBranchId))
      : eq(units.organizationId, ctx.organizationId);

    const rows = await db.select({ status: units.status, c: count() }).from(units).where(where).groupBy(units.status);
    const by: Record<string, number> = {};
    for (const r of rows) by[r.status] = Number(r.c);
    const total = Object.values(by).reduce((a, b) => a + b, 0);
    const occupied = by.occupied || 0;
    return ok({ byStatus: by, total, occupied, rate: total ? Math.round((occupied / total) * 1000) / 10 : 0 });
  } catch (e) {
    return handleApiError(e);
  }
}
