"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader, Field, Button, inputCls } from "@/components/ui";

export default function NewLeasePage() {
  const router = useRouter();
  const [props, setProps] = useState<{ id: string; nameAr: string }[]>([]);
  const [units, setUnits] = useState<{ id: string; unitNumber: string; propertyId: string }[]>([]);
  const [tenants, setTenants] = useState<{ id: string; fullName: string }[]>([]);
  const [propId, setPropId] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/properties?pageSize=100")
      .then((r) => r.json())
      .then((j) => active && j.success && setProps(j.data))
      .catch(() => {});
    fetch("/api/v1/tenants?pageSize=100")
      .then((r) => r.json())
      .then((j) => active && j.success && setTenants(j.data))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!propId) return;
    let active = true;
    fetch(`/api/v1/units?pageSize=100&propertyId=${encodeURIComponent(propId)}`)
      .then((r) => r.json())
      .then((j) => active && j.success && setUnits(j.data))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [propId]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/v1/leases", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          propertyId: fd.get("propertyId"),
          unitId: fd.get("unitId"),
          tenantId: fd.get("tenantId"),
          startDate: fd.get("startDate"),
          endDate: fd.get("endDate"),
          monthlyRent: Number(fd.get("rent")),
          deposit: Number(fd.get("deposit") || 0),
          dueDay: Number(fd.get("dueDay") || 1),
          notes: fd.get("notes") || "",
        }),
      });
      const j = await res.json();
      if (!j.success) throw new Error(j.error?.message || "فشل");
      router.push(`/dashboard/leases/${j.data.id}`);
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "خطأ");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="عقد إيجار جديد" subtitle="سيُولّد جدول سداد شهري تلقائياً حسب المدة" back="/dashboard/leases" />
      <form onSubmit={onSubmit} className="space-y-4 rounded-3xl border bg-white p-6">
        {err && <div className="rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-700">{err}</div>}
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="العقار *">
            <select
              name="propertyId"
              required
              className={inputCls}
              value={propId}
              onChange={(e) => {
                const v = e.target.value;
                setPropId(v);
                if (!v) setUnits([]);
              }}
            >
              <option value="">— اختر —</option>
              {props.map((p) => (
                <option key={p.id} value={p.id}>{p.nameAr}</option>
              ))}
            </select>
          </Field>
          <Field label="الوحدة *">
            <select name="unitId" required className={inputCls}>
              <option value="">— اختر —</option>
              {units.map((u) => (
                <option key={u.id} value={u.id}>{u.unitNumber}</option>
              ))}
            </select>
          </Field>
          <Field label="المستأجر *">
            <select name="tenantId" required className={inputCls}>
              <option value="">— اختر —</option>
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>{t.fullName}</option>
              ))}
            </select>
          </Field>
          <Field label="الإيجار الشهري (ج.م) *"><input name="rent" type="number" required min={1} className={inputCls} dir="ltr" /></Field>
          <Field label="بداية العقد *"><input name="startDate" type="date" required className={inputCls} /></Field>
          <Field label="نهاية العقد *"><input name="endDate" type="date" required className={inputCls} /></Field>
          <Field label="التأمين"><input name="deposit" type="number" min={0} defaultValue={0} className={inputCls} dir="ltr" /></Field>
          <Field label="يوم الاستحقاق"><input name="dueDay" type="number" min={1} max={28} defaultValue={1} className={inputCls} dir="ltr" /></Field>
        </div>
        <Field label="ملاحظات"><textarea name="notes" rows={3} className={inputCls} /></Field>
        <Button disabled={loading} className="w-full">{loading ? "جارٍ الإنشاء…" : "إنشاء العقد + جدول السداد"}</Button>
        <p className="text-xs text-slate-500">ملاحظة: حالة التوقيع داخل النظام إدارية ولا تعني توقيعاً إلكترونياً ملزماً قانوناً دون جهة معتمدة.</p>
      </form>
    </div>
  );
}
