# API v1 — `/api/v1/*` (Next.js Route Handlers only)

Envelope: `{success:true,data,meta} | {success:false,error:{code,message}}`.

Auth: `POST /auth/register|login|logout`, `GET /auth/session`, `POST /auth/forgot-password|reset-password`.
Orgs: `GET|POST /organizations`, `POST /organizations/switch`.
Core: `GET|POST /properties|units|owners|tenants|leads|leases|payments|expenses|invoices|sales|maintenance|documents`, `GET|PATCH /{resource}/:id`, actions: `POST /leases/:id/approve|renew|terminate`, `POST /payments/:id/refund`, `PATCH /maintenance/:id`.
Reports: `GET /reports/occupancy|revenue|profitability`, `GET /reports/export?type=`.
Platform: `GET|POST /subscription`, `GET /notifications`, `GET /dashboard`, `POST /invitations/accept`, `POST /webhooks/paymob`, `GET /super/overview`.

Rules: Zod validate → auth → org/permission/branch → paginate/filter → tenant-scoped DB → audit → safe errors (no stacks). Financial writes idempotent. Rate-limited auth. OpenAPI: see `docs/openapi.json` (summary) — full spec generated from Zod schemas.
