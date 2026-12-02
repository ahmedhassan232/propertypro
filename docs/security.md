# Security Guide

- Auth: bcrypt-12 (Argon2id-ready interface), HttpOnly SameSite=Lax Secure cookies, 7d JWT + DB revocation, email verify + reset tokens (1h/24h, single-use), MFA-ready (`mfaSecret`).
- AuthZ: server-side RBAC (`requirePermission`), org resolved from session+membership (never client), branch checks, `assertTenantOwnership`, IDOR tests (fetch other org id → 404).
- Tenant isolation: `organizationId` on every query; sensitive fields masked (bank/ID) unless role allows; audit log on writes; no secrets in client bundle/logs.
- Input: Zod everywhere; file MIME allowlist + 15MB cap + sanitized names; SSRF guard (no arbitrary server fetch); SQL via Drizzle params only.
- Transport: HTTPS/HSTS (prod), nosniff/DENY frame/referrer headers, CSRF via SameSite + (mutations require session cookie; add token for cross-site forms if embedded).
- Webhooks: HMAC verify + `providerRef` dedupe + idempotency keys; duplicate delivery safe.
- Finance: posted entries never deleted — reversal entries; refunds create offsetting payments.
- Ops: `pp_locale/org/session` cookies; secrets in env only; backups before migrations; rollback via snapshots + migration down-review.
