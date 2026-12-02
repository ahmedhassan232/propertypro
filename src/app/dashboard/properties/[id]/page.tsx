import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { properties, units, leases, maintenanceRequests, owners } from "@/db/schema";
import { requirePermission, getEffectiveBranchId } from "@/lib/tenant";
import { isValidUuid } from "@/lib/api";
import { PageHeader, Card, Badge, DataTable } from "@/components/ui";
import { formatEGP } from "@/lib/egypt";

export const dynamic = "force-dynamic";

export default async function PropertyDetail({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await requirePermission("properties.view");
  const { id } = await params;
  if (!isValidUuid(id)) {
    return <div className="rounded-2xl bg-white p-10 text-center font-bold">العقار غير موجود أو المعرف غير صالح.</div>;
  }
  const rows = await db.select().from(properties).where(and(eq(properties.id, id), eq(properties.organizationId, ctx.organizationId))).limit(1);
  const p = rows[0];
  const scopedBranchId = getEffectiveBranchId(ctx);
  if (!p || (scopedBranchId && p.branchId !== scopedBranchId)) {
    return <div className="rounded-2xl bg-white p-10 text-center font-bold">العقار غير موجود أو لا تملك صلاحية الوصول.</div>;
  }

  const [u, ls, mn] = await Promise.all([
    db.select().from(units).where(and(eq(units.propertyId, id), eq(units.organizationId, ctx.organizationId))),
    db.select().from(leases).where(and(eq(leases.propertyId, id), eq(leases.organizationId, ctx.organizationId))).limit(10),
    db.select().from(maintenanceRequests).where(and(eq(maintenanceRequests.propertyId, id), eq(maintenanceRequests.organizationId, ctx.organizationId))).limit(10),
  ]);
  let ownerName = "—";
  if (p.primaryOwnerId) {
    const o = await db.select().from(owners).where(and(eq(owners.id, p.primaryOwnerId), eq(owners.organizationId, ctx.organizationId))).limit(1);
    if (o[0]) ownerName = o[0].fullName;
  }
  const occupied = u.filter((x) => x.status === "occupied").length;

  return (
    <div>
      <PageHeader title={p.nameAr} subtitle={`${p.code} • ${p.city} — ${p.governorate} • المالك: ${ownerName}`} back="/dashboard/properties"
        action={<><Link href={`/dashboard/units/new?propertyId=${p.id}`} className="rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white">+ وحدة</Link><Link href="/dashboard/properties" className="rounded-xl border bg-white px-4 py-2.5 text-sm font-bold">القائمة</Link></>} />
      <div className="grid gap-4 md:grid-cols-4">
        {[["الوحدات", String(u.length)], ["مشغولة", String(occupied)], ["النوع", p.type], ["الحالة", p.status]].map(([k, v]) => (
          <Card key={k}><p className="text-xs text-slate-500">{k}</p><p className="mt-1 text-xl font-extrabold">{v}</p></Card>
        ))}
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card>
          <h3 className="font-extrabold">الوحدات ({u.length})</h3>
          <div className="mt-3">
            <DataTable columns={["الوحدة", "المساحة", "الإيجار", "الحالة"]} rows={u}
              emptyTitle="لا وحدات بعد" emptyBody="أضف أول وحدة لهذا العقار."
              renderRow={(x) => (
                <tr key={x.id}><td className="px-4 py-2.5 font-bold">{x.unitNumber} • دور {x.floor}</td><td className="px-4 py-2.5">{x.area} م²</td><td className="px-4 py-2.5 font-bold text-teal-700">{formatEGP(x.rentPrice)}</td><td className="px-4 py-2.5"><Badge tone={x.status === "occupied" ? "emerald" : x.status === "vacant" ? "amber" : "indigo"}>{x.status}</Badge></td></tr>
              )} />
          </div>
        </Card>
        <div className="space-y-4">
          <Card>
            <h3 className="font-extrabold">العقود ({ls.length})</h3>
            <div className="mt-2 space-y-2">
              {ls.length === 0 ? <p className="text-sm text-slate-400">لا عقود.</p> : ls.map((l) => (
                <Link key={l.id} href={`/dashboard/leases/${l.id}`} className="flex justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm hover:bg-slate-100"><span className="font-bold">{l.contractNumber}</span><Badge>{l.status}</Badge></Link>
              ))}
            </div>
          </Card>
          <Card>
            <h3 className="font-extrabold">الصيانة ({mn.length})</h3>
            <div className="mt-2 space-y-2">
              {mn.length === 0 ? <p className="text-sm text-slate-400">لا طلبات.</p> : mn.map((m) => (
                <div key={m.id} className="flex justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm"><span className="font-bold">{m.title}</span><Badge>{m.status}</Badge></div>
              ))}
            </div>
          </Card>
          <Card>
            <h3 className="font-extrabold">بيانات الموقع</h3>
            <p className="mt-2 text-sm leading-7 text-slate-600">{p.country}، {p.governorate}، {p.city}، {p.district || "—"}، {p.street || "—"} عمارة {p.buildingNo || "—"}</p>
            {p.description && <p className="mt-2 text-sm leading-7 text-slate-500">{p.description}</p>}
          </Card>
        </div>
      </div>
    </div>
  );
}
