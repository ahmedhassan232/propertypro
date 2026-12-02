import Link from "next/link";
import { and, eq, desc } from "drizzle-orm";
import { db } from "@/db";
import { units, properties } from "@/db/schema";
import { requirePermission, getEffectiveBranchId } from "@/lib/tenant";
import { PageHeader, DataTable, Badge } from "@/components/ui";
import { formatEGP } from "@/lib/egypt";

export const dynamic = "force-dynamic";

export default async function UnitsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const ctx = await requirePermission("properties.view");
  const sp = await searchParams;
  const scopedBranchId = getEffectiveBranchId(ctx);
  const conds = [eq(units.organizationId, ctx.organizationId)];
  if (scopedBranchId) conds.push(eq(units.branchId, scopedBranchId));
  if (sp.status) conds.push(eq(units.status, sp.status));

  const propWhere = scopedBranchId
    ? and(eq(properties.organizationId, ctx.organizationId), eq(properties.branchId, scopedBranchId))
    : eq(properties.organizationId, ctx.organizationId);

  const [rows, props] = await Promise.all([
    db.select().from(units).where(and(...conds)).orderBy(desc(units.createdAt)).limit(100),
    db.select().from(properties).where(propWhere).limit(200),
  ]);
  const nameOf = (id: string) => props.find((p) => p.id === id)?.nameAr || "—";

  return (
    <div>
      <PageHeader title="الوحدات" subtitle={`${rows.length} وحدة — الإتاحة والأسعار لحظياً من قاعدة البيانات`} action={<Link href="/dashboard/units/new" className="rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white">+ وحدة جديدة</Link>} />
      <div className="mb-4 flex flex-wrap gap-2 text-sm">
        {[["", "الكل"], ["vacant", "شاغرة"], ["occupied", "مشغولة"], ["reserved", "محجوزة"], ["maintenance", "صيانة"]].map(([v, l]) => (
          <Link key={v} href={v ? `/dashboard/units?status=${v}` : "/dashboard/units"} className={`rounded-lg px-3 py-1.5 font-bold ${sp.status === v || (!sp.status && !v) ? "bg-slate-900 text-white" : "bg-white text-slate-600 border"}`}>{l}</Link>
        ))}
      </div>
      <DataTable columns={["العقار", "الوحدة", "المساحة", "غرف", "الإيجار", "البيع", "الحالة"]} rows={rows}
        emptyTitle="لا وحدات" emptyBody="أضف وحدات لعقاراتك لتظهر الإتاحة والأسعار."
        renderRow={(x) => (
          <tr key={x.id} className="hover:bg-slate-50">
            <td className="px-4 py-3 font-bold">{nameOf(x.propertyId)}</td>
            <td className="px-4 py-3">{x.unitNumber} • دور {x.floor}</td>
            <td className="px-4 py-3">{x.area} م²</td>
            <td className="px-4 py-3">{x.bedrooms} / {x.bathrooms}</td>
            <td className="px-4 py-3 font-bold text-teal-700">{formatEGP(x.rentPrice)}</td>
            <td className="px-4 py-3">{formatEGP(x.salePrice)}</td>
            <td className="px-4 py-3"><Badge tone={x.status === "occupied" ? "emerald" : x.status === "vacant" ? "amber" : "indigo"}>{x.status}</Badge></td>
          </tr>
        )} />
    </div>
  );
}
