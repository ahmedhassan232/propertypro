"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader, DataTable, Field, Button, Skeleton, inputCls } from "@/components/ui";

type TenantRow = { id: string; fullName: string; phone: string; type: string; balance: string };

export default function TenantsPage() {
  const [rows, setRows] = useState<TenantRow[]>([]);
  const [q, setQ] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const fetchTenants = useCallback(async (query: string) => {
    setLoading(true);
    setErr("");
    try {
      const r = await fetch(`/api/v1/tenants?pageSize=100&q=${encodeURIComponent(query)}`).then((x) => x.json());
      if (!r.success) {
        setErr(r.error?.message || "تعذر تحميل المستأجرين");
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
    fetch("/api/v1/tenants?pageSize=100")
      .then((x) => x.json())
      .then((r) => {
        if (!active) return;
        if (r.success) setRows(r.data);
        else setErr(r.error?.message || "تعذر تحميل المستأجرين");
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
      const res = await fetch("/api/v1/tenants", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          fullName: fd.get("fullName"),
          phone: fd.get("phone"),
          type: fd.get("type"),
          governorate: "القاهرة",
        }),
      });
      const j = await res.json();
      if (!j.success) {
        setErr(j.error?.message || "فشل الحفظ");
        return;
      }
      setShow(false);
      await fetchTenants(q);
    } catch {
      setErr("تعذر الاتصال بالخادم");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="المستأجرون"
        subtitle="أفراد وشركات — أرصدة وعقود وسجل مدفوعات"
        action={
          <button type="button" onClick={() => setShow(!show)} className="rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white">
            + مستأجر جديد
          </button>
        }
      />
      {show && (
        <form onSubmit={create} className="mb-4 grid gap-3 rounded-2xl border bg-white p-5 md:grid-cols-3">
          <Field label="الاسم *"><input name="fullName" required className={inputCls} /></Field>
          <Field label="الهاتف *"><input name="phone" required className={inputCls} dir="ltr" /></Field>
          <Field label="النوع"><select name="type" className={inputCls}><option value="individual">فرد</option><option value="company">شركة</option></select></Field>
          <div className="md:col-span-3"><Button disabled={saving}>{saving ? "جارٍ الحفظ…" : "حفظ"}</Button></div>
        </form>
      )}
      {err && <div className="mb-3 rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-700">{err}</div>}
      <div className="mb-3 flex gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), void fetchTenants(q))}
          placeholder="بحث…"
          className="flex-1 rounded-xl border bg-white px-4 py-2.5 text-sm"
        />
        <button type="button" onClick={() => void fetchTenants(q)} className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white">بحث</button>
      </div>
      {loading ? (
        <Skeleton className="h-44 w-full" />
      ) : (
        <DataTable
          columns={["الاسم", "الهاتف", "النوع", "الرصيد", ""]}
          rows={rows}
          emptyTitle="لا مستأجرين"
          emptyBody="أضف مستأجريك واربطهم بالعقود والوحدات."
          renderRow={(t) => (
            <tr key={t.id} className="hover:bg-slate-50">
              <td className="px-4 py-3 font-bold">{t.fullName}</td>
              <td className="px-4 py-3" dir="ltr">{t.phone}</td>
              <td className="px-4 py-3">{t.type === "company" ? "شركة" : "فرد"}</td>
              <td className="px-4 py-3">{t.balance}</td>
              <td className="px-4 py-3"><Link href={`/dashboard/tenants/${t.id}`} className="font-bold text-teal-700">الملف ←</Link></td>
            </tr>
          )}
        />
      )}
    </div>
  );
}
