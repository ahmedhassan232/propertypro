import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { randomBytes } from "crypto";
import { db } from "@/db";
import { organizations, memberships, branches, subscriptionPlans, subscriptions } from "@/db/schema";
import { requireAuthentication, getRequestMeta } from "@/lib/auth";
import { getUserOrganizations, requirePermission } from "@/lib/tenant";
import { ok, handleApiError, parseJsonBody } from "@/lib/api";
import { organizationUpdateSchema } from "@/lib/validation";
import { audit } from "@/lib/security";
import { ensureDefaultPlans } from "@/lib/subscriptions";
import { z } from "zod";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireAuthentication();
    const orgs = await getUserOrganizations(user.id);
    return ok(orgs.map((o) => ({ ...o.organization, role: o.membership.role })));
  } catch (e) {
    return handleApiError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuthentication();
    const meta = await getRequestMeta();
    const body = await parseJsonBody(req);
    const { nameAr, governorate, city } = z
      .object({
        nameAr: z.string().trim().min(2).max(250),
        governorate: z.string().trim().default("القاهرة"),
        city: z.string().trim().default("القاهرة"),
      })
      .parse(body);

    const slugBase =
      nameAr
        .replace(/\s+/g, "-")
        .replace(/[^\u0600-\u06FFa-zA-Z0-9-]/g, "")
        .slice(0, 40) || "org";
    const slug = `${slugBase}-${randomBytes(3).toString("hex")}`;

    await ensureDefaultPlans();

    const org = await db.transaction(async (tx) => {
      const [createdOrg] = await tx
        .insert(organizations)
        .values({ nameAr, slug, governorate, city })
        .returning();
      const [branch] = await tx
        .insert(branches)
        .values({ organizationId: createdOrg.id, nameAr: "الفرع الرئيسي", code: "HQ", governorate, city })
        .returning();
      await tx.insert(memberships).values({
        organizationId: createdOrg.id,
        userId: user.id,
        role: "owner",
        branchId: branch.id,
      });
      const plans = await tx.select().from(subscriptionPlans).limit(10);
      const starter = plans.find((p) => p.code === "starter") || plans[0];
      if (starter) {
        await tx.insert(subscriptions).values({
          organizationId: createdOrg.id,
          planId: starter.id,
          status: "trial",
          billingCycle: "monthly",
          currentPeriodStart: new Date(),
          currentPeriodEnd: new Date(Date.now() + 30 * 24 * 3600 * 1000),
          trialEndsAt: new Date(Date.now() + 14 * 24 * 3600 * 1000),
        });
      }
      return createdOrg;
    });

    await audit({
      organizationId: org.id,
      userId: user.id,
      action: "org.create",
      entityType: "organization",
      entityId: org.id,
      ip: meta.ip,
      ua: meta.ua,
    });
    return ok(org, null, 201);
  } catch (e) {
    return handleApiError(e);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await requirePermission("settings.manage");
    const meta = await getRequestMeta();
    const body = await parseJsonBody(req);
    const input = organizationUpdateSchema.parse(body);

    const [updated] = await db
      .update(organizations)
      .set({
        nameAr: input.nameAr,
        nameEn: input.nameEn || null,
        phone: input.phone || null,
        email: input.email || null,
        city: input.city || null,
        governorate: input.governorate || null,
        taxNumber: input.taxNumber || null,
        commercialRegister: input.commercialRegister || null,
        updatedAt: new Date(),
      })
      .where(eq(organizations.id, ctx.organizationId))
      .returning();

    await audit({
      organizationId: ctx.organizationId,
      userId: ctx.membership.userId,
      action: "org.update",
      entityType: "organization",
      entityId: ctx.organizationId,
      oldValues: ctx.organization,
      newValues: updated,
      ip: meta.ip,
      ua: meta.ua,
    });

    return ok(updated);
  } catch (e) {
    return handleApiError(e);
  }
}
