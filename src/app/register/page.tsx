"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MarketingNav } from "@/components/marketing";
import { inputCls, Field, Button } from "@/components/ui";
import { GOVERNORATES } from "@/lib/egypt";

export default function RegisterPage() {
  const router = useRouter();
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/v1/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: fd.get("name"),
          email: fd.get("email"),
          password: fd.get("password"),
          phone: fd.get("phone"),
          organizationName: fd.get("org"),
          governorate: fd.get("gov"),
        }),
      });
      const j = await res.json();
      if (!j.success) throw new Error(j.error?.message || "فشل التسجيل");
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
      <div className="mx-auto max-w-2xl px-5 py-12">
        <form onSubmit={onSubmit} className="rounded-3xl border bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-black">أنشئ شركتك على PropertyPro</h1>
          <p className="mt-1 text-sm text-slate-500">لديك حساب؟ <Link href="/login" className="font-bold text-teal-700">سجّل الدخول</Link></p>
          {err && <div className="mt-4 rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-700">{err}</div>}
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <Field label="اسمك الكامل"><input name="name" required className={inputCls} placeholder="مثال: أحمد محمد" /></Field>
            <Field label="هاتف مصري"><input name="phone" required className={inputCls} placeholder="01xxxxxxxxx" dir="ltr" /></Field>
            <Field label="البريد الإلكتروني"><input name="email" type="email" required dir="ltr" className={inputCls} placeholder="you@company.com" /></Field>
            <Field label="كلمة المرور (8+ أحرف)"><input name="password" type="password" required minLength={8} className={inputCls} /></Field>
            <Field label="اسم الشركة العقارية"><input name="org" required className={inputCls} placeholder="مثال: النخبة للتسويق العقاري" /></Field>
            <Field label="المحافظة">
              <select name="gov" className={inputCls} defaultValue="القاهرة">
                {GOVERNORATES.map((g) => <option key={g}>{g}</option>)}
              </select>
            </Field>
          </div>
          <Button disabled={loading} className="mt-6 w-full">{loading ? "جارٍ إنشاء الحساب…" : "إنشاء الحساب والشركة"}</Button>
          <p className="mt-3 text-center text-xs text-slate-500">بالتسجيل أنت توافق على <Link href="/terms" className="underline">الشروط</Link> و<Link href="/privacy" className="underline">الخصوصية</Link>. تجربة 14 يوماً على الباقة الأساسية.</p>
        </form>
      </div>
    </div>
  );
}
