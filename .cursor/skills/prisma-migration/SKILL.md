# Prisma Migration Skill

## When to Use
Use this skill when you need to:
- Add a new field or model to the Prisma schema.
- Create and apply a database migration (both in development and Docker).
- Roll back a migration (carefully).
- Understand the migration workflow for this project.

## Project Context
- Schema: `backend/prisma/schema.prisma`
- Migrations directory: `backend/prisma/migrations/`
- Database: PostgreSQL via Docker (`postgres` service in `docker-compose.yml`)
- The Docker backend runs `prisma migrate deploy` on startup — committed migrations are applied automatically.

## Instructions

### Adding a new field to an existing model

**Example**: Add `severity` field to `ScenarioRun`

#### Step 1 — Edit the schema
```prisma
// backend/prisma/schema.prisma
model ScenarioRun {
  // ... existing fields ...
  severity  String?  // "low" | "medium" | "high" — nullable for backward compat
}
```

#### Step 2 — Create the migration (local dev)
```bash
cd backend
npx prisma migrate dev --name add_severity_to_scenario_run
```
This creates `backend/prisma/migrations/<timestamp>_add_severity_to_scenario_run/migration.sql`.

#### Step 3 — Regenerate the Prisma client
```bash
npx prisma generate
```
(This is also done automatically by `migrate dev`.)

#### Step 4 — Commit both files
```bash
git add prisma/schema.prisma prisma/migrations/
git commit -m "feat(db): add severity field to ScenarioRun"
```

#### Step 5 — Apply in Docker
The migration is applied automatically when Docker rebuilds. To apply without rebuilding:
```bash
docker compose exec backend npx prisma migrate deploy
```

### Adding a new model

Same flow as above but add the full `model` block to schema.prisma and create indexes for any field used in `where` clauses or `orderBy`.

### NEVER use `prisma db push` in this project
`db push` bypasses the migration history and cannot be reproduced reliably. Always use `prisma migrate dev`.

### Rollback
Prisma has no built-in rollback. To undo a migration:
1. Write a new migration that reverses the SQL change.
2. Apply it with `prisma migrate dev`.
3. Delete the old migration from `migrations/` if it was never deployed to production.

### Check migration status
```bash
docker compose exec backend npx prisma migrate status
```

### View data via Prisma Studio
```bash
cd backend
npx prisma studio
# Opens at http://localhost:5555
```
