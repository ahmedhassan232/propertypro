import { cookies } from "next/headers";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  memberships,
  organizations,
  branches,
  properties,
  units,
  owners,
  tenants,
  leases,
  vendors,
  invoices,
  maintenanceRequests,
  salesDeals,
} from "@/db/schema";
import { requireAuthentication } from "./auth";
import { hasPermission } from "./permissions";
import { isValidUuid } from "./api";

export const ORG_COOKIE = "pp_org";

export const ORG_WIDE_ROLES = new Set(["owner", "admin", "general_manager"]);

export type OrgContext = {
  organizationId: string;
  organization: typeof organizations.$inferSelect;
  membership: typeof memberships.$inferSelect;
  role: string;
  branchId: string | null;
};

export function isOrgWideRole(role: string): boolean {
  return ORG_WIDE_ROLES.has(role);
}

export function getEffectiveBranchId(ctx: OrgContext): string | null {
  if (!ctx.branchId || isOrgWideRole(ctx.role)) return null;
  return ctx.branchId;
}

export async function getUserOrganizations(userId: string) {
  const rows = await db
    .select({
      membership: memberships,
      organization: organizations,
    })
    .from(memberships)
    .innerJoin(organizations, eq(memberships.organizationId, organizations.id))
    .where(and(eq(memberships.userId, userId), eq(memberships.isActive, true)));
  return rows;
}

export async function getCurrentOrganization(): Promise<OrgContext | null> {
  const user = await requireAuthentication().catch(() => null);
  if (!user) return null;
  const jar = await cookies();
  const orgId = jar.get(ORG_COOKIE)?.value;
  const orgs = await getUserOrganizations(user.id);
  if (orgs.length === 0) return null;
  const pick = orgs.find((o) => o.organization.id === orgId) ?? orgs[0];
  return {
    organizationId: pick.organization.id,
    organization: pick.organization,
    membership: pick.membership,
    role: pick.membership.role,
    branchId: pick.membership.branchId,
  };
}

export async function requireOrganization(): Promise<OrgContext> {
  const ctx = await getCurrentOrganization();
  if (!ctx) throw Object.assign(new Error("organization_required"), { status: 403, code: "ORG_REQUIRED" });
  if (!ctx.organization.isActive)
    throw Object.assign(new Error("organization_suspended"), { status: 403, code: "ORG_SUSPENDED" });
  return ctx;
}

export async function requirePermission(permission: string): Promise<OrgContext> {
  const ctx = await requireOrganization();
  if (!hasPermission(ctx.role, permission)) {
    throw Object.assign(new Error(`forbidden:${permission}`), { status: 403, code: "FORBIDDEN" });
  }
  return ctx;
}

export function assertTenantOwnership(recordOrgId: string, ctxOrgId: string) {
  if (recordOrgId !== ctxOrgId) {
    throw Object.assign(new Error("cross_tenant_denied"), { status: 404, code: "NOT_FOUND" });
  }
}

export function assertBranchRecordAccess(ctx: OrgContext, recordBranchId: string | null | undefined) {
  const scopedBranchId = getEffectiveBranchId(ctx);
  if (scopedBranchId && recordBranchId !== scopedBranchId) {
    throw Object.assign(new Error("branch_forbidden"), { status: 403, code: "BRANCH_FORBIDDEN" });
  }
}

export async function resolveBranchIdForWrite(
  ctx: OrgContext,
  requestedBranchId?: string | null
): Promise<string | null> {
  const scopedBranchId = getEffectiveBranchId(ctx);
  if (requestedBranchId) {
    if (!isValidUuid(requestedBranchId)) {
      throw Object.assign(new Error("invalid_branch"), { status: 400, code: "INVALID_ID", message: "معرف الفرع غير صالح" });
    }
    const rows = await db
      .select()
      .from(branches)
      .where(and(eq(branches.id, requestedBranchId), eq(branches.organizationId, ctx.organizationId)))
      .limit(1);
    if (!rows[0]) {
      throw Object.assign(new Error("branch_denied"), { status: 404, code: "NOT_FOUND" });
    }
    if (scopedBranchId && scopedBranchId !== requestedBranchId) {
      throw Object.assign(new Error("branch_forbidden"), { status: 403, code: "BRANCH_FORBIDDEN" });
    }
    return requestedBranchId;
  }
  if (isOrgWideRole(ctx.role)) return null;
  return scopedBranchId ?? ctx.branchId ?? null;
}

export async function requireBranchAccess(branchId: string | null | undefined): Promise<OrgContext> {
  const ctx = await requireOrganization();
  if (!branchId) return ctx;
  if (!isValidUuid(branchId)) {
    throw Object.assign(new Error("invalid_branch"), { status: 400, code: "INVALID_ID", message: "معرف الفرع غير صالح" });
  }
  const rows = await db
    .select()
    .from(branches)
    .where(and(eq(branches.id, branchId), eq(branches.organizationId, ctx.organizationId)))
    .limit(1);
  const b = rows[0];
  if (!b) {
    throw Object.assign(new Error("branch_denied"), { status: 404, code: "NOT_FOUND" });
  }
  assertBranchRecordAccess(ctx, branchId);
  return ctx;
}

export async function assertOrgMemberUser(orgId: string, userId: string, ctx?: OrgContext) {
  if (!isValidUuid(userId)) {
    throw Object.assign(new Error("invalid_user"), { status: 400, code: "INVALID_ID", message: "معرف المستخدم غير صالح" });
  }
  const rows = await db
    .select()
    .from(memberships)
    .where(and(eq(memberships.organizationId, orgId), eq(memberships.userId, userId), eq(memberships.isActive, true)))
    .limit(1);
  if (!rows[0]) {
    throw Object.assign(new Error("user_not_in_org"), { status: 404, code: "NOT_FOUND" });
  }
  if (ctx) {
    assertBranchRecordAccess(ctx, rows[0].branchId);
  }
  return rows[0];
}

export async function assertOrgEntityExists(
  orgId: string,
  entityType: string,
  entityId: string,
  ctx?: OrgContext
): Promise<void> {
  if (!isValidUuid(entityId)) {
    throw Object.assign(new Error("invalid_entity"), { status: 400, code: "INVALID_ID", message: "معرف الكيان غير صالح" });
  }
  const tableMap = {
    property: properties,
    unit: units,
    owner: owners,
    tenant: tenants,
    lease: leases,
    vendor: vendors,
    invoice: invoices,
    maintenance: maintenanceRequests,
    sales_deal: salesDeals,
  } as const;
  const tbl = tableMap[entityType as keyof typeof tableMap];
  if (!tbl) {
    throw Object.assign(new Error("invalid_entity_type"), { status: 422, code: "VALIDATION", message: "نوع الكيان غير مدعوم" });
  }
  const rows = await db
    .select({ id: tbl.id })
    .from(tbl)
    .where(and(eq(tbl.id, entityId), eq(tbl.organizationId, orgId)))
    .limit(1);
  if (!rows[0]) {
    throw Object.assign(new Error("entity_not_found"), { status: 404, code: "NOT_FOUND" });
  }
  if (!ctx) return;

  let branchId: string | null | undefined;
  switch (entityType) {
    case "property":
      branchId = (await db.select({ branchId: properties.branchId }).from(properties).where(eq(properties.id, entityId)).limit(1))[0]?.branchId;
      break;
    case "unit":
      branchId = (await db.select({ branchId: units.branchId }).from(units).where(eq(units.id, entityId)).limit(1))[0]?.branchId;
      break;
    case "owner":
      branchId = (await db.select({ branchId: owners.branchId }).from(owners).where(eq(owners.id, entityId)).limit(1))[0]?.branchId;
      break;
    case "tenant":
      branchId = (await db.select({ branchId: tenants.branchId }).from(tenants).where(eq(tenants.id, entityId)).limit(1))[0]?.branchId;
      break;
    case "lease":
      branchId = (await db.select({ branchId: leases.branchId }).from(leases).where(eq(leases.id, entityId)).limit(1))[0]?.branchId;
      break;
    case "invoice":
      branchId = (await db.select({ branchId: invoices.branchId }).from(invoices).where(eq(invoices.id, entityId)).limit(1))[0]?.branchId;
      break;
    case "maintenance":
      branchId = (await db.select({ branchId: maintenanceRequests.branchId }).from(maintenanceRequests).where(eq(maintenanceRequests.id, entityId)).limit(1))[0]?.branchId;
      break;
    case "sales_deal":
      branchId = (await db.select({ branchId: salesDeals.branchId }).from(salesDeals).where(eq(salesDeals.id, entityId)).limit(1))[0]?.branchId;
      break;
  }
  assertBranchRecordAccess(ctx, branchId);
}

export async function setActiveOrganization(orgId: string) {
  const jar = await cookies();
  jar.set(ORG_COOKIE, orgId, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });
}
