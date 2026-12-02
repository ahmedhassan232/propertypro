import { Building2, LayoutGrid, Percent, Wallet, AlertCircle, Wrench, Magnet, FileSignature, Banknote, TrendingUp } from "lucide-react";
import { requireOrganization, getEffectiveBranchId } from "@/lib/tenant";
import { getDashboardMetrics, getRevenueSeries, getRecentPayments, getSoonExpiringLeases } from "@/lib/dashboard";
import { Card, StatCard, PageHeader, Badge, EmptyState } from "@/components/ui";
import { RevenueChart, OccupancyDonut } from "@/components/charts";
import { formatEGP, formatDateEG } from "@/lib/egypt";
import Link from "next/link";
import { db } from "@/db";
import { maintenanceRequests, leads } from "@/db/schema";
import { and, eq, desc } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const ctx = await requireOrganization();
  const branchId = getEffectiveBranchId(ctx);

  const maintWhere = branchId
    ? and(eq(maintenanceRequests.organizationId, ctx.organizationId), eq(maintenanceRequests.branchId, branchId))
    : eq(maintenanceRequests.organizationId, ctx.organizationId);
  const leadsWhere = branchId
    ? and(eq(leads.organizationId, ctx.organizationId), eq(leads.branchId, branchId))
    : eq(leads.organizationId, ctx.organizationId);

  const [metrics, series, recent, soonExpiring, openMaint, freshLeads] = await Promise.all([
    getDashboardMetrics(ctx.organizationId, branchId),
    getRevenueSeries(ctx.organizationId, 6, branchId),
    getRecentPayments(ctx.organizationId, 6, branchId),
    getSoonExpiringLeases(ctx.organizationId, 30, 5, branchId),
    db.select().from(maintenanceRequests).where(maintWhere).orderBy(desc(maintenanceRequests.createdAt)).limit(5),
    db.select().from(leads).where(leadsWhere).orderBy(desc(leads.createdAt)).limit(5),
  ]);

  const openMaintFiltered = openMaint.filter((m) => !["completed", "closed"].includes(m.status)).slice(0, 5);
  const isEmpty = metrics.totalProperties === 0 && metrics.totalUnits === 0;

  return (
    <div>
      <PageHeader
        title={`أهلاً، لوحة ${ctx.organization.nameAr}`}
        subtitle="مؤشرات حقيقية محسوبة من قاعدة بيانات شركتك — بتوقيت Africa/Cairo"
        action={
          <>
            <Link href="/dashboard/properties/new" className="rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-800">+ عقار جديد</Link>
            <Link href="/dashboard/leases/new" className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold hover:bg-slate-50">+ عقد إيجار</Link>
          </>
        }
      />

      {isEmpty && (
        <div className="mb-5 rounded-2xl border border-teal-200 bg-teal-50 p-5 text-sm leading-8 text-teal-900">
          <b>ابدأ في 3 خطوات:</b> 1) أضف عقارك الأول ← 2) أضف وحداته ← 3) سجّل مالكاً ومستأجراً ثم أنشئ عقد الإيجار. كل المؤشرات أدناه ستُحسب تلقائياً من بياناتك — لا نعرض أي أرقام وهمية.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="إجمالي العقارات" value={String(metrics.totalProperties)} icon={<Building2 className="size-5" />} tone="teal" />
        <StatCard label="إجمالي الوحدات" value={String(metrics.totalUnits)} hint={`مشغولة ${metrics.occupiedUnits} • شاغرة ${metrics.vacantUnits}`} icon={<LayoutGrid className="size-5" />} tone="indigo" />
        <StatCard label="نسبة الإشغال" value={`${metrics.occupancyRate}%`} hint="مشغولة ÷ إجمالي × 100" icon={<Percent className="size-5" />} tone="emerald" />
        <StatCard label="عقود نشطة" value={String(metrics.activeLeases)} hint={`تنتهي خلال 30 يوم: ${metrics.expiringLeases}`} icon={<FileSignature className="size-5" />} tone="slate" />
        <StatCard label="إيراد الشهر" value={formatEGP(metrics.monthlyRevenue)} hint="مدفوعات completed فقط" icon={<Wallet className="size-5" />} tone="emerald" />
        <StatCard label="مستحقات قائمة" value={formatEGP(metrics.outstanding)} hint="جداول مستحقة − مدفوع" icon={<AlertCircle className="size-5" />} tone="amber" />
        <StatCard label="مصروف الشهر" value={formatEGP(metrics.monthlyExpenses)} icon={<Banknote className="size-5" />} tone="rose" />
        <StatCard label="صافي التشغيل" value={formatEGP(metrics.netIncome)} hint="إيراد − مصروف" icon={<TrendingUp className="size-5" />} tone="teal" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-extrabold">الإيراد الشهري (آخر 6 أشهر)</h2>
            <Link href="/dashboard/reports" className="text-xs font-bold text-teal-700">كل التقارير ←</Link>
          </div>
          <RevenueChart data={series} />
        </Card>
        <Card>
          <h2 className="mb-3 font-extrabold">توزيع الإشغال</h2>
          <OccupancyDonut occupied={metrics.occupiedUnits} vacant={metrics.vacantUnits} reserved={metrics.reservedUnits} />
          <div className="mt-4 grid grid-cols-2 gap-2 text-center text-sm">
            <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">صيانة مفتوحة</p><p className="flex items-center justify-center gap-1 font-extrabold"><Wrench className="size-4" />{metrics.openMaintenance}</p></div>
            <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">عملاء جدد/30 يوم</p><p className="flex items-center justify-center gap-1 font-extrabold"><Magnet className="size-4" />{metrics.newLeads}</p></div>
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card>
          <h3 className="font-extrabold">عقود تنتهي قريباً</h3>
          <div className="mt-3 space-y-2">
            {soonExpiring.length === 0 ? <p className="text-sm text-slate-400">لا توجد عقود تنتهي خلال 30 يوماً.</p> :
              soonExpiring.map((l) => (
                <Link key={l.id} href={`/dashboard/leases/${l.id}`} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 text-sm hover:bg-slate-100">
                  <span className="font-bold">{l.contractNumber}</span>
                  <span className="text-xs text-slate-500">{formatDateEG(l.endDate)}</span>
                </Link>
              ))}
          </div>
        </Card>
        <Card>
          <h3 className="font-extrabold">أحدث المدفوعات</h3>
          <div className="mt-3 space-y-2">
            {recent.length === 0 ? <p className="text-sm text-slate-400">لا مدفوعات بعد.</p> :
              recent.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 text-sm">
                  <span className="font-bold">{p.paymentNumber}</span>
                  <span className="font-extrabold text-teal-700">{formatEGP(p.amount)}</span>
                </div>
              ))}
          </div>
        </Card>
        <Card>
          <h3 className="font-extrabold">صيانة تحتاج متابعة</h3>
          <div className="mt-3 space-y-2">
            {openMaintFiltered.length === 0 ? <p className="text-sm text-slate-400">لا طلبات مفتوحة.</p> :
              openMaintFiltered.map((m) => (
                <Link key={m.id} href="/dashboard/maintenance" className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 text-sm hover:bg-slate-100">
                  <span className="font-bold">{m.title}</span>
                  <Badge tone={m.priority === "urgent" ? "rose" : m.priority === "high" ? "orange" : "amber"}>{m.status}</Badge>
                </Link>
              ))}
          </div>
        </Card>
      </div>

      {freshLeads.length > 0 && (
        <Card className="mt-4">
          <h3 className="font-extrabold">أحدث العملاء المحتملين</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {freshLeads.map((l) => (
              <Link key={l.id} href="/dashboard/leads" className="rounded-xl bg-slate-50 px-3 py-2 text-sm font-bold hover:bg-slate-100">{l.fullName} • {l.phone}</Link>
            ))}
          </div>
        </Card>
      )}

      {isEmpty && <div className="mt-4"><EmptyState title="لوحتك فارغة لأن شركتك جديدة" body="أضف عقارك الأول وستبدأ المؤشرات والرسوم بالظهور تلقائياً من بياناتك الحقيقية." action={<Link href="/dashboard/properties/new" className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white">إضافة عقار</Link>} /></div>}
    </div>
  );
}
