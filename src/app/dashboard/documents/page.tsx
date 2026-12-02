"use client";
import { useCallback, useEffect, useState } from "react";
import { PageHeader, Field, Button, Skeleton, inputCls, DataTable, Badge } from "@/components/ui";

type DocRow = { id: string; fileName: string; entityType: string; category: string; mimeType: string; createdAt: string };
type EntityOption = { id: string; label: string };

export default function DocsPage() {
  const [rows, setRows] = useState<DocRow[]>([]);
  const [entityType, setEntityType] = useState<"property" | "lease" | "tenant" | "owner">("property");
  const [entities, setEntities] = useState<EntityOption[]>([]);
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const fetchDocs = useCallback(async () => {
    setErr("");
    try {
      const r = await fetch("/api/v1/documents?pageSize=100").then((x) => x.json());
      if (r.success) setRows(r.data);
      else setErr(r.error?.message || "تعذر تحميل المستندات");
    } catch {
      setErr("تعذر الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/documents?pageSize=100")
      .then((x) => x.json())
      .then((r) => {
        if (!active) return;
        if (r.success) setRows(r.data);
        else setErr(r.error?.message || "تعذر تحميل المستندات");
      })
      .catch(() => active && setErr("تعذر الاتصال بالخادم"))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!show) return;
    let active = true;
    const endpointMap: Record<typeof entityType, string> = {
      property: "/api/v1/properties?pageSize=100",
      lease: "/api/v1/leases?pageSize=100",
      tenant: "/api/v1/tenants?pageSize=100",
      owner: "/api/v1/owners?pageSize=100",
    };
    fetch(endpointMap[entityType])
      .then((r) => r.json())
      .then((j) => {
        if (!active || !j.success) return;
        const opts = (j.data as Record<string, string>[]).map((item) => ({
          id: item.id,
          label: item.nameAr || item.contractNumber || item.fullName || item.id,
        }));
        setEntities(opts);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [entityType, show]);

  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    setSaving(true);
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/v1/documents", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          entityType: fd.get("etype"),
          entityId: fd.get("entityId"),
          category: fd.get("cat"),
          fileName: fd.get("name"),
          fileUrl: fd.get("url"),
          fileSize: 1024,
          mimeType: fd.get("mimeType") || "application/pdf",
        }),
      });
      const j = await res.json();
      if (!j.success) {
        setErr(j.error?.message || "فشل حفظ المستند");
        return;
      }
      setShow(false);
      await fetchDocs();
    } catch {
      setErr("تعذر الاتصال بالخادم");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="المستندات"
        subtitle="تسجيل بيانات وصفية + روابط تخزين كائنات — مع فحص النوع والحجم والصلاحية"
        action={
          <button type="button" onClick={() => setShow(!show)} className="rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white">
            + توثيق مستند
          </button>
        }
      />
      <div className="mb-3 rounded-2xl bg-amber-50 p-4 text-xs leading-6 text-amber-900">
        في الإنتاج تُرفع الملفات إلى تخزين S3/Blob بروابط موقعة، وتُسجّل هنا البيانات الوصفية فقط — لا تُخزّن ملفات ثنائية في PostgreSQL.
      </div>
      {show && (
        <form onSubmit={create} className="mb-4 grid gap-3 rounded-2xl border bg-white p-5 md:grid-cols-2">
          <Field label="نوع الكيان">
            <select
              name="etype"
              value={entityType}
              onChange={(e) => setEntityType(e.target.value as typeof entityType)}
              className={inputCls}
            >
              <option value="property">عقار</option>
              <option value="lease">عقد</option>
              <option value="tenant">مستأجر</option>
              <option value="owner">مالك</option>
            </select>
          </Field>
          <Field label="الكيان المرتبط *">
            <select name="entityId" required className={inputCls}>
              <option value="">— اختر —</option>
              {entities.map((item) => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </select>
          </Field>
          <Field label="التصنيف">
            <select name="cat" className={inputCls}>
              <option value="ownership">ملكية</option>
              <option value="contract">عقد</option>
              <option value="id">هوية</option>
              <option value="invoice">فاتورة</option>
              <option value="maintenance">صيانة</option>
            </select>
          </Field>
          <Field label="نوع الملف">
            <select name="mimeType" className={inputCls} dir="ltr">
              <option value="application/pdf">PDF (application/pdf)</option>
              <option value="image/jpeg">JPEG (image/jpeg)</option>
              <option value="image/png">PNG (image/png)</option>
            </select>
          </Field>
          <Field label="اسم الملف *"><input name="name" required className={inputCls} placeholder="contract-123.pdf" dir="ltr" /></Field>
          <Field label="رابط الملف (https) *"><input name="url" required type="url" className={inputCls} placeholder="https://…" dir="ltr" /></Field>
          <div className="md:col-span-2"><Button disabled={saving}>{saving ? "جارٍ الحفظ…" : "حفظ البيانات الوصفية"}</Button></div>
        </form>
      )}
      {err && <div className="mb-3 rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-700">{err}</div>}
      {loading ? (
        <Skeleton className="h-44 w-full" />
      ) : (
        <DataTable
          columns={["الملف", "الكيان", "التصنيف", "النوع"]}
          rows={rows}
          emptyTitle="لا مستندات"
          emptyBody="وثّق مستندات الملكية والعقود والهويات هنا."
          renderRow={(d) => (
            <tr key={d.id}><td className="px-4 py-3 font-bold" dir="ltr">{d.fileName}</td><td className="px-4 py-3">{d.entityType}</td><td className="px-4 py-3"><Badge>{d.category}</Badge></td><td className="px-4 py-3 text-xs" dir="ltr">{d.mimeType}</td></tr>
          )}
        />
      )}
    </div>
  );
}
