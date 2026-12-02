"use client";
import { useCallback, useEffect, useState } from "react";
import { PageHeader, Card, Badge, Button, Skeleton } from "@/components/ui";
import { formatEGP } from "@/lib/egypt";

type Plan = { id: string; code: string; nameAr: string; priceMonthly: string; priceAnnual: string; maxProperties: number; maxUnits: number; maxUsers: number; features: Record<string, unknown> };

export default function SubscriptionPage() {
  const [sub, setSub] = useState<Record<string, string> | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingCode, setUpdatingCode] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const fetchSub = useCallback(async () => {
    setErr("");
    try {
      const r = await fetch("/api/v1/subscription").then((x) => x.json());
      if (r.success) {
        setSub(r.data.subscription);
        setPlan(r.data.plan);
        setPlans(r.data.plans || []);
      } else {
        setErr(r.error?.message || "تعذر تحميل بيانات الاشتراك");
      }
    } catch {
      setErr("تعذر الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/subscription")
      .then((x) => x.json())
      .then((r) => {
        if (!active) return;
        if (r.success) {
          setSub(r.data.subscription);
          setPlan(r.data.plan);
          setPlans(r.data.plans || []);
        } else {
          setErr(r.error?.message || "تعذر تحميل بيانات الاشتراك");
        }
      })
      .catch(() => active && setErr("تعذر الاتصال بالخادم"))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  async function upgrade(code: string) {
    setMsg("");
    setErr("");
    setUpdatingCode(code);
    try {
      const r = await fetch("/api/v1/subscription", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ planCode: code, billingCycle: "monthly" }),
      }).then((x) => x.json());
      if (!r.success) {
        setErr(r.error?.message || "فشل تحديث الاشتراك");
        return;
      }
      setMsg("تم تحديث الاشتراك بنجاح");
      await fetchSub();
    } catch {
      setErr("تعذر الاتصال بالخادم");
    } finally {
      setUpdatingCode(null);
    }
  }

  return (
    <div>
      <PageHeader title="الاشتراك والفوترة" subtitle="شهري/سنوي • تجربة • ترقية/تخفيض/إلغاء — الحدود تُفرض على الخادم" />
      {loading ? (
        <Skeleton className="h-44 w-full" />
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <p className="text-xs text-slate-500">الخطة الحالية</p>
            <p className="mt-1 text-xl font-extrabold">{plan?.nameAr || sub?.status || "تجريبية"}</p>
            <p className="mt-1 text-sm text-slate-500">الحالة: <Badge tone={sub?.status === "active" || sub?.status === "trial" ? "emerald" : "amber"}>{sub?.status || "trial"}</Badge></p>
            {plan && <p className="mt-2 font-extrabold text-teal-700">{formatEGP(plan.priceMonthly)} / شهر</p>}
          </Card>
          <Card className="md:col-span-2">
            <h3 className="font-extrabold">الخطط المتاحة (أسعار استرشادية قابلة للتعديل)</h3>
            <div className="mt-3 grid gap-3 md:grid-cols-3">
              {(plans.length
                ? plans
                : [
                    { id: "1", code: "starter", nameAr: "الأساسية", priceMonthly: "499", priceAnnual: "4990", maxProperties: 10, maxUnits: 100, maxUsers: 3, features: {} },
                    { id: "2", code: "professional", nameAr: "الاحترافية", priceMonthly: "1499", priceAnnual: "14990", maxProperties: 100, maxUnits: 1000, maxUsers: 20, features: {} },
                    { id: "3", code: "enterprise", nameAr: "المؤسسات", priceMonthly: "0", priceAnnual: "0", maxProperties: 99999, maxUnits: 99999, maxUsers: 99999, features: {} },
                  ]
              ).map((p) => (
                <div key={p.id} className="rounded-2xl border p-4">
                  <p className="font-extrabold">{p.nameAr}</p>
                  <p className="text-sm font-bold text-teal-700">{p.code === "enterprise" ? "مخصص" : `${formatEGP(p.priceMonthly)} / شهر`}</p>
                  <p className="mt-1 text-[11px] text-slate-500">{p.maxProperties} عقار • {p.maxUnits} وحدة • {p.maxUsers} مستخدم</p>
                  <Button disabled={updatingCode !== null} onClick={() => void upgrade(p.code)} className="mt-3 w-full">
                    {updatingCode === p.code ? "جارٍ التحديث…" : `اختيار ${p.nameAr}`}
                  </Button>
                </div>
              ))}
            </div>
            {err && <p className="mt-3 text-sm font-bold text-rose-600">{err}</p>}
            {msg && <p className="mt-3 text-sm font-bold text-emerald-700">{msg}</p>}
          </Card>
        </div>
      )}
    </div>
  );
}
