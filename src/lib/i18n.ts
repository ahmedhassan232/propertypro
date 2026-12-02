export type Locale = "ar" | "en";

export const STRINGS: Record<string, { ar: string; en: string }> = {
  appName: { ar: "بروبرتي برو", en: "PropertyPro" },
  dashboard: { ar: "لوحة التحكم", en: "Dashboard" },
  properties: { ar: "العقارات", en: "Properties" },
  units: { ar: "الوحدات", en: "Units" },
  owners: { ar: "الملاك", en: "Owners" },
  tenants: { ar: "المستأجرون", en: "Tenants" },
  leads: { ar: "العملاء المحتملون", en: "Leads" },
  leases: { ar: "عقود الإيجار", en: "Leases" },
  sales: { ar: "المبيعات", en: "Sales" },
  finance: { ar: "المالية", en: "Finance" },
  maintenance: { ar: "الصيانة", en: "Maintenance" },
  reports: { ar: "التقارير", en: "Reports" },
  documents: { ar: "المستندات", en: "Documents" },
  settings: { ar: "الإعدادات", en: "Settings" },
  users: { ar: "المستخدمون", en: "Users" },
  totalProperties: { ar: "إجمالي العقارات", en: "Total properties" },
  totalUnits: { ar: "إجمالي الوحدات", en: "Total units" },
  occupancy: { ar: "نسبة الإشغال", en: "Occupancy rate" },
  monthlyRevenue: { ar: "إيراد الشهر", en: "Monthly revenue" },
  outstanding: { ar: "مستحقات متأخرة", en: "Outstanding" },
  expenses: { ar: "المصروفات", en: "Expenses" },
  netIncome: { ar: "صافي الدخل التشغيلي", en: "Net operating income" },
  activeLeases: { ar: "عقود نشطة", en: "Active leases" },
  expiringSoon: { ar: "تنتهي قريباً", en: "Expiring soon" },
  openMaintenance: { ar: "طلبات صيانة مفتوحة", en: "Open maintenance" },
  newLeads: { ar: "عملاء جدد", en: "New leads" },
};

export function t(key: string, locale: Locale = "ar"): string {
  const v = STRINGS[key];
  if (!v) return key;
  return v[locale] ?? v.ar;
}
