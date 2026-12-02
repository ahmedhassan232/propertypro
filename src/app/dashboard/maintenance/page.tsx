"use client";
import { useCallback, useEffect, useState } from "react";
import { PageHeader, Field, Button, Skeleton, inputCls, Badge, DataTable } from "@/components/ui";

type M = { id: string; requestNumber: string; title: string; status: string; priority: string; category: string; estimatedCost: string };

export default function MaintenancePage() {
  const [rows, setRows] = useState<M[]>([]);
  const [props, setProps] = useState<{ id: string; nameAr: string }[]>([]);
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const fetchMaintenance = useCallback(async () => {
    setErr("");
    try {
      const r = await fetch("/api/v1/maintenance?pageSize=100").then((x) => x.json());
      if (!r.success) {
        setErr(r.error?.message || "تعذر تحميل بلاغات الصيانة");
        return;
      }
      setRows(r.data);
    } catch {
      setErr("تعذر الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/v1/maintenance?pageSize=100").then((r) => r.json()),
      fetch("/api/v1/properties?pageSize=100").then((r) => r.json()),
    ])
      .then(([m, p]) => {
        if (!active) return;
        if (m.success) setRows(m.data);
        else setErr(m.error?.message || "تعذر تحميل بلاغات الصيانة");
        if (p.success) setProps(p.data);
      })
      .catch(() => active && setErr("تعذر الاتصال بالخادم"))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    setSaving(true);
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/v1/maintenance", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          propertyId: fd.get("prop"),
          title: fd.get("title"),
          description: fd.get("desc"),
          category: fd.get("cat"),
          priority: fd.get("pri"),
          estimatedCost: Number(fd.get("cost") || 0),
        }),
      });
      const j = await res.json();
      if (!j.success) {
        setErr(j.error?.message || "فشل حفظ البلاغ");
        return;
      }
      setShow(false);
      await fetchMaintenance();
    } catch {
      setErr("تعذر الاتصال بالخادم");
    } finally {
      setSaving(false);
    }
  }

  async function advance(id: string) {
    setErr("");
    try {
      const res = await fetch(`/api/v1/maintenance/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "advance" }),
      });
      const j = await res.json();
      if (!j.success) {
        setErr(j.error?.message || "فشل التحديث");
        return;
      }
      await fetchMaintenance();
    } catch {
      setErr("تعذر الاتصال بالخادم");
    }
  }

  return (
    <div>
      <PageHeader
        title="الصيانة"
        subtitle="مسار: مُقدَّم → مراجعة → إسناد → تنفيذ → اعتماد → مكتمل → مغلق"
        action={
          <button type="button" onClick={() => setShow(!show)} className="rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white">
            + بلاغ جديد
          </button>
        }
      />
      {show && (
        <form onSubmit={create} className="mb-4 grid gap-3 rounded-2xl border bg-white p-5 md:grid-cols-2">
          <Field label="العقار *"><select name="prop" required className={inputCls}><option value="">—</option>{props.map((p) => <option key={p.id} value={p.id}>{p.nameAr}</option>)}</select></Field>
          <Field label="العنوان *"><input name="title" required className={inputCls} placeholder="تسريب سباكة…" /></Field>
          <Field label="الفئة"><select name="cat" className={inputCls}><option value="plumbing">سباكة</option><option value="electrical">كهرباء</option><option value="hvac">تكييف</option><option value="carpentry">نجارة</option><option value="general">عام</option></select></Field>
          <Field label="الأولوية"><select name="pri" className={inputCls}><option value="low">منخفضة</option><option value="medium">متوسطة</option><option value="high">عالية</option><option value="urgent">عاجلة</option></select></Field>
          <Field label="التكلفة التقديرية"><input name="cost" type="number" min={0} defaultValue={0} className={inputCls} dir="ltr" /></Field>
          <Field label="الوصف *"><input name="desc" required minLength={5} className={inputCls} /></Field>
          <div className="md:col-span-2"><Button disabled={saving}>{saving ? "جارٍ الحفظ…" : "حفظ البلاغ"}</Button></div>
        </form>
      )}
      {err && <div className="mb-3 rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-700">{err}</div>}
      {loading ? (
        <Skeleton className="h-44 w-full" />
      ) : (
        <DataTable
          columns={["الرقم", "العنوان", "الأولوية", "الحالة", "التقديرية", ""]}
          rows={rows}
          emptyTitle="لا بلاغات"
          emptyBody="سجّل أول بلاغ صيانة وسيُتابَع حتى الإغلاق."
          renderRow={(m) => (
            <tr key={m.id}>
              <td className="px-4 py-3 font-bold" dir="ltr">{m.requestNumber}</td>
              <td className="px-4 py-3 font-bold">{m.title}</td>
              <td className="px-4 py-3"><Badge tone={m.priority === "urgent" ? "rose" : "amber"}>{m.priority}</Badge></td>
              <td className="px-4 py-3"><Badge tone="indigo">{m.status}</Badge></td>
              <td className="px-4 py-3">{m.estimatedCost}</td>
              <td className="px-4 py-3">
                {m.status !== "closed" && (
                  <button type="button" onClick={() => void advance(m.id)} className="text-xs font-bold text-teal-700">تقدّم ←</button>
                )}
              </td>
            </tr>
          )}
        />
      )}
    </div>
  );
}
