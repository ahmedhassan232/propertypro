import { db } from "@/db";
import { auditLogs } from "@/db/schema";
import { randomBytes, randomUUID } from "crypto";

// Simple in-memory rate limiter (per-process). For distributed production use Upstash Redis.
const buckets = new Map<string, { count: number; reset: number }>();

export function rateLimit(key: string, limit = 20, windowMs = 60_000): boolean {
  const now = Date.now();
  // Periodic cleanup to avoid unbounded map growth in long-lived processes
  if (buckets.size > 5000) {
    for (const [k, v] of buckets.entries()) {
      if (v.reset < now) buckets.delete(k);
    }
  }
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  b.count += 1;
  return b.count <= limit;
}

export function checkRateLimitOrThrow(key: string, limit = 20, windowMs = 60_000) {
  if (!rateLimit(key, limit, windowMs)) {
    throw Object.assign(new Error("rate_limited"), { status: 429, code: "RATE_LIMITED" });
  }
}

export async function audit(params: {
  organizationId?: string | null;
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string;
  oldValues?: unknown;
  newValues?: unknown;
  ip?: string;
  ua?: string;
}) {
  try {
    await db.insert(auditLogs).values({
      organizationId: params.organizationId ?? null,
      userId: params.userId ?? null,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      oldValues: (params.oldValues as object) ?? null,
      newValues: (params.newValues as object) ?? null,
      ip: params.ip,
      userAgent: params.ua,
    });
  } catch (e) {
    console.error("[audit]", e instanceof Error ? e.message : "audit_error");
  }
}

export function newIdempotencyKey() {
  return randomUUID();
}

export function nextDocNumber(prefix: string): string {
  const y = new Date().getFullYear();
  const suffix = randomBytes(4).toString("hex").toUpperCase();
  return `${prefix}-${y}-${suffix}`;
}

export function sanitizeFileName(name: string) {
  return name.replace(/[^a-zA-Z0-9\u0600-\u06FF._-]/g, "_").slice(0, 200);
}

export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export const ALLOWED_UPLOAD_MIME = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
];
export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
