# Database Backup and Restore

## Before schema changes

1. Take a provider snapshot or run `pg_dump` against the target database.
2. Verify the backup can be listed and restored to a separate test database.
3. Review generated SQL before applying it to production.
4. Never run `drizzle-kit push` against production as an unreviewed deployment step.

## Local backup

```bash
pg_dump "$DATABASE_URL" --format=custom --file="propertypro-$(date +%Y%m%d-%H%M%S).dump"
```

## Restore to a separate database

```bash
createdb propertypro_restore_test
pg_restore --dbname=propertypro_restore_test --clean --if-exists ./propertypro-backup.dump
```

Validate the restored database before treating a backup as usable. Store backups outside the repository and restrict access because they contain personal and financial information.
