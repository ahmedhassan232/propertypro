# Database (Drizzle + PostgreSQL)

Tables: users, sessions, verification_tokens, organizations, branches, memberships, roles, invitations, owners, properties, property_ownerships, tenants, units, leads, lead_activities, tasks, appointments, leases, lease_payments, lease_approvals, sales_deals, installments, chart_accounts, journal_entries, journal_lines, bank_accounts, payments (idempotencyKey unique per org), expenses, invoices, owner_payouts, vendors, maintenance_requests, documents, notifications, audit_logs, subscription_plans, subscriptions, email_logs.

- IDs: uuid defaultRandom, createdAt/updatedAt timestamptz.
- Tenant indexes on every `organizationId`; unique per-org constraints.
- Deletion: restrict financial/legal rows (leases, payments, journal); cascade only for truly owned children (units of property, schedule of lease).
- Money: numeric(14,2); dates: date + timestamptz; JSONB for flexible attrs.
- Apply: `npx drizzle-kit push` (dev). Production: generate SQL, review, backup, apply, verify.
- Seed: `src/db/seed.ts` — fictional demo only; never seed prod with known passwords.
