import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Card, PageHeader, Badge } from "@/components/ui";
import { formatEGP } from "@/lib/egypt";
import Link from "next/link";
import { INTEGRATION_STATUS } from "@/lib/integrations";

export const dynamic = "force-dynamic";

export default async function SuperAdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.isSuperAdmin) {
    return (
      <div className="mx-auto max-w-xl px-5 py-16">
        <Card>
          <h1 className="text-xl font-black">منطقة مقيدة — Super Admin فقط</h1>
          <p className="mt-2 text-sm text-slate-500">حسابك ({user.email}) ليس بصلاحية المنصة العليا. هذه المنطقة معزولة تماماً عن بيانات الشركات.</p>
          <Link href="/dashboard" className="mt-4 inline-block rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white">عودة للوحة الشركة</Link>
        </Card>
      </div>
    );
  }
  let data: { orgs: number; users: number; subscriptions: number; platformRevenue: number; organizations: { id: string; nameAr: string; slug: string; isActive: boolean }[] } | null = null;
  try {
    const { db } = await import("@/db");
    const { organizations, users, subscriptions, payments } = await import("@/db/schema");
    const { count, sql } = await import("drizzle-orm");
    const [o] = await db.select({ c: count() }).from(organizations);
    const [u] = await db.select({ c: count() }).from(users);
    const [s] = await db.select({ c: count() }).from(subscriptions);
    const rev = await db.select({ s: sql<string>`coalesce(sum(${payments.amount}),0)` }).from(payments);
    const orgRows = await db.select().from(organizations).limit(30);
    data = { orgs: Number(o?.c || 0), users: Number(u?.c || 0), subscriptions: Number(s?.c || 0), platformRevenue: Number(rev[0]?.s || 0), organizations: orgRows };
  } catch {}

  return (
    <div className="mx-auto max-w-6xl px-5 py-8">
      <PageHeader title="الإدارة العليا للمنصة" subtitle="معزولة عن بيانات الشركات • عمليات حساسة بمصادقة أقوى وتدقيق" />
      <div className="grid gap-4 md:grid-cols-4">
        <Card><p className="text-xs text-slate-500">الشركات</p><p className="text-2xl font-extrabold">{data?.orgs ?? "—"}</p></Card>
        <Card><p className="text-xs text-slate-500">المستخدمون</p><p className="text-2xl font-extrabold">{data?.users ?? "—"}</p></Card>
        <Card><p className="text-xs text-slate-500">الاشتراكات</p><p className="text-2xl font-extrabold">{data?.subscriptions ?? "—"}</p></Card>
        <Card><p className="text-xs text-slate-500">إجمالي متحركات المنصة</p><p className="text-2xl font-extrabold">{formatEGP(data?.platformRevenue || 0)}</p></Card>
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card>
          <h3 className="font-extrabold">الشركات ({data?.organizations.length || 0})</h3>
          <div className="mt-2 space-y-2">
            {(data?.organizations || []).map((o) => (
              <div key={o.id} className="flex justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm"><span className="font-bold">{o.nameAr}</span><Badge tone={o.isActive ? "emerald" : "rose"}>{o.isActive ? "نشطة" : "موقوفة"}</Badge></div>
            ))}
          </div>
        </Card>
        <Card>
          <h3 className="font-extrabold">حالة التكاملات (المنصة)</h3>
          <div className="mt-2 space-y-2">
            {INTEGRATION_STATUS.map((s) => (
              <div key={s.key} className="flex justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm"><span className="font-bold">{s.name}</span><Badge tone={s.configured ? "emerald" : "amber"}>{s.configured ? "مُعدّ" : "بانتظار الإعداد"}</Badge></div>
            ))}
          </div>
          <h3 className="mt-4 font-extrabold">روابط الإدارة</h3>
          <div className="mt-2 flex flex-wrap gap-2 text-sm">
            <Link href="/docs" className="rounded-xl bg-slate-900 px-4 py-2 font-bold text-white">التوثيق</Link>
            <Link href="/dashboard/subscription" className="rounded-xl border px-4 py-2 font-bold">الخطط</Link>
            <Link href="/" className="rounded-xl border px-4 py-2 font-bold">الموقع</Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
