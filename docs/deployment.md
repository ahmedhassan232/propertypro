# Deployment (Vercel only for app)

1. Vercel project → root `./`, install `npm install`, build `next build`, Node 22 or 24 LTS (Node.js >=20.9).
2. Env: copy `.env.example` names; set `DATABASE_URL` (Neon pooled), `AUTH_SECRET` (32+ random), app URLs. No `NEXT_PUBLIC` secrets.
3. DB: provision Neon; `npm run db:push` from a reviewed checkout for initial; thereafter apply versioned SQL with backup.
4. Domains + HTTPS automatic; preview envs use separate DB branch.
5. Cron: `vercel.json` crons for expiry/payment reminders (short handlers → queue).
6. Monitoring: Vercel logs + `/api/health`; alerts on 5xx/latency.

## Backup & rollback

- Pre-migration: `pg_dump`; point-in-time recovery enabled on provider.
- Rollback: revert code deploy + restore snapshot or apply reviewed down-migration; never auto-destructive migrate on boot.
- Local: `npm run dev`, `npm run db:push`, `ALLOW_DEMO_SEED=true npm run seed` (disposable local database only).
