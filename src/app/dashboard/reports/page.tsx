import { requirePermission, getEffectiveBranchId } from "@/lib/tenant";
import { hasPermission } from "@/lib/permissions";
import { getDashboardMetrics } from "@/lib/dashboard";
import { PageHeader, Card } from "@/components/ui";
import { formatEGP } from "@/lib/egypt";
import { db } from "@/db";
import { payments, expenses, units } from "@/db/schema";
import { and, eq, sql, count } from "drizzle-orm";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const ctx = await requirePermission("reports.view");
  const branchId = getEffectiveBranchId(ctx);
  const canExport = hasPermission(ctx.role, "reports.export");

  const payWhere = branchId
    ? and(eq(payments.organizationId, ctx.organizationId), eq(payments.direction, "in"), eq(payments.status, "completed"), eq(payments.branchId, branchId))
    : and(eq(payments.organizationId, ctx.organizationId), eq(payments.direction, "in"), eq(payments.status, "completed"));
  const expWhere = branchId
    ? and(eq(expenses.organizationId, ctx.organizationId), eq(expenses.branchId, branchId))
    : eq(expenses.organizationId, ctx.organizationId);
  const unitWhere = branchId
    ? and(eq(units.organizationId, ctx.organizationId), eq(units.branchId, branchId))
    : eq(units.organizationId, ctx.organizationId);

  const [m, revByMethod, expByCat, unitByStatus] = await Promise.all([
    getDashboardMetrics(ctx.organizationId, branchId),
    db.select({ method: payments.method, total: sql<string>`coalesce(sum(${payments.amount}),0)`, c: count() }).from(payments).where(payWhere).groupBy(payments.method),
    db.select({ cat: expenses.category, total: sql<string>`coalesce(sum(${expenses.amount}),0)` }).from(expenses).where(expWhere).groupBy(expenses.category),
    db.select({ status: units.status, c: count() }).from(units).where(unitWhere).groupBy(units.status),
  ]);

  return (
    <div>
      <PageHeader title="التقارير والتحليلات" subtitle="كل الأرقام من بيانات شركتك الفعلية — مع تصدير CSV" />
      <div className="grid gap-4 md:grid-cols-4">
        <Card><p className="text-xs text-slate-500">الإشغال</p><p className="text-2xl font-extrabold">{m.occupancyRate}%</p></Card>
        <Card><p className="text-xs text-slate-500">إيراد الشهر</p><p className="text-2xl font-extrabold">{formatEGP(m.monthlyRevenue)}</p></Card>
        <Card><p className="text-xs text-slate-500">مصروف الشهر</p><p className="text-2xl font-extrabold">{formatEGP(m.monthlyExpenses)}</p></Card>
        <Card><p className="text-xs text-slate-500">الصافي التشغيلي</p><p className="text-2xl font-extrabold">{formatEGP(m.netIncome)}</p></Card>
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card>
          <h3 className="font-extrabold">التحصيل حسب الطريقة</h3>
          <div className="mt-3 space-y-2 text-sm">
            {revByMethod.length === 0 ? <p className="text-slate-400">لا بيانات.</p> : revByMethod.map((r) => (
              <div key={r.method} className="flex justify-between rounded-xl bg-slate-50 px-3 py-2"><span className="font-bold">{r.method} ({r.c})</span><span className="font-extrabold">{formatEGP(r.total)}</span></div>
            ))}
          </div>
        </Card>
        <Card>
          <h3 className="font-extrabold">المصروفات حسب الفئة</h3>
          <div className="mt-3 space-y-2 text-sm">
            {expByCat.length === 0 ? <p className="text-slate-400">لا بيانات.</p> : expByCat.map((r) => (
              <div key={r.cat} className="flex justify-between rounded-xl bg-slate-50 px-3 py-2"><span className="font-bold">{r.cat}</span><span className="font-extrabold">{formatEGP(r.total)}</span></div>
            ))}
          </div>
        </Card>
        <Card>
          <h3 className="font-extrabold">الوحدات حسب الحالة</h3>
          <div className="mt-3 space-y-2 text-sm">
            {unitByStatus.map((r) => (
              <div key={r.status} className="flex justify-between rounded-xl bg-slate-50 px-3 py-2"><span className="font-bold">{r.status}</span><span className="font-extrabold">{String(r.c)}</span></div>
            ))}
          </div>
        </Card>
        <Card>
          <h3 className="font-extrabold">تصدير</h3>
          <p className="mt-1 text-sm text-slate-500">صدّر بياناتك الحية بصيغة CSV للتحليل الخارجي.</p>
          {canExport ? (
            <div className="mt-3 flex flex-wrap gap-2">
              <Link href="/api/v1/reports/export?type=payments" className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white">مدفوعات CSV</Link>
              <Link href="/api/v1/reports/export?type=expenses" className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white">مصروفات CSV</Link>
              <Link href="/api/v1/reports/export?type=leases" className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white">عقود CSV</Link>
              <Link href="/api/v1/reports/export?type=units" className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white">وحدات CSV</Link>
            </div>
          ) : (
            <p className="mt-3 text-xs font-bold text-amber-700">تصدير التقارير متاح للأدوار المالية والإدارية فقط.</p>
          )}
          <p className="mt-3 text-[11px] text-slate-400">التقارير حساسة للصلاحية: تعرض فقط نطاق مؤسستك وفرعك المصرح.</p>
        </Card>
      </div>
    </div>
  );
}
