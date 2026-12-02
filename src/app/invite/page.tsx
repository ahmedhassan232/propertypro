"use client";
import { Suspense, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Card, Field, Button, inputCls } from "@/components/ui";

function Form() {
  const q = useSearchParams();
  const router = useRouter();
  const [msg, setMsg] = useState("");
  async function accept(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/v1/invitations/accept", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: q.get("token") || (new FormData(e.currentTarget).get("token") as string) }),
    });
    const j = await res.json();
    if (!j.success) { setMsg(j.error?.message || "فشل"); return; }
    router.push("/dashboard");
  }
  return (
    <Card>
      <h1 className="text-xl font-black">قبول دعوة الانضمام لشركة</h1>
      <p className="mt-1 text-sm text-slate-500">سجّل الدخول أولاً بنفس البريد المدعو، ثم الصق رمز الدعوة.</p>
      <form onSubmit={accept} className="mt-4 space-y-3">
        <Field label="رمز الدعوة"><input name="token" defaultValue={q.get("token") || ""} required dir="ltr" className={inputCls} /></Field>
        <Button className="w-full">قبول الدعوة</Button>
        {msg && <p className="text-sm font-bold text-rose-600">{msg}</p>}
      </form>
    </Card>
  );
}

export default function Page() {
  return (
    <div className="mx-auto max-w-md px-5 py-16"><Suspense><Form /></Suspense></div>
  );
}
