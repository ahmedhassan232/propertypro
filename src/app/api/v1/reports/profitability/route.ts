import { NextRequest } from "next/server";
import { and, eq, gte, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { payments, expenses, properties } from "@/db/schema";
import { requirePermission, getEffectiveBranchId } from "@/lib/tenant";
import { ok, fail, handleApiError } from "@/lib/api";
import { toCents } from "@/lib/money";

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
      .select({ propertyId: payments.propertyId, total: sql<string>`coalesce(sum(${payments.amount}),0)` })
      .from(payments)
      .where(and(...revConds))
      .groupBy(payments.propertyId);

    const expConds = [eq(expenses.organizationId, ctx.organizationId), gte(expenses.date, fromIso), lte(expenses.date, toIso)];
    if (scopedBranchId) expConds.push(eq(expenses.branchId, scopedBranchId));

    const exp = await db
      .select({ propertyId: expenses.propertyId, total: sql<string>`coalesce(sum(${expenses.amount}),0)` })
      .from(expenses)
      .where(and(...expConds))
      .groupBy(expenses.propertyId);

    const propWhere = scopedBranchId
      ? and(eq(properties.organizationId, ctx.organizationId), eq(properties.branchId, scopedBranchId))
      : eq(properties.organizationId, ctx.organizationId);
    const props = await db.select().from(properties).where(propWhere).limit(200);

    const revMap = new Map<string, number>();
    const expMap = new Map<string, number>();
    const propIds = new Set<string>();

    for (const r of rev) {
      const key = r.propertyId ?? "__unassigned__";
      revMap.set(key, toCents(r.total));
      propIds.add(key);
    }
    for (const e of exp) {
      const key = e.propertyId ?? "__unassigned__";
      expMap.set(key, toCents(e.total));
      propIds.add(key);
    }

    const rows = Array.from(propIds).map((key) => {
      const propertyId = key === "__unassigned__" ? null : key;
      const p = propertyId ? props.find((x) => x.id === propertyId) : null;
      const revCents = revMap.get(key) ?? 0;
      const expCents = expMap.get(key) ?? 0;
      return {
        propertyId,
        propertyName: p?.nameAr || "غير مرتبط بعقار",
        revenue: revCents / 100,
        expenses: expCents / 100,
        profit: (revCents - expCents) / 100,
      };
    });

    return ok(rows);
  } catch (e) {
    return handleApiError(e);
  }
}
