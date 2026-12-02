import type { Metadata } from "next";
import type { ReactNode } from "react";
import { cookies } from "next/headers";
import "./globals.css";

export const metadata: Metadata = {
  title: "PropertyPro — نظام إدارة العقارات للسوق المصري",
  description:
    "منصة SaaS متعددة الفروع لإدارة العقارات والوحدات والملاك والمستأجرين والعقود والمالية والصيانة — بالعربية أولاً، جنيه مصري، توقيت القاهرة.",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const jar = await cookies();
  const locale = jar.get("pp_locale")?.value === "en" ? "en" : "ar";
  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
      <body className="bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
