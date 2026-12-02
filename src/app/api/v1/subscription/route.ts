import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { subscriptions, subscriptionPlans } from "@/db/schema";
import { requireOrganization, requirePermission } from "@/lib/tenant";
import { ensureDefaultPlans } from "@/lib/subscriptions";
import { ok, fail, handleApiError, parseJsonBody } from "@/lib/api";
import { audit } from "@/lib/security";
import { z } from "zod";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const ctx = await requireOrganization();
    await ensureDefaultPlans();
    const rows = await db.select().from(subscriptions).where(eq(subscriptions.organizationId, ctx.organizationId)).limit(1);
    const plans = await db.select().from(subscriptionPlans).where(eq(subscriptionPlans.isActive, true));
    let plan = null;
    if (rows[0]) {
      const pr = await db.select().from(subscriptionPlans).where(eq(subscriptionPlans.id, rows[0].planId)).limit(1);
      plan = pr[0] || null;
    }
    return ok({ subscription: rows[0] || null, plan, plans });
  } catch (e) {
    return handleApiError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requirePermission("subscriptions.manage");
    await ensureDefaultPlans();
    const body = await parseJsonBody(req);
    const { planCode, billingCycle } = z
      .object({ planCode: z.string().trim().min(1), billingCycle: z.enum(["monthly", "annual"]).default("monthly") })
      .parse(body);

    const pr = await db.select().from(subscriptionPlans).where(eq(subscriptionPlans.code, planCode)).limit(1);
    if (!pr[0] || !pr[0].isActive) {
      return fail("NOT_FOUND", "الخطة غير موجودة", 404);
    }

    const rows = await db.select().from(subscriptions).where(eq(subscriptions.organizationId, ctx.organizationId)).limit(1);
    const days = billingCycle === "annual" ? 365 : 30;
    const periodEnd = new Date(Date.now() + days * 24 * 3600 * 1000);

    if (!rows[0]) {
      const [s] = await db
        .insert(subscriptions)
        .values({
          organizationId: ctx.organizationId,
          planId: pr[0].id,
          status: "active",
          billingCycle,
          currentPeriodStart: new Date(),
          currentPeriodEnd: periodEnd,
        })
        .returning();
      await audit({
        organizationId: ctx.organizationId,
        userId: ctx.membership.userId,
        action: "subscription.create",
        entityType: "subscription",
        entityId: s.id,
        newValues: { planCode, billingCycle },
      });
      return ok(s, null, 201);
    }

    const [s] = await db
      .update(subscriptions)
      .set({ planId: pr[0].id, billingCycle, status: "active", currentPeriodEnd: periodEnd, updatedAt: new Date() })
      .where(eq(subscriptions.id, rows[0].id))
      .returning();

    await audit({
      organizationId: ctx.organizationId,
      userId: ctx.membership.userId,
      action: "subscription.update",
      entityType: "subscription",
      entityId: s.id,
      oldValues: rows[0],
      newValues: { planCode, billingCycle },
    });
    return ok(s);
  } catch (e) {
    return handleApiError(e);
  }
}
