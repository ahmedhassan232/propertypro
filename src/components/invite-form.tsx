"use client";
import { useState } from "react";
import { Card, Field, Button, inputCls } from "./ui";

export function InviteForm({
  branches,
  roles,
}: {
  branches: { id: string; nameAr: string }[];
  roles: { key: string; ar: string }[];
}) {
  const [link, setLink] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    setLink("");
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const branchVal = fd.get("branchId");
    try {
      const res = await fetch("/api/v1/users", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: fd.get("email"),
          role: fd.get("role"),
          branchId: branchVal ? String(branchVal) : null,
        }),
      });
      const j = await res.json();
      if (!j.success) {
        setErr(j.error?.message || "فشل إنشاء الدعوة");
        return;
      }
      setLink(j.data.inviteLink);
      (e.target as HTMLFormElement).reset();
    } catch {
      setErr("تعذر الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <h3 className="font-extrabold">دعوة مستخدم جديد</h3>
      <form onSubmit={onSubmit} className="mt-3 space-y-3">
        <Field label="البريد *"><input name="email" type="email" required dir="ltr" className={inputCls} /></Field>
        <Field label="الدور">
          <select name="role" className={inputCls}>
            {roles.map((r) => (
              <option key={r.key} value={r.key}>{r.ar}</option>
            ))}
          </select>
        </Field>
        {branches.length > 0 && (
          <Field label="الفرع (اختياري)">
            <select name="branchId" className={inputCls}>
              <option value="">كل الفروع</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>{b.nameAr}</option>
              ))}
            </select>
          </Field>
        )}
        <Button disabled={loading} className="w-full">{loading ? "جارٍ الإنشاء…" : "إنشاء الدعوة"}</Button>
        {err && <p className="text-xs font-bold text-rose-600">{err}</p>}
        {link && <p className="break-all rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-800" dir="ltr">{link}</p>}
      </form>
    </Card>
  );
}
