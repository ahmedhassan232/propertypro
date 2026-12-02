import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(id: string | null | undefined): id is string {
  return typeof id === "string" && UUID_REGEX.test(id);
}

export function assertUuid(id: string | null | undefined, label = "المعرف"): string {
  if (!isValidUuid(id)) {
    throw Object.assign(new Error(`invalid_uuid:${label}`), { status: 400, code: "INVALID_ID", message: `${label} غير صالح` });
  }
  return id;
}

export async function parseJsonBody<T = unknown>(req: NextRequest): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw Object.assign(new Error("invalid_json"), { status: 400, code: "INVALID_JSON", message: "بيانات JSON غير صالحة" });
  }
}

export function ok(data: unknown, meta?: unknown, status = 200) {
  return NextResponse.json({ success: true, data, meta: meta ?? null }, { status });
}

export function paginated<T>(rows: T[], total: number, page: number, pageSize: number) {
  return NextResponse.json({
    success: true,
    data: rows,
    meta: { total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) },
  });
}

export function fail(code: string, message: string, status = 400, details?: unknown) {
  return NextResponse.json({ success: false, error: { code, message }, details: details ?? null }, { status });
}

export function handleApiError(e: unknown) {
  if (e instanceof ZodError) {
    return fail("VALIDATION", "بيانات غير صالحة", 422, e.flatten());
  }
  const err = e as { status?: number; code?: string; message?: string; cause?: { code?: string } };
  if (err?.status) {
    const status = err.status;
    if (status === 400) return fail(err.code || "BAD_REQUEST", err.message || "طلب غير صالح", 400);
    if (status === 401) return fail("UNAUTHENTICATED", "يجب تسجيل الدخول أولاً", 401);
    if (status === 403) return fail(err.code || "FORBIDDEN", "غير مصرح بهذا الإجراء", 403);
    if (status === 404) return fail("NOT_FOUND", "السجل غير موجود", 404);
    if (status === 409) return fail(err.code || "CONFLICT", err.message || "تعارض", 409);
    if (status === 422) return fail(err.code || "VALIDATION", err.message || "بيانات غير صالحة", 422);
    if (status === 429) return fail("RATE_LIMITED", "طلبات كثيرة — حاول لاحقاً", 429);
  }
  const pgCode = err?.code || err?.cause?.code;
  if (pgCode === "23505") {
    return fail("CONFLICT", "السجل موجود مسبقاً", 409);
  }
  if (pgCode === "22P02") {
    return fail("INVALID_ID", "معرف غير صالح", 400);
  }
  if (pgCode === "23503") {
    return fail("REFERENCE_ERROR", "مرجع مرتبط غير صالح أو قيد الاستخدام", 409);
  }
  console.error("[api]", e instanceof Error ? e.message : "unknown_error");
  return fail("INTERNAL", "حدث خطأ غير متوقع", 500);
}

export function getPagination(url: URL) {
  const rawPage = Number(url.searchParams.get("page") || "1");
  const rawPageSize = Number(url.searchParams.get("pageSize") || "20");
  const page = Number.isFinite(rawPage) ? Math.max(1, Math.trunc(rawPage)) : 1;
  const pageSize = Number.isFinite(rawPageSize) ? Math.min(100, Math.max(1, Math.trunc(rawPageSize))) : 20;
  return { page, pageSize, offset: (page - 1) * pageSize };
}
