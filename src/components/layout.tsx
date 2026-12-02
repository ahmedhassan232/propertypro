"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  Building2,
  LayoutGrid,
  Users,
  UserRound,
  Magnet,
  FileSignature,
  ShoppingBag,
  Wallet,
  Wrench,
  BarChart3,
  FolderOpen,
  Settings,
  CreditCard,
  Bell,
  Search,
  Menu,
  X,
  Globe,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/cn";

const NAV = [
  { href: "/dashboard", label: "لوحة التحكم", icon: LayoutDashboard },
  { href: "/dashboard/properties", label: "العقارات", icon: Building2 },
  { href: "/dashboard/units", label: "الوحدات", icon: LayoutGrid },
  { href: "/dashboard/owners", label: "الملاك", icon: Users },
  { href: "/dashboard/tenants", label: "المستأجرون", icon: UserRound },
  { href: "/dashboard/leads", label: "العملاء CRM", icon: Magnet },
  { href: "/dashboard/leases", label: "عقود الإيجار", icon: FileSignature },
  { href: "/dashboard/sales", label: "المبيعات", icon: ShoppingBag },
  { href: "/dashboard/finance", label: "المالية", icon: Wallet },
  { href: "/dashboard/maintenance", label: "الصيانة", icon: Wrench },
  { href: "/dashboard/reports", label: "التقارير", icon: BarChart3 },
  { href: "/dashboard/documents", label: "المستندات", icon: FolderOpen },
  { href: "/dashboard/users", label: "المستخدمون", icon: ShieldCheck },
  { href: "/dashboard/subscription", label: "الاشتراك", icon: CreditCard },
  { href: "/dashboard/settings", label: "الإعدادات", icon: Settings },
];

export function AppShell({
  children,
  orgName,
  userName,
  userRole,
  notifCount = 0,
  initialLocale = "ar",
  isSuperAdmin = false,
}: {
  children: React.ReactNode;
  orgName: string;
  userName: string;
  userRole: string;
  notifCount?: number;
  initialLocale?: "ar" | "en";
  isSuperAdmin?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [locale, setLocale] = useState<"ar" | "en">(initialLocale);
  const [loggingOut, setLoggingOut] = useState(false);

  function toggleLocale() {
    const next = locale === "ar" ? "en" : "ar";
    setLocale(next);
    document.documentElement.lang = next;
    document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
    document.cookie = `pp_locale=${next};path=/;max-age=31536000;SameSite=Lax`;
    router.refresh();
  }

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/v1/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <Link href="/dashboard" className="flex items-center gap-3 px-5 pb-5 pt-6">
        <div className="grid size-10 place-items-center rounded-2xl bg-teal-700 text-lg font-black text-white shadow">P</div>
        <div>
          <p className="font-extrabold text-slate-900">PropertyPro</p>
          <p className="max-w-[160px] truncate text-xs text-slate-500">{orgName}</p>
        </div>
      </Link>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
        {NAV.map((n) => {
          const active = pathname === n.href || (n.href !== "/dashboard" && pathname.startsWith(n.href));
          const Icon = n.icon;
          return (
            <Link
              key={n.href}
              href={n.href}
              onClick={() => setOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13.5px] font-semibold transition",
                active ? "bg-teal-700 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100"
              )}
            >
              <Icon className="size-[18px] shrink-0" />
              {n.label}
            </Link>
          );
        })}
        {isSuperAdmin && (
          <Link
            href="/super-admin"
            onClick={() => setOpen(false)}
            className="mt-2 flex items-center gap-3 rounded-xl border border-dashed border-slate-300 px-3.5 py-2.5 text-[13.5px] font-semibold text-slate-500 hover:bg-slate-50"
          >
            <ShieldCheck className="size-[18px]" /> الإدارة العليا
          </Link>
        )}
      </nav>
      <div className="border-t border-slate-100 p-4">
        <div className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-full bg-slate-900 text-sm font-bold text-white">
            {userName.slice(0, 1)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-slate-900">{userName}</p>
            <p className="truncate text-xs text-slate-500">{userRole}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            title="تسجيل الخروج"
            aria-label="تسجيل الخروج"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-rose-600 disabled:opacity-50"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-100">
      {/* desktop sidebar — right side for RTL */}
      <aside className="fixed inset-y-0 right-0 hidden w-[264px] border-l border-slate-200 bg-white lg:block">{sidebar}</aside>
      {/* mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 right-0 w-[280px] bg-white shadow-2xl">
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="إغلاق القائمة"
              className="absolute left-3 top-4 rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            >
              <X className="size-5" />
            </button>
            {sidebar}
          </aside>
        </div>
      )}
      <div className="lg:pr-[264px]">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur">
          <div className="flex items-center gap-3 px-4 py-3 lg:px-8">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="فتح القائمة"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="size-5" />
            </button>
            <div className="relative hidden max-w-sm flex-1 md:block">
              <Search className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <input
                placeholder="بحث سريع: عقار، وحدة، مستأجر، عقد…"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-4 pr-10 text-sm outline-none focus:border-teal-600 focus:bg-white"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    const q = (e.target as HTMLInputElement).value.trim();
                    router.push(q ? `/dashboard/properties?q=${encodeURIComponent(q)}` : "/dashboard/properties");
                  }
                }}
              />
            </div>
            <div className="ms-auto flex items-center gap-2">
              <button
                type="button"
                onClick={toggleLocale}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                <Globe className="size-4" /> {locale === "ar" ? "EN" : "عربي"}
              </button>
              <Link href="/dashboard/notifications" className="relative rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50">
                <Bell className="size-4" />
                {notifCount > 0 && (
                  <span className="absolute -left-1 -top-1 grid size-5 place-items-center rounded-full bg-rose-600 text-[10px] font-bold text-white">
                    {notifCount > 9 ? "9+" : notifCount}
                  </span>
                )}
              </Link>
              <Link href="/portal/tenant" className="hidden rounded-xl bg-slate-900 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-slate-800 sm:block">
                بوابات العملاء
              </Link>
            </div>
          </div>
        </header>
        <main className="px-4 py-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
