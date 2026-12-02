"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MarketingNav } from "@/components/marketing";
import { Button, Field, inputCls } from "@/components/ui";

function VerifyEmailForm() {
  const q = useSearchParams();
  const [status, setStatus] = useState<"idle" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMsg("");
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const token = String(fd.get("token") || "").trim();
    try {
      const res = await fetch("/api/v1/auth/verify-email", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const j = await res.json();
      if (!j.success) {
        setStatus("error");
        setMsg(j.error?.message || "رمز التحقق غير صالح");
        return;
      }
      setStatus("done");
      setMsg("تم توثيق بريدك الإلكتروني بنجاح.");
    } catch {
      setStatus("error");
      setMsg("تعذر الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-3xl border bg-white p-8 text-center">
      <h1 className="text-2xl font-black">تحقق من بريدك الإلكتروني</h1>
      <p className="mt-3 text-sm leading-7 text-slate-500">
        أدخل رمز التحقق المرسل إلى بريدك لتفعيل التوثيق الكامل للحساب والبوابات.
      </p>
      <form onSubmit={onSubmit} className="mt-5 space-y-3 text-right">
        <Field label="رمز التحقق">
          <input name="token" defaultValue={q.get("token") || ""} required minLength={10} dir="ltr" className={inputCls} placeholder="الصق رمز التحقق هنا" />
        </Field>
        <Button disabled={loading} className="w-full">{loading ? "جارٍ التحقق…" : "تأكيد البريد الإلكتروني"}</Button>
      </form>
      {msg && (
        <p className={`mt-3 text-sm font-bold ${status === "done" ? "text-emerald-700" : "text-rose-600"}`}>{msg}</p>
      )}
      <Link href="/dashboard" className="mt-5 inline-block rounded-xl bg-slate-900 px-6 py-3 font-bold text-white">
        الذهاب للوحة التحكم
      </Link>
    </div>
  );
}

export default function Page() {
  return (
    <div className="min-h-screen bg-slate-50">
      <MarketingNav />
      <div className="mx-auto max-w-md px-5 py-14">
        <Suspense><VerifyEmailForm /></Suspense>
      </div>
    </div>
  );
}
