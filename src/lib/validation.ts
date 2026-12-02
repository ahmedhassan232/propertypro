import { z } from "zod";
import { isSafeHttpUrl } from "./security";

export const phoneEG = z
  .string()
  .regex(/^(\+?20)?0?1[0-9]{9}$/, "رقم هاتف مصري غير صالح — مثال: 01001234567");

export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "صيغة التاريخ يجب أن تكون YYYY-MM-DD");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "الاسم مطلوب").max(200),
  email: z.string().trim().email("بريد إلكتروني غير صالح").max(320),
  password: z.string().min(8, "كلمة المرور 8 أحرف على الأقل").max(128),
  phone: z.string().trim().min(8, "الهاتف مطلوب").max(30),
  organizationName: z.string().trim().min(2, "اسم الشركة مطلوب").max(250),
  governorate: z.string().trim().optional().default("القاهرة"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("بريد إلكتروني غير صالح"),
  password: z.string().min(1, "كلمة المرور مطلوبة"),
});

export const propertySchema = z.object({
  code: z.string().trim().min(1, "الكود مطلوب").max(32),
  nameAr: z.string().trim().min(2, "اسم العقار مطلوب").max(250),
  nameEn: z.string().trim().max(250).optional().default(""),
  type: z.string().trim().min(1).max(40).default("building"),
  purpose: z.enum(["rent", "sale", "both"]).default("rent"),
  status: z.enum(["active", "inactive", "archived", "maintenance"]).default("active"),
  description: z.string().trim().max(2000).optional().default(""),
  governorate: z.string().trim().min(1, "المحافظة مطلوبة").max(120),
  city: z.string().trim().min(1, "المدينة مطلوبة").max(120),
  district: z.string().trim().max(120).optional().default(""),
  street: z.string().trim().max(200).optional().default(""),
  buildingNo: z.string().trim().max(40).optional().default(""),
  constructionYear: z.coerce.number().int().min(1800).max(2100).optional(),
  floors: z.coerce.number().int().min(0).max(300).default(0),
  branchId: z.string().uuid().optional().nullable(),
  primaryOwnerId: z.string().uuid().optional().nullable(),
});

export const propertyUpdateSchema = propertySchema.partial().omit({ code: true });

export const unitSchema = z.object({
  propertyId: z.string().uuid("اختر العقار"),
  unitNumber: z.string().trim().min(1, "رقم الوحدة مطلوب").max(40),
  floor: z.coerce.number().int().min(-10).max(300).default(0),
  area: z.coerce.number().min(1, "المساحة مطلوبة").max(1_000_000),
  bedrooms: z.coerce.number().int().min(0).max(50).default(0),
  bathrooms: z.coerce.number().int().min(0).max(50).default(1),
  finishing: z.string().trim().max(40).default("semi_finished"),
  furnishing: z.string().trim().max(40).default("unfurnished"),
  rentPrice: z.coerce.number().min(0).default(0),
  salePrice: z.coerce.number().min(0).default(0),
  deposit: z.coerce.number().min(0).default(0),
  status: z.enum(["vacant", "occupied", "reserved", "maintenance", "sold"]).default("vacant"),
  purpose: z.enum(["rent", "sale", "both"]).default("rent"),
  description: z.string().trim().max(2000).optional().default(""),
  branchId: z.string().uuid().optional().nullable(),
});

export const unitUpdateSchema = unitSchema.partial().omit({ propertyId: true, branchId: true });

export const ownerSchema = z.object({
  fullName: z.string().trim().min(2, "الاسم مطلوب").max(250),
  type: z.enum(["individual", "company"]).default("individual"),
  phone: z.string().trim().min(8, "الهاتف مطلوب").max(30),
  email: z.string().trim().email().optional().or(z.literal("")),
  nationalId: z.string().trim().max(64).optional().default(""),
  address: z.string().trim().max(500).optional().default(""),
  city: z.string().trim().max(120).optional().default(""),
  governorate: z.string().trim().max(120).optional().default("القاهرة"),
  bankName: z.string().trim().max(160).optional().default(""),
  bankAccount: z.string().trim().max(80).optional().default(""),
  commissionPct: z.coerce.number().min(0).max(100).default(0),
  notes: z.string().trim().max(2000).optional().default(""),
  branchId: z.string().uuid().optional().nullable(),
});

export const tenantSchema = z.object({
  fullName: z.string().trim().min(2, "الاسم مطلوب").max(250),
  type: z.enum(["individual", "company"]).default("individual"),
  phone: z.string().trim().min(8, "الهاتف مطلوب").max(30),
  email: z.string().trim().email().optional().or(z.literal("")),
  nationalId: z.string().trim().max(64).optional().default(""),
  address: z.string().trim().max(500).optional().default(""),
  city: z.string().trim().max(120).optional().default(""),
  governorate: z.string().trim().max(120).optional().default("القاهرة"),
  notes: z.string().trim().max(2000).optional().default(""),
  branchId: z.string().uuid().optional().nullable(),
});

export const leadSchema = z.object({
  fullName: z.string().trim().min(2, "الاسم مطلوب").max(250),
  phone: z.string().trim().min(8, "الهاتف مطلوب").max(30),
  email: z.string().trim().email().optional().or(z.literal("")),
  source: z.string().trim().max(40).default("website"),
  status: z.enum(["new", "contacted", "qualified", "viewing", "negotiation", "won", "lost"]).default("new"),
  interestType: z.enum(["rent", "buy"]).default("rent"),
  budgetMin: z.coerce.number().min(0).default(0),
  budgetMax: z.coerce.number().min(0).default(0),
  preferredCity: z.string().trim().max(120).optional().default(""),
  notes: z.string().trim().max(2000).optional().default(""),
  branchId: z.string().uuid().optional().nullable(),
});

export const leadUpdateSchema = z.object({
  status: z.enum(["new", "contacted", "qualified", "viewing", "negotiation", "won", "lost"]).optional(),
  assignedTo: z.string().uuid().nullable().optional(),
  score: z.coerce.number().int().min(0).max(100).optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
  nextFollowUpAt: z.string().datetime().nullable().optional(),
  lastContactAt: z.string().datetime().nullable().optional(),
  budgetMin: z.coerce.number().min(0).optional(),
  budgetMax: z.coerce.number().min(0).optional(),
  note: z.string().trim().max(500).optional(),
});

export const leaseSchema = z.object({
  propertyId: z.string().uuid("اختر العقار"),
  unitId: z.string().uuid("اختر الوحدة"),
  tenantId: z.string().uuid("اختر المستأجر"),
  ownerId: z.string().uuid().optional().nullable(),
  startDate: isoDateSchema,
  endDate: isoDateSchema,
  monthlyRent: z.coerce.number().min(1, "الإيجار الشهري مطلوب"),
  deposit: z.coerce.number().min(0).default(0),
  paymentFrequency: z.enum(["monthly", "quarterly", "semi_annual", "annual"]).default("monthly"),
  dueDay: z.coerce.number().int().min(1).max(28).default(1),
  graceDays: z.coerce.number().int().min(0).max(60).default(3),
  notes: z.string().trim().max(2000).optional().default(""),
  branchId: z.string().uuid().optional().nullable(),
});

export const paymentSchema = z.object({
  direction: z.enum(["in", "out"]).default("in"),
  type: z.enum(["rent", "deposit", "sale", "commission", "maintenance", "refund", "other"]).default("rent"),
  amount: z.coerce.number().positive("المبلغ يجب أن يكون أكبر من صفر"),
  method: z.enum(["cash", "bank_transfer", "bank_deposit", "cheque", "card", "wallet", "fawry", "paymob"]).default("cash"),
  leaseId: z.string().uuid().optional().nullable(),
  tenantId: z.string().uuid().optional().nullable(),
  ownerId: z.string().uuid().optional().nullable(),
  propertyId: z.string().uuid().optional().nullable(),
  unitId: z.string().uuid().optional().nullable(),
  dueDate: isoDateSchema.optional(),
  reference: z.string().trim().max(160).optional().default(""),
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
  notes: z.string().trim().max(2000).optional().default(""),
  branchId: z.string().uuid().optional().nullable(),
});

export const expenseSchema = z.object({
  category: z.string().trim().min(1).max(64).default("maintenance"),
  vendor: z.string().trim().max(250).optional().default(""),
  amount: z.coerce.number().positive("المبلغ يجب أن يكون أكبر من صفر"),
  date: isoDateSchema,
  propertyId: z.string().uuid().optional().nullable(),
  unitId: z.string().uuid().optional().nullable(),
  notes: z.string().trim().max(2000).optional().default(""),
  branchId: z.string().uuid().optional().nullable(),
});

export const maintenanceSchema = z.object({
  propertyId: z.string().uuid("اختر العقار"),
  unitId: z.string().uuid().optional().nullable(),
  tenantId: z.string().uuid().optional().nullable(),
  title: z.string().trim().min(3, "العنوان مطلوب").max(250),
  description: z.string().trim().min(5, "الوصف مطلوب").max(2000),
  category: z.string().trim().max(40).default("general"),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  estimatedCost: z.coerce.number().min(0).default(0),
  branchId: z.string().uuid().optional().nullable(),
});

export const maintenanceUpdateSchema = z.object({
  action: z.enum(["advance"]).optional(),
  status: z.enum(["submitted", "reviewed", "assigned", "in_progress", "awaiting_approval", "completed", "closed"]).optional(),
  assignedTo: z.string().uuid().nullable().optional(),
  vendorId: z.string().uuid().nullable().optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
  estimatedCost: z.coerce.number().min(0).optional(),
  actualCost: z.coerce.number().min(0).optional(),
  ownerApproval: z.enum(["not_required", "pending", "approved", "rejected"]).optional(),
});

export const salesDealSchema = z
  .object({
    propertyId: z.string().uuid().optional().nullable(),
    unitId: z.string().uuid().optional().nullable(),
    buyerName: z.string().trim().min(2, "اسم المشتري مطلوب").max(250),
    buyerPhone: z.string().trim().min(8, "هاتف المشتري مطلوب").max(30),
    type: z.enum(["cash", "installment"]).default("cash"),
    totalPrice: z.coerce.number().positive("السعر مطلوب"),
    deposit: z.coerce.number().min(0).default(0),
    brokerName: z.string().trim().max(250).optional().default(""),
    commissionPct: z.coerce.number().min(0).max(100).default(0),
    notes: z.string().trim().max(2000).optional().default(""),
    branchId: z.string().uuid().optional().nullable(),
  })
  .refine((data) => data.deposit <= data.totalPrice, {
    message: "المقدم لا يمكن أن يتجاوز السعر الإجمالي",
    path: ["deposit"],
  });

export const documentSchema = z.object({
  entityType: z.enum(["property", "unit", "owner", "tenant", "lease", "invoice", "maintenance", "sales_deal"]),
  entityId: z.string().uuid("معرف الكيان غير صالح"),
  category: z.string().trim().min(1).max(64),
  fileName: z.string().trim().min(1).max(300),
  fileUrl: z
    .string()
    .trim()
    .url("رابط الملف غير صالح")
    .refine(isSafeHttpUrl, "الرابط يجب أن يبدأ بـ http:// أو https://"),
  fileSize: z.coerce.number().int().positive("حجم الملف مطلوب"),
  mimeType: z.string().trim().min(1).max(120),
  expiryDate: isoDateSchema.optional().nullable(),
});

export const organizationUpdateSchema = z.object({
  nameAr: z.string().trim().min(2, "اسم الشركة مطلوب").max(250),
  nameEn: z.string().trim().max(250).optional().default(""),
  phone: z.string().trim().max(30).optional().default(""),
  email: z.string().trim().email("بريد غير صالح").optional().or(z.literal("")),
  city: z.string().trim().max(120).optional().default(""),
  governorate: z.string().trim().max(120).optional().default(""),
  taxNumber: z.string().trim().max(64).optional().default(""),
  commercialRegister: z.string().trim().max(64).optional().default(""),
});

export type RegisterInput = z.infer<typeof registerSchema>;
