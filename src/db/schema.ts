import {
  pgTable,
  uuid,
  text,
  varchar,
  timestamp,
  boolean,
  integer,
  numeric,
  jsonb,
  date,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// ---------- Enums (as text unions, stored as text for flexibility) ----------
// We keep enums as text columns with app-level validation to allow easy extension.

// ---------- Identity ----------
export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 200 }).notNull(),
    nameAr: varchar("name_ar", { length: 200 }),
    email: varchar("email", { length: 320 }).notNull(),
    passwordHash: text("password_hash").notNull(),
    phone: varchar("phone", { length: 30 }),
    avatarUrl: text("avatar_url"),
    locale: varchar("locale", { length: 8 }).default("ar").notNull(),
    isSuperAdmin: boolean("is_super_admin").default(false).notNull(),
    isPlatformStaff: boolean("is_platform_staff").default(false).notNull(),
    emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
    mfaEnabled: boolean("mfa_enabled").default(false).notNull(),
    mfaSecret: text("mfa_secret"),
    isActive: boolean("is_active").default(true).notNull(),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("users_email_uidx").on(t.email)]
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    tokenHash: varchar("token_hash", { length: 128 }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ip: varchar("ip", { length: 64 }),
    userAgent: text("user_agent"),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("sessions_user_idx").on(t.userId), uniqueIndex("sessions_token_uidx").on(t.tokenHash)]
);

export const verificationTokens = pgTable(
  "verification_tokens",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    identifier: varchar("identifier", { length: 320 }).notNull(),
    token: varchar("token", { length: 128 }).notNull(),
    type: varchar("type", { length: 32 }).notNull(), // email_verify | password_reset | org_invite
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    payload: jsonb("payload"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("vt_token_uidx").on(t.token), index("vt_identifier_idx").on(t.identifier)]
);

// ---------- Organizations / SaaS core ----------
export const organizations = pgTable(
  "organizations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    nameAr: varchar("name_ar", { length: 250 }).notNull(),
    nameEn: varchar("name_en", { length: 250 }),
    slug: varchar("slug", { length: 120 }).notNull(),
    logoUrl: text("logo_url"),
    primaryColor: varchar("primary_color", { length: 16 }).default("#0f766e"),
    phone: varchar("phone", { length: 30 }),
    email: varchar("email", { length: 320 }),
    address: text("address"),
    city: varchar("city", { length: 120 }),
    governorate: varchar("governorate", { length: 120 }),
    taxNumber: varchar("tax_number", { length: 64 }),
    commercialRegister: varchar("commercial_register", { length: 64 }),
    currency: varchar("currency", { length: 8 }).default("EGP").notNull(),
    locale: varchar("locale", { length: 8 }).default("ar").notNull(),
    timezone: varchar("timezone", { length: 64 }).default("Africa/Cairo").notNull(),
    settings: jsonb("settings").default({}),
    branding: jsonb("branding").default({}),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("org_slug_uidx").on(t.slug)]
);

export const branches = pgTable(
  "branches",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
    nameAr: varchar("name_ar", { length: 200 }).notNull(),
    nameEn: varchar("name_en", { length: 200 }),
    code: varchar("code", { length: 32 }).notNull(),
    city: varchar("city", { length: 120 }),
    governorate: varchar("governorate", { length: 120 }),
    address: text("address"),
    phone: varchar("phone", { length: 30 }),
    managerId: uuid("manager_id").references(() => users.id, { onDelete: "set null" }),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("branches_org_idx").on(t.organizationId),
    uniqueIndex("branches_org_code_uidx").on(t.organizationId, t.code),
  ]
);

export const memberships = pgTable(
  "memberships",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    role: varchar("role", { length: 64 }).notNull().default("read_only"),
    branchId: uuid("branch_id").references(() => branches.id, { onDelete: "set null" }),
    isActive: boolean("is_active").default(true).notNull(),
    joinedAt: timestamp("joined_at", { withTimezone: true }).defaultNow().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("memberships_org_idx").on(t.organizationId),
    index("memberships_user_idx").on(t.userId),
    uniqueIndex("memberships_org_user_uidx").on(t.organizationId, t.userId),
  ]
);

export const roles = pgTable(
  "roles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").references(() => organizations.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 120 }).notNull(),
    nameAr: varchar("name_ar", { length: 120 }),
    description: text("description"),
    isSystem: boolean("is_system").default(false).notNull(),
    permissions: jsonb("permissions").default([]).notNull(),
    branchScoped: boolean("branch_scoped").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("roles_org_idx").on(t.organizationId)]
);

export const invitations = pgTable(
  "invitations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
    email: varchar("email", { length: 320 }).notNull(),
    role: varchar("role", { length: 64 }).notNull().default("read_only"),
    branchId: uuid("branch_id").references(() => branches.id, { onDelete: "set null" }),
    token: varchar("token", { length: 128 }).notNull(),
    status: varchar("status", { length: 24 }).default("pending").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    invitedBy: uuid("invited_by").references(() => users.id, { onDelete: "set null" }),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("inv_token_uidx").on(t.token), index("inv_org_idx").on(t.organizationId)]
);

// ---------- Property domain ----------
export const owners = pgTable(
  "owners",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
    branchId: uuid("branch_id").references(() => branches.id, { onDelete: "set null" }),
    fullName: varchar("full_name", { length: 250 }).notNull(),
    fullNameAr: varchar("full_name_ar", { length: 250 }),
    type: varchar("type", { length: 24 }).default("individual").notNull(),
    nationalId: varchar("national_id", { length: 64 }),
    phone: varchar("phone", { length: 30 }).notNull(),
    phone2: varchar("phone2", { length: 30 }),
    email: varchar("email", { length: 320 }),
    address: text("address"),
    city: varchar("city", { length: 120 }),
    governorate: varchar("governorate", { length: 120 }),
    bankName: varchar("bank_name", { length: 160 }),
    bankAccount: varchar("bank_account", { length: 80 }),
    iban: varchar("iban", { length: 64 }),
    commissionPct: numeric("commission_pct", { precision: 5, scale: 2 }).default("0"),
    notes: text("notes"),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("owners_org_idx").on(t.organizationId), index("owners_phone_idx").on(t.organizationId, t.phone)]
);

export const properties = pgTable(
  "properties",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
    branchId: uuid("branch_id").references(() => branches.id, { onDelete: "set null" }),
    code: varchar("code", { length: 32 }).notNull(),
    nameAr: varchar("name_ar", { length: 250 }).notNull(),
    nameEn: varchar("name_en", { length: 250 }),
    type: varchar("type", { length: 40 }).notNull().default("building"),
    purpose: varchar("purpose", { length: 24 }).notNull().default("rent"),
    status: varchar("status", { length: 24 }).notNull().default("active"),
    description: text("description"),
    country: varchar("country", { length: 80 }).default("Egypt").notNull(),
    governorate: varchar("governorate", { length: 120 }),
    city: varchar("city", { length: 120 }),
    district: varchar("district", { length: 120 }),
    street: varchar("street", { length: 200 }),
    buildingNo: varchar("building_no", { length: 40 }),
    latitude: numeric("latitude", { precision: 10, scale: 7 }),
    longitude: numeric("longitude", { precision: 10, scale: 7 }),
    constructionYear: integer("construction_year"),
    floors: integer("floors").default(0),
    totalUnits: integer("total_units").default(0),
    facilities: jsonb("facilities").default([]),
    amenities: jsonb("amenities").default([]),
    images: jsonb("images").default([]),
    primaryOwnerId: uuid("primary_owner_id").references(() => owners.id, { onDelete: "set null" }),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("props_org_idx").on(t.organizationId),
    uniqueIndex("props_org_code_uidx").on(t.organizationId, t.code),
    index("props_branch_idx").on(t.branchId),
    index("props_gov_idx").on(t.governorate),
  ]
);

export const propertyOwnerships = pgTable(
  "property_ownerships",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
    propertyId: uuid("property_id").notNull().references(() => properties.id, { onDelete: "cascade" }),
    ownerId: uuid("owner_id").notNull().references(() => owners.id, { onDelete: "restrict" }),
    sharePct: numeric("share_pct", { precision: 5, scale: 2 }).notNull().default("100"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("pown_org_idx").on(t.organizationId), index("pown_prop_idx").on(t.propertyId)]
);

export const tenants = pgTable(
  "tenants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
    branchId: uuid("branch_id").references(() => branches.id, { onDelete: "set null" }),
    fullName: varchar("full_name", { length: 250 }).notNull(),
    fullNameAr: varchar("full_name_ar", { length: 250 }),
    type: varchar("type", { length: 24 }).default("individual").notNull(),
    nationalId: varchar("national_id", { length: 64 }),
    phone: varchar("phone", { length: 30 }).notNull(),
    phone2: varchar("phone2", { length: 30 }),
    email: varchar("email", { length: 320 }),
    address: text("address"),
    city: varchar("city", { length: 120 }),
    governorate: varchar("governorate", { length: 120 }),
    employer: varchar("employer", { length: 200 }),
    emergencyContact: varchar("emergency_contact", { length: 200 }),
    notes: text("notes"),
    balance: numeric("balance", { precision: 14, scale: 2 }).default("0").notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("tenants_org_idx").on(t.organizationId), index("tenants_phone_idx").on(t.organizationId, t.phone)]
);

export const units = pgTable(
  "units",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
    branchId: uuid("branch_id").references(() => branches.id, { onDelete: "set null" }),
    propertyId: uuid("property_id").notNull().references(() => properties.id, { onDelete: "cascade" }),
    unitNumber: varchar("unit_number", { length: 40 }).notNull(),
    floor: integer("floor").default(0),
    area: numeric("area", { precision: 10, scale: 2 }),
    bedrooms: integer("bedrooms").default(0),
    bathrooms: integer("bathrooms").default(0),
    finishing: varchar("finishing", { length: 40 }).default("semi_finished"),
    furnishing: varchar("furnishing", { length: 40 }).default("unfurnished"),
    rentPrice: numeric("rent_price", { precision: 14, scale: 2 }).default("0"),
    salePrice: numeric("sale_price", { precision: 14, scale: 2 }).default("0"),
    deposit: numeric("deposit", { precision: 14, scale: 2 }).default("0"),
    status: varchar("status", { length: 24 }).default("vacant").notNull(),
    purpose: varchar("purpose", { length: 24 }).default("rent").notNull(),
    currentTenantId: uuid("current_tenant_id").references(() => tenants.id, { onDelete: "set null" }),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("units_org_idx").on(t.organizationId),
    index("units_prop_idx").on(t.propertyId),
    uniqueIndex("units_prop_number_uidx").on(t.propertyId, t.unitNumber),
  ]
);

// ---------- CRM ----------
export const leads = pgTable(
  "leads",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
    branchId: uuid("branch_id").references(() => branches.id, { onDelete: "set null" }),
    fullName: varchar("full_name", { length: 250 }).notNull(),
    phone: varchar("phone", { length: 30 }).notNull(),
    email: varchar("email", { length: 320 }),
    source: varchar("source", { length: 40 }).default("website").notNull(),
    status: varchar("status", { length: 40 }).default("new").notNull(),
    interestType: varchar("interest_type", { length: 24 }).default("rent").notNull(),
    budgetMin: numeric("budget_min", { precision: 14, scale: 2 }).default("0"),
    budgetMax: numeric("budget_max", { precision: 14, scale: 2 }).default("0"),
    preferredCity: varchar("preferred_city", { length: 120 }),
    preferredType: varchar("preferred_type", { length: 40 }),
    assignedTo: uuid("assigned_to").references(() => users.id, { onDelete: "set null" }),
    score: integer("score").default(0),
    campaign: varchar("campaign", { length: 160 }),
    notes: text("notes"),
    lastContactAt: timestamp("last_contact_at", { withTimezone: true }),
    nextFollowUpAt: timestamp("next_follow_up_at", { withTimezone: true }),
    convertedAt: timestamp("converted_at", { withTimezone: true }),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("leads_org_idx").on(t.organizationId),
    index("leads_status_idx").on(t.organizationId, t.status),
    index("leads_assigned_idx").on(t.assignedTo),
  ]
);

export const leadActivities = pgTable(
  "lead_activities",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
    leadId: uuid("lead_id").notNull().references(() => leads.id, { onDelete: "cascade" }),
    type: varchar("type", { length: 40 }).notNull().default("note"),
    title: varchar("title", { length: 250 }).notNull(),
    description: text("description"),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("lact_lead_idx").on(t.leadId), index("lact_org_idx").on(t.organizationId)]
);

export const tasks = pgTable(
  "tasks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 250 }).notNull(),
    description: text("description"),
    relatedType: varchar("related_type", { length: 40 }),
    relatedId: uuid("related_id"),
    assignedTo: uuid("assigned_to").references(() => users.id, { onDelete: "set null" }),
    dueAt: timestamp("due_at", { withTimezone: true }),
    priority: varchar("priority", { length: 16 }).default("medium").notNull(),
    status: varchar("status", { length: 24 }).default("open").notNull(),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("tasks_org_idx").on(t.organizationId), index("tasks_assigned_idx").on(t.assignedTo)]
);

export const appointments = pgTable(
  "appointments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
    branchId: uuid("branch_id").references(() => branches.id, { onDelete: "set null" }),
    title: varchar("title", { length: 250 }).notNull(),
    leadId: uuid("lead_id").references(() => leads.id, { onDelete: "set null" }),
    propertyId: uuid("property_id").references(() => properties.id, { onDelete: "set null" }),
    unitId: uuid("unit_id").references(() => units.id, { onDelete: "set null" }),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    assignedTo: uuid("assigned_to").references(() => users.id, { onDelete: "set null" }),
    status: varchar("status", { length: 24 }).default("scheduled").notNull(),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("appt_org_idx").on(t.organizationId)]
);

// ---------- Leasing ----------
export const leases = pgTable(
  "leases",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
    branchId: uuid("branch_id").references(() => branches.id, { onDelete: "set null" }),
    contractNumber: varchar("contract_number", { length: 40 }).notNull(),
    propertyId: uuid("property_id").notNull().references(() => properties.id, { onDelete: "restrict" }),
    unitId: uuid("unit_id").notNull().references(() => units.id, { onDelete: "restrict" }),
    ownerId: uuid("owner_id").references(() => owners.id, { onDelete: "set null" }),
    tenantId: uuid("tenant_id").notNull().references(() => tenants.id, { onDelete: "restrict" }),
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    monthlyRent: numeric("monthly_rent", { precision: 14, scale: 2 }).notNull(),
    deposit: numeric("deposit", { precision: 14, scale: 2 }).default("0").notNull(),
    paymentFrequency: varchar("payment_frequency", { length: 24 }).default("monthly").notNull(),
    dueDay: integer("due_day").default(1).notNull(),
    graceDays: integer("grace_days").default(3).notNull(),
    lateFeePct: numeric("late_fee_pct", { precision: 5, scale: 2 }).default("0"),
    renewalTerms: text("renewal_terms"),
    commission: numeric("commission", { precision: 14, scale: 2 }).default("0"),
    status: varchar("status", { length: 24 }).default("draft").notNull(),
    version: integer("version").default(1).notNull(),
    signatureStatus: varchar("signature_status", { length: 24 }).default("unsigned").notNull(),
    attachments: jsonb("attachments").default([]),
    notes: text("notes"),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    approvedBy: uuid("approved_by").references(() => users.id, { onDelete: "set null" }),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    terminatedAt: timestamp("terminated_at", { withTimezone: true }),
    terminationReason: text("termination_reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("leases_org_idx").on(t.organizationId),
    uniqueIndex("leases_org_number_uidx").on(t.organizationId, t.contractNumber),
    index("leases_unit_idx").on(t.unitId),
    index("leases_tenant_idx").on(t.tenantId),
    index("leases_status_idx").on(t.organizationId, t.status),
  ]
);

export const leasePayments = pgTable(
  "lease_payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
    leaseId: uuid("lease_id").notNull().references(() => leases.id, { onDelete: "cascade" }),
    dueDate: date("due_date").notNull(),
    amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
    paidAmount: numeric("paid_amount", { precision: 14, scale: 2 }).default("0").notNull(),
    status: varchar("status", { length: 24 }).default("due").notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("lpay_lease_idx").on(t.leaseId),
    index("lpay_org_idx").on(t.organizationId),
    uniqueIndex("lpay_lease_due_uidx").on(t.leaseId, t.dueDate),
  ]
);

export const leaseApprovals = pgTable(
  "lease_approvals",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
    leaseId: uuid("lease_id").notNull().references(() => leases.id, { onDelete: "cascade" }),
    action: varchar("action", { length: 24 }).notNull(),
    fromStatus: varchar("from_status", { length: 24 }),
    toStatus: varchar("to_status", { length: 24 }),
    comment: text("comment"),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("lappr_lease_idx").on(t.leaseId)]
);

// ---------- Sales ----------
export const salesDeals = pgTable(
  "sales_deals",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
    branchId: uuid("branch_id").references(() => branches.id, { onDelete: "set null" }),
    dealNumber: varchar("deal_number", { length: 40 }).notNull(),
    propertyId: uuid("property_id").references(() => properties.id, { onDelete: "set null" }),
    unitId: uuid("unit_id").references(() => units.id, { onDelete: "set null" }),
    buyerName: varchar("buyer_name", { length: 250 }).notNull(),
    buyerPhone: varchar("buyer_phone", { length: 30 }).notNull(),
    buyerEmail: varchar("buyer_email", { length: 320 }),
    type: varchar("type", { length: 24 }).default("cash").notNull(),
    totalPrice: numeric("total_price", { precision: 14, scale: 2 }).notNull(),
    deposit: numeric("deposit", { precision: 14, scale: 2 }).default("0").notNull(),
    paidAmount: numeric("paid_amount", { precision: 14, scale: 2 }).default("0").notNull(),
    status: varchar("status", { length: 32 }).default("offer").notNull(),
    brokerName: varchar("broker_name", { length: 250 }),
    commissionPct: numeric("commission_pct", { precision: 5, scale: 2 }).default("0"),
    commissionAmount: numeric("commission_amount", { precision: 14, scale: 2 }).default("0"),
    notes: text("notes"),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("sdeals_org_idx").on(t.organizationId),
    uniqueIndex("sdeals_org_number_uidx").on(t.organizationId, t.dealNumber),
  ]
);

export const installments = pgTable(
  "installments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
    dealId: uuid("deal_id").notNull().references(() => salesDeals.id, { onDelete: "cascade" }),
    dueDate: date("due_date").notNull(),
    amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
    paidAmount: numeric("paid_amount", { precision: 14, scale: 2 }).default("0").notNull(),
    status: varchar("status", { length: 24 }).default("due").notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("inst_deal_idx").on(t.dealId), uniqueIndex("inst_deal_due_uidx").on(t.dealId, t.dueDate)]
);

// ---------- Finance ----------
export const chartAccounts = pgTable(
  "chart_accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
    code: varchar("code", { length: 32 }).notNull(),
    nameAr: varchar("name_ar", { length: 200 }).notNull(),
    nameEn: varchar("name_en", { length: 200 }),
    type: varchar("type", { length: 24 }).notNull(),
    parentId: uuid("parent_id"),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("coa_org_idx").on(t.organizationId),
    uniqueIndex("coa_org_code_uidx").on(t.organizationId, t.code),
  ]
);

export const journalEntries = pgTable(
  "journal_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
    branchId: uuid("branch_id").references(() => branches.id, { onDelete: "set null" }),
    entryNumber: varchar("entry_number", { length: 40 }).notNull(),
    date: date("date").notNull(),
    description: text("description").notNull(),
    reference: varchar("reference", { length: 120 }),
    status: varchar("status", { length: 24 }).default("posted").notNull(),
    totalDebit: numeric("total_debit", { precision: 14, scale: 2 }).default("0").notNull(),
    totalCredit: numeric("total_credit", { precision: 14, scale: 2 }).default("0").notNull(),
    reversedBy: uuid("reversed_by"),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("je_org_idx").on(t.organizationId),
    uniqueIndex("je_org_number_uidx").on(t.organizationId, t.entryNumber),
  ]
);

export const journalLines = pgTable(
  "journal_lines",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    entryId: uuid("entry_id").notNull().references(() => journalEntries.id, { onDelete: "cascade" }),
    accountId: uuid("account_id").notNull().references(() => chartAccounts.id, { onDelete: "restrict" }),
    debit: numeric("debit", { precision: 14, scale: 2 }).default("0").notNull(),
    credit: numeric("credit", { precision: 14, scale: 2 }).default("0").notNull(),
    description: text("description"),
  },
  (t) => [index("jl_entry_idx").on(t.entryId)]
);

export const bankAccounts = pgTable(
  "bank_accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
    branchId: uuid("branch_id").references(() => branches.id, { onDelete: "set null" }),
    bankName: varchar("bank_name", { length: 160 }).notNull(),
    accountName: varchar("account_name", { length: 200 }).notNull(),
    accountNumber: varchar("account_number", { length: 80 }).notNull(),
    iban: varchar("iban", { length: 64 }),
    balance: numeric("balance", { precision: 14, scale: 2 }).default("0").notNull(),
    currency: varchar("currency", { length: 8 }).default("EGP").notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("bank_org_idx").on(t.organizationId)]
);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
    branchId: uuid("branch_id").references(() => branches.id, { onDelete: "set null" }),
    paymentNumber: varchar("payment_number", { length: 40 }).notNull(),
    direction: varchar("direction", { length: 8 }).notNull().default("in"),
    type: varchar("type", { length: 32 }).default("rent").notNull(),
    leaseId: uuid("lease_id").references(() => leases.id, { onDelete: "set null" }),
    dealId: uuid("deal_id").references(() => salesDeals.id, { onDelete: "set null" }),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "set null" }),
    ownerId: uuid("owner_id").references(() => owners.id, { onDelete: "set null" }),
    propertyId: uuid("property_id").references(() => properties.id, { onDelete: "set null" }),
    unitId: uuid("unit_id").references(() => units.id, { onDelete: "set null" }),
    amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
    allocatedAmount: numeric("allocated_amount", { precision: 14, scale: 2 }).default("0").notNull(),
    method: varchar("method", { length: 32 }).default("cash").notNull(),
    status: varchar("status", { length: 24 }).default("completed").notNull(),
    dueDate: date("due_date"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    reference: varchar("reference", { length: 160 }),
    providerRef: varchar("provider_ref", { length: 160 }),
    idempotencyKey: varchar("idempotency_key", { length: 128 }).notNull(),
    notes: text("notes"),
    receiptUrl: text("receipt_url"),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("pay_org_idx").on(t.organizationId),
    uniqueIndex("pay_org_number_uidx").on(t.organizationId, t.paymentNumber),
    uniqueIndex("pay_idem_uidx").on(t.organizationId, t.idempotencyKey),
    index("pay_lease_idx").on(t.leaseId),
    index("pay_status_idx").on(t.organizationId, t.status),
  ]
);

export const expenses = pgTable(
  "expenses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
    branchId: uuid("branch_id").references(() => branches.id, { onDelete: "set null" }),
    expenseNumber: varchar("expense_number", { length: 40 }).notNull(),
    category: varchar("category", { length: 64 }).notNull().default("maintenance"),
    vendor: varchar("vendor", { length: 250 }),
    amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
    taxAmount: numeric("tax_amount", { precision: 14, scale: 2 }).default("0").notNull(),
    date: date("date").notNull(),
    status: varchar("status", { length: 24 }).default("approved").notNull(),
    propertyId: uuid("property_id").references(() => properties.id, { onDelete: "set null" }),
    unitId: uuid("unit_id").references(() => units.id, { onDelete: "set null" }),
    bankAccountId: uuid("bank_account_id").references(() => bankAccounts.id, { onDelete: "set null" }),
    receiptUrl: text("receipt_url"),
    notes: text("notes"),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("exp_org_idx").on(t.organizationId),
    uniqueIndex("exp_org_number_uidx").on(t.organizationId, t.expenseNumber),
  ]
);

export const invoices = pgTable(
  "invoices",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
    branchId: uuid("branch_id").references(() => branches.id, { onDelete: "set null" }),
    invoiceNumber: varchar("invoice_number", { length: 40 }).notNull(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "set null" }),
    ownerId: uuid("owner_id").references(() => owners.id, { onDelete: "set null" }),
    leaseId: uuid("lease_id").references(() => leases.id, { onDelete: "set null" }),
    amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
    taxAmount: numeric("tax_amount", { precision: 14, scale: 2 }).default("0").notNull(),
    total: numeric("total", { precision: 14, scale: 2 }).notNull(),
    paidAmount: numeric("paid_amount", { precision: 14, scale: 2 }).default("0").notNull(),
    status: varchar("status", { length: 24 }).default("issued").notNull(),
    dueDate: date("due_date").notNull(),
    issuedAt: timestamp("issued_at", { withTimezone: true }).defaultNow().notNull(),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("invoices_org_idx").on(t.organizationId),
    uniqueIndex("invoices_org_number_uidx").on(t.organizationId, t.invoiceNumber),
  ]
);

export const ownerPayouts = pgTable(
  "owner_payouts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
    ownerId: uuid("owner_id").notNull().references(() => owners.id, { onDelete: "restrict" }),
    amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
    periodFrom: date("period_from").notNull(),
    periodTo: date("period_to").notNull(),
    status: varchar("status", { length: 24 }).default("pending").notNull(),
    method: varchar("method", { length: 32 }).default("bank_transfer").notNull(),
    reference: varchar("reference", { length: 160 }),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("payout_org_idx").on(t.organizationId), index("payout_owner_idx").on(t.ownerId)]
);

// ---------- Maintenance ----------
export const vendors = pgTable(
  "vendors",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 250 }).notNull(),
    specialty: varchar("specialty", { length: 120 }),
    phone: varchar("phone", { length: 30 }).notNull(),
    email: varchar("email", { length: 320 }),
    address: text("address"),
    rating: integer("rating").default(0),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("vendors_org_idx").on(t.organizationId)]
);

export const maintenanceRequests = pgTable(
  "maintenance_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
    branchId: uuid("branch_id").references(() => branches.id, { onDelete: "set null" }),
    requestNumber: varchar("request_number", { length: 40 }).notNull(),
    propertyId: uuid("property_id").notNull().references(() => properties.id, { onDelete: "restrict" }),
    unitId: uuid("unit_id").references(() => units.id, { onDelete: "set null" }),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "set null" }),
    title: varchar("title", { length: 250 }).notNull(),
    description: text("description").notNull(),
    category: varchar("category", { length: 40 }).default("general").notNull(),
    priority: varchar("priority", { length: 16 }).default("medium").notNull(),
    status: varchar("status", { length: 32 }).default("submitted").notNull(),
    assignedTo: uuid("assigned_to").references(() => users.id, { onDelete: "set null" }),
    vendorId: uuid("vendor_id").references(() => vendors.id, { onDelete: "set null" }),
    estimatedCost: numeric("estimated_cost", { precision: 14, scale: 2 }).default("0"),
    actualCost: numeric("actual_cost", { precision: 14, scale: 2 }).default("0"),
    slaDueAt: timestamp("sla_due_at", { withTimezone: true }),
    photos: jsonb("photos").default([]),
    ownerApproval: varchar("owner_approval", { length: 24 }).default("not_required"),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("maint_org_idx").on(t.organizationId),
    uniqueIndex("maint_org_number_uidx").on(t.organizationId, t.requestNumber),
    index("maint_status_idx").on(t.organizationId, t.status),
  ]
);

// ---------- Documents / Comms / Governance ----------
export const documents = pgTable(
  "documents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
    branchId: uuid("branch_id").references(() => branches.id, { onDelete: "set null" }),
    entityType: varchar("entity_type", { length: 40 }).notNull(),
    entityId: uuid("entity_id").notNull(),
    category: varchar("category", { length: 64 }).notNull(),
    fileName: varchar("file_name", { length: 300 }).notNull(),
    fileUrl: text("file_url").notNull(),
    fileSize: integer("file_size").default(0),
    mimeType: varchar("mime_type", { length: 120 }),
    expiryDate: date("expiry_date"),
    version: integer("version").default(1).notNull(),
    uploadedBy: uuid("uploaded_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("docs_org_idx").on(t.organizationId), index("docs_entity_idx").on(t.entityType, t.entityId)]
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").references(() => organizations.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    titleAr: varchar("title_ar", { length: 300 }).notNull(),
    titleEn: varchar("title_en", { length: 300 }),
    bodyAr: text("body_ar"),
    bodyEn: text("body_en"),
    type: varchar("type", { length: 64 }).notNull().default("general"),
    channel: varchar("channel", { length: 16 }).default("inapp").notNull(),
    isRead: boolean("is_read").default(false).notNull(),
    relatedType: varchar("related_type", { length: 40 }),
    relatedId: uuid("related_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("notif_user_idx").on(t.userId), index("notif_org_idx").on(t.organizationId)]
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").references(() => organizations.id, { onDelete: "set null" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    action: varchar("action", { length: 120 }).notNull(),
    entityType: varchar("entity_type", { length: 80 }).notNull(),
    entityId: varchar("entity_id", { length: 80 }),
    oldValues: jsonb("old_values"),
    newValues: jsonb("new_values"),
    ip: varchar("ip", { length: 64 }),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("audit_org_idx").on(t.organizationId), index("audit_entity_idx").on(t.entityType, t.entityId)]
);

// ---------- SaaS billing ----------
export const subscriptionPlans = pgTable("subscription_plans", {
  id: uuid("id").defaultRandom().primaryKey(),
  code: varchar("code", { length: 40 }).notNull().unique(),
  nameAr: varchar("name_ar", { length: 120 }).notNull(),
  nameEn: varchar("name_en", { length: 120 }).notNull(),
  priceMonthly: numeric("price_monthly", { precision: 12, scale: 2 }).notNull(),
  priceAnnual: numeric("price_annual", { precision: 12, scale: 2 }).notNull(),
  maxProperties: integer("max_properties").notNull(),
  maxUnits: integer("max_units").notNull(),
  maxUsers: integer("max_users").notNull(),
  maxBranches: integer("max_branches").notNull().default(3),
  features: jsonb("features").default({}).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const subscriptions = pgTable(
  "subscriptions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
    planId: uuid("plan_id").notNull().references(() => subscriptionPlans.id, { onDelete: "restrict" }),
    status: varchar("status", { length: 24 }).default("trial").notNull(),
    billingCycle: varchar("billing_cycle", { length: 16 }).default("monthly").notNull(),
    currentPeriodStart: timestamp("current_period_start", { withTimezone: true }).defaultNow().notNull(),
    currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }).notNull(),
    trialEndsAt: timestamp("trial_ends_at", { withTimezone: true }),
    cancelAt: timestamp("cancel_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("sub_org_idx").on(t.organizationId), uniqueIndex("sub_org_uidx").on(t.organizationId)]
);

export const emailLogs = pgTable(
  "email_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").references(() => organizations.id, { onDelete: "set null" }),
    to: varchar("to", { length: 320 }).notNull(),
    subject: varchar("subject", { length: 400 }).notNull(),
    template: varchar("template", { length: 120 }),
    status: varchar("status", { length: 24 }).default("queued").notNull(),
    providerId: varchar("provider_id", { length: 160 }),
    error: text("error"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("email_org_idx").on(t.organizationId)]
);
