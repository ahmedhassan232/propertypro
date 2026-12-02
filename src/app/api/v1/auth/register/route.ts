import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  users,
  organizations,
  memberships,
  branches,
  subscriptionPlans,
  subscriptions,
  verificationTokens,
} from "@/db/schema";
import { registerSchema } from "@/lib/validation";
import { hashPassword, createSession, getRequestMeta } from "@/lib/auth";
import { ok, fail, handleApiError, parseJsonBody } from "@/lib/api";
import { checkRateLimitOrThrow, audit } from "@/lib/security";
import { ensureDefaultPlans } from "@/lib/subscriptions";
import { ORG_COOKIE } from "@/lib/tenant";
import { randomBytes } from "crypto";

function slugify(s: string) {
  return (
    s
      .trim()
      .replace(/\s+/g, "-")
      .replace(/[^\u0600-\u06FFa-zA-Z0-9-]/g, "")
      .slice(0, 60) || `org-${Date.now()}`
  );
}

export async function POST(req: NextRequest) {
  try {
    const meta = await getRequestMeta();
    checkRateLimitOrThrow(`register:${meta.ip}`, 10, 60_000);
    const body = await parseJsonBody(req);
    const input = registerSchema.parse(body);
    const normalizedEmail = input.email.toLowerCase();

    const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, normalizedEmail)).limit(1);
    if (existing.length) {
      return fail("EMAIL_TAKEN", "البريد مسجل بالفعل", 409);
    }

    const pwHash = await hashPassword(input.password);
    await ensureDefaultPlans();

    const { user, org } = await db.transaction(async (tx) => {
      const [createdUser] = await tx
        .insert(users)
        .values({
          name: input.name,
          email: normalizedEmail,
          passwordHash: pwHash,
          phone: input.phone,
          locale: "ar",
        })
        .returning();

      const slug = `${slugify(input.organizationName)}-${randomBytes(3).toString("hex")}`;
      const [createdOrg] = await tx
        .insert(organizations)
        .values({
          nameAr: input.organizationName,
          slug,
          governorate: input.governorate || "القاهرة",
          currency: "EGP",
          locale: "ar",
          timezone: "Africa/Cairo",
        })
        .returning();

      const [branch] = await tx
        .insert(branches)
        .values({
          organizationId: createdOrg.id,
          nameAr: "الفرع الرئيسي",
          code: "HQ",
          governorate: input.governorate || "القاهرة",
          city: "القاهرة",
        })
        .returning();

      await tx.insert(memberships).values({
        organizationId: createdOrg.id,
        userId: createdUser.id,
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

      await tx.insert(verificationTokens).values({
        identifier: createdUser.email,
        token: randomBytes(32).toString("hex"),
        type: "email_verify",
        expiresAt: new Date(Date.now() + 24 * 3600 * 1000),
      });

      return { user: createdUser, org: createdOrg };
    });

    await createSession(user.id, meta);
    await audit({
      organizationId: org.id,
      userId: user.id,
      action: "org.register",
      entityType: "organization",
      entityId: org.id,
      ip: meta.ip,
      ua: meta.ua,
    });

    const res = ok({ user: { id: user.id, name: user.name, email: user.email }, organization: org }, null, 201);
    res.cookies.set(ORG_COOKIE, org.id, {
      path: "/",
      maxAge: 31536000,
      sameSite: "lax",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
    });
    return res;
  } catch (e) {
    return handleApiError(e);
  }
}
