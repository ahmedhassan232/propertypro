"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MarketingNav } from "@/components/marketing";
import { inputCls, Field, Button } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: fd.get("email"), password: fd.get("password") }),
      });
      const j = await res.json();
      if (!j.success) throw new Error(j.error?.message || "فشل الدخول");
      router.push("/dashboard");
      router.refresh();
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "خطأ");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <MarketingNav />
      <div className="mx-auto grid max-w-5xl gap-8 px-5 py-12 lg:grid-cols-2">
        <div className="hidden flex-col justify-center rounded-3xl bg-slate-950 p-10 text-white lg:flex">
          <h1 className="text-3xl font-black leading-snug">مرحباً بعودتك إلى PropertyPro</h1>
          <p className="mt-3 leading-8 text-slate-300">سجّل الدخول لإدارة عقاراتك وعقودك وتحصيلك وتقاريرك — بالعربية، بالجنيه، بتوقيت القاهرة.</p>
          <ul className="mt-6 space-y-2 text-sm text-slate-300">
            <li>✓ جلسات آمنة HttpOnly + تحديد معدل</li>
            <li>✓ عزل كامل لبيانات شركتك</li>
            <li>✓ صلاحيات دقيقة لكل دور وفرع</li>
          </ul>
        </div>
        <form onSubmit={onSubmit} className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <h2 className="text-2xl font-black">تسجيل الدخول</h2>
          <p className="mt-1 text-sm text-slate-500">ليس لديك حساب؟ <Link href="/register" className="font-bold text-teal-700">أنشئ شركتك مجاناً</Link></p>
          {err && <div className="mt-4 rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-700">{err}</div>}
          <div className="mt-5 space-y-4">
            <Field label="البريد الإلكتروني"><input name="email" type="email" required dir="ltr" className={inputCls} placeholder="you@company.com" /></Field>
            <Field label="كلمة المرور"><input name="password" type="password" required className={inputCls} placeholder="••••••••" /></Field>
            <Button disabled={loading} className="w-full">{loading ? "جارٍ الدخول…" : "دخول"}</Button>
            <div className="flex justify-between text-sm">
              <Link href="/forgot-password" className="font-bold text-teal-700">نسيت كلمة المرور؟</Link>
              <Link href="/" className="text-slate-500">← الرئيسية</Link>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 text-xs leading-6 text-slate-500">
              حساب الديمو بعد التهيئة: <b dir="ltr">demo@propertypro.eg</b> / <b dir="ltr">Demo1234!</b>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
