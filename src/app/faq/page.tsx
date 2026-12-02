import { MarketingNav, MarketingFooter } from "@/components/marketing";
const QA = [
  ["هل بيانات شركتي معزولة؟", "نعم — كل استعلام يُرشّح بـ organizationId من الجلسة الموثقة، مع فحص عضوية وفرع، ومنع IDOR وcross-tenant على مستوى الخدمة وAPI."],
  ["هل تدعم الفروع والأدوار؟", "نعم — فروع متعددة، أدوار جاهزة (مالك مؤسسة، مدير فرع، محاسب…) وأدوار مخصصة بصلاحيات دقيقة وقيود فرع."],
  ["كيف تُحسب مؤشرات اللوحة؟", "من قاعدة البيانات مباشرة: الإشغال = مشغولة ÷ إجمالي × 100، والإيراد = مدفوعات مرحّلة completed فقط، بدون ازدواجية أو أرقام وهمية."],
  ["هل التوقيع الإلكتروني ملزم قانونياً؟", "لا ندّعي ذلك — حالة التوقيع إدارية ما لم تُفعّل جهة توقيع معتمدة ومتطلبات قانونية موثقة."],
  ["هل فوري وباي موب يعملان فوراً؟", "الموصلات موجودة كواجهات خلف Adapter، وتُفعّل بعد إدخال بيانات الاعتماد واختبار webhook ومنع التكرار بمفتاح idempotency."],
  ["هل الفاتورة الإلكترونية معتمدة؟", "يوجد موصل قابل للتكوين، ولا ندّعي اعتماد مصلحة الضرائب دون تكامل وتحقق فعلي."],
];
export default function Page() {
  return (
    <div className="min-h-screen bg-white"><MarketingNav />
      <section className="mx-auto max-w-3xl px-5 py-14">
        <h1 className="text-4xl font-black">الأسئلة الشائعة</h1>
        <div className="mt-6 space-y-3">
          {QA.map(([q, a]) => (
            <details key={q} className="rounded-2xl border p-5" open>
              <summary className="cursor-pointer font-extrabold">{q}</summary>
              <p className="mt-2 text-sm leading-8 text-slate-600">{a}</p>
            </details>
          ))}
        </div>
      </section><MarketingFooter /></div>
  );
}
