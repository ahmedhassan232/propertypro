import "dotenv/config";
import { eq } from "drizzle-orm";
import { db } from "./index";
import {
  users, organizations, branches, memberships, subscriptionPlans, subscriptions,
  owners, properties, units, tenants, leads, leases, leasePayments, payments, expenses,
  maintenanceRequests, vendors, salesDeals,
} from "./schema";
import { DEFAULT_PLANS } from "@/lib/subscriptions";
import bcrypt from "bcryptjs";

async function main() {
  if (process.env.NODE_ENV === "production" || process.env.ALLOW_DEMO_SEED !== "true") {
    throw new Error("Demo seed blocked. Use a disposable local database and set ALLOW_DEMO_SEED=true explicitly.");
  }
  console.log("🌱 PropertyPro seed…");

  // Plans
  const existingPlans = await db.select().from(subscriptionPlans).limit(1);
  if (!existingPlans.length) {
    await db.insert(subscriptionPlans).values(DEFAULT_PLANS as never);
    console.log("  + plans");
  }
  const plans = await db.select().from(subscriptionPlans);
  const starter = plans.find((p) => p.code === "starter") || plans[0];

  // Super admin
  const adminEmail = "admin@propertypro.eg";
  let admin = (await db.select().from(users).where(eq(users.email, adminEmail)).limit(1))[0];
  if (!admin) {
    const [u] = await db.insert(users).values({
      name: "مدير المنصة",
      email: adminEmail,
      passwordHash: await bcrypt.hash("Admin1234!", 12),
      phone: "01000000001",
      isSuperAdmin: true,
      isPlatformStaff: true,
      emailVerifiedAt: new Date(),
    }).returning();
    admin = u;
    console.log("  + super admin:", adminEmail);
  }

  // Demo org
  const slug = "demo-nokhba";
  let org = (await db.select().from(organizations).where(eq(organizations.slug, slug)).limit(1))[0];
  if (!org) {
    const [o] = await db.insert(organizations).values({
      nameAr: "شركة النخبة للتسويق العقاري (ديمو)",
      nameEn: "Elite Demo",
      slug,
      governorate: "القاهرة",
      city: "القاهرة",
      phone: "01001234567",
      email: "demo@propertypro.eg",
      currency: "EGP",
      locale: "ar",
      timezone: "Africa/Cairo",
    }).returning();
    org = o;
    console.log("  + org");
  }

  // Branches
  const branchDefs = [
    { nameAr: "فرع مدينة نصر", code: "NSR", city: "القاهرة", governorate: "القاهرة" },
    { nameAr: "فرع المهندسين", code: "MOH", city: "الجيزة", governorate: "الجيزة" },
    { nameAr: "فرع سموحة", code: "SMO", city: "الإسكندرية", governorate: "الإسكندرية" },
  ];
  for (const b of branchDefs) {
    const ex = await db.select().from(branches).where(eq(branches.code, b.code)).limit(1);
    if (!ex.length) await db.insert(branches).values({ organizationId: org.id, ...b });
  }
  const brs = await db.select().from(branches).where(eq(branches.organizationId, org.id));
  const hq = brs[0];

  // Demo users
  const demoUsers = [
    { name: "مالك الشركة", email: "demo@propertypro.eg", role: "owner", phone: "01001234567" },
    { name: "مدير فرع", email: "branch@propertypro.eg", role: "branch_manager", phone: "01001234568" },
    { name: "محاسب", email: "acc@propertypro.eg", role: "accountant", phone: "01001234569" },
    { name: "وسيط", email: "broker@propertypro.eg", role: "broker", phone: "01001234570" },
  ];
  for (const d of demoUsers) {
    let u = (await db.select().from(users).where(eq(users.email, d.email)).limit(1))[0];
    if (!u) {
      const [nu] = await db.insert(users).values({
        name: d.name, email: d.email, passwordHash: await bcrypt.hash("Demo1234!", 12),
        phone: d.phone, emailVerifiedAt: new Date(),
      }).returning();
      u = nu;
    }
    const mem = await db.select().from(memberships).where(eq(memberships.userId, u.id)).limit(1);
    if (!mem.length) await db.insert(memberships).values({ organizationId: org.id, userId: u.id, role: d.role, branchId: hq?.id });
  }
  console.log("  + demo users");

  // Subscription
  if (starter) {
    const s = await db.select().from(subscriptions).where(eq(subscriptions.organizationId, org.id)).limit(1);
    if (!s.length) {
      await db.insert(subscriptions).values({
        organizationId: org.id, planId: starter.id, status: "trial",
        billingCycle: "monthly",
        currentPeriodStart: new Date(), currentPeriodEnd: new Date(Date.now() + 30 * 24 * 3600 * 1000),
        trialEndsAt: new Date(Date.now() + 14 * 24 * 3600 * 1000),
      });
    }
  }

  // Owners
  const ownerNames = ["م. كريم السيد", "شركة الأمل للاستثمار", "أ. منى عبدالله"];
  for (let i = 0; i < ownerNames.length; i++) {
    const ex = await db.select().from(owners).where(eq(owners.phone, `0111000000${i}`)).limit(1);
    if (!ex.length) {
      await db.insert(owners).values({
        organizationId: org.id, branchId: hq?.id, fullName: ownerNames[i],
        type: i === 1 ? "company" : "individual", phone: `0111000000${i}`,
        governorate: "القاهرة", city: "القاهرة", commissionPct: "5",
      });
    }
  }
  const ownRows = await db.select().from(owners).where(eq(owners.organizationId, org.id));

  // Properties + units
  const propDefs = [
    { code: "BLD-001", nameAr: "برج النخبة — مدينة نصر", city: "القاهرة", governorate: "القاهرة", district: "عباس العقاد", type: "building", units: 6 },
    { code: "BLD-002", nameAr: "عمارة الياسمين — المهندسين", city: "الجيزة", governorate: "الجيزة", district: "جامعة الدول", type: "building", units: 4 },
    { code: "VIL-010", nameAr: "فيلا الريحان — التجمع", city: "القاهرة", governorate: "القاهرة", district: "التجمع الخامس", type: "villa", units: 1 },
  ];
  for (const pd of propDefs) {
    let pr = (await db.select().from(properties).where(eq(properties.code, pd.code)).limit(1))[0];
    if (!pr) {
      const [np] = await db.insert(properties).values({
        organizationId: org.id, branchId: hq?.id, code: pd.code, nameAr: pd.nameAr,
        city: pd.city, governorate: pd.governorate, district: pd.district, type: pd.type,
        purpose: "rent", floors: 5, primaryOwnerId: ownRows[0]?.id,
      }).returning();
      pr = np;
    }
    for (let n = 1; n <= pd.units; n++) {
      const num = `${pd.code}-U${n}`;
      const exU = await db.select().from(units).where(eq(units.unitNumber, num)).limit(1);
      if (!exU.length) {
        await db.insert(units).values({
          organizationId: org.id, branchId: hq?.id, propertyId: pr.id, unitNumber: num,
          floor: Math.ceil(n / 2), area: String(90 + n * 10), bedrooms: 2 + (n % 2), bathrooms: 1 + (n % 2),
          rentPrice: String(6000 + n * 750), salePrice: String(1800000 + n * 100000),
          deposit: "12000", status: n % 3 === 0 ? "occupied" : "vacant", purpose: "rent",
        });
      }
    }
  }
  console.log("  + properties/units");

  // Tenants
  for (let i = 0; i < 5; i++) {
    const ph = `0122000000${i}`;
    const ex = await db.select().from(tenants).where(eq(tenants.phone, ph)).limit(1);
    if (!ex.length) {
      await db.insert(tenants).values({
        organizationId: org.id, branchId: hq?.id, fullName: `مستأجر ديمو ${i + 1}`,
        phone: ph, governorate: "القاهرة", city: "القاهرة",
      });
    }
  }
  const tenRows = await db.select().from(tenants).where(eq(tenants.organizationId, org.id));
  const unitRows = await db.select().from(units).where(eq(units.organizationId, org.id));
  const propRows = await db.select().from(properties).where(eq(properties.organizationId, org.id));

  // Leads
  const sources = ["website", "facebook", "whatsapp", "referral", "broker"];
  const statuses = ["new", "contacted", "qualified", "viewing", "negotiation", "won"];
  for (let i = 0; i < 8; i++) {
    const ph = `0155000000${i}`;
    const ex = await db.select().from(leads).where(eq(leads.phone, ph)).limit(1);
    if (!ex.length) {
      await db.insert(leads).values({
        organizationId: org.id, branchId: hq?.id, fullName: `عميل محتمل ${i + 1}`,
        phone: ph, source: sources[i % sources.length], status: statuses[i % statuses.length],
        interestType: i % 2 ? "rent" : "buy", budgetMax: String(8000 + i * 2000),
      });
    }
  }

  // Lease + schedule + payment
  if (propRows.length && unitRows.length && tenRows.length) {
    const exL = await db.select().from(leases).where(eq(leases.contractNumber, "CNT-2026-DEMO01")).limit(1);
    if (!exL.length) {
      const start = new Date();
      const end = new Date();
      end.setFullYear(end.getFullYear() + 1);
      const [ls] = await db.insert(leases).values({
        organizationId: org.id, branchId: hq?.id, contractNumber: "CNT-2026-DEMO01",
        propertyId: propRows[0].id, unitId: unitRows.find((u) => u.status === "vacant")?.id || unitRows[0].id,
        tenantId: tenRows[0].id, ownerId: ownRows[0]?.id,
        startDate: start.toISOString().slice(0, 10), endDate: end.toISOString().slice(0, 10),
        monthlyRent: "8500", deposit: "17000", status: "active",
      } as never).returning();
      for (let m = 0; m < 3; m++) {
        const d = new Date();
        d.setMonth(d.getMonth() - m);
        await db.insert(leasePayments).values({
          organizationId: org.id, leaseId: ls.id,
          dueDate: d.toISOString().slice(0, 10), amount: "8500",
          paidAmount: m === 0 ? "0" : "8500", status: m === 0 ? "due" : "paid",
        });
      }
      await db.insert(payments).values({
        organizationId: org.id, branchId: hq?.id, paymentNumber: "RCPT-2026-0001",
        direction: "in", type: "rent", leaseId: ls.id, tenantId: tenRows[0].id,
        propertyId: propRows[0].id, amount: "8500", allocatedAmount: "8500",
        method: "bank_transfer", status: "completed", paidAt: new Date(),
        idempotencyKey: `seed-${Date.now()}`, reference: "تحويل بنكي ديمو",
      } as never);
      await db.insert(expenses).values({
        organizationId: org.id, branchId: hq?.id, expenseNumber: "EXP-2026-0001",
        category: "maintenance", vendor: "شركة صيانة الديمو", amount: "2500",
        date: new Date().toISOString().slice(0, 10), propertyId: propRows[0].id,
      } as never);
    }
  }

  // Vendor + maintenance
  const vEx = await db.select().from(vendors).where(eq(vendors.phone, "0233344455")).limit(1);
  let vendor = vEx[0];
  if (!vendor) {
    const [nv] = await db.insert(vendors).values({ organizationId: org.id, name: "الفني محمد السباك", specialty: "سباكة", phone: "0233344455" }).returning();
    vendor = nv;
  }
  if (propRows.length) {
    const mEx = await db.select().from(maintenanceRequests).where(eq(maintenanceRequests.requestNumber, "MNT-2026-0001")).limit(1);
    if (!mEx.length) {
      await db.insert(maintenanceRequests).values({
        organizationId: org.id, branchId: hq?.id, requestNumber: "MNT-2026-0001",
        propertyId: propRows[0].id, title: "تسريب حوض المطبخ — ديمو",
        description: "بلاغ تجريبي لاختبار المسار", category: "plumbing", priority: "high",
        status: "in_progress", vendorId: vendor.id, estimatedCost: "800",
      } as never);
    }
  }

  // Sales demo
  if (unitRows.length) {
    const sEx = await db.select().from(salesDeals).where(eq(salesDeals.dealNumber, "SAL-2026-0001")).limit(1);
    if (!sEx.length) {
      await db.insert(salesDeals).values({
        organizationId: org.id, branchId: hq?.id, dealNumber: "SAL-2026-0001",
        propertyId: propRows[0]?.id, buyerName: "مشتري ديمو", buyerPhone: "01009998888",
        type: "installment", totalPrice: "2400000", deposit: "400000",
        status: "reserved", brokerName: "وسيط", commissionPct: "2.5", commissionAmount: "60000",
      } as never);
    }
  }

  console.log("✅ Seed done.");
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
