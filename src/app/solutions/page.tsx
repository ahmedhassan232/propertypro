import Link from "next/link";
import { MarketingNav, MarketingFooter } from "@/components/marketing";
const SOLS = [
  ["شركات إدارة العقارات", "محافظ متعددة الملاك، فروع، تحصيل، صيانة، وكشوف ملاك دقيقة."],
  ["المطورون", "مخزون بيع، حجوزات، أقساط، عمولات وسطاء وتقارير مبيعات."],
  ["الوسطاء", "مخزون مسند، عملاء، صفقات وعمولات عبر بوابة الوسيط."],
  ["الملاك الأفراد", "بوابة مالك: إشغال وإيراد ومصروف ومدفوعات ومستندات."],
];
export default function Page() {
  return (
    <div className="min-h-screen bg-white"><MarketingNav />
      <section className="mx-auto max-w-6xl px-5 py-14">
        <h1 className="text-4xl font-black">حلول لكل نموذج عمل عقاري</h1>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {SOLS.map(([t, d]) => (
            <div key={t} className="rounded-2xl border p-6"><h2 className="font-extrabold">{t}</h2><p className="mt-2 text-sm leading-7 text-slate-500">{d}</p>
              <Link href="/register" className="mt-3 inline-block text-sm font-bold text-teal-700">جرّب الآن ←</Link></div>
          ))}
        </div>
      </section><MarketingFooter /></div>
  );
}
