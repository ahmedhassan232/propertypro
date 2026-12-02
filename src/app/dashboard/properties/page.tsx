import Link from "next/link";
import { and, eq, ilike, or, desc } from "drizzle-orm";
import { db } from "@/db";
import { properties } from "@/db/schema";
import { requirePermission, getEffectiveBranchId } from "@/lib/tenant";
import { PageHeader, DataTable, Badge } from "@/components/ui";
import { GOVERNORATES } from "@/lib/egypt";

export const dynamic = "force-dynamic";

export default async function PropertiesPage({ searchParams }: { searchParams: Promise<{ q?: string; governorate?: string }> }) {
  const ctx = await requirePermission("properties.view");
  const sp = await searchParams;
  const scopedBranchId = getEffectiveBranchId(ctx);
  const conds = [eq(properties.organizationId, ctx.organizationId)];
  if (scopedBranchId) conds.push(eq(properties.branchId, scopedBranchId));
  if (sp.q) {
    const searchCond = or(ilike(properties.nameAr, `%${sp.q}%`), ilike(properties.code, `%${sp.q}%`));
    if (searchCond) conds.push(searchCond);
  }
  if (sp.governorate) conds.push(eq(properties.governorate, sp.governorate));
  const where = and(...conds);
  const rows = await db.select().from(properties).where(where).orderBy(desc(properties.createdAt)).limit(50);

  return (
    <div>
      <PageHeader
        title="العقارات"
        subtitle={`${rows.length} عقار — ابحث بالاسم أو الكود أو رشّح بالمحافظة`}
        action={<Link href="/dashboard/properties/new" className="rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white">+ عقار جديد</Link>}
      />
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={sp.q || ""} placeholder="بحث…" className="min-w-[200px] flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm" />
        <select name="governorate" defaultValue={sp.governorate || ""} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm">
          <option value="">كل المحافظات</option>
          {GOVERNORATES.map((g) => <option key={g} value={g}>{g}</option>)}
        </select>
        <button className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white">بحث</button>
      </form>
      <DataTable
        columns={["الكود", "الاسم", "النوع", "الغرض", "المدينة", "الحالة", ""]}
        rows={rows}
        emptyTitle="لا توجد عقارات بعد"
        emptyBody="أضف عقارك الأول: الاسم، الكود، المحافظة والمدينة — ثم أضف وحداته."
        renderRow={(p) => (
          <tr key={p.id} className="hover:bg-slate-50">
            <td className="px-4 py-3 font-bold" dir="ltr">{p.code}</td>
            <td className="px-4 py-3 font-bold">{p.nameAr}</td>
            <td className="px-4 py-3">{p.type}</td>
            <td className="px-4 py-3"><Badge tone={p.purpose === "rent" ? "teal" : p.purpose === "sale" ? "indigo" : "violet"}>{p.purpose === "rent" ? "إيجار" : p.purpose === "sale" ? "بيع" : "كلاهما"}</Badge></td>
            <td className="px-4 py-3">{p.city} — {p.governorate}</td>
            <td className="px-4 py-3"><Badge tone={p.status === "active" ? "emerald" : "slate"}>{p.status}</Badge></td>
            <td className="px-4 py-3"><Link href={`/dashboard/properties/${p.id}`} className="font-bold text-teal-700">التفاصيل ←</Link></td>
          </tr>
        )}
      />
    </div>
  );
}
