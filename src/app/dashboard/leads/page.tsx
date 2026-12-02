"use client";
import { useCallback, useEffect, useState } from "react";
import { PageHeader, Field, Button, Skeleton, inputCls } from "@/components/ui";
import { LEAD_SOURCES, LEAD_STAGES } from "@/lib/egypt";

type Lead = { id: string; fullName: string; phone: string; source: string; status: string; interestType: string; budgetMax: string };

export default function LeadsPage() {
  const [rows, setRows] = useState<Lead[]>([]);
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const fetchLeads = useCallback(async () => {
    setErr("");
    try {
      const r = await fetch("/api/v1/leads?pageSize=100").then((x) => x.json());
      if (!r.success) {
        setErr(r.error?.message || "تعذر تحميل العملاء");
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
    fetch("/api/v1/leads?pageSize=100")
      .then((x) => x.json())
      .then((r) => {
        if (!active) return;
        if (r.success) setRows(r.data);
        else setErr(r.error?.message || "تعذر تحميل العملاء");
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
      const res = await fetch("/api/v1/leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          fullName: fd.get("fullName"),
          phone: fd.get("phone"),
          source: fd.get("source"),
          interestType: fd.get("interest"),
          budgetMax: Number(fd.get("budget") || 0),
          notes: fd.get("notes") || "",
        }),
      });
      const j = await res.json();
      if (!j.success) {
        setErr(j.error?.message || "فشل الحفظ");
        return;
      }
      setShow(false);
      await fetchLeads();
    } catch {
      setErr("تعذر الاتصال بالخادم");
    } finally {
      setSaving(false);
    }
  }

  async function move(id: string, status: string) {
    setErr("");
    try {
      const res = await fetch(`/api/v1/leads/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const j = await res.json();
      if (!j.success) {
        setErr(j.error?.message || "فشل التحديث");
        return;
      }
      await fetchLeads();
    } catch {
      setErr("تعذر الاتصال بالخادم");
    }
  }

  const stages = LEAD_STAGES;

  return (
    <div>
      <PageHeader
        title="إدارة العملاء (CRM)"
        subtitle="خط الأنابيب: جديد → تواصل → مؤهل → معاينة → تفاوض → فائز/خاسر"
        action={
          <button type="button" onClick={() => setShow(!show)} className="rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white">
            + عميل جديد
          </button>
        }
      />
      {show && (
        <form onSubmit={create} className="mb-4 grid gap-3 rounded-2xl border bg-white p-5 md:grid-cols-3">
          <Field label="الاسم *"><input name="fullName" required className={inputCls} /></Field>
          <Field label="الهاتف *"><input name="phone" required className={inputCls} dir="ltr" /></Field>
          <Field label="المصدر"><select name="source" className={inputCls}>{LEAD_SOURCES.map((s) => <option key={s.value} value={s.value}>{s.ar}</option>)}</select></Field>
          <Field label="الاهتمام"><select name="interest" className={inputCls}><option value="rent">إيجار</option><option value="buy">شراء</option></select></Field>
          <Field label="الميزانية القصوى"><input name="budget" type="number" min={0} defaultValue={0} className={inputCls} dir="ltr" /></Field>
          <Field label="ملاحظات"><input name="notes" className={inputCls} /></Field>
          <div className="md:col-span-3"><Button disabled={saving}>{saving ? "جارٍ الحفظ…" : "حفظ العميل"}</Button></div>
        </form>
      )}
      {err && <div className="mb-3 rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-700">{err}</div>}
      {loading ? (
        <Skeleton className="h-56 w-full" />
      ) : (
        <div className="grid gap-3 lg:grid-cols-7">
          {stages.map((s) => {
            const list = rows.filter((r) => r.status === s.value);
            return (
              <div key={s.value} className="rounded-2xl border bg-white p-3">
                <div className="flex items-center justify-between">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${s.color}`}>{s.ar}</span>
                  <span className="text-xs font-bold text-slate-400">{list.length}</span>
                </div>
                <div className="mt-3 space-y-2">
                  {list.map((l) => (
                    <div key={l.id} className="rounded-xl bg-slate-50 p-2.5 text-xs">
                      <p className="font-extrabold text-slate-900">{l.fullName}</p>
                      <p className="text-slate-500" dir="ltr">{l.phone}</p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {s.value !== "won" && s.value !== "lost" && (
                          <>
                            <button type="button" onClick={() => void move(l.id, "won")} className="rounded bg-emerald-600 px-2 py-1 font-bold text-white">فائز</button>
                            <button
                              type="button"
                              onClick={() => {
                                const nxt = stages[stages.findIndex((x) => x.value === s.value) + 1];
                                if (nxt) void move(l.id, nxt.value);
                              }}
                              className="rounded bg-slate-900 px-2 py-1 font-bold text-white"
                            >
                              تقدّم ←
                            </button>
                            <button type="button" onClick={() => void move(l.id, "lost")} className="rounded bg-slate-200 px-2 py-1 font-bold">خاسر</button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                  {list.length === 0 && <p className="py-4 text-center text-[11px] text-slate-400">—</p>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
