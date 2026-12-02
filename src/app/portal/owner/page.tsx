import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { owners, properties, leases, payments, expenses } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Card, PageHeader, Badge } from "@/components/ui";
import { formatEGP } from "@/lib/egypt";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function OwnerPortal() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  // Require verified email before linking portal records by email to prevent unverified takeover
  const mine = user.emailVerifiedAt
    ? await db.select().from(owners).where(eq(owners.email, user.email.toLowerCase())).limit(5)
    : [];
  if (!mine.length) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-14">
        <Card>
          <h1 className="text-xl font-black">بوابة المالك</h1>
          <p className="mt-2 text-sm leading-7 text-slate-500">حسابك غير مرتبط بأي ملف مالك (أو بريدك غير موثق بعد). اطلب ربط بريدك ({user.email}) بملف المالك لدى الإدارة لعرض عقاراتك وإيرادك وكشوفك — بصلاحية مقيدة لما تملكه فقط.</p>
          <Link href="/dashboard" className="mt-4 inline-block rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white">لوحة الشركة</Link>
        </Card>
      </div>
    );
  }
  const o = mine[0];
  const props = await db.select().from(properties).where(and(eq(properties.primaryOwnerId, o.id), eq(properties.organizationId, o.organizationId)));
  const propIds = props.map((p) => p.id);

  const [ls, rev, exp] = await Promise.all([
    db.select().from(leases).where(and(eq(leases.ownerId, o.id), eq(leases.organizationId, o.organizationId))).limit(20),
    db.select({ s: sql<string>`coalesce(sum(${payments.amount}),0)` }).from(payments).where(and(eq(payments.ownerId, o.id), eq(payments.organizationId, o.organizationId), eq(payments.direction, "in"), eq(payments.status, "completed"))),
    propIds.length
      ? db.select({ s: sql<string>`coalesce(sum(${expenses.amount}),0)` }).from(expenses).where(and(eq(expenses.organizationId, o.organizationId), inArray(expenses.propertyId, propIds)))
      : Promise.resolve([{ s: "0" }]),
  ]);

  return (
    <div className="mx-auto max-w-5xl px-5 py-8">
      <PageHeader title={`عقارات ${o.fullName}`} subtitle="الإشغال • الإيراد • المصروفات • العقود — لما تملكه فقط" />
      <div className="grid gap-4 md:grid-cols-4">
        <Card><p className="text-xs text-slate-500">العقارات</p><p className="text-2xl font-extrabold">{props.length}</p></Card>
        <Card><p className="text-xs text-slate-500">العقود</p><p className="text-2xl font-extrabold">{ls.length}</p></Card>
        <Card><p className="text-xs text-slate-500">الإيراد المرتبط</p><p className="text-2xl font-extrabold text-emerald-700">{formatEGP(rev[0]?.s || 0)}</p></Card>
        <Card><p className="text-xs text-slate-500">مصروفات عقاراتك</p><p className="text-2xl font-extrabold text-rose-700">{formatEGP(exp[0]?.s || 0)}</p></Card>
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card>
          <h3 className="font-extrabold">عقاراتي</h3>
          <div className="mt-2 space-y-2">
            {props.length === 0 ? <p className="text-sm text-slate-400">لا عقارات مرتبطة مباشرة — قد تكون مالكاً بنسب في عقارات أخرى (تُعرض عبر الإدارة).</p> : props.map((p) => (
              <div key={p.id} className="rounded-xl bg-slate-50 px-3 py-2 text-sm font-bold">{p.nameAr} <span className="text-xs text-slate-400" dir="ltr">{p.code}</span></div>
            ))}
          </div>
        </Card>
        <Card>
          <h3 className="font-extrabold">العقود</h3>
          <div className="mt-2 space-y-2">
            {ls.map((l) => (
              <div key={l.id} className="flex justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm"><span className="font-bold">{l.contractNumber}</span><span>{formatEGP(l.monthlyRent)}</span><Badge>{l.status}</Badge></div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
