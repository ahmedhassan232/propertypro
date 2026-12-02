# Testing Guide

- **Unit (Vitest):** validation (Zod rejects bad phone/dates), permissions matrix (owner allows all; read_only denies leases.approve), idempotency key uniqueness, occupancy math.
- **Integration:** register→login→create property→unit→lease→schedule generated→payment allocates→refund creates reversal; cross-tenant GET other org id → 404; branch-restricted user blocked; duplicate webhook ignored.
- **E2E (Playwright):** marketing→register→dashboard empty→add property→add unit→add tenant→create+approve lease→record payment→report updates; portals isolation; super-admin gate.
- **Security:** login rate-limit, masked bank fields, file type rejection, invalid token reset rejected.
- Run: `npx tsc --noEmit`, `npm run build`, manual API checks via `/api/health` + dashboard flows. Record results — never claim pass without execution.
