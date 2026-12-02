import Link from "next/link";
import { MarketingNav, MarketingFooter } from "@/components/marketing";

const PLANS = [
  { code: "starter", name: "الأساسية", price: "499 ج.م/شهر", annual: "4,990 ج.م/سنة", feats: ["حتى 10 عقارات", "حتى 100 وحدة", "3 مستخدمين", "إدارة عقارات أساسية", "تقارير أساسية"], cta: "ابدأ بالأساسية" },
  { code: "professional", name: "الاحترافية", price: "1,499 ج.م/شهر", annual: "14,990 ج.م/سنة", feats: ["حتى 100 عقار", "حتى 1,000 وحدة", "20 مستخدماً", "CRM + تأجير + مالية + صيانة", "تقارير متقدمة"], cta: "الأكثر طلباً — ابدأ", hot: true },
  { code: "enterprise", name: "المؤسسات", price: "سعر مخصص", annual: "تواصل معنا", feats: ["حدود مخصصة", "صلاحيات متقدمة", "تكاملات مخصصة", "دعم ذو أولوية"], cta: "تواصل للمؤسسات" },
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-white">
      <MarketingNav />
      <section className="mx-auto max-w-6xl px-5 py-14">
        <h1 className="text-4xl font-black">أسعار واضحة بالجنيه المصري</h1>
        <p className="mt-3 max-w-2xl leading-8 text-slate-500">
          هذه أسعار استرشادية أولية قابلة للتعديل من الإدارة العليا — وليست أسعار سوق معتمدة. تُطبق حدود الاشتراك على الخادم وليس في الواجهة فقط. شهري وسنوي مع فترات تجريبية وسماح.
        </p>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {PLANS.map((p) => (
            <div key={p.code} className={`rounded-3xl border p-7 ${p.hot ? "border-teal-600 shadow-xl" : "border-slate-200"}`}>
              {p.hot && <span className="rounded-full bg-teal-700 px-3 py-1 text-xs font-bold text-white">الأكثر طلباً</span>}
              <h2 className="mt-3 text-xl font-extrabold">{p.name}</h2>
              <p className="mt-2 text-2xl font-black text-teal-800">{p.price}</p>
              <p className="text-sm text-slate-500">{p.annual}</p>
              <ul className="mt-5 space-y-2.5 text-sm">
                {p.feats.map((f) => <li key={f} className="flex gap-2"><span className="text-teal-600">✓</span>{f}</li>)}
              </ul>
              <Link href="/register" className={`mt-6 block rounded-xl py-3 text-center font-bold ${p.hot ? "bg-teal-700 text-white" : "bg-slate-900 text-white"}`}>{p.cta}</Link>
            </div>
          ))}
        </div>
        <div className="mt-8 rounded-2xl bg-amber-50 p-5 text-sm leading-7 text-amber-900">
          تنبيه تجاري: الأسعار أعلاه افتراضية للتوضيح ويجب مراجعتها قبل البيع الفعلي. يدير Super Admin الخطط والحدود والفوترة من لوحة المنصة.
        </div>
      </section>
      <MarketingFooter />
    </div>
  );
}
