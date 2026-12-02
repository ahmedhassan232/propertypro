import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { users, memberships } from "@/db/schema";
import { loginSchema } from "@/lib/validation";
import { verifyPassword, createSession, getRequestMeta } from "@/lib/auth";
import { handleApiError, parseJsonBody } from "@/lib/api";
import { checkRateLimitOrThrow, audit } from "@/lib/security";
import { ORG_COOKIE } from "@/lib/tenant";

export async function POST(req: NextRequest) {
  try {
    const meta = await getRequestMeta();
    checkRateLimitOrThrow(`login:${meta.ip}`, 15, 60_000);
    const body = await parseJsonBody(req);
    const input = loginSchema.parse(body);
    const email = input.email.toLowerCase();
    const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
    const user = rows[0];
    if (!user || !user.isActive) {
      return NextResponse.json(
        { success: false, error: { code: "INVALID", message: "بيانات الدخول غير صحيحة" } },
        { status: 401 }
      );
    }
    const valid = await verifyPassword(input.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { success: false, error: { code: "INVALID", message: "بيانات الدخول غير صحيحة" } },
        { status: 401 }
      );
    }
    await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
    await createSession(user.id, meta);
    const mems = await db
      .select()
      .from(memberships)
      .where(and(eq(memberships.userId, user.id), eq(memberships.isActive, true)))
      .limit(1);
    await audit({
      organizationId: mems[0]?.organizationId ?? null,
      userId: user.id,
      action: "auth.login",
      entityType: "user",
      entityId: user.id,
      ip: meta.ip,
      ua: meta.ua,
    });
    const res = NextResponse.json({
      success: true,
      data: {
        user: { id: user.id, name: user.name, email: user.email, isSuperAdmin: user.isSuperAdmin },
      },
    });
    if (mems[0]) {
      res.cookies.set(ORG_COOKIE, mems[0].organizationId, {
        path: "/",
        maxAge: 31536000,
        sameSite: "lax",
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
      });
    }
    return res;
  } catch (e) {
    return handleApiError(e);
  }
}
