import { eq, desc } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { requireAuthentication } from "@/lib/auth";
import { getCurrentOrganization } from "@/lib/tenant";
import { ok, handleApiError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireAuthentication();
    const ctx = await getCurrentOrganization().catch(() => null);
    const rows = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, user.id))
      .orderBy(desc(notifications.createdAt))
      .limit(20);

    let orgRows: typeof rows = [];
    if (ctx && ["owner", "admin", "general_manager"].includes(ctx.role)) {
      orgRows = await db
        .select()
        .from(notifications)
        .where(eq(notifications.organizationId, ctx.organizationId))
        .orderBy(desc(notifications.createdAt))
        .limit(10);
    }

    const seen = new Set<string>();
    const merged: typeof rows = [];
    for (const item of [...rows, ...orgRows]) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      merged.push(item);
      if (merged.length >= 20) break;
    }

    return ok(merged);
  } catch (e) {
    return handleApiError(e);
  }
}
