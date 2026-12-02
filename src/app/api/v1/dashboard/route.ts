import { requireOrganization, getEffectiveBranchId } from "@/lib/tenant";
import { getDashboardMetrics, getRevenueSeries, getRecentPayments } from "@/lib/dashboard";
import { ok, handleApiError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const ctx = await requireOrganization();
    const scopedBranchId = getEffectiveBranchId(ctx);
    const [metrics, series, recent] = await Promise.all([
      getDashboardMetrics(ctx.organizationId, scopedBranchId),
      getRevenueSeries(ctx.organizationId, 6, scopedBranchId),
      getRecentPayments(ctx.organizationId, 8, scopedBranchId),
    ]);
    return ok({ metrics, series, recent });
  } catch (e) {
    return handleApiError(e);
  }
}
