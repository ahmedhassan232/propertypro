"use client";
import { useCallback, useEffect, useState } from "react";
import { PageHeader, Card, Field, Button, Skeleton, inputCls, Badge, DataTable } from "@/components/ui";
import { PAYMENT_METHODS, formatEGP } from "@/lib/egypt";

type Pay = { id: string; paymentNumber: string; amount: string; method: string; status: string; direction: string; type: string; createdAt: string };
type Exp = { id: string; expenseNumber: string; amount: string; category: string; vendor: string; date: string };

export default function FinancePage() {
  const [tab, setTab] = useState<"payments" | "expenses" | "invoices">("payments");
  const [pays, setPays] = useState<Pay[]>([]);
  const [exps, setExps] = useState<Exp[]>([]);
  const [leases, setLeases] = useState<{ id: string; contractNumber: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmRefundId, setConfirmRefundId] = useState<string | null>(null);
  const [err, setErr] = useState("");

  const fetchAll = useCallback(async () => {
    setErr("");
    try {
      const [p, e, l] = await Promise.all([
        fetch("/api/v1/payments?pageSize=50").then((r) => r.json()),
        fetch("/api/v1/expenses?pageSize=50").then((r) => r.json()),
        fetch("/api/v1/leases?pageSize=100&status=active").then((r) => r.json()),
      ]);
      if (p.success) setPays(p.data);
      if (e.success) setExps(e.data);
      if (l.success) setLeases(l.data);
    } catch {
      setErr("تعذر تحميل البيانات المالية");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/v1/payments?pageSize=50").then((r) => r.json()),
      fetch("/api/v1/expenses?pageSize=50").then((r) => r.json()),
      fetch("/api/v1/leases?pageSize=100&status=active").then((r) => r.json()),
    ])
      .then(([p, e, l]) => {
        if (!active) return;
        if (p.success) setPays(p.data);
        if (e.success) setExps(e.data);
        if (l.success) setLeases(l.data);
      })
      .catch(() => active && setErr("تعذر تحميل البيانات المالية"))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  async function addPayment(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    setSaving(true);
    const form = e.currentTarget;
    const fd = new FormData(form);
    const idempotencyKey = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `pay-${Date.now()}-${Math.random()}`;
    try {
      const res = await fetch("/api/v1/payments", {
        method: "POST",
        headers: { "content-type": "application/json", "idempotency-key": idempotencyKey },
        body: JSON.stringify({
          amount: Number(fd.get("amount")),
          method: fd.get("method"),
          leaseId: fd.get("leaseId") || null,
          direction: "in",
          type: "rent",
          reference: fd.get("ref") || "",
          notes: "",
        }),
      });
      const j = await res.json();
      if (!j.success) {
        setErr(j.error?.message || "فشل تسجيل التحصيل");
        return;
      }
      form.reset();
      await fetchAll();
    } catch {
      setErr("تعذر الاتصال بالخادم");
    } finally {
      setSaving(false);
    }
  }

  async function addExpense(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    setSaving(true);
    const form = e.currentTarget;
    const fd = new FormData(form);
    try {
      const res = await fetch("/api/v1/expenses", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          amount: Number(fd.get("amount")),
          category: fd.get("cat"),
          vendor: fd.get("vendor") || "",
          date: fd.get("date"),
          notes: "",
        }),
      });
      const j = await res.json();
      if (!j.success) {
        setErr(j.error?.message || "فشل تسجيل المصروف");
        return;
      }
      form.reset();
      await fetchAll();
    } catch {
      setErr("تعذر الاتصال بالخادم");
    } finally {
      setSaving(false);
    }
  }

  async function refund(id: string) {
    setErr("");
    setSaving(true);
    try {
      const res = await fetch(`/api/v1/payments/${id}/refund`, { method: "POST" });
      const j = await res.json();
      if (!j.success) {
        setErr(j.error?.message || "فشل الاسترداد");
        return;
      }
      setConfirmRefundId(null);
      await fetchAll();
    } catch {
      setErr("تعذر الاتصال بالخادم");
    } finally {
      setSaving(false);
    }
  }

  const totalIn = pays
    .filter((p) => p.direction === "in" && p.status === "completed")
    .reduce((a, p) => a + Number(p.amount), 0);
  const totalExp = exps.reduce((a, p) => a + Number(p.amount), 0);

  return (
    <div>
      <PageHeader title="المالية والمحاسبة" subtitle="مدفوعات مرقمة بمفتاح idempotency • مصروفات • فواتير — القيود المرحّلة لا تُحذف" />
      <div className="grid gap-4 md:grid-cols-3">
        <Card><p className="text-xs text-slate-500">إجمالي المقبوضات المكتملة</p><p className="text-2xl font-extrabold text-emerald-700">{formatEGP(totalIn)}</p></Card>
        <Card><p className="text-xs text-slate-500">إجمالي المصروفات</p><p className="text-2xl font-extrabold text-rose-700">{formatEGP(totalExp)}</p></Card>
        <Card><p className="text-xs text-slate-500">الصافي</p><p className="text-2xl font-extrabold">{formatEGP(totalIn - totalExp)}</p></Card>
      </div>
      <div className="mt-4 flex gap-2">
        {([["payments", "المدفوعات"], ["expenses", "المصروفات"], ["invoices", "الفواتير"]] as const).map(([v, l]) => (
          <button
            key={v}
            type="button"
            onClick={() => setTab(v)}
            className={`rounded-xl px-4 py-2 text-sm font-bold ${tab === v ? "bg-slate-900 text-white" : "border bg-white"}`}
          >
            {l}
          </button>
        ))}
      </div>
      {err && <div className="mt-3 rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-700">{err}</div>}
      {loading ? (
        <Skeleton className="mt-4 h-48 w-full" />
      ) : (
        <>
          {tab === "payments" && (
            <div className="mt-4 grid gap-4 xl:grid-cols-3">
              <form onSubmit={addPayment} className="space-y-3 rounded-2xl border bg-white p-5">
                <h3 className="font-extrabold">تحصيل جديد (يُرحّل ويُوزّع تلقائياً)</h3>
                <Field label="المبلغ (ج.م) *"><input name="amount" type="number" required min={1} step="0.01" className={inputCls} dir="ltr" /></Field>
                <Field label="العقد (للتوزيع على الجدول)"><select name="leaseId" className={inputCls}><option value="">— بدون ربط —</option>{leases.map((l) => <option key={l.id} value={l.id}>{l.contractNumber}</option>)}</select></Field>
                <Field label="الطريقة"><select name="method" className={inputCls}>{PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.ar}</option>)}</select></Field>
                <Field label="مرجع"><input name="ref" className={inputCls} placeholder="رقم إيصال / تحويل" /></Field>
                <Button disabled={saving} className="w-full">{saving ? "جارٍ الحفظ…" : "حفظ التحصيل"}</Button>
                <p className="text-[11px] leading-5 text-slate-500">فوري وباي موب: موصلات خلف Adapter — تُفعّل بعد الإعداد واختبار webhook.</p>
              </form>
              <div className="xl:col-span-2">
                <DataTable
                  columns={["الرقم", "المبلغ", "الطريقة", "الحالة", ""]}
                  rows={pays}
                  renderRow={(p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-2.5 font-bold" dir="ltr">{p.paymentNumber}</td>
                      <td className="px-4 py-2.5 font-extrabold text-teal-700">{formatEGP(p.amount)}</td>
                      <td className="px-4 py-2.5">{p.method}</td>
                      <td className="px-4 py-2.5"><Badge tone={p.status === "completed" ? "emerald" : "amber"}>{p.status}</Badge></td>
                      <td className="px-4 py-2.5">
                        {p.status === "completed" && p.type !== "refund" && (
                          confirmRefundId === p.id ? (
                            <span className="flex items-center gap-1.5">
                              <button type="button" disabled={saving} onClick={() => void refund(p.id)} className="rounded bg-rose-600 px-2 py-1 text-xs font-bold text-white">تأكيد</button>
                              <button type="button" onClick={() => setConfirmRefundId(null)} className="text-xs font-bold text-slate-500">إلغاء</button>
                            </span>
                          ) : (
                            <button type="button" onClick={() => setConfirmRefundId(p.id)} className="text-xs font-bold text-rose-600">استرداد</button>
                          )
                        )}
                      </td>
                    </tr>
                  )}
                />
              </div>
            </div>
          )}
          {tab === "expenses" && (
            <div className="mt-4 grid gap-4 xl:grid-cols-3">
              <form onSubmit={addExpense} className="space-y-3 rounded-2xl border bg-white p-5">
                <h3 className="font-extrabold">مصروف جديد</h3>
                <Field label="المبلغ *"><input name="amount" type="number" required min={1} step="0.01" className={inputCls} dir="ltr" /></Field>
                <Field label="الفئة"><select name="cat" className={inputCls}><option value="maintenance">صيانة</option><option value="salaries">رواتب</option><option value="marketing">تسويق</option><option value="utilities">مرافق</option><option value="commission">عمولات</option><option value="other">أخرى</option></select></Field>
                <Field label="المورّد"><input name="vendor" className={inputCls} /></Field>
                <Field label="التاريخ *"><input name="date" type="date" required className={inputCls} /></Field>
                <Button disabled={saving} className="w-full">{saving ? "جارٍ الحفظ…" : "حفظ المصروف"}</Button>
              </form>
              <div className="xl:col-span-2">
                <DataTable
                  columns={["الرقم", "الفئة", "المورّد", "المبلغ", "التاريخ"]}
                  rows={exps}
                  renderRow={(x) => (
                    <tr key={x.id}><td className="px-4 py-2.5 font-bold" dir="ltr">{x.expenseNumber}</td><td className="px-4 py-2.5">{x.category}</td><td className="px-4 py-2.5">{x.vendor || "—"}</td><td className="px-4 py-2.5 font-bold text-rose-700">{formatEGP(x.amount)}</td><td className="px-4 py-2.5" dir="ltr">{x.date}</td></tr>
                  )}
                />
              </div>
            </div>
          )}
          {tab === "invoices" && <InvoicePanel />}
        </>
      )}
    </div>
  );
}

function InvoicePanel() {
  const [rows, setRows] = useState<{ id: string; invoiceNumber: string; total: string; status: string; dueDate: string }[]>([]);
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/invoices?pageSize=50")
      .then((r) => r.json())
      .then((j) => {
        if (!active) return;
        if (j.success) setRows(j.data);
        else setErr(j.error?.message || "تعذر تحميل الفواتير");
      })
      .catch(() => active && setErr("تعذر الاتصال بالخادم"));
    return () => {
      active = false;
    };
  }, []);

  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    setSaving(true);
    const form = e.currentTarget;
    const fd = new FormData(form);
    try {
      const res = await fetch("/api/v1/invoices", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ amount: Number(fd.get("amount")), taxAmount: Number(fd.get("tax") || 0), dueDate: fd.get("due"), notes: "" }),
      });
      const created = await res.json();
      if (!created.success) {
        setErr(created.error?.message || "فشل إصدار الفاتورة");
        return;
      }
      form.reset();
      const j = await fetch("/api/v1/invoices?pageSize=50").then((r) => r.json());
      if (j.success) setRows(j.data);
    } catch {
      setErr("تعذر الاتصال بالخادم");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-4 grid gap-4 xl:grid-cols-3">
      <form onSubmit={create} className="space-y-3 rounded-2xl border bg-white p-5">
        <h3 className="font-extrabold">فاتورة جديدة (الضريبة قابلة للضبط — غير مثبتة)</h3>
        {err && <div className="rounded-xl bg-rose-50 p-2 text-xs font-bold text-rose-700">{err}</div>}
        <Field label="المبلغ"><input name="amount" type="number" required min={1} step="0.01" className={inputCls} dir="ltr" /></Field>
        <Field label="الضريبة"><input name="tax" type="number" min={0} step="0.01" defaultValue={0} className={inputCls} dir="ltr" /></Field>
        <Field label="الاستحقاق"><input name="due" type="date" required className={inputCls} /></Field>
        <Button disabled={saving} className="w-full">{saving ? "جارٍ الإصدار…" : "إصدار الفاتورة"}</Button>
      </form>
      <div className="xl:col-span-2">
        <DataTable
          columns={["الرقم", "الإجمالي", "الحالة", "الاستحقاق"]}
          rows={rows}
          renderRow={(x) => (
            <tr key={x.id}><td className="px-4 py-2.5 font-bold" dir="ltr">{x.invoiceNumber}</td><td className="px-4 py-2.5 font-bold">{formatEGP(x.total)}</td><td className="px-4 py-2.5"><Badge>{x.status}</Badge></td><td className="px-4 py-2.5" dir="ltr">{x.dueDate}</td></tr>
          )}
        />
      </div>
    </div>
  );
}
