"use client";
import { useEffect, useState } from "react";
import { PageHeader, Card, Badge, Skeleton } from "@/components/ui";

type NotifRow = { id: string; titleAr: string; bodyAr: string | null; type: string; createdAt: string; isRead: boolean };

export default function NotificationsPage() {
  const [rows, setRows] = useState<NotifRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/v1/notifications")
      .then((r) => r.json())
      .then((j) => {
        if (!active) return;
        if (j.success) setRows(j.data);
        else setErr(j.error?.message || "تعذر تحميل الإشعارات");
      })
      .catch(() => active && setErr("تعذر الاتصال بالخادم"))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="الإشعارات" subtitle="تنبيهات العقود والمدفوعات والصيانة والمهام" />
      {err && <div className="mb-3 rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-700">{err}</div>}
      {loading ? (
        <Skeleton className="h-32 w-full" />
      ) : (
        <div className="space-y-2">
          {rows.length === 0 ? (
            <Card><p className="text-sm text-slate-500">لا إشعارات بعد. ستظهر هنا تنبيهات انتهاء العقود واستحقاق الدفعات والصيانة.</p></Card>
          ) : (
            rows.map((n) => (
              <Card key={n.id}>
                <div className="flex items-center justify-between"><p className="font-extrabold">{n.titleAr}</p><Badge>{n.type}</Badge></div>
                {n.bodyAr && <p className="mt-1 text-sm text-slate-500">{n.bodyAr}</p>}
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  );
}
