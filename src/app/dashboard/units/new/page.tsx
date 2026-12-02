"use client";
import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PageHeader, Field, Button, inputCls } from "@/components/ui";

function Form() {
  const router = useRouter();
  const q = useSearchParams();
  const [props, setProps] = useState<{ id: string; nameAr: string }[]>([]);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/properties?pageSize=100")
      .then((r) => r.json())
      .then((j) => {
        if (active && j.success) setProps(j.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/v1/units", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          propertyId: fd.get("propertyId"),
          unitNumber: fd.get("unitNumber"),
          floor: Number(fd.get("floor") || 0),
          area: Number(fd.get("area")),
          bedrooms: Number(fd.get("bedrooms") || 0),
          bathrooms: Number(fd.get("bathrooms") || 1),
          finishing: fd.get("finishing"),
          furnishing: fd.get("furnishing"),
          rentPrice: Number(fd.get("rentPrice") || 0),
          salePrice: Number(fd.get("salePrice") || 0),
          deposit: Number(fd.get("deposit") || 0),
          status: fd.get("status"),
          purpose: fd.get("purpose"),
        }),
      });
      const j = await res.json();
      if (!j.success) throw new Error(j.error?.message || "فشل");
      router.push("/dashboard/units");
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "خطأ");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-3xl border bg-white p-6">
      {err && <div className="rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-700">{err}</div>}
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="العقار *">
          <select name="propertyId" required defaultValue={q.get("propertyId") || ""} className={inputCls}>
            <option value="">— اختر —</option>
            {props.map((p) => <option key={p.id} value={p.id}>{p.nameAr}</option>)}
          </select>
        </Field>
        <Field label="رقم الوحدة *"><input name="unitNumber" required className={inputCls} placeholder="A-101" /></Field>
        <Field label="الدور"><input name="floor" type="number" defaultValue={1} className={inputCls} dir="ltr" /></Field>
        <Field label="المساحة (م²) *"><input name="area" type="number" required min={1} className={inputCls} dir="ltr" /></Field>
        <Field label="غرف النوم"><input name="bedrooms" type="number" min={0} defaultValue={2} className={inputCls} dir="ltr" /></Field>
        <Field label="الحمامات"><input name="bathrooms" type="number" min={0} defaultValue={1} className={inputCls} dir="ltr" /></Field>
        <Field label="التشطيب">
          <select name="finishing" className={inputCls}><option value="unfinished">بدون تشطيب</option><option value="semi_finished">نصف تشطيب</option><option value="finished">تشطيب كامل</option><option value="lux">سوبر لوكس</option><option value="ultra_lux">ألترا لوكس</option></select>
        </Field>
        <Field label="الفرش">
          <select name="furnishing" className={inputCls}><option value="unfurnished">غير مفروشة</option><option value="semi_furnished">نصف مفروشة</option><option value="furnished">مفروشة</option></select>
        </Field>
        <Field label="الإيجار الشهري (ج.م)"><input name="rentPrice" type="number" min={0} defaultValue={0} className={inputCls} dir="ltr" /></Field>
        <Field label="سعر البيع (ج.م)"><input name="salePrice" type="number" min={0} defaultValue={0} className={inputCls} dir="ltr" /></Field>
        <Field label="التأمين"><input name="deposit" type="number" min={0} defaultValue={0} className={inputCls} dir="ltr" /></Field>
        <Field label="الحالة">
          <select name="status" className={inputCls} defaultValue="vacant"><option value="vacant">شاغرة</option><option value="occupied">مشغولة</option><option value="reserved">محجوزة</option><option value="maintenance">صيانة</option></select>
        </Field>
      </div>
      <Field label="الغرض">
        <select name="purpose" className={inputCls} defaultValue="rent"><option value="rent">إيجار</option><option value="sale">بيع</option><option value="both">كلاهما</option></select>
      </Field>
      <Button disabled={loading} className="w-full">{loading ? "جارٍ الحفظ…" : "حفظ الوحدة"}</Button>
    </form>
  );
}

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="وحدة جديدة" back="/dashboard/units" />
      <Suspense><Form /></Suspense>
    </div>
  );
}
