"use client";
import { useCallback, useEffect, useState } from "react";
import { PageHeader, Field, Button, Skeleton, inputCls, Badge, DataTable } from "@/components/ui";
import { formatEGP } from "@/lib/egypt";

type DealRow = { id: string; dealNumber: string; buyerName: string; totalPrice: string; status: string; type: string };

export default function SalesPage() {
  const [rows, setRows] = useState<DealRow[]>([]);
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const fetchDeals = useCallback(async () => {
    setErr("");
    try {
      const r = await fetch("/api/v1/sales?pageSize=100").then((x) => x.json());
      if (!r.success) {
        setErr(r.error?.message || "تعذر تحميل الصفقات");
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
    fetch("/api/v1/sales?pageSize=100")
      .then((x) => x.json())
      .then((r) => {
        if (!active) return;
        if (r.success) setRows(r.data);
        else setErr(r.error?.message || "تعذر تحميل الصفقات");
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
      const res = await fetch("/api/v1/sales", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          buyerName: fd.get("name"),
          buyerPhone: fd.get("phone"),
          type: fd.get("type"),
          totalPrice: Number(fd.get("price")),
          deposit: Number(fd.get("dep") || 0),
          brokerName: fd.get("broker") || "",
          commissionPct: Number(fd.get("comm") || 0),
        }),
      });
      const j = await res.json();
      if (!j.success) {
        setErr(j.error?.message || "فشل حفظ الصفقة");
        return;
      }
      setShow(false);
      await fetchDeals();
    } catch {
      setErr("تعذر الاتصال بالخادم");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="المبيعات"
        subtitle="عروض → حجوزات → تعاقدات • نقدي وتقسيط (12 قسطاً تلقائياً) • عمولات"
        action={
          <button type="button" onClick={() => setShow(!show)} className="rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white">
            + صفقة جديدة
          </button>
        }
      />
      {show && (
        <form onSubmit={create} className="mb-4 grid gap-3 rounded-2xl border bg-white p-5 md:grid-cols-3">
          <Field label="المشتري *"><input name="name" required className={inputCls} /></Field>
          <Field label="هاتف المشتري *"><input name="phone" required className={inputCls} dir="ltr" /></Field>
          <Field label="النوع"><select name="type" className={inputCls}><option value="cash">نقدي</option><option value="installment">تقسيط</option></select></Field>
          <Field label="السعر الإجمالي *"><input name="price" type="number" required min={1} className={inputCls} dir="ltr" /></Field>
          <Field label="المقدم"><input name="dep" type="number" min={0} defaultValue={0} className={inputCls} dir="ltr" /></Field>
          <Field label="الوسيط"><input name="broker" className={inputCls} /></Field>
          <Field label="عمولة %"><input name="comm" type="number" min={0} max={100} defaultValue={0} className={inputCls} dir="ltr" /></Field>
          <div className="md:col-span-3"><Button disabled={saving}>{saving ? "جارٍ الحفظ…" : "حفظ الصفقة"}</Button></div>
        </form>
      )}
      {err && <div className="mb-3 rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-700">{err}</div>}
      {loading ? (
        <Skeleton className="h-44 w-full" />
      ) : (
        <DataTable
          columns={["الرقم", "المشتري", "النوع", "الإجمالي", "الحالة"]}
          rows={rows}
          emptyTitle="لا صفقات"
          emptyBody="سجّل عروضك وحجوزاتك وستُنشأ الأقساط تلقائياً للتقسيط."
          renderRow={(d) => (
            <tr key={d.id}>
              <td className="px-4 py-3 font-bold" dir="ltr">{d.dealNumber}</td>
              <td className="px-4 py-3 font-bold">{d.buyerName}</td>
              <td className="px-4 py-3">{d.type === "cash" ? "نقدي" : "تقسيط"}</td>
              <td className="px-4 py-3 font-bold text-teal-700">{formatEGP(d.totalPrice)}</td>
              <td className="px-4 py-3"><Badge>{d.status}</Badge></td>
            </tr>
          )}
        />
      )}
    </div>
  );
}
