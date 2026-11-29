## Self-hosting Comp (Apps + Portal)

This file is a brief overview for Docker-based self-hosting.

**For the detailed, up-to-date guide, see:**

- [Docker Self-Hosting Guide](https://trycomp.ai/docs/self-hosting/docker)
- [Environment Reference](https://trycomp.ai/docs/self-hosting/env-reference)

### Quick Summary

Docker uses **separate env files** (not a root `.env`):

| File | Services |
|------|----------|
| `packages/db/.env` | migrator, seeder |
| `apps/app/.env` | app |
| `apps/portal/.env` | portal |

### Minimal Required Environment

For a functional deployment:

- **Database**: `DATABASE_URL` in all three env files
- **Auth**: `AUTH_SECRET`, `SECRET_KEY`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_BETTER_AUTH_URL` (app); `BETTER_AUTH_SECRET` (portal)
- **Email**: `RESEND_API_KEY` in app and portal
- **Workflows**: `TRIGGER_SECRET_KEY` in app
- **Misc**: `REVALIDATION_SECRET`, `NEXT_PUBLIC_PORTAL_URL` in app

**Self-Hosted Mode:**
- Set `NEXT_PUBLIC_SELF_HOSTED=true` in `apps/app/.env` to mark the instance as self-hosted
- When enabled, organizations are automatically approved and bypass the payment/booking flow
- `STRIPE_SECRET_KEY` is not required for self-hosted instances

### Prerequisites

- Docker Desktop or Docker Engine
- External PostgreSQL 14+ with SSL
- [Resend](https://resend.com) account for email
- [Trigger.dev](https://cloud.trigger.dev) account for workflows

### Build & Run

```bash
# 1. Create env files from examples
cp packages/db/.env.example packages/db/.env
cp apps/app/.env.example apps/app/.env
cp apps/portal/.env.example apps/portal/.env
# Edit each with your production values

# 2. Export build args
export BETTER_AUTH_URL="https://app.yourdomain.com"
export BETTER_AUTH_URL_PORTAL="https://portal.yourdomain.com"

# 3. Build
docker compose build --no-cache

# 4. Migrate & seed
docker compose run --rm migrator
docker compose run --rm seeder

# 5. Start
docker compose up -d app portal
```

### Trigger.dev Deployment

Deploy tasks from your workstation (not inside Docker):

```bash
cd apps/app
bunx trigger.dev@latest login
bunx trigger.dev@latest deploy
```

### Troubleshooting

View logs to debug missing env vars:

```bash
docker compose logs app
docker compose logs portal
```

The Dockerfile sets `SKIP_ENV_VALIDATION=true` at build time, so missing variables only cause errors at runtime.

See the [full troubleshooting guide](https://trycomp.ai/docs/self-hosting/docker#troubleshooting) for common issues.

### Vercel Services

Set the Vercel project root to the repository root. The dashboard owns `/`, the employee portal owns `/portal`, and the framework editor owns `/framework-editor`. The NestJS API serves `/v1`, Better Auth, Swagger and MCP downloads. The four dashboard-owned invitation and test handlers are listed before the Better Auth rewrite in `vercel.json`.

Set `NODE_OPTIONS=--experimental-require-module` in the Vercel environment you deploy to. The compiled NestJS API uses CommonJS to load its ES module authentication library. [Vercel Node.js runtime settings](https://vercel.com/docs/functions/runtimes/node-js/advanced-node-configuration)

The dashboard validates `DATABASE_URL` and `RESEND_API_KEY` at runtime. Use a migrated PostgreSQL database and set `APP_AWS_REGION`, `APP_AWS_BUCKET_NAME`, `APP_AWS_ACCESS_KEY_ID` and `APP_AWS_SECRET_ACCESS_KEY` for the API's S3 configuration. Vercel Preview sends sign-in codes, magic links and verification emails directly through Resend. Set `RESEND_API_KEY` and a verified `RESEND_FROM_DEFAULT` address in Preview. Other environments use the existing Trigger.dev email worker.

To initialize an empty Neon database connected to Preview, set `COMP_PREVIEW_INIT_COMMIT` on the preview branch to the full commit SHA to deploy. That API build applies the repository migrations through the unpooled Neon connection and checks the migration history. On a populated database it only checks the history. Remove the setting after initialization.

Configure the existing database, authentication, storage and email settings for each deployment environment. Use its public origin for `BASE_URL`, `NEXT_PUBLIC_APP_URL`, `BETTER_AUTH_URL` and `NEXT_PUBLIC_BETTER_AUTH_URL`. Set `NEXT_PUBLIC_PORTAL_URL` to that origin followed by `/portal`. Include the exact public origin in `AUTH_TRUSTED_ORIGINS` and register OAuth callbacks at that origin. Portal invitation emails need an absolute portal URL. External workers continue to need the public API origin in their own environment.

Vercel injects `COMP_API_INTERNAL_URL` into the three frontend services. Leave that variable out of project settings and dotenv files. Browser requests use the current origin. Each Next.js build embeds its own mount path.

For a fresh local checkout, install the pinned Bun version from the root package manifest and a compatible Node version. Export the application settings for the local origin and prepare the compiled workspace libraries and Prisma clients, then start the Vercel router.

```sh
bun install --frozen-lockfile
bunx turbo run build --filter=@trycompai/api --filter='@trycompai/app^...' --filter='@trycompai/portal^...' --filter='@trycompai/framework-editor^...'
bun run db:generate
vercel dev --local
```

With the default local port, use `http://localhost:3000` as the public origin. Check `/v1/health`, then open `/portal/auth` and `/framework-editor/auth`. If the local file watcher on macOS reports `spawn EBADF`, use `CHOKIDAR_USEPOLLING=1 vercel dev --local`. Database migrations and Trigger.dev workers follow their existing release processes.
