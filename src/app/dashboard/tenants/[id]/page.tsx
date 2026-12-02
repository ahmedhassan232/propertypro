import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { tenants, leases, payments } from "@/db/schema";
import { requirePermission, getEffectiveBranchId } from "@/lib/tenant";
import { isValidUuid } from "@/lib/api";
import { PageHeader, Card, Badge } from "@/components/ui";
import { formatEGP } from "@/lib/egypt";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function TenantProfile({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await requirePermission("tenants.view");
  const { id } = await params;
  if (!isValidUuid(id)) {
    return <div className="rounded-2xl bg-white p-10 text-center font-bold">غير موجود.</div>;
  }
  const rows = await db.select().from(tenants).where(and(eq(tenants.id, id), eq(tenants.organizationId, ctx.organizationId))).limit(1);
  const t = rows[0];
  const scopedBranchId = getEffectiveBranchId(ctx);
  if (!t || (scopedBranchId && t.branchId !== scopedBranchId)) {
    return <div className="rounded-2xl bg-white p-10 text-center font-bold">غير موجود أو لا تملك صلاحية الوصول.</div>;
  }
  const [ls, ps] = await Promise.all([
    db.select().from(leases).where(and(eq(leases.tenantId, id), eq(leases.organizationId, ctx.organizationId))),
    db.select().from(payments).where(and(eq(payments.tenantId, id), eq(payments.organizationId, ctx.organizationId))).limit(20),
  ]);
  return (
    <div>
      <PageHeader title={t.fullName} subtitle={`${t.phone} • ${t.city || ""}`} back="/dashboard/tenants" />
      <div className="grid gap-4 md:grid-cols-3">
        <Card><p className="text-xs text-slate-500">العقود</p><p className="text-2xl font-extrabold">{ls.length}</p></Card>
        <Card><p className="text-xs text-slate-500">المدفوعات</p><p className="text-2xl font-extrabold">{ps.length}</p></Card>
        <Card><p className="text-xs text-slate-500">الرصيد</p><p className="text-2xl font-extrabold">{formatEGP(t.balance)}</p></Card>
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card>
          <h3 className="font-extrabold">العقود</h3>
          <div className="mt-2 space-y-2">
            {ls.length === 0 ? <p className="text-sm text-slate-400">لا عقود.</p> : ls.map((l) => (
              <Link key={l.id} href={`/dashboard/leases/${l.id}`} className="flex justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm hover:bg-slate-100"><span className="font-bold">{l.contractNumber}</span><Badge>{l.status}</Badge></Link>
            ))}
          </div>
        </Card>
        <Card>
          <h3 className="font-extrabold">سجل المدفوعات</h3>
          <div className="mt-2 space-y-2">
            {ps.length === 0 ? <p className="text-sm text-slate-400">لا مدفوعات.</p> : ps.map((p) => (
              <div key={p.id} className="flex justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm"><span className="font-bold">{p.paymentNumber}</span><span className="font-extrabold text-teal-700">{formatEGP(p.amount)}</span></div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
