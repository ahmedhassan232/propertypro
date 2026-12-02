import { NextRequest } from "next/server";
import { and, eq, count, desc } from "drizzle-orm";
import { db } from "@/db";
import { documents } from "@/db/schema";
import {
  requirePermission,
  getEffectiveBranchId,
  assertOrgEntityExists,
  resolveBranchIdForWrite,
} from "@/lib/tenant";
import { documentSchema } from "@/lib/validation";
import { paginated, ok, fail, handleApiError, getPagination, parseJsonBody } from "@/lib/api";
import { sanitizeFileName, ALLOWED_UPLOAD_MIME, MAX_UPLOAD_BYTES, audit } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requirePermission("documents.view");
    const { page, pageSize, offset } = getPagination(req.nextUrl);
    const entityType = req.nextUrl.searchParams.get("entityType");
    const scopedBranchId = getEffectiveBranchId(ctx);
    const conds = [eq(documents.organizationId, ctx.organizationId)];
    if (scopedBranchId) conds.push(eq(documents.branchId, scopedBranchId));
    if (entityType) conds.push(eq(documents.entityType, entityType));
    const where = and(...conds);
    const rows = await db.select().from(documents).where(where).orderBy(desc(documents.createdAt)).limit(pageSize).offset(offset);
    const [t] = await db.select({ c: count() }).from(documents).where(where);
    return paginated(rows, Number(t?.c || 0), page, pageSize);
  } catch (e) {
    return handleApiError(e);
  }
}

// Metadata registration for uploads (files go to object storage via signed URL in production;
// here we store metadata + external URL after validating type/size and entity ownership).
export async function POST(req: NextRequest) {
  try {
    const ctx = await requirePermission("documents.manage");
    const body = await parseJsonBody(req);
    const input = documentSchema.parse(body);

    if (input.fileSize > MAX_UPLOAD_BYTES) {
      return fail("FILE_SIZE", "حجم الملف يتجاوز 15MB", 422);
    }
    if (!ALLOWED_UPLOAD_MIME.includes(input.mimeType)) {
      return fail("FILE_TYPE", "نوع الملف غير مسموح", 422);
    }

    await assertOrgEntityExists(ctx.organizationId, input.entityType, input.entityId, ctx);
    const branchId = await resolveBranchIdForWrite(ctx, null);

    const [row] = await db
      .insert(documents)
      .values({
        organizationId: ctx.organizationId,
        branchId,
        entityType: input.entityType,
        entityId: input.entityId,
        category: input.category,
        fileName: sanitizeFileName(input.fileName),
        fileUrl: input.fileUrl,
        fileSize: input.fileSize,
        mimeType: input.mimeType,
        expiryDate: input.expiryDate || null,
        uploadedBy: ctx.membership.userId,
      })
      .returning();

    await audit({
      organizationId: ctx.organizationId,
      userId: ctx.membership.userId,
      action: "document.create",
      entityType: "document",
      entityId: row.id,
      newValues: { id: row.id, entityType: row.entityType, entityId: row.entityId, fileName: row.fileName },
    });
    return ok(row, null, 201);
  } catch (e) {
    return handleApiError(e);
  }
}
