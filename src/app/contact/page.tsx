"use client";
import { useState } from "react";
import { MarketingNav, MarketingFooter } from "@/components/marketing";
import { inputCls, Field, Button } from "@/components/ui";

export default function Page() {
  const [sent, setSent] = useState(false);
  return (
    <div className="min-h-screen bg-white"><MarketingNav />
      <section className="mx-auto max-w-2xl px-5 py-14">
        <h1 className="text-4xl font-black">تواصل معنا</h1>
        <p className="mt-2 text-slate-500">القاهرة، مصر • نرد خلال يوم عمل واحد.</p>
        {sent ? (
          <div className="mt-6 rounded-2xl bg-emerald-50 p-6 font-bold text-emerald-800">تم استلام رسالتك بنجاح — سيتواصل معك فريق المبيعات.</div>
        ) : (
          <form className="mt-6 space-y-4 rounded-3xl border p-6" onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="الاسم"><input required className={inputCls} placeholder="اسمك الكريم" /></Field>
              <Field label="الهاتف"><input required className={inputCls} placeholder="01xxxxxxxxx" /></Field>
            </div>
            <Field label="البريد الإلكتروني"><input type="email" required className={inputCls} placeholder="you@company.com" dir="ltr" /></Field>
            <Field label="رسالتك"><textarea required rows={5} className={inputCls} placeholder="احكِ لنا عن شركتك وعدد وحداتك…" /></Field>
            <Button className="w-full">إرسال الرسالة</Button>
          </form>
        )}
      </section><MarketingFooter /></div>
  );
}
