# Architecture — PropertyPro (Next.js modular monolith)

- **One app:** App Router (RSC by default, client only for interactivity), Route Handlers `/api/v1/*`, Server Actions where suitable, server-only domain services in `src/lib/*`.
- **Boundaries:** UI → API → tenant/authZ → validation (Zod) → service logic → Drizzle → Postgres. No business logic in components/handlers beyond orchestration.
- **Modules:** auth, organizations, branches, users/permissions, properties/units, owners/tenants, crm, leasing, sales, finance (double-entry ready), maintenance, documents, notifications, reports, subscriptions.
- **Data:** Postgres + Drizzle; `organizationId` on all tenant rows; `branchId` where scoped; unique per-org (code/contract/payment numbers); Decimal (numeric) for money; UTC storage, Africa/Cairo display.
- **Scale/Vercel:** paginated lists, indexed org columns, no N+1 (selective), Suspense/streaming, image optimization, short functions only; cron/queue for reports/exports/reminders.
- **Mobile-ready:** versioned REST (`/api/v1`) with consistent `{success,data,meta}` envelope — future apps consume same APIs.
