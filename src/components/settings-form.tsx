"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, Field, Button, inputCls } from "./ui";

export function SettingsForm({ org }: { org: Record<string, string> }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMsg("");
    setErr("");
    setSaving(true);
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/v1/organizations", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          nameAr: fd.get("nameAr"),
          nameEn: fd.get("nameEn") || "",
          phone: fd.get("phone") || "",
          email: fd.get("email") || "",
          city: fd.get("city") || "",
          governorate: fd.get("governorate") || "",
          taxNumber: fd.get("tax") || "",
          commercialRegister: fd.get("reg") || "",
        }),
      });
      const j = await res.json();
      if (!j.success) {
        setErr(j.error?.message || "تعذر حفظ الإعدادات");
        return;
      }
      setMsg("تم حفظ إعدادات الشركة بنجاح.");
      router.refresh();
    } catch {
      setErr("تعذر الاتصال بالخادم");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <h3 className="font-extrabold">بيانات الشركة</h3>
      <form onSubmit={onSubmit} className="mt-3 grid gap-3 md:grid-cols-2">
        <Field label="الاسم (عربي) *"><input name="nameAr" required defaultValue={org.nameAr} className={inputCls} /></Field>
        <Field label="الاسم (إنجليزي)"><input name="nameEn" defaultValue={org.nameEn} className={inputCls} dir="ltr" /></Field>
        <Field label="الهاتف"><input name="phone" defaultValue={org.phone} className={inputCls} dir="ltr" /></Field>
        <Field label="البريد"><input name="email" type="email" defaultValue={org.email} className={inputCls} dir="ltr" /></Field>
        <Field label="المدينة"><input name="city" defaultValue={org.city} className={inputCls} /></Field>
        <Field label="المحافظة"><input name="governorate" defaultValue={org.governorate} className={inputCls} /></Field>
        <Field label="الرقم الضريبي"><input name="tax" defaultValue={org.taxNumber} className={inputCls} dir="ltr" /></Field>
        <Field label="السجل التجاري"><input name="reg" defaultValue={org.commercialRegister} className={inputCls} dir="ltr" /></Field>
        <div className="md:col-span-2">
          <Button disabled={saving} className="w-full">{saving ? "جارٍ الحفظ…" : "حفظ الإعدادات"}</Button>
          {err && <p className="mt-2 text-xs font-bold text-rose-600">{err}</p>}
          {msg && <p className="mt-2 text-xs font-bold text-emerald-700">{msg}</p>}
        </div>
      </form>
    </Card>
  );
}
