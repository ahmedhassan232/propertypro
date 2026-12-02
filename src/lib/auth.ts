import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies, headers } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, sessions } from "@/db/schema";
import { createHash, randomBytes } from "crypto";

const SESSION_COOKIE = "pp_session";
function getAuthSecret() {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) {
    throw new Error("AUTH_SECRET must be configured with at least 32 characters");
  }
  return new TextEncoder().encode(value);
}

export async function hashPassword(pw: string) {
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(pw, salt);
}
export async function verifyPassword(pw: string, hash: string) {
  return bcrypt.compare(pw, hash);
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function signSessionToken(payload: { sub: string; email: string }) {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getAuthSecret());
}

export async function verifySessionToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, getAuthSecret());
    return payload as { sub: string; email: string; exp: number };
  } catch {
    return null;
  }
}

export async function createSession(userId: string, meta?: { ip?: string; ua?: string }) {
  const userRows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const user = userRows[0];
  if (!user) throw new Error("user_not_found");
  const raw = `${(await signSessionToken({ sub: user.id, email: user.email }))}.${randomBytes(8).toString("hex")}`;
  const tokenHash = hashToken(raw);
  const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000);
  await db.insert(sessions).values({
    userId: user.id,
    tokenHash,
    expiresAt,
    ip: meta?.ip,
    userAgent: meta?.ua,
  });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, raw, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 3600,
  });
  return raw;
}

export async function revokeAllUserSessions(userId: string) {
  await db.update(sessions).set({ revokedAt: new Date() }).where(eq(sessions.userId, userId));
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    try {
      await db
        .update(sessions)
        .set({ revokedAt: new Date() })
        .where(eq(sessions.tokenHash, hashToken(token)));
    } catch {}
  }
  jar.delete(SESSION_COOKIE);
}

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  locale: string;
  isSuperAdmin: boolean;
  isPlatformStaff: boolean;
  emailVerifiedAt: Date | null;
};

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const main = token.split(".").slice(0, 3).join(".");
  // token format is jwt + "." + random — verify jwt part
  const jwtPart = token.includes(".") ? main : token;
  const payload = await verifySessionToken(jwtPart);
  if (!payload?.sub) return null;
  const rows = await db.select().from(users).where(eq(users.id, payload.sub)).limit(1);
  const u = rows[0];
  if (!u || !u.isActive) return null;
  // check session not revoked
  const s = await db.select().from(sessions).where(eq(sessions.tokenHash, hashToken(token))).limit(1);
  if (!s[0] || s[0].revokedAt || s[0].expiresAt < new Date()) return null;
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    locale: u.locale || "ar",
    isSuperAdmin: !!u.isSuperAdmin,
    isPlatformStaff: !!u.isPlatformStaff,
    emailVerifiedAt: u.emailVerifiedAt,
  };
}

export async function requireAuthentication(): Promise<CurrentUser> {
  const u = await getCurrentUser();
  if (!u) throw Object.assign(new Error("unauthenticated"), { status: 401, code: "UNAUTHENTICATED" });
  return u;
}

export async function getRequestMeta() {
  try {
    const h = await headers();
    return {
      ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown",
      ua: h.get("user-agent") || "unknown",
    };
  } catch {
    return { ip: "unknown", ua: "unknown" };
  }
}
