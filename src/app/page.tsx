import Link from "next/link";
import { MarketingNav, MarketingFooter } from "@/components/marketing";
import { Building2, FileSignature, Wallet, Wrench, Magnet, BarChart3, ShieldCheck, Globe } from "lucide-react";

const FEATURES = [
  { icon: Building2, title: "إدارة العقارات والوحدات", body: "عقارات ووحدات ببيانات مصرية كاملة: محافظة، مدينة، حي، إشغال، تسعير إيجار وبيع." },
  { icon: FileSignature, title: "عقود إيجار معتمدة", body: "دورة اعتماد Draft → Active، جداول سداد تلقائية، تجديد وإنهاء بسجل تدقيق." },
  { icon: Wallet, title: "مالية ومحاسبة", body: "مدفوعات، مصروفات، فواتير، دليل حسابات وقيود مزدوجة — بدون حذف للقيود المرحّلة." },
  { icon: Wrench, title: "صيانة بمسار واضح", body: "من البلاغ حتى الإغلاق مع فنيين وموردين وتكاليف وSLA وموافقة المالك." },
  { icon: Magnet, title: "CRM ومبيعات", body: "خط أنابيب للعملاء، مهام ومواعيد، حجوزات وأقساط وعمولات وسطاء." },
  { icon: BarChart3, title: "تقارير حقيقية", body: "إشغال وإيراد وتحصيل وربحية من بياناتك الفعلية — بلا أرقام وهمية." },
];

const STEPS = [
  { n: "1", t: "أنشئ شركتك وفروعك", d: "سجّل، أضف الفروع والأدوار والصلاحيات بالعربية." },
  { n: "2", t: "أدخل محفظتك العقارية", d: "عقارات ووحدات وملاك ومستأجرين مع المستندات." },
  { n: "3", t: "شغّل التأجير والتحصيل", d: "عقود وجداول سداد ومدفوعات وتنبيهات استحقاق." },
  { n: "4", t: "تابع الربحية", d: "تقارير فرع وعقار ومالك، وكشوفات حساب دقيقة." },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white">
      <MarketingNav />
      {/* Hero */}
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_80%_10%,rgba(20,184,166,0.35),transparent),radial-gradient(50%_50%_at_15%_85%,rgba(99,102,241,0.3),transparent)]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 lg:grid-cols-2 lg:py-24">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-bold text-teal-200">
              <ShieldCheck className="size-4" /> SaaS عقاري متعدد الفروع • عربي RTL • EGP
            </p>
            <h1 className="mt-5 text-4xl font-black leading-[1.25] lg:text-5xl">
              أدر شركتك العقارية كاملة
              <span className="text-teal-300"> من مكان واحد</span>
            </h1>
            <p className="mt-4 max-w-xl leading-8 text-slate-300">
              PropertyPro للشركات العقارية ومديري المحافظ والوسطاء في مصر: عقارات، عقود إيجار، مالية، صيانة، CRM، بوابات للملاك والمستأجرين — بعزل كامل لبيانات كل شركة وصلاحيات دقيقة.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/register" className="rounded-xl bg-teal-500 px-6 py-3.5 font-bold text-slate-950 hover:bg-teal-400">ابدأ تجربة مجانية</Link>
              <Link href="/pricing" className="rounded-xl border border-white/20 px-6 py-3.5 font-bold hover:bg-white/10">شاهد الأسعار</Link>
              <Link href="/dashboard" className="rounded-xl px-6 py-3.5 font-bold text-teal-200 hover:underline">دخول الديمو ←</Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-8 gap-y-2 text-sm text-slate-400">
              <span>✓ عزل Tenants كامل</span><span>✓ صلاحيات RBAC</span><span>✓ تقارير من بيانات حقيقية</span><span>✓ جاهز للموبايل API</span>
            </div>
          </div>
          <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur">
            <div className="grid grid-cols-2 gap-3 text-right">
              {[
                { k: "إشغال المحفظة", v: "يُحسب من وحداتك", s: "Occupied ÷ Total × 100" },
                { k: "إيراد الشهر", v: "من مدفوعات مرحّلة", s: "Posted payments فقط" },
                { k: "عقود تنتهي", v: "تنبيه قبل 30 يوم", s: "تجديد / إنهاء موثق" },
                { k: "صيانة مفتوحة", v: "مسار حتى الإغلاق", s: "SLA + موافقة مالك" },
              ].map((c) => (
                <div key={c.k} className="rounded-2xl bg-white p-4 text-slate-900">
                  <p className="text-xs font-bold text-slate-500">{c.k}</p>
                  <p className="mt-1 font-extrabold">{c.v}</p>
                  <p className="mt-1 text-[11px] text-slate-500">{c.s}</p>
                </div>
              ))}
            </div>
            <div className="mt-3 rounded-2xl bg-teal-500/15 p-4 text-sm leading-7 text-teal-100">
              <Globe className="mb-1 inline size-4" /> مصمم للسوق المصري: محافظات، أرقام 01x، فوري وباي موب كموصلات اختيارية، وتكامل فاتورة إلكترونية كموصل قابل للتفعيل.
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-5 py-16">
        <p className="text-sm font-bold text-teal-700">كل ما تحتاجه الشركة العقارية</p>
        <h2 className="mt-2 text-3xl font-black">منظومة متكاملة — ليست مجرد جدول عقارات</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md">
              <div className="grid size-11 place-items-center rounded-xl bg-teal-50 text-teal-700"><f.icon className="size-5" /></div>
              <h3 className="mt-4 font-extrabold">{f.title}</h3>
              <p className="mt-1.5 text-sm leading-7 text-slate-500">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Steps */}
      <section className="border-y border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-7xl px-5 py-16">
          <h2 className="text-3xl font-black">ابدأ خلال أيام — لا أسابيع</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-4">
            {STEPS.map((s) => (
              <div key={s.n} className="rounded-2xl bg-white p-6 shadow-sm">
                <span className="grid size-9 place-items-center rounded-full bg-slate-900 font-black text-white">{s.n}</span>
                <h3 className="mt-3 font-extrabold">{s.t}</h3>
                <p className="mt-1 text-sm leading-7 text-slate-500">{s.d}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/register" className="rounded-xl bg-slate-900 px-6 py-3 font-bold text-white">أنشئ شركتك الآن</Link>
            <Link href="/contact" className="rounded-xl border border-slate-300 bg-white px-6 py-3 font-bold">احجز عرضاً تعريفياً</Link>
          </div>
        </div>
      </section>

      {/* Portals */}
      <section className="mx-auto max-w-7xl px-5 py-16">
        <h2 className="text-3xl font-black">بوابات لكل طرف — بصلاحيات مقيدة</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {[
            { t: "بوابة المستأجر", d: "عقوده، جداول السداد، الإيصالات، طلبات الصيانة والإشعارات — ولا يرى سوى بياناته.", h: "/portal/tenant" },
            { t: "بوابة المالك", d: "عقاراته وإشغالها وإيرادها ومصروفاتها وكشوف الحساب والمدفوعات.", h: "/portal/owner" },
            { t: "بوابة الوسيط", d: "المخزون المسند، عملاؤه، عمولاته وتقدم الصفقات.", h: "/portal/broker" },
          ].map((c) => (
            <Link key={c.t} href={c.h} className="rounded-2xl border border-slate-200 p-6 hover:border-teal-600 hover:shadow-md">
              <h3 className="font-extrabold text-teal-800">{c.t}</h3>
              <p className="mt-2 text-sm leading-7 text-slate-500">{c.d}</p>
              <span className="mt-3 inline-block text-sm font-bold text-teal-700">استكشف ←</span>
            </Link>
          ))}
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}
