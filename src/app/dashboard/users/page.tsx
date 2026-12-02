import { eq } from "drizzle-orm";
import { db } from "@/db";
import { memberships, users, branches } from "@/db/schema";
import { requireOrganization } from "@/lib/tenant";
import { PageHeader, Card, DataTable, Badge } from "@/components/ui";
import { ROLE_TEMPLATES, PERMISSION_MATRIX } from "@/lib/permissions";
import { InviteForm } from "@/components/invite-form";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const ctx = await requireOrganization();
  const rows = await db.select({ m: memberships, u: users }).from(memberships)
    .innerJoin(users, eq(memberships.userId, users.id))
    .where(eq(memberships.organizationId, ctx.organizationId));
  const brs = await db.select().from(branches).where(eq(branches.organizationId, ctx.organizationId));

  return (
    <div>
      <PageHeader title="المستخدمون والأدوار" subtitle="دعوات + أدوار جاهزة ومخصصة + قيود فرع — كل تغيير يُسجّل في التدقيق" />
      <div className="grid gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <DataTable columns={["الاسم", "البريد", "الدور", "الفرع", "الحالة"]} rows={rows}
            renderRow={({ m, u }) => (
              <tr key={m.id}>
                <td className="px-4 py-3 font-bold">{u.name}</td>
                <td className="px-4 py-3 text-xs" dir="ltr">{u.email}</td>
                <td className="px-4 py-3"><Badge tone="indigo">{ROLE_TEMPLATES[m.role]?.ar || m.role}</Badge></td>
                <td className="px-4 py-3 text-xs">{brs.find((b) => b.id === m.branchId)?.nameAr || "كل الفروع"}</td>
                <td className="px-4 py-3"><Badge tone={m.isActive ? "emerald" : "rose"}>{m.isActive ? "نشط" : "موقوف"}</Badge></td>
              </tr>
            )} />
        </div>
        <div className="space-y-4">
          <InviteForm branches={brs.map((b) => ({ id: b.id, nameAr: b.nameAr }))} roles={Object.entries(ROLE_TEMPLATES).map(([k, v]) => ({ key: k, ar: v.ar }))} />
          <Card>
            <h3 className="font-extrabold">مصفوفة الصلاحيات</h3>
            <div className="mt-3 space-y-3">
              {PERMISSION_MATRIX.map((g) => (
                <div key={g.group}>
                  <p className="text-xs font-bold text-slate-500">{g.group}</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {g.items.map((p) => <span key={p.key} className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-600" title={p.key}>{p.ar}</span>)}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
