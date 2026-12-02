import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { tenants, leases, leasePayments, payments, maintenanceRequests } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Card, PageHeader, Badge } from "@/components/ui";
import { formatEGP, formatDateEG } from "@/lib/egypt";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function TenantPortal() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  // Strict: direct userId link, or verified email match
  const byUser = await db.select().from(tenants).where(eq(tenants.userId, user.id)).limit(5);
  const tRows = user.emailVerifiedAt
    ? await db.select().from(tenants).where(eq(tenants.email, user.email.toLowerCase())).limit(5)
    : [];
  const mine = [...byUser, ...tRows.filter((t) => !byUser.find((x) => x.id === t.id))];
  if (!mine.length) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-14">
        <Card>
          <h1 className="text-xl font-black">بوابة المستأجر</h1>
          <p className="mt-2 text-sm leading-7 text-slate-500">حسابك ({user.email}) غير مرتبط بأي ملف مستأجر بعد. اطلب من إدارة العقار ربط حسابك بملف المستأجر، ثم ستظهر هنا عقودك ومدفوعاتك وصيانتك — ولا ترى سوى بياناتك.</p>
          <Link href="/dashboard" className="mt-4 inline-block rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white">لوحة الشركة</Link>
        </Card>
      </div>
    );
  }
  const t = mine[0];
  const ls = await db.select().from(leases).where(and(eq(leases.tenantId, t.id), eq(leases.organizationId, t.organizationId)));
  const sched = ls.length
    ? await db.select().from(leasePayments).where(and(eq(leasePayments.leaseId, ls[0].id), eq(leasePayments.organizationId, t.organizationId))).limit(24)
    : [];
  const ps = await db.select().from(payments).where(and(eq(payments.tenantId, t.id), eq(payments.organizationId, t.organizationId))).limit(20);
  const mn = await db.select().from(maintenanceRequests).where(and(eq(maintenanceRequests.tenantId, t.id), eq(maintenanceRequests.organizationId, t.organizationId))).limit(20);

  return (
    <div className="mx-auto max-w-5xl px-5 py-8">
      <PageHeader title={`أهلاً ${t.fullName}`} subtitle="عقودك • سدادك • إيصالاتك • صيانتك" />
      <div className="grid gap-4 md:grid-cols-3">
        <Card><p className="text-xs text-slate-500">عقود نشطة</p><p className="text-2xl font-extrabold">{ls.filter((x) => x.status === "active").length}</p></Card>
        <Card><p className="text-xs text-slate-500">إجمالي مدفوع</p><p className="text-2xl font-extrabold">{formatEGP(ps.reduce((a, p) => a + Number(p.amount), 0))}</p></Card>
        <Card><p className="text-xs text-slate-500">طلبات صيانة</p><p className="text-2xl font-extrabold">{mn.length}</p></Card>
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card>
          <h3 className="font-extrabold">عقودي</h3>
          <div className="mt-2 space-y-2">
            {ls.map((l) => (
              <div key={l.id} className="rounded-xl bg-slate-50 p-3 text-sm"><b>{l.contractNumber}</b> • {formatEGP(l.monthlyRent)} شهرياً • {formatDateEG(l.startDate)} → {formatDateEG(l.endDate)} <Badge>{l.status}</Badge></div>
            ))}
          </div>
          <h3 className="mt-4 font-extrabold">جدول السداد (أول عقد)</h3>
          <div className="mt-2 max-h-64 space-y-1.5 overflow-y-auto">
            {sched.map((s) => (
              <div key={s.id} className="flex justify-between rounded-lg bg-slate-50 px-3 py-1.5 text-xs"><span dir="ltr">{s.dueDate}</span><span className="font-bold">{formatEGP(s.amount)}</span><Badge tone={s.status === "paid" ? "emerald" : "amber"}>{s.status}</Badge></div>
            ))}
          </div>
        </Card>
        <div className="space-y-4">
          <Card>
            <h3 className="font-extrabold">إيصالاتي</h3>
            <div className="mt-2 space-y-2">
              {ps.length === 0 ? <p className="text-sm text-slate-400">لا مدفوعات.</p> : ps.map((p) => (
                <div key={p.id} className="flex justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm"><span className="font-bold" dir="ltr">{p.paymentNumber}</span><span className="font-extrabold text-teal-700">{formatEGP(p.amount)}</span></div>
              ))}
            </div>
          </Card>
          <Card>
            <h3 className="font-extrabold">طلبات الصيانة</h3>
            <p className="mt-2 text-sm text-slate-500">قدّم طلبك من لوحة الشركة أو تواصل مع الإدارة — التقديم المباشر من البوابة يُفعّل بعد ربط حسابك بفرعك.</p>
            <div className="mt-2 space-y-1.5">
              {mn.map((m) => (
                <div key={m.id} className="flex justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm"><span className="font-bold">{m.title}</span><Badge>{m.status}</Badge></div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
