export const PERMISSIONS = [
  "properties.view",
  "properties.create",
  "properties.update",
  "properties.delete",
  "units.manage",
  "owners.view",
  "owners.manage",
  "tenants.view",
  "tenants.manage",
  "leads.view",
  "leads.manage",
  "leases.view",
  "leases.create",
  "leases.approve",
  "leases.terminate",
  "sales.view",
  "sales.manage",
  "payments.view",
  "payments.create",
  "payments.approve",
  "payments.refund",
  "expenses.manage",
  "invoices.manage",
  "maintenance.view",
  "maintenance.manage",
  "maintenance.assign",
  "documents.view",
  "documents.manage",
  "reports.view",
  "reports.export",
  "users.invite",
  "users.manage",
  "branches.manage",
  "settings.manage",
  "subscriptions.manage",
  "audit.view",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const ALL_PERMISSIONS: string[] = [...PERMISSIONS];

const OWNER: string[] = [...ALL_PERMISSIONS];
const ADMIN: string[] = [...ALL_PERMISSIONS];
const GM: string[] = [...ALL_PERMISSIONS].filter((p) => p !== "subscriptions.manage" && p !== "audit.view");
const BRANCH_MANAGER: string[] = [
  "properties.view",
  "properties.create",
  "properties.update",
  "units.manage",
  "owners.view",
  "tenants.view",
  "tenants.manage",
  "leads.view",
  "leads.manage",
  "leases.view",
  "leases.create",
  "sales.view",
  "sales.manage",
  "payments.view",
  "payments.create",
  "expenses.manage",
  "invoices.manage",
  "maintenance.view",
  "maintenance.manage",
  "maintenance.assign",
  "documents.view",
  "documents.manage",
  "reports.view",
  "reports.export",
  "users.invite",
];
const PROPERTY_MANAGER: string[] = [
  "properties.view",
  "properties.create",
  "properties.update",
  "units.manage",
  "owners.view",
  "tenants.view",
  "maintenance.view",
  "maintenance.manage",
  "documents.view",
  "reports.view",
];
const LEASING_MANAGER: string[] = [
  "properties.view",
  "units.manage",
  "tenants.view",
  "tenants.manage",
  "leads.view",
  "leads.manage",
  "leases.view",
  "leases.create",
  "leases.approve",
  "documents.view",
  "reports.view",
];
const SALES_MANAGER: string[] = [
  "properties.view",
  "units.manage",
  "leads.view",
  "leads.manage",
  "sales.view",
  "sales.manage",
  "documents.view",
  "reports.view",
];
const ACCOUNTANT: string[] = [
  "properties.view",
  "tenants.view",
  "leases.view",
  "payments.view",
  "payments.create",
  "expenses.manage",
  "invoices.manage",
  "reports.view",
  "reports.export",
  "documents.view",
];
const FINANCIAL_MANAGER: string[] = [
  "properties.view",
  "tenants.view",
  "leases.view",
  "sales.view",
  "payments.view",
  "payments.create",
  "payments.approve",
  "payments.refund",
  "expenses.manage",
  "invoices.manage",
  "reports.view",
  "reports.export",
  "documents.view",
  "audit.view",
];
const MAINTENANCE_MANAGER: string[] = [
  "properties.view",
  "units.manage",
  "maintenance.view",
  "maintenance.manage",
  "maintenance.assign",
  "expenses.manage",
  "documents.view",
];
const TECHNICIAN: string[] = ["properties.view", "maintenance.view"];
const CRM_AGENT: string[] = ["leads.view", "leads.manage", "tenants.view", "properties.view", "documents.view"];
const BROKER: string[] = ["properties.view", "leads.view", "leads.manage", "sales.view", "reports.view"];
const RECEPTIONIST: string[] = ["properties.view", "tenants.view", "leads.view", "leads.manage", "documents.view"];
const LEGAL: string[] = ["leases.view", "leases.create", "leases.approve", "documents.view", "documents.manage", "reports.view"];
const AUDITOR: string[] = ["properties.view", "leases.view", "payments.view", "reports.view", "audit.view", "documents.view"];
const READ_ONLY: string[] = ["properties.view", "tenants.view", "leases.view", "reports.view", "documents.view"];

export const ROLE_TEMPLATES: Record<string, { ar: string; en: string; permissions: string[] }> = {
  owner: { ar: "مالك المؤسسة", en: "Organization Owner", permissions: OWNER },
  admin: { ar: "مدير المؤسسة", en: "Organization Admin", permissions: ADMIN },
  general_manager: { ar: "مدير عام", en: "General Manager", permissions: GM },
  branch_manager: { ar: "مدير فرع", en: "Branch Manager", permissions: BRANCH_MANAGER },
  property_manager: { ar: "مدير عقارات", en: "Property Manager", permissions: PROPERTY_MANAGER },
  leasing_manager: { ar: "مدير تأجير", en: "Leasing Manager", permissions: LEASING_MANAGER },
  sales_manager: { ar: "مدير مبيعات", en: "Sales Manager", permissions: SALES_MANAGER },
  accountant: { ar: "محاسب", en: "Accountant", permissions: ACCOUNTANT },
  financial_manager: { ar: "مدير مالي", en: "Financial Manager", permissions: FINANCIAL_MANAGER },
  maintenance_manager: { ar: "مدير صيانة", en: "Maintenance Manager", permissions: MAINTENANCE_MANAGER },
  technician: { ar: "فني صيانة", en: "Maintenance Technician", permissions: TECHNICIAN },
  crm_agent: { ar: "موظف CRM", en: "CRM Agent", permissions: CRM_AGENT },
  broker: { ar: "وسيط عقاري", en: "Real Estate Broker", permissions: BROKER },
  receptionist: { ar: "موظف استقبال", en: "Receptionist", permissions: RECEPTIONIST },
  legal: { ar: "مسؤول قانوني", en: "Legal Officer", permissions: LEGAL },
  auditor: { ar: "مدقق", en: "Auditor", permissions: AUDITOR },
  read_only: { ar: "مشاهدة فقط", en: "Read Only", permissions: READ_ONLY },
};

export function permissionsForRole(role: string): string[] {
  return ROLE_TEMPLATES[role]?.permissions ?? READ_ONLY;
}

export function hasPermission(role: string | null | undefined, permission: string): boolean {
  if (!role) return false;
  if (role === "owner" || role === "admin") return true;
  return permissionsForRole(role).includes(permission);
}

export const PERMISSION_MATRIX: { group: string; items: { key: string; ar: string; en: string }[] }[] = [
  {
    group: "العقارات والوحدات",
    items: [
      { key: "properties.view", ar: "عرض العقارات", en: "View properties" },
      { key: "properties.create", ar: "إنشاء عقار", en: "Create property" },
      { key: "properties.update", ar: "تعديل عقار", en: "Update property" },
      { key: "properties.delete", ar: "حذف عقار", en: "Delete property" },
      { key: "units.manage", ar: "إدارة الوحدات", en: "Manage units" },
    ],
  },
  {
    group: "التأجير والمبيعات",
    items: [
      { key: "leases.view", ar: "عرض العقود", en: "View leases" },
      { key: "leases.create", ar: "إنشاء عقد", en: "Create lease" },
      { key: "leases.approve", ar: "اعتماد عقد", en: "Approve lease" },
      { key: "leases.terminate", ar: "إنهاء عقد", en: "Terminate lease" },
      { key: "sales.view", ar: "عرض المبيعات", en: "View sales" },
      { key: "sales.manage", ar: "إدارة المبيعات", en: "Manage sales" },
    ],
  },
  {
    group: "المالية",
    items: [
      { key: "payments.view", ar: "عرض المدفوعات", en: "View payments" },
      { key: "payments.create", ar: "إنشاء مدفوعة", en: "Create payment" },
      { key: "payments.approve", ar: "اعتماد مدفوعة", en: "Approve payment" },
      { key: "payments.refund", ar: "استرداد", en: "Refund" },
      { key: "expenses.manage", ar: "إدارة المصروفات", en: "Manage expenses" },
      { key: "invoices.manage", ar: "إدارة الفواتير", en: "Manage invoices" },
    ],
  },
  {
    group: "الإدارة",
    items: [
      { key: "users.invite", ar: "دعوة مستخدمين", en: "Invite users" },
      { key: "users.manage", ar: "إدارة المستخدمين", en: "Manage users" },
      { key: "branches.manage", ar: "إدارة الفروع", en: "Manage branches" },
      { key: "settings.manage", ar: "إدارة الإعدادات", en: "Manage settings" },
      { key: "reports.view", ar: "عرض التقارير", en: "View reports" },
      { key: "audit.view", ar: "سجل التدقيق", en: "View audit" },
    ],
  },
];
