import { NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { payments, expenses, leases, units } from "@/db/schema";
import { requirePermission, getEffectiveBranchId } from "@/lib/tenant";
import { fail, handleApiError } from "@/lib/api";

export const dynamic = "force-dynamic";

function sanitizeCsvCell(v: unknown): string {
  const s = String(v ?? "");
  // Guard against CSV formula injection in Excel/Sheets
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

function toCSV(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]);
  return [cols.join(","), ...rows.map((r) => cols.map((c) => sanitizeCsvCell(r[c])).join(","))].join("\n");
}

const ALLOWED_TYPES = new Set(["payments", "expenses", "leases", "units"]);

export async function GET(req: NextRequest) {
  try {
    const ctx = await requirePermission("reports.export");
    const type = req.nextUrl.searchParams.get("type") || "payments";
    if (!ALLOWED_TYPES.has(type)) {
      return fail("VALIDATION", "نوع التصدير غير صالح", 422);
    }
    const scopedBranchId = getEffectiveBranchId(ctx);

    let rows: Record<string, unknown>[] = [];
    if (type === "payments") {
      const where = scopedBranchId
        ? and(eq(payments.organizationId, ctx.organizationId), eq(payments.branchId, scopedBranchId))
        : eq(payments.organizationId, ctx.organizationId);
      rows = (await db.select().from(payments).where(where).limit(1000)) as Record<string, unknown>[];
    } else if (type === "expenses") {
      const where = scopedBranchId
        ? and(eq(expenses.organizationId, ctx.organizationId), eq(expenses.branchId, scopedBranchId))
        : eq(expenses.organizationId, ctx.organizationId);
      rows = (await db.select().from(expenses).where(where).limit(1000)) as Record<string, unknown>[];
    } else if (type === "leases") {
      const where = scopedBranchId
        ? and(eq(leases.organizationId, ctx.organizationId), eq(leases.branchId, scopedBranchId))
        : eq(leases.organizationId, ctx.organizationId);
      rows = (await db.select().from(leases).where(where).limit(1000)) as Record<string, unknown>[];
    } else {
      const where = scopedBranchId
        ? and(eq(units.organizationId, ctx.organizationId), eq(units.branchId, scopedBranchId))
        : eq(units.organizationId, ctx.organizationId);
      rows = (await db.select().from(units).where(where).limit(1000)) as Record<string, unknown>[];
    }

    const csv = toCSV(rows);
    return new Response("\uFEFF" + csv, {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="${type}.csv"`,
      },
    });
  } catch (e) {
    return handleApiError(e);
  }
}
