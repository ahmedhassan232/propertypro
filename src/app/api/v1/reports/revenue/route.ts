import { NextRequest } from "next/server";
import { and, eq, gte, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { payments, expenses } from "@/db/schema";
import { requirePermission, getEffectiveBranchId } from "@/lib/tenant";
import { ok, fail, handleApiError } from "@/lib/api";

export const dynamic = "force-dynamic";

function parseDateParam(raw: string | null, fallback: Date): Date | null {
  if (!raw) return fallback;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function GET(req: NextRequest) {
  try {
    const ctx = await requirePermission("reports.view");
    const scopedBranchId = getEffectiveBranchId(ctx);
    const defaultFrom = new Date(Date.now() - 90 * 24 * 3600 * 1000);
    const defaultTo = new Date();
    const fromDate = parseDateParam(req.nextUrl.searchParams.get("from"), defaultFrom);
    const toDate = parseDateParam(req.nextUrl.searchParams.get("to"), defaultTo);
    if (!fromDate || !toDate) {
      return fail("VALIDATION", "تاريخ البداية أو النهاية غير صالح", 422);
    }

    const fromIso = fromDate.toISOString().slice(0, 10);
    const toIso = toDate.toISOString().slice(0, 10);

    const revConds = [
      eq(payments.organizationId, ctx.organizationId),
      eq(payments.direction, "in"),
      eq(payments.status, "completed"),
      gte(payments.createdAt, fromDate),
      lte(payments.createdAt, toDate),
    ];
    if (scopedBranchId) revConds.push(eq(payments.branchId, scopedBranchId));

    const rev = await db
      .select({
        d: sql<string>`to_char(${payments.createdAt}, 'YYYY-MM-DD')`,
        total: sql<string>`coalesce(sum(${payments.amount}),0)`,
      })
      .from(payments)
      .where(and(...revConds))
      .groupBy(sql`to_char(${payments.createdAt}, 'YYYY-MM-DD')`)
      .orderBy(sql`to_char(${payments.createdAt}, 'YYYY-MM-DD')`);

    const expConds = [eq(expenses.organizationId, ctx.organizationId), gte(expenses.date, fromIso), lte(expenses.date, toIso)];
    if (scopedBranchId) expConds.push(eq(expenses.branchId, scopedBranchId));

    const exp = await db
      .select({ d: expenses.date, total: sql<string>`coalesce(sum(${expenses.amount}),0)` })
      .from(expenses)
      .where(and(...expConds))
      .groupBy(expenses.date)
      .orderBy(expenses.date);

    return ok({
      revenue: rev.map((r) => ({ date: r.d, total: Number(r.total) })),
      expenses: exp.map((r) => ({ date: r.d, total: Number(r.total) })),
    });
  } catch (e) {
    return handleApiError(e);
  }
}
