import Link from "next/link";
import { and, eq, desc } from "drizzle-orm";
import { db } from "@/db";
import { leases } from "@/db/schema";
import { requirePermission, getEffectiveBranchId } from "@/lib/tenant";
import { PageHeader, DataTable, Badge } from "@/components/ui";
import { formatEGP, formatDateEG } from "@/lib/egypt";

export const dynamic = "force-dynamic";

export default async function LeasesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const ctx = await requirePermission("leases.view");
  const sp = await searchParams;
  const scopedBranchId = getEffectiveBranchId(ctx);
  const conds = [eq(leases.organizationId, ctx.organizationId)];
  if (scopedBranchId) conds.push(eq(leases.branchId, scopedBranchId));
  if (sp.status) conds.push(eq(leases.status, sp.status));
  const rows = await db.select().from(leases).where(and(...conds)).orderBy(desc(leases.createdAt)).limit(100);
  return (
    <div>
      <PageHeader title="عقود الإيجار" subtitle="دورة: مسودة → مراجعة → اعتماد → نشط → تجديد/إنهاء — بسجل اعتمادات" action={<Link href="/dashboard/leases/new" className="rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white">+ عقد جديد</Link>} />
      <div className="mb-4 flex flex-wrap gap-2 text-sm">
        {[["", "الكل"], ["draft", "مسودة"], ["review", "مراجعة"], ["approved", "معتمد"], ["active", "نشط"], ["terminated", "منتهي"]].map(([v, l]) => (
          <Link key={v} href={v ? `/dashboard/leases?status=${v}` : "/dashboard/leases"} className={`rounded-lg px-3 py-1.5 font-bold ${sp.status === v || (!sp.status && !v) ? "bg-slate-900 text-white" : "bg-white border text-slate-600"}`}>{l}</Link>
        ))}
      </div>
      <DataTable columns={["رقم العقد", "الإيجار", "الفترة", "الحالة", ""]} rows={rows}
        emptyTitle="لا عقود بعد" emptyBody="أنشئ عقد إيجار وسيُولّد جدول السداد الشهري تلقائياً."
        renderRow={(l) => (
          <tr key={l.id} className="hover:bg-slate-50">
            <td className="px-4 py-3 font-bold" dir="ltr">{l.contractNumber}</td>
            <td className="px-4 py-3 font-bold text-teal-700">{formatEGP(l.monthlyRent)}</td>
            <td className="px-4 py-3 text-xs">{formatDateEG(l.startDate)} → {formatDateEG(l.endDate)}</td>
            <td className="px-4 py-3"><Badge tone={l.status === "active" ? "emerald" : l.status === "terminated" ? "rose" : "amber"}>{l.status}</Badge></td>
            <td className="px-4 py-3"><Link href={`/dashboard/leases/${l.id}`} className="font-bold text-teal-700">التفاصيل ←</Link></td>
          </tr>
        )} />
    </div>
  );
}
