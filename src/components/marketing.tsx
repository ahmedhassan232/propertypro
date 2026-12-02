import Link from "next/link";

export function MarketingNav() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-5 py-3.5">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-teal-700 font-black text-white">P</span>
          <span className="font-extrabold">PropertyPro</span>
          <span className="hidden rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-teal-700 sm:inline">مصر</span>
        </Link>
        <nav className="mx-auto hidden items-center gap-6 text-sm font-semibold text-slate-600 lg:flex">
          <Link href="/features" className="hover:text-teal-700">المميزات</Link>
          <Link href="/solutions" className="hover:text-teal-700">الحلول</Link>
          <Link href="/pricing" className="hover:text-teal-700">الأسعار</Link>
          <Link href="/about" className="hover:text-teal-700">من نحن</Link>
          <Link href="/blog" className="hover:text-teal-700">المدونة</Link>
          <Link href="/faq" className="hover:text-teal-700">الأسئلة الشائعة</Link>
          <Link href="/contact" className="hover:text-teal-700">تواصل</Link>
        </nav>
        <div className="ms-auto flex items-center gap-2 lg:ms-0">
          <Link href="/login" className="rounded-xl px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-100">دخول</Link>
          <Link href="/register" className="rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-800">ابدأ مجاناً</Link>
        </div>
      </div>
    </header>
  );
}

export function MarketingFooter() {
  return (
    <footer className="border-t border-slate-200 bg-slate-950 text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-teal-600 font-black text-white">P</span>
            <span className="font-extrabold text-white">PropertyPro</span>
          </div>
          <p className="mt-3 text-sm leading-7 text-slate-400">
            منصة إدارة عقارات مؤسسية للسوق المصري: عقارات، وحدات، عقود، مالية، صيانة، CRM وبوابات للملاك والمستأجرين والوسطاء.
          </p>
          <p className="mt-3 text-xs text-slate-500">العملة: جنيه مصري (EGP) • المنطقة: Africa/Cairo</p>
        </div>
        <div>
          <p className="font-bold text-white">المنتج</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/features" className="hover:text-white">المميزات</Link></li>
            <li><Link href="/pricing" className="hover:text-white">الأسعار</Link></li>
            <li><Link href="/solutions" className="hover:text-white">الحلول</Link></li>
            <li><Link href="/faq" className="hover:text-white">الأسئلة الشائعة</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-bold text-white">الشركة</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/about" className="hover:text-white">من نحن</Link></li>
            <li><Link href="/blog" className="hover:text-white">المدونة</Link></li>
            <li><Link href="/contact" className="hover:text-white">تواصل معنا</Link></li>
            <li><Link href="/super-admin" className="hover:text-white">الإدارة العليا</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-bold text-white">قانوني</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/terms" className="hover:text-white">شروط الاستخدام</Link></li>
            <li><Link href="/privacy" className="hover:text-white">سياسة الخصوصية</Link></li>
            <li><Link href="/login" className="hover:text-white">تسجيل الدخول</Link></li>
            <li><Link href="/register" className="hover:text-white">إنشاء حساب</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} PropertyPro — جميع الحقوق محفوظة. صُنع للسوق العقاري المصري.
      </div>
    </footer>
  );
}
