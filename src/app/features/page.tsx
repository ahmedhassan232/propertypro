import { MarketingNav, MarketingFooter } from "@/components/marketing";

const GROUPS = [
  { t: "إدارة العقارات", d: ["عقارات ووحدات بأنواع سكني/تجاري/إداري/طبي/صناعي/سياحي", "محافظات ومدن وأحياء مصرية وإحداثيات GPS", "ملاك ونسب ملكية وعمولات", "مستندات وصور وسجل نشاط مالي وصيانة لكل عقار"] },
  { t: "التأجير", d: ["دورة Draft → Review → Approved → Active → Expiring → Renewed/Terminated", "جداول سداد شهرية تلقائية", "تنبيهات انتهاء وتأخر وغرامات", "سجل نسخ واعتمادات لكل عقد"] },
  { t: "المالية", d: ["دليل حسابات وقيود مزدوجة متوازنة", "مدفوعات نقدي/تحويل/شيك/بطاقة/محفظة/فوري", "فواتير وإيصالات مرقمة ومصروفات", "كشوف ملاك ومستأجرين ومدفوعات للملاك", "منع حذف القيود المرحلة — عكس بقيد عكسي"] },
  { t: "الصيانة", d: ["بلاغات بصور وأولويات وفئات", "فنيون وموردون وتكاليف تقديرية/فعلية", "SLA وموافقة مالك وتواصل مع المستأجر"] },
  { t: "الأمان", d: ["عزل Tenants على كل استعلام", "صلاحيات دقيقة وأدوار مخصصة", "سجل تدقيق شامل", "تحديد معدل وملفات آمنة"] },
];

export default function FeaturesPage() {
  return (
    <div className="min-h-screen bg-white">
      <MarketingNav />
      <section className="mx-auto max-w-6xl px-5 py-14">
        <h1 className="text-4xl font-black">مميزات المؤسسات — بتفاصيل تنفيذية</h1>
        <p className="mt-3 text-slate-500">كل وحدة مبنية كحدود نطاق مستقلة داخل تطبيق Next.js واحد، بمنطق في خدمات الخادم وليس في المكونات.</p>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {GROUPS.map((g) => (
            <div key={g.t} className="rounded-2xl border border-slate-200 p-6">
              <h2 className="font-extrabold text-teal-800">{g.t}</h2>
              <ul className="mt-3 space-y-2 text-sm leading-7 text-slate-600">
                {g.d.map((x) => <li key={x}>• {x}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>
      <MarketingFooter />
    </div>
  );
}
