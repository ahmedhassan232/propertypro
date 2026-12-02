import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { leads, salesDeals, units } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getCurrentOrganization, getEffectiveBranchId } from "@/lib/tenant";
import { redirect } from "next/navigation";
import { Card, PageHeader, Badge } from "@/components/ui";
import { formatEGP } from "@/lib/egypt";

export const dynamic = "force-dynamic";

export default async function BrokerPortal() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const ctx = await getCurrentOrganization();
  const orgId = ctx?.organizationId;
  const branchId = ctx ? getEffectiveBranchId(ctx) : null;

  const myLeads = orgId
    ? await db
        .select()
        .from(leads)
        .where(and(eq(leads.organizationId, orgId), eq(leads.assignedTo, user.id)))
        .limit(30)
    : [];

  const myDeals: typeof salesDeals.$inferSelect[] = [];
  if (orgId) {
    const dealWhere = branchId
      ? and(eq(salesDeals.organizationId, orgId), eq(salesDeals.branchId, branchId))
      : eq(salesDeals.organizationId, orgId);
    const all = await db.select().from(salesDeals).where(dealWhere).limit(50);
    const normalizedName = user.name.trim().toLowerCase();
    for (const d of all) {
      if (d.createdBy === user.id || (d.brokerName && normalizedName && d.brokerName.trim().toLowerCase() === normalizedName)) {
        myDeals.push(d);
      }
    }
  }

  const unitWhere = orgId
    ? branchId
      ? and(eq(units.organizationId, orgId), eq(units.branchId, branchId), eq(units.status, "vacant"))
      : and(eq(units.organizationId, orgId), eq(units.status, "vacant"))
    : null;
  const inv = unitWhere ? await db.select().from(units).where(unitWhere).limit(8) : [];

  return (
    <div className="mx-auto max-w-5xl px-5 py-8">
      <PageHeader title={`بوابة الوسيط — ${user.name}`} subtitle="المخزون المسند • عملاؤك • عمولاتك" />
      <div className="grid gap-4 md:grid-cols-3">
        <Card><p className="text-xs text-slate-500">عملائي</p><p className="text-2xl font-extrabold">{myLeads.length}</p></Card>
        <Card><p className="text-xs text-slate-500">صفقاتي</p><p className="text-2xl font-extrabold">{myDeals.length}</p></Card>
        <Card><p className="text-xs text-slate-500">إجمالي عمولاتي</p><p className="text-2xl font-extrabold">{formatEGP(myDeals.reduce((a, d) => a + Number(d.commissionAmount || 0), 0))}</p></Card>
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card>
          <h3 className="font-extrabold">عملائي المسندون</h3>
          <div className="mt-2 space-y-2">
            {myLeads.length === 0 ? <p className="text-sm text-slate-400">لا عملاء مسندين إليك بعد.</p> : myLeads.map((l) => (
              <div key={l.id} className="flex justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm"><span className="font-bold">{l.fullName}</span><Badge>{l.status}</Badge></div>
            ))}
          </div>
        </Card>
        <Card>
          <h3 className="font-extrabold">مخزون متاح (عرض مسند)</h3>
          <div className="mt-2 grid gap-2">
            {inv.length === 0 ? <p className="text-sm text-slate-400">لا وحدات شاغرة متاحة حالياً.</p> : inv.map((u) => (
              <div key={u.id} className="flex justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm"><span className="font-bold">وحدة {u.unitNumber}</span><span className="font-bold text-teal-700">{formatEGP(u.rentPrice)} / {formatEGP(u.salePrice)}</span></div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
