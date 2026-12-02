"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PageHeader, Field, Button } from "@/components/ui";
import { inputCls } from "@/components/ui";
import { GOVERNORATES, PROPERTY_TYPES } from "@/lib/egypt";

export default function NewPropertyPage() {
  const router = useRouter();
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const payload = {
      code: fd.get("code"),
      nameAr: fd.get("nameAr"),
      nameEn: fd.get("nameEn") || "",
      type: fd.get("type"),
      purpose: fd.get("purpose"),
      governorate: fd.get("governorate"),
      city: fd.get("city"),
      district: fd.get("district") || "",
      street: fd.get("street") || "",
      buildingNo: fd.get("buildingNo") || "",
      floors: Number(fd.get("floors") || 0),
      description: fd.get("description") || "",
    };
    try {
      const res = await fetch("/api/v1/properties", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
      const j = await res.json();
      if (!j.success) throw new Error(j.error?.message || "فشل الحفظ");
      router.push(`/dashboard/properties/${j.data.id}`);
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "خطأ");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="عقار جديد" subtitle="الحقول الأساسية — يمكنك إضافة الوحدات والمستندات بعد الحفظ" back="/dashboard/properties" />
      <form onSubmit={onSubmit} className="space-y-4 rounded-3xl border bg-white p-6">
        {err && <div className="rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-700">{err}</div>}
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="كود العقار *"><input name="code" required className={inputCls} placeholder="BLD-001" dir="ltr" /></Field>
          <Field label="اسم العقار (عربي) *"><input name="nameAr" required className={inputCls} placeholder="برج النخبة" /></Field>
          <Field label="الاسم (إنجليزي)"><input name="nameEn" className={inputCls} placeholder="Elite Tower" dir="ltr" /></Field>
          <Field label="النوع">
            <select name="type" className={inputCls}>{PROPERTY_TYPES.map((t) => <option key={t.value} value={t.value}>{t.ar}</option>)}</select>
          </Field>
          <Field label="الغرض">
            <select name="purpose" className={inputCls}><option value="rent">إيجار</option><option value="sale">بيع</option><option value="both">كلاهما</option></select>
          </Field>
          <Field label="المحافظة *">
            <select name="governorate" className={inputCls} defaultValue="القاهرة">{GOVERNORATES.map((g) => <option key={g}>{g}</option>)}</select>
          </Field>
          <Field label="المدينة *"><input name="city" required className={inputCls} placeholder="مدينة نصر" /></Field>
          <Field label="الحي / المنطقة"><input name="district" className={inputCls} placeholder="الحي الأول" /></Field>
          <Field label="الشارع"><input name="street" className={inputCls} /></Field>
          <Field label="رقم المبنى"><input name="buildingNo" className={inputCls} /></Field>
          <Field label="عدد الأدوار"><input name="floors" type="number" min={0} defaultValue={1} className={inputCls} dir="ltr" /></Field>
        </div>
        <Field label="الوصف"><textarea name="description" rows={3} className={inputCls} placeholder="وصف تسويقي وإداري…" /></Field>
        <div className="flex gap-2">
          <Button disabled={loading} className="flex-1">{loading ? "جارٍ الحفظ…" : "حفظ العقار"}</Button>
          <Link href="/dashboard/properties" className="rounded-xl border px-5 py-2.5 text-sm font-bold">إلغاء</Link>
        </div>
      </form>
    </div>
  );
}
