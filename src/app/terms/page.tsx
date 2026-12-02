import { MarketingNav, MarketingFooter } from "@/components/marketing";
export default function Page() {
  return (
    <div className="min-h-screen bg-white"><MarketingNav />
      <section className="mx-auto max-w-3xl px-5 py-14 prose">
        <h1 className="text-4xl font-black">شروط الاستخدام</h1>
        <div className="mt-4 space-y-4 text-sm leading-8 text-slate-600">
          <p>1. الخدمة SaaS متعددة المستأجرين (Tenants) لشركات إدارة العقارات؛ كل شركة مسؤولة عن دقة بياناتها ومستنداتها.</p>
          <p>2. الاشتراكات شهرية/سنوية بحدود استخدام تُفرض على الخادم؛ التجاوز يمنع الإنشاء مع رسالة واضحة.</p>
          <p>3. السجلات المالية المرحّلة لا تُحذف؛ المعالجة بالعكس بقيد عكسي مع سجل تدقيق.</p>
          <p>4. حالة التوقيع داخل العقود إدارية ولا تعني توقيعاً إلكترونياً ملزماً دون جهة معتمدة.</p>
          <p>5. التكاملات (فوري/باي موب/فاتورة إلكترونية) تعمل بعد التكوين والاختبار فقط.</p>
        </div>
      </section><MarketingFooter /></div>
  );
}
