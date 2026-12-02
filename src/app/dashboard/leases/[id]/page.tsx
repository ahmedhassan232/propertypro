"use client";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { PageHeader, Card, Badge, Button, Field, inputCls } from "@/components/ui";
import { formatEGP } from "@/lib/egypt";

type LeaseDetail = {
  lease: Record<string, string>;
  schedule: { id: string; dueDate: string; amount: string; paidAmount: string; status: string }[];
  approvals: { id: string; action: string; fromStatus: string; toStatus: string; comment: string; createdAt: string }[];
};

export default function LeaseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [d, setD] = useState<LeaseDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [showTerminate, setShowTerminate] = useState(false);
  const [termReason, setTermReason] = useState("");
  const [showRenew, setShowRenew] = useState(false);
  const [renewEndDate, setRenewEndDate] = useState("");

  const fetchLease = useCallback(async () => {
    try {
      const r = await fetch(`/api/v1/leases/${id}`).then((x) => x.json());
      if (r.success) {
        setD(r.data);
      } else {
        setMsg(r.error?.message || "تعذر تحميل بيانات العقد");
      }
    } catch {
      setMsg("تعذر الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let active = true;
    fetch(`/api/v1/leases/${id}`)
      .then((x) => x.json())
      .then((r) => {
        if (!active) return;
        if (r.success) setD(r.data);
        else setMsg(r.error?.message || "تعذر تحميل بيانات العقد");
      })
      .catch(() => active && setMsg("تعذر الاتصال بالخادم"))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [id]);

  async function act(path: string, body?: object) {
    setMsg("");
    setBusy(true);
    try {
      const r = await fetch(`/api/v1/leases/${id}/${path}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body || {}),
      }).then((x) => x.json());
      if (!r.success) {
        setMsg(r.error?.message || "فشل التنفيذ");
        return false;
      }
      await fetchLease();
      return true;
    } catch {
      setMsg("تعذر الاتصال بالخادم");
      return false;
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <div className="rounded-2xl bg-white p-10 text-center">جارٍ التحميل…</div>;
  if (!d) {
    return (
      <div className="rounded-2xl bg-white p-10 text-center">
        <p className="font-bold text-rose-700">{msg || "العقد غير موجود"}</p>
        <Link href="/dashboard/leases" className="mt-4 inline-block text-sm font-bold text-teal-700">← عودة للعقود</Link>
      </div>
    );
  }

  const l = d.lease;
  const paid = d.schedule.reduce((a, s) => a + Number(s.paidAmount || 0), 0);
  const total = d.schedule.reduce((a, s) => a + Number(s.amount || 0), 0);

  return (
    <div>
      <PageHeader
        title={`عقد ${l.contractNumber}`}
        subtitle={`الحالة: ${l.status} • إصدار ${l.version}`}
        back="/dashboard/leases"
        action={
          <>
            {["draft", "review", "approved"].includes(String(l.status)) && (
              <Button disabled={busy} onClick={() => void act("approve", { comment: "اعتماد من اللوحة" })}>
                اعتماد/تفعيل ←
              </Button>
            )}
            {["active", "approved"].includes(String(l.status)) && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setShowTerminate((v) => !v)}
                className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white"
              >
                إنهاء
              </button>
            )}
          </>
        }
      />

      {msg && <div className="mb-3 rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-700">{msg}</div>}

      {showTerminate && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (await act("terminate", { reason: termReason })) {
              setShowTerminate(false);
              setTermReason("");
            }
          }}
          className="mb-4 flex flex-wrap items-end gap-3 rounded-2xl border border-rose-200 bg-rose-50/50 p-4"
        >
          <div className="flex-1">
            <Field label="سبب إنهاء العقد *">
              <input value={termReason} onChange={(e) => setTermReason(e.target.value)} required minLength={3} className={inputCls} placeholder="أدخل سبب الإنهاء…" />
            </Field>
          </div>
          <Button variant="danger" disabled={busy}>تأكيد الإنهاء</Button>
          <Button type="button" variant="outline" onClick={() => setShowTerminate(false)}>إلغاء</Button>
        </form>
      )}

      <div className="grid gap-4 md:grid-cols-4">
        <Card><p className="text-xs text-slate-500">الإيجار الشهري</p><p className="text-xl font-extrabold text-teal-700">{formatEGP(l.monthlyRent)}</p></Card>
        <Card><p className="text-xs text-slate-500">إجمالي الجدول</p><p className="text-xl font-extrabold">{formatEGP(total)}</p></Card>
        <Card><p className="text-xs text-slate-500">المحصّل</p><p className="text-xl font-extrabold text-emerald-700">{formatEGP(paid)}</p></Card>
        <Card><p className="text-xs text-slate-500">المتبقي</p><p className="text-xl font-extrabold text-amber-700">{formatEGP(total - paid)}</p></Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card>
          <h3 className="font-extrabold">جدول السداد ({d.schedule.length})</h3>
          <div className="mt-3 max-h-[420px] space-y-2 overflow-y-auto">
            {d.schedule.map((s) => (
              <div key={s.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm">
                <span dir="ltr">{s.dueDate}</span>
                <span className="font-bold">{formatEGP(s.amount)}</span>
                <Badge tone={s.status === "paid" ? "emerald" : s.status === "partial" ? "amber" : "slate"}>
                  {s.status} • مدفوع {formatEGP(s.paidAmount)}
                </Badge>
              </div>
            ))}
          </div>
          <Link href="/dashboard/finance" className="mt-3 inline-block text-sm font-bold text-teal-700">تسجيل دفعة تحصيل ←</Link>
        </Card>
        <div className="space-y-4">
          <Card>
            <h3 className="font-extrabold">بيانات العقد</h3>
            <dl className="mt-2 space-y-1.5 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">الفترة</dt><dd dir="ltr">{String(l.startDate)} → {String(l.endDate)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">التأمين</dt><dd className="font-bold">{formatEGP(l.deposit)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">يوم الاستحقاق</dt><dd>{String(l.dueDay)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">التوقيع</dt><dd>{String(l.signatureStatus)}</dd></div>
            </dl>
          </Card>
          <Card>
            <h3 className="font-extrabold">سجل الاعتمادات ({d.approvals.length})</h3>
            <div className="mt-2 space-y-2 text-sm">
              {d.approvals.length === 0 ? (
                <p className="text-slate-400">لا حركات بعد.</p>
              ) : (
                d.approvals.map((a) => (
                  <div key={a.id} className="rounded-xl bg-slate-50 px-3 py-2">
                    <b>{a.action}</b>: {a.fromStatus} → {a.toStatus}
                    <p className="text-xs text-slate-500">{a.comment || ""}</p>
                  </div>
                ))
              )}
            </div>
            {["active", "approved", "expiring"].includes(String(l.status)) && (
              <div className="mt-3">
                <button
                  type="button"
                  onClick={() => {
                    setRenewEndDate(String(l.endDate));
                    setShowRenew((v) => !v);
                  }}
                  className="rounded-xl border px-4 py-2 text-sm font-bold"
                >
                  تمديد/تجديد العقد
                </button>
                {showRenew && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (await act("renew", { endDate: renewEndDate })) setShowRenew(false);
                    }}
                    className="mt-3 flex flex-wrap items-end gap-2 rounded-xl bg-slate-50 p-3"
                  >
                    <Field label="تاريخ الانتهاء الجديد">
                      <input type="date" required value={renewEndDate} onChange={(e) => setRenewEndDate(e.target.value)} className={inputCls} />
                    </Field>
                    <Button disabled={busy}>حفظ التجديد</Button>
                  </form>
                )}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
