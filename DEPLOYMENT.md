# Database Deployment Strategy

**WARNING:** Migrations are no longer automated during the build process to protect Production data from Feature Branch pollution.

## Why This Matters

Running `prisma migrate deploy` automatically on every Vercel build is dangerous because:

1. **Preview Deployments share the Production database** - Feature branch changes would immediately affect live data
2. **Failed builds leave inconsistent state** - If the build fails after migration, the database is updated but the app code isn't deployed
3. **No rollback safety** - Automatic migrations provide no opportunity to review changes before they hit production

## Environment Variables Required

Ensure these are set in your Vercel Project Settings:

| Variable | Description | Example |
|----------|-------------|---------|
| `DATABASE_URL` | Pooled connection string (for app queries) | `postgresql://user:pass@host/db?sslmode=require&pgbouncer=true` |
| `DIRECT_URL` | Direct connection string (for migrations) | `postgresql://user:pass@host/db?sslmode=require` |

**Note:** For Neon, the pooled URL typically uses port `5432` with `?pgbouncer=true`, while the direct URL uses the standard connection.

## How to Migrate Production

### Option 1: Local Method (Recommended)

Run the migration locally against the production database URL before pushing code:

```bash
# Using the production environment file
dotenv -e .env.production -- npx prisma migrate deploy

# Or set the variables inline
DATABASE_URL="your-production-url" DIRECT_URL="your-direct-url" npm run db:migrate
```

### Option 2: Manual via Vercel CLI

```bash
vercel env pull .env.production.local
dotenv -e .env.production.local -- npx prisma migrate deploy
```

### Option 3: CI/CD Pipeline (Future State)

For automated migrations on the `main` branch only, add this to your CI/CD:

```bash
if [ "$VERCEL_GIT_COMMIT_REF" = "main" ]; then
  npx prisma migrate deploy
fi
```

## Development Workflow

1. **Create migrations locally:**
   ```bash
   npm run prisma:migrate
   ```

2. **Test locally** with your development database

3. **Push code** to your feature branch (Vercel creates Preview Deployment - no migrations run)

4. **Before merging to main**, run production migration manually

5. **Merge to main** - Vercel deploys updated code

## Available Scripts

| Script | Command | Purpose |
|--------|---------|---------|
| `npm run db:migrate` | `prisma migrate deploy` | Deploy pending migrations |
| `npm run prisma:migrate` | `prisma migrate dev` | Create new migration (dev only) |
| `npm run prisma:studio` | `prisma studio` | Visual database browser |
| `npm run prisma:generate` | `prisma generate` | Regenerate Prisma Client |
