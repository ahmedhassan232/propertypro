export const GOVERNORATES = [
  "القاهرة",
  "الجيزة",
  "الإسكندرية",
  "الدقهلية",
  "الشرقية",
  "الغربية",
  "المنوفية",
  "القليوبية",
  "البحيرة",
  "كفر الشيخ",
  "دمياط",
  "بورسعيد",
  "الإسماعيلية",
  "السويس",
  "الفيوم",
  "بني سويف",
  "المنيا",
  "أسيوط",
  "سوهاج",
  "قنا",
  "الأقصر",
  "أسوان",
  "البحر الأحمر",
  "مطروح",
  "شمال سيناء",
  "جنوب سيناء",
  "الوادي الجديد",
];

export const PROPERTY_TYPES = [
  { value: "apartment", ar: "شقة", en: "Apartment" },
  { value: "villa", ar: "فيلا", en: "Villa" },
  { value: "building", ar: "عمارة", en: "Building" },
  { value: "compound", ar: "كمبوند", en: "Compound" },
  { value: "office", ar: "مكتب", en: "Office" },
  { value: "shop", ar: "محل", en: "Shop" },
  { value: "warehouse", ar: "مخزن", en: "Warehouse" },
  { value: "land", ar: "أرض", en: "Land" },
  { value: "medical", ar: "طبي", en: "Medical" },
  { value: "administrative", ar: "إداري", en: "Administrative" },
  { value: "commercial", ar: "تجاري", en: "Commercial" },
  { value: "residential", ar: "سكني", en: "Residential" },
  { value: "industrial", ar: "صناعي", en: "Industrial" },
  { value: "tourism", ar: "سياحي", en: "Tourism" },
  { value: "mixed", ar: "مختلط", en: "Mixed-use" },
];

export const LEAD_SOURCES = [
  { value: "website", ar: "الموقع" },
  { value: "facebook", ar: "فيسبوك" },
  { value: "instagram", ar: "انستجرام" },
  { value: "whatsapp", ar: "واتساب" },
  { value: "referral", ar: "ترشيح" },
  { value: "walk_in", ar: "حضور مباشر" },
  { value: "campaign", ar: "حملة" },
  { value: "broker", ar: "وسيط" },
  { value: "other", ar: "أخرى" },
];

export const LEAD_STAGES = [
  { value: "new", ar: "جديد", color: "bg-sky-100 text-sky-800" },
  { value: "contacted", ar: "تم التواصل", color: "bg-indigo-100 text-indigo-800" },
  { value: "qualified", ar: "مؤهل", color: "bg-violet-100 text-violet-800" },
  { value: "viewing", ar: "معاينة مجدولة", color: "bg-amber-100 text-amber-800" },
  { value: "negotiation", ar: "تفاوض", color: "bg-orange-100 text-orange-800" },
  { value: "won", ar: "فائز", color: "bg-emerald-100 text-emerald-800" },
  { value: "lost", ar: "خاسر", color: "bg-rose-100 text-rose-800" },
];

export const PAYMENT_METHODS = [
  { value: "cash", ar: "نقدي" },
  { value: "bank_transfer", ar: "تحويل بنكي" },
  { value: "bank_deposit", ar: "إيداع بنكي" },
  { value: "cheque", ar: "شيك" },
  { value: "card", ar: "بطاقة بنكية" },
  { value: "wallet", ar: "محفظة إلكترونية" },
  { value: "fawry", ar: "فوري" },
  { value: "paymob", ar: "باي موب" },
];

export function formatEGP(n: number | string | null | undefined, locale = "ar-EG"): string {
  const num = Number(n ?? 0);
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "EGP",
      maximumFractionDigits: 0,
    }).format(num);
  } catch {
    return `${num.toLocaleString("en-US")} ج.م`;
  }
}

export function formatDateEG(d: string | Date | null | undefined, locale = "ar-EG"): string {
  if (!d) return "—";
  try {
    const dt = typeof d === "string" ? new Date(d) : d;
    return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "Africa/Cairo" }).format(dt);
  } catch {
    return String(d);
  }
}

export function isValidEgyptianPhone(p: string): boolean {
  return /^(\+?20)?0?1[0-9]{9}$/.test(p.replace(/[\s-]/g, ""));
}

// Tax & commission are configurable — never hardcoded in business logic.
export type TaxSettings = { vatPct: number; withholdingPct: number; stampDuty: number };
export const DEFAULT_TAX_SETTINGS: TaxSettings = { vatPct: 0, withholdingPct: 0, stampDuty: 0 };
