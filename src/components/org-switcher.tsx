"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function OrgBranchSwitcher({
  orgs,
  activeOrgId,
}: {
  orgs: { id: string; nameAr: string; role: string }[];
  activeOrgId: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  if (orgs.length <= 1) return null;

  async function switchOrg(id: string) {
    setLoading(true);
    setErr("");
    try {
      const res = await fetch("/api/v1/organizations/switch", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ organizationId: id }),
      });
      const j = await res.json();
      if (!j.success) {
        setErr(j.error?.message || "تعذر تبديل الشركة");
        return;
      }
      router.refresh();
    } catch {
      setErr("تعذر الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm">
      <span className="font-bold text-slate-500">الشركة النشطة:</span>
      <div className="flex flex-wrap gap-2">
        {orgs.map((o) => (
          <button
            key={o.id}
            type="button"
            disabled={loading}
            onClick={() => switchOrg(o.id)}
            className={`rounded-lg px-3 py-1.5 font-bold ${
              o.id === activeOrgId ? "bg-teal-700 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {o.nameAr}
          </button>
        ))}
      </div>
      {err && <span className="text-xs font-bold text-rose-600">{err}</span>}
    </div>
  );
}
