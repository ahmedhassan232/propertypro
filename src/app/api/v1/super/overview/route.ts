import { count, sql } from "drizzle-orm";
import { db } from "@/db";
import { organizations, users, subscriptions, payments } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { ok, handleApiError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user?.isSuperAdmin) return Response.json({ success: false, error: { code: "FORBIDDEN", message: "Super Admin فقط" } }, { status: 403 });
    const [orgs] = await db.select({ c: count() }).from(organizations);
    const [us] = await db.select({ c: count() }).from(users);
    const [subs] = await db.select({ c: count() }).from(subscriptions);
    const rev = await db.select({ s: sql<string>`coalesce(sum(${payments.amount}),0)` }).from(payments);
    const orgRows = await db.select().from(organizations).limit(20);
    return ok({ orgs: Number(orgs?.c || 0), users: Number(us?.c || 0), subscriptions: Number(subs?.c || 0), platformRevenue: Number(rev[0]?.s || 0), organizations: orgRows });
  } catch (e) {
    return handleApiError(e);
  }
}
