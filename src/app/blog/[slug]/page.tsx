import { MarketingNav, MarketingFooter } from "@/components/marketing";
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <div className="min-h-screen bg-white"><MarketingNav />
      <article className="mx-auto max-w-3xl px-5 py-14">
        <h1 className="text-3xl font-black">مقال: {slug}</h1>
        <p className="mt-4 leading-9 text-slate-600">محتوى تعليمي عملي لمديري العقارات في مصر: مؤشرات حقيقية من بياناتك، دورات تحصيل منضبطة، وتوثيق لكل حركة مالية وصيانة. هذا المقال نموذج بنية مدونة قابلة للتوسع بـ CMS لاحقاً.</p>
        <div className="mt-6 rounded-2xl bg-slate-50 p-5 text-sm leading-8 text-slate-600">نصيحة PropertyPro: لا تعرض أي رقم في لوحتك ما لم تستطع تتبعه حتى القيد أو السجل الأصلي.</div>
      </article><MarketingFooter /></div>
  );
}
