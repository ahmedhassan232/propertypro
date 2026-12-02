"use client";
import { useState } from "react";
import { MarketingNav } from "@/components/marketing";
import { inputCls, Field, Button } from "@/components/ui";

export default function Page() {
  const [done, setDone] = useState(false);
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    await fetch("/api/v1/auth/forgot-password", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: fd.get("email") }),
    });
    setDone(true);
  }
  return (
    <div className="min-h-screen bg-slate-50"><MarketingNav />
      <div className="mx-auto max-w-md px-5 py-14">
        <form onSubmit={onSubmit} className="rounded-3xl border bg-white p-8">
          <h1 className="text-2xl font-black">استعادة كلمة المرور</h1>
          {done ? <p className="mt-4 rounded-xl bg-emerald-50 p-4 text-sm font-bold text-emerald-800">إذا كان البريد مسجلاً ستصلك تعليمات الاستعادة. تحقق من بريدك.</p>
            : <div className="mt-4 space-y-4"><Field label="البريد الإلكتروني"><input name="email" type="email" required dir="ltr" className={inputCls} /></Field><Button className="w-full">إرسال رابط الاستعادة</Button></div>}
        </form>
      </div>
    </div>
  );
}
