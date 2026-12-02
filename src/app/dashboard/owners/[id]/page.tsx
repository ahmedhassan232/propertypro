import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { owners, properties, leases, ownerPayouts } from "@/db/schema";
import { requirePermission, getEffectiveBranchId } from "@/lib/tenant";
import { isValidUuid } from "@/lib/api";
import { PageHeader, Card, DataTable, Badge } from "@/components/ui";
import { formatEGP } from "@/lib/egypt";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function OwnerProfile({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await requirePermission("owners.view");
  const { id } = await params;
  if (!isValidUuid(id)) {
    return <div className="rounded-2xl bg-white p-10 text-center font-bold">غير موجود.</div>;
  }
  const rows = await db.select().from(owners).where(and(eq(owners.id, id), eq(owners.organizationId, ctx.organizationId))).limit(1);
  const o = rows[0];
  const scopedBranchId = getEffectiveBranchId(ctx);
  if (!o || (scopedBranchId && o.branchId !== scopedBranchId)) {
    return <div className="rounded-2xl bg-white p-10 text-center font-bold">غير موجود أو لا تملك صلاحية الوصول.</div>;
  }
  const [props, ls, pays] = await Promise.all([
    db.select().from(properties).where(and(eq(properties.primaryOwnerId, id), eq(properties.organizationId, ctx.organizationId))).limit(20),
    db.select().from(leases).where(and(eq(leases.ownerId, id), eq(leases.organizationId, ctx.organizationId))).limit(20),
    db.select().from(ownerPayouts).where(and(eq(ownerPayouts.ownerId, id), eq(ownerPayouts.organizationId, ctx.organizationId))).limit(20),
  ]);
  const canSeeBank = ["owner", "admin", "financial_manager", "accountant"].includes(ctx.role);

  return (
    <div>
      <PageHeader title={o.fullName} subtitle={`${o.phone} • ${o.type === "company" ? "شركة" : "فرد"} • عمولة ${o.commissionPct}%`} back="/dashboard/owners" />
      <div className="grid gap-4 md:grid-cols-3">
        <Card><p className="text-xs text-slate-500">العقارات</p><p className="text-2xl font-extrabold">{props.length}</p></Card>
        <Card><p className="text-xs text-slate-500">العقود</p><p className="text-2xl font-extrabold">{ls.length}</p></Card>
        <Card><p className="text-xs text-slate-500">المدفوعات</p><p className="text-2xl font-extrabold">{pays.length}</p></Card>
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card>
          <h3 className="font-extrabold">بيانات التواصل {canSeeBank ? "" : "(مقيدة)"}</h3>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-slate-500">الهاتف</dt><dd className="font-bold" dir="ltr">{o.phone}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">البريد</dt><dd dir="ltr">{o.email || "—"}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">الهوية</dt><dd>{canSeeBank ? o.nationalId || "—" : "••• (صلاحية مقيدة)"}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">البنك</dt><dd>{canSeeBank ? `${o.bankName || "—"} • ${o.bankAccount || "—"}` : "••• (صلاحية مقيدة)"}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">العنوان</dt><dd>{o.address || "—"}</dd></div>
          </dl>
        </Card>
        <Card>
          <h3 className="font-extrabold">عقارات المالك</h3>
          <div className="mt-2 space-y-2">
            {props.length === 0 ? <p className="text-sm text-slate-400">لا عقارات مرتبطة.</p> : props.map((p) => (
              <Link key={p.id} href={`/dashboard/properties/${p.id}`} className="flex justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm hover:bg-slate-100"><span className="font-bold">{p.nameAr}</span><span className="text-xs text-slate-500">{p.code}</span></Link>
            ))}
          </div>
        </Card>
      </div>
      <Card className="mt-4">
        <h3 className="font-extrabold">العقود والمدفوعات</h3>
        <div className="mt-3">
          <DataTable columns={["العقد", "المستأجر", "الإيجار", "الحالة"]} rows={ls}
            emptyTitle="لا عقود" emptyBody=""
            renderRow={(l) => (
              <tr key={l.id}><td className="px-4 py-2.5 font-bold">{l.contractNumber}</td><td className="px-4 py-2.5" dir="ltr">{l.tenantId.slice(0, 8)}…</td><td className="px-4 py-2.5 font-bold text-teal-700">{formatEGP(l.monthlyRent)}</td><td className="px-4 py-2.5"><Badge>{l.status}</Badge></td></tr>
            )} />
        </div>
      </Card>
    </div>
  );
}
