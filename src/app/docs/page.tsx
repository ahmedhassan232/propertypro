import Link from "next/link";
import { MarketingNav } from "@/components/marketing";
const DOCS = [
  ["architecture", "المعمارية", "Monolith معياري بـ Next.js فقط"],
  ["database", "قاعدة البيانات", "الجداول والفهارس وسياسات الحذف"],
  ["api", "الـ API", "نقاط v1 والقواعد"],
  ["security", "الأمان", "العزل والصلاحيات والتدقيق"],
  ["deployment", "النشر", "Vercel + نسخ احتياطي"],
  ["user-guide", "دليل المستخدم", "خطوات التشغيل اليومي"],
  ["permissions", "مصفوفة الصلاحيات", "الأدوار والمنح"],
  ["testing", "الاختبار", "الوحدات والتكامل وE2E"],
  ["development-roadmap", "خارطة الطريق", "المراحل العشر"],
];
export default function Page() {
  return (
    <div className="min-h-screen bg-white"><MarketingNav />
      <section className="mx-auto max-w-4xl px-5 py-14">
        <h1 className="text-4xl font-black">توثيق PropertyPro</h1>
        <p className="mt-2 text-slate-500">ملفات Markdown في <code dir="ltr">docs/</code> — وهذه فهرس سريع.</p>
        <div className="mt-6 grid gap-3 md:grid-cols-2">
          {DOCS.map(([s, t, d]) => (
            <div key={s} className="rounded-2xl border p-5"><h2 className="font-extrabold">{t} <span className="text-xs text-slate-400" dir="ltr">docs/{s}.md</span></h2><p className="mt-1 text-sm text-slate-500">{d}</p></div>
          ))}
        </div>
        <Link href="/api/health" className="mt-6 inline-block rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white">فحص الصحة: /api/health</Link>
      </section>
    </div>
  );
}
