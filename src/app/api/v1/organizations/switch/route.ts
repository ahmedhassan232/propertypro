import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { memberships } from "@/db/schema";
import { requireAuthentication } from "@/lib/auth";
import { handleApiError, parseJsonBody } from "@/lib/api";
import { ORG_COOKIE } from "@/lib/tenant";
import { z } from "zod";

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuthentication();
    const body = await parseJsonBody(req);
    const { organizationId } = z.object({ organizationId: z.string().uuid() }).parse(body);
    const rows = await db
      .select()
      .from(memberships)
      .where(and(eq(memberships.userId, user.id), eq(memberships.organizationId, organizationId), eq(memberships.isActive, true)))
      .limit(1);
    if (!rows[0]) {
      return NextResponse.json(
        { success: false, error: { code: "FORBIDDEN", message: "لست عضواً في هذه الشركة" } },
        { status: 403 }
      );
    }
    const res = NextResponse.json({ success: true, data: { switched: true } });
    res.cookies.set(ORG_COOKIE, organizationId, {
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
