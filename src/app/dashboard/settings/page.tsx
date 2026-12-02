import { eq } from "drizzle-orm";
import { db } from "@/db";
import { organizations, branches } from "@/db/schema";
import { requireOrganization } from "@/lib/tenant";
import { PageHeader, Card, Badge } from "@/components/ui";
import { INTEGRATION_STATUS } from "@/lib/integrations";
import { SettingsForm } from "@/components/settings-form";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const ctx = await requireOrganization();
  const org = ctx.organization;
  const brs = await db.select().from(branches).where(eq(branches.organizationId, ctx.organizationId));
  return (
    <div>
      <PageHeader title="إعدادات الشركة" subtitle="الهوية، العملة، المنطقة الزمنية، الضرائب، والتكاملات" />
      <div className="grid gap-4 xl:grid-cols-2">
        <SettingsForm org={{ id: org.id, nameAr: org.nameAr, nameEn: org.nameEn || "", phone: org.phone || "", email: org.email || "", city: org.city || "", governorate: org.governorate || "", taxNumber: org.taxNumber || "", commercialRegister: org.commercialRegister || "" }} />
        <div className="space-y-4">
          <Card>
            <h3 className="font-extrabold">الفروع ({brs.length})</h3>
            <div className="mt-2 space-y-2">
              {brs.map((b) => (
                <div key={b.id} className="flex justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm"><span className="font-bold">{b.nameAr} <span className="text-xs text-slate-400" dir="ltr">{b.code}</span></span><Badge tone={b.isActive ? "emerald" : "rose"}>{b.city || ""}</Badge></div>
              ))}
            </div>
          </Card>
          <Card>
            <h3 className="font-extrabold">حالة التكاملات</h3>
            <p className="mt-1 text-xs text-slate-500">لا ندّعي تشغيل أي تكامل قبل إدخال بيانات الاعتماد والاختبار الشامل.</p>
            <div className="mt-3 space-y-2">
              {INTEGRATION_STATUS.map((s) => (
                <div key={s.key} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm">
                  <span className="font-bold">{s.name}</span>
                  <Badge tone={s.configured ? "emerald" : "amber"}>{s.configured ? "مُعدّ" : "بانتظار الإعداد"}</Badge>
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <h3 className="font-extrabold">الضرائب والعملة</h3>
            <p className="mt-2 text-sm leading-7 text-slate-600">العملة: <b>EGP</b> • المنطقة: <b>Africa/Cairo</b> • معدلات الضريبة قابلة للضبط من الإدارة ولا تُثبَّت في الكود. تكامل الفاتورة الإلكترونية موصل اختياري يتطلب تفعيلاً وتحققاً.</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
