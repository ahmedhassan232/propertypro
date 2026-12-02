# PropertyPro — Enterprise Real Estate SaaS (Egypt, Arabic-first)

One Next.js Full-Stack app + PostgreSQL (Drizzle ORM) + modular domain services. No separate backend.

> **ORM note:** this uploaded codebase uses Drizzle ORM, not Prisma. The current schema defines 38 PostgreSQL tables (not the previously discussed 91 Prisma models). Do not assume the earlier Prisma schema or model count exists in this archive.

## Quick start (local)

```bash
npm install
cp .env.example .env   # set DATABASE_URL and generate a private AUTH_SECRET
npm run db:push
ALLOW_DEMO_SEED=true npm run seed  # disposable local DB only
npm run dev
```

Demo login after seed: `demo@propertypro.eg / Demo1234!` — Super admin: `admin@propertypro.eg / Admin1234!`

## Scripts

- `npm run dev` — Next.js dev
- `npm run build` / `npm start` — production
- `npm run typecheck && npm run lint && npm run build` — validation
- `npm run db:push` — apply schema (dev); production uses reviewed SQL migrations
- `ALLOW_DEMO_SEED=true npm run seed` — fictional demo data only; requires explicit opt-in and a disposable local database

## Structure

```
src/app/[marketing, auth, dashboard, portal, super-admin, api/v1]
src/components/[ui, layout, charts, marketing]
src/lib/[auth, tenant, permissions, validation, api, egypt, security, dashboard, subscriptions, integrations]
src/db/[index.ts, schema.ts, seed.ts]
docs/*.md
```

## Multi-tenancy (core)

- The organization context is resolved from the authenticated session and active membership.
- Many core list queries filter by `organizationId`, but branch scoping and cross-tenant validation of related foreign keys are not yet consistently enforced across all routes.
- RLS is not enabled. Treat tenant isolation as requiring a dedicated security-hardening pass before production.
- Audit logging exists but is not yet applied consistently to every write.
- RBAC helpers and role templates exist in `src/lib/permissions.ts`; verify each route against the permission matrix.

## Dashboards

All metrics from DB: occupancy = occupied/total×100; revenue = completed incoming payments in period; outstanding = schedule due − paid; NOI = revenue − expenses. Empty states when no data — never fake.

## Security

HttpOnly sessions (jose JWT + DB revocation), bcrypt (12 rounds; Argon2id swappable), rate limits, Zod on every API, security headers, audit logs, masked bank/ID fields, file type/size checks, webhook idempotency.

## Integrations (adapters)

`src/lib/integrations.ts` — Email/SMS/WhatsApp/Paymob/Fawry behind interfaces. Status = pending-config until env + e2e. E-invoice adapter configurable; no compliance claims without validation.

## Deploy (Vercel)

- Build: `next build`; Node 20; env from `.env.example`.
- DB: Neon/Supabase Postgres + pooling; run migrations safely (no destructive auto-migrate).
- See `docs/deployment.md`, `docs/backup.md`.
