"use client";
import { useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { MarketingNav } from "@/components/marketing";
import { inputCls, Field, Button } from "@/components/ui";

function Form() {
  const q = useSearchParams();
  const router = useRouter();
  const [err, setErr] = useState("");
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/v1/auth/reset-password", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: q.get("token") || fd.get("token"), password: fd.get("password") }),
    });
    const j = await res.json();
    if (!j.success) { setErr(j.error?.message || "فشل"); return; }
    router.push("/login");
  }
  return (
    <form onSubmit={onSubmit} className="rounded-3xl border bg-white p-8">
      <h1 className="text-2xl font-black">تعيين كلمة مرور جديدة</h1>
      {err && <div className="mt-3 rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-700">{err}</div>}
      <div className="mt-4 space-y-4">
        <Field label="رمز الاستعادة (من الرابط)"><input name="token" defaultValue={q.get("token") || ""} required className={inputCls} dir="ltr" /></Field>
        <Field label="كلمة المرور الجديدة"><input name="password" type="password" required minLength={8} className={inputCls} /></Field>
        <Button className="w-full">حفظ كلمة المرور</Button>
      </div>
    </form>
  );
}

export default function Page() {
  return (
    <div className="min-h-screen bg-slate-50"><MarketingNav />
      <div className="mx-auto max-w-md px-5 py-14"><Suspense><Form /></Suspense></div>
    </div>
  );
}
