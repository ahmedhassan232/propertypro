"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader, DataTable, Field, Button, Skeleton, inputCls } from "@/components/ui";

type OwnerRow = { id: string; fullName: string; phone: string; type: string; commissionPct: string };

export default function OwnersPage() {
  const [rows, setRows] = useState<OwnerRow[]>([]);
  const [q, setQ] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const fetchOwners = useCallback(async (query: string) => {
    setLoading(true);
    setErr("");
    try {
      const res = await fetch(`/api/v1/owners?pageSize=100&q=${encodeURIComponent(query)}`);
      const r = await res.json();
      if (!r.success) {
        setErr(r.error?.message || "تعذر تحميل الملاك");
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
    fetch("/api/v1/owners?pageSize=100")
      .then((x) => x.json())
      .then((r) => {
        if (!active) return;
        if (r.success) setRows(r.data);
        else setErr(r.error?.message || "تعذر تحميل الملاك");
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
      const res = await fetch("/api/v1/owners", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          fullName: fd.get("fullName"),
          phone: fd.get("phone"),
          type: fd.get("type"),
          governorate: "القاهرة",
          commissionPct: Number(fd.get("commission") || 0),
          notes: "",
        }),
      });
      const j = await res.json();
      if (!j.success) {
        setErr(j.error?.message || "فشل الحفظ");
        return;
      }
      setShow(false);
      await fetchOwners(q);
    } catch {
      setErr("تعذر الاتصال بالخادم");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="الملاك"
        subtitle="بيانات الهوية والحسابات البنكية مقيدة الصلاحية"
        action={
          <button
            type="button"
            onClick={() => setShow(!show)}
            className="rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white"
          >
            + مالك جديد
          </button>
        }
      />
      {show && (
        <form onSubmit={create} className="mb-4 grid gap-3 rounded-2xl border bg-white p-5 md:grid-cols-4">
          <Field label="الاسم الكامل *"><input name="fullName" required className={inputCls} /></Field>
          <Field label="الهاتف *"><input name="phone" required className={inputCls} dir="ltr" /></Field>
          <Field label="النوع"><select name="type" className={inputCls}><option value="individual">فرد</option><option value="company">شركة</option></select></Field>
          <Field label="العمولة %"><input name="commission" type="number" min={0} max={100} defaultValue={0} className={inputCls} dir="ltr" /></Field>
          <div className="md:col-span-4"><Button disabled={saving}>{saving ? "جارٍ الحفظ…" : "حفظ المالك"}</Button></div>
        </form>
      )}
      {err && <div className="mb-3 rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-700">{err}</div>}
      <div className="mb-3 flex gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), void fetchOwners(q))}
          placeholder="بحث بالاسم أو الهاتف…"
          className="flex-1 rounded-xl border bg-white px-4 py-2.5 text-sm"
        />
        <button type="button" onClick={() => void fetchOwners(q)} className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white">بحث</button>
      </div>
      {loading ? (
        <Skeleton className="h-44 w-full" />
      ) : (
        <DataTable
          columns={["الاسم", "الهاتف", "النوع", "العمولة", ""]}
          rows={rows}
          emptyTitle="لا ملاك بعد"
          emptyBody="سجّل ملاك محافظك مع نسب العمولة."
          renderRow={(o) => (
            <tr key={o.id} className="hover:bg-slate-50">
              <td className="px-4 py-3 font-bold">{o.fullName}</td>
              <td className="px-4 py-3" dir="ltr">{o.phone}</td>
              <td className="px-4 py-3">{o.type === "company" ? "شركة" : "فرد"}</td>
              <td className="px-4 py-3">{o.commissionPct}%</td>
              <td className="px-4 py-3"><Link href={`/dashboard/owners/${o.id}`} className="font-bold text-teal-700">الملف ←</Link></td>
            </tr>
          )}
        />
      )}
    </div>
  );
}
