import { MarketingNav, MarketingFooter } from "@/components/marketing";
export default function Page() {
  return (
    <div className="min-h-screen bg-white"><MarketingNav />
      <section className="mx-auto max-w-3xl px-5 py-14">
        <h1 className="text-4xl font-black">سياسة الخصوصية</h1>
        <div className="mt-4 space-y-4 text-sm leading-8 text-slate-600">
          <p>نلتزم بعزل بيانات كل مؤسسة، وتقييد الوصول بالأدوار والفروع، وتسجيل الوصول الحساس في سجل تدقيق.</p>
          <p>البيانات الحساسة (هوية/بنكية) تُعرض حسب الصلاحية فقط ولا تُسجّل في اللوجز. كلمات المرور مخزنة بتجزئة آمنة والجلسات HttpOnly.</p>
          <p>الملفات تُخزن في تخزين كائنات مع روابط مؤقتة وفحص نوع وحجم، وليست في أعمدة ثنائية بقاعدة البيانات.</p>
        </div>
      </section><MarketingFooter /></div>
  );
}
