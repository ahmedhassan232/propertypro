import { and, eq, count } from "drizzle-orm";
import { db } from "@/db";
import { properties, units, memberships, branches, subscriptions, subscriptionPlans } from "@/db/schema";

export const DEFAULT_PLANS = [
  {
    code: "starter",
    nameAr: "الأساسية",
    nameEn: "Starter",
    priceMonthly: "499.00",
    priceAnnual: "4990.00",
    maxProperties: 10,
    maxUnits: 100,
    maxUsers: 3,
    maxBranches: 1,
    features: { properties: true, reports_basic: true, crm: false, finance: false, maintenance: false },
  },
  {
    code: "professional",
    nameAr: "الاحترافية",
    nameEn: "Professional",
    priceMonthly: "1499.00",
    priceAnnual: "14990.00",
    maxProperties: 100,
    maxUnits: 1000,
    maxUsers: 20,
    maxBranches: 5,
    features: { properties: true, crm: true, leasing: true, finance: true, maintenance: true, reports_advanced: true },
  },
  {
    code: "enterprise",
    nameAr: "المؤسسات",
    nameEn: "Enterprise",
    priceMonthly: "0.00",
    priceAnnual: "0.00",
    maxProperties: 100000,
    maxUnits: 100000,
    maxUsers: 100000,
    maxBranches: 100,
    features: { everything: true, custom_integrations: true, priority_support: true },
  },
];

export async function ensureDefaultPlans() {
  const existing = await db.select().from(subscriptionPlans).limit(1);
  if (existing.length) return;
  await db.insert(subscriptionPlans).values(DEFAULT_PLANS).onConflictDoNothing();
}

export async function getOrgSubscription(orgId: string) {
  const rows = await db.select().from(subscriptions).where(eq(subscriptions.organizationId, orgId)).limit(1);
  if (!rows[0]) return null;
  const planRows = await db.select().from(subscriptionPlans).where(eq(subscriptionPlans.id, rows[0].planId)).limit(1);
  return { subscription: rows[0], plan: planRows[0] ?? null };
}

export async function checkLimit(
  orgId: string,
  kind: "properties" | "units" | "users" | "branches"
): Promise<{ allowed: boolean; used: number; max: number }> {
  const sub = await getOrgSubscription(orgId);
  if (!sub?.plan) return { allowed: true, used: 0, max: 999999 };
  const plan = sub.plan;
  if (kind === "properties") {
    const [r] = await db.select({ c: count() }).from(properties).where(eq(properties.organizationId, orgId));
    const used = Number(r?.c || 0);
    return { allowed: used < plan.maxProperties, used, max: plan.maxProperties };
  }
  if (kind === "units") {
    const [r] = await db.select({ c: count() }).from(units).where(eq(units.organizationId, orgId));
    const used = Number(r?.c || 0);
    return { allowed: used < plan.maxUnits, used, max: plan.maxUnits };
  }
  if (kind === "branches") {
    const [r] = await db.select({ c: count() }).from(branches).where(eq(branches.organizationId, orgId));
    const used = Number(r?.c || 0);
    return { allowed: used < plan.maxBranches, used, max: plan.maxBranches };
  }
  const [r] = await db
    .select({ c: count() })
    .from(memberships)
    .where(and(eq(memberships.organizationId, orgId), eq(memberships.isActive, true)));
  const used = Number(r?.c || 0);
  return { allowed: used < plan.maxUsers, used, max: plan.maxUsers };
}

export function isSubscriptionActive(status: string) {
  return ["trial", "active"].includes(status);
}
