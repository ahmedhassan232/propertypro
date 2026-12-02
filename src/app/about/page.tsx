import { MarketingNav, MarketingFooter } from "@/components/marketing";
export default function Page() {
  return (
    <div className="min-h-screen bg-white"><MarketingNav />
      <section className="mx-auto max-w-4xl px-5 py-14">
        <h1 className="text-4xl font-black">من نحن</h1>
        <p className="mt-4 leading-9 text-slate-600">PropertyPro منصة SaaS مصرية لإدارة العقارات، تستهدف شركات الإدارة والتسويق والمطورين والملاك. نبني معمارية Next.js Full-Stack واحدة قابلة للتوسع، بعزل كامل للبيانات، وتقارير من بيانات حقيقية، وجاهزية لتطبيقات الموبايل عبر REST API versioned.</p>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {[["الأمان أولاً", "عزل tenants وصلاحيات وتدقيق"], ["العربية أولاً", "RTL كامل وتوطين مصري"], ["جاهز للنمو", "فروع وخطط اشتراك وAPI للموبايل"]].map(([t, d]) => (
            <div key={t} className="rounded-2xl border p-5"><h3 className="font-extrabold">{t}</h3><p className="mt-1 text-sm text-slate-500">{d}</p></div>
          ))}
        </div>
      </section><MarketingFooter /></div>
  );
}
