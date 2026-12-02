import { and, eq, gte, lte, sql, count } from "drizzle-orm";
import { db } from "@/db";
import {
  properties,
  units,
  leases,
  payments,
  expenses,
  maintenanceRequests,
  leads,
  leasePayments,
} from "@/db/schema";

export type DashboardMetrics = {
  totalProperties: number;
  totalUnits: number;
  occupiedUnits: number;
  vacantUnits: number;
  reservedUnits: number;
  occupancyRate: number;
  activeLeases: number;
  expiringLeases: number;
  monthlyRevenue: number;
  outstanding: number;
  monthlyExpenses: number;
  netIncome: number;
  openMaintenance: number;
  newLeads: number;
};

export async function getDashboardMetrics(organizationId: string, branchId?: string | null): Promise<DashboardMetrics> {
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const monthEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59));
  const in30 = new Date(now.getTime() + 30 * 24 * 3600 * 1000);

  const propWhere = branchId
    ? and(eq(properties.organizationId, organizationId), eq(properties.branchId, branchId))
    : eq(properties.organizationId, organizationId);
  const unitWhere = branchId
    ? and(eq(units.organizationId, organizationId), eq(units.branchId, branchId))
    : eq(units.organizationId, organizationId);

  const [propCount] = await db.select({ c: count() }).from(properties).where(propWhere);
  const [unitCount] = await db.select({ c: count() }).from(units).where(unitWhere);
  const occRows = await db
    .select({ status: units.status, c: count() })
    .from(units)
    .where(unitWhere)
    .groupBy(units.status);

  const byStatus: Record<string, number> = {};
  for (const r of occRows) byStatus[r.status] = Number(r.c);
  const occupied = byStatus["occupied"] || 0;
  const vacant = byStatus["vacant"] || 0;
  const reserved = byStatus["reserved"] || 0;
  const total = Number(unitCount?.c || 0);
  const occupancyRate = total ? Math.round((occupied / total) * 1000) / 10 : 0;

  const activeConds = [eq(leases.organizationId, organizationId), eq(leases.status, "active")];
  if (branchId) activeConds.push(eq(leases.branchId, branchId));

  const [active] = await db.select({ c: count() }).from(leases).where(and(...activeConds));

  const expRows = await db
    .select({ id: leases.id })
    .from(leases)
    .where(and(...activeConds, lte(leases.endDate, in30.toISOString().slice(0, 10))));

  const payConds = [
    eq(payments.organizationId, organizationId),
    eq(payments.direction, "in"),
    eq(payments.status, "completed"),
    gte(payments.createdAt, monthStart),
    lte(payments.createdAt, monthEnd),
  ];
  if (branchId) payConds.push(eq(payments.branchId, branchId));

  // Monthly revenue = completed incoming payments created in month (posted, not reversed/refunded)
  const revRows = await db
    .select({ sum: sql<string>`coalesce(sum(${payments.amount}),0)` })
    .from(payments)
    .where(and(...payConds));
  const monthlyRevenue = Number(revRows[0]?.sum || 0);

  // Outstanding = due lease schedule amounts minus paid (scoped to branch if branch-restricted)
  const outRows = branchId
    ? await db
        .select({ sum: sql<string>`coalesce(sum(${leasePayments.amount} - ${leasePayments.paidAmount}),0)` })
        .from(leasePayments)
        .innerJoin(leases, eq(leasePayments.leaseId, leases.id))
        .where(
          and(
            eq(leasePayments.organizationId, organizationId),
            eq(leases.branchId, branchId),
            sql`${leasePayments.status} in ('due','overdue','partial')`
          )
        )
    : await db
        .select({ sum: sql<string>`coalesce(sum(${leasePayments.amount} - ${leasePayments.paidAmount}),0)` })
        .from(leasePayments)
        .where(
          and(
            eq(leasePayments.organizationId, organizationId),
            sql`${leasePayments.status} in ('due','overdue','partial')`
          )
        );
  const outstanding = Number(outRows[0]?.sum || 0);

  const expConds = [
    eq(expenses.organizationId, organizationId),
    gte(expenses.date, monthStart.toISOString().slice(0, 10)),
    lte(expenses.date, monthEnd.toISOString().slice(0, 10)),
  ];
  if (branchId) expConds.push(eq(expenses.branchId, branchId));

  const expSum = await db
    .select({ sum: sql<string>`coalesce(sum(${expenses.amount}),0)` })
    .from(expenses)
    .where(and(...expConds));
  const monthlyExpenses = Number(expSum[0]?.sum || 0);

  const maintConds = [
    eq(maintenanceRequests.organizationId, organizationId),
    sql`${maintenanceRequests.status} not in ('completed','closed')`,
  ];
  if (branchId) maintConds.push(eq(maintenanceRequests.branchId, branchId));

  const [maint] = await db.select({ c: count() }).from(maintenanceRequests).where(and(...maintConds));

  const monthAgo = new Date(now.getTime() - 30 * 24 * 3600 * 1000);
  const leadConds = [eq(leads.organizationId, organizationId), gte(leads.createdAt, monthAgo)];
  if (branchId) leadConds.push(eq(leads.branchId, branchId));

  const [nl] = await db.select({ c: count() }).from(leads).where(and(...leadConds));

  const revenueCents = Math.round(monthlyRevenue * 100);
  const expenseCents = Math.round(monthlyExpenses * 100);

  return {
    totalProperties: Number(propCount?.c || 0),
    totalUnits: total,
    occupiedUnits: occupied,
    vacantUnits: vacant,
    reservedUnits: reserved,
    occupancyRate,
    activeLeases: Number(active?.c || 0),
    expiringLeases: expRows.length,
    monthlyRevenue,
    outstanding,
    monthlyExpenses,
    netIncome: (revenueCents - expenseCents) / 100,
    openMaintenance: Number(maint?.c || 0),
    newLeads: Number(nl?.c || 0),
  };
}

export async function getRevenueSeries(organizationId: string, months = 6, branchId?: string | null) {
  const since = new Date(Date.now() - months * 30 * 24 * 3600 * 1000);
  const conds = [
    eq(payments.organizationId, organizationId),
    eq(payments.direction, "in"),
    eq(payments.status, "completed"),
    gte(payments.createdAt, since),
  ];
  if (branchId) conds.push(eq(payments.branchId, branchId));
  const rows = await db
    .select({
      month: sql<string>`to_char(${payments.createdAt}, 'YYYY-MM')`,
      total: sql<string>`coalesce(sum(${payments.amount}),0)`,
    })
    .from(payments)
    .where(and(...conds))
    .groupBy(sql`to_char(${payments.createdAt}, 'YYYY-MM')`)
    .orderBy(sql`to_char(${payments.createdAt}, 'YYYY-MM')`);
  return rows.map((r) => ({ month: r.month, total: Number(r.total) }));
}

export async function getBranchPerformance(organizationId: string) {
  const rows = await db
    .select({
      propertyId: payments.propertyId,
      total: sql<string>`coalesce(sum(${payments.amount}),0)`,
      c: count(),
    })
    .from(payments)
    .where(
      and(
        eq(payments.organizationId, organizationId),
        eq(payments.direction, "in"),
        eq(payments.status, "completed")
      )
    )
    .groupBy(payments.propertyId)
    .limit(10);
  return rows.map((r) => ({ propertyId: r.propertyId, total: Number(r.total), count: Number(r.c) }));
}

export async function getRecentPayments(organizationId: string, limit = 8, branchId?: string | null) {
  const where = branchId
    ? and(eq(payments.organizationId, organizationId), eq(payments.branchId, branchId))
    : eq(payments.organizationId, organizationId);
  const rows = await db
    .select()
    .from(payments)
    .where(where)
    .orderBy(sql`${payments.createdAt} desc`)
    .limit(limit);
  return rows;
}

export async function getSoonExpiringLeases(organizationId: string, days = 30, limit = 5, branchId?: string | null) {
  const cutoff = new Date(Date.now() + days * 24 * 3600 * 1000).toISOString().slice(0, 10);
  const conds = [
    eq(leases.organizationId, organizationId),
    eq(leases.status, "active"),
    lte(leases.endDate, cutoff),
  ];
  if (branchId) conds.push(eq(leases.branchId, branchId));
  return db
    .select()
    .from(leases)
    .where(and(...conds))
    .orderBy(leases.endDate)
    .limit(limit);
}
