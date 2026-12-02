import Link from "next/link";
import { MarketingNav, MarketingFooter } from "@/components/marketing";
const POSTS = [
  { slug: "occupancy-kpi", title: "كيف تحسب نسبة الإشغال دون تضليل؟", ex: "المعادلة الصحيحة، الأخطاء الشائعة، وكيف يمنع PropertyPro الازدواجية." },
  { slug: "rent-collection", title: "تحصيل الإيجار في مصر: نقدي وشيكات ومحافظ", ex: "دورة التحصيل، الإيصالات المرقمة، والتعامل مع المتأخرات والغرامات." },
  { slug: "maintenance-sla", title: "اتفاقيات مستوى الصيانة للملاك", ex: "SLA عملي، موافقة المالك، وتكلفة تقديرية مقابل فعلية." },
];
export default function Page() {
  return (
    <div className="min-h-screen bg-white"><MarketingNav />
      <section className="mx-auto max-w-5xl px-5 py-14">
        <h1 className="text-4xl font-black">المدونة</h1>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {POSTS.map((p) => (
            <Link key={p.slug} href={`/blog/${p.slug}`} className="rounded-2xl border p-6 hover:shadow-md">
              <h2 className="font-extrabold">{p.title}</h2>
              <p className="mt-2 text-sm leading-7 text-slate-500">{p.ex}</p>
              <span className="mt-3 inline-block text-sm font-bold text-teal-700">اقرأ المقال ←</span>
            </Link>
          ))}
        </div>
      </section><MarketingFooter /></div>
  );
}
