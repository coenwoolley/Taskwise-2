## Taskwise (Vercel + Supabase)

### What this is
- **`apps/web`**: Next.js app (marketing + product UI + API)
- **`apps/extension`**: Chrome extension that captures meeting transcripts and posts them to the API
- **`packages/shared`**: shared types

Taskwise turns meeting commitments into assigned to-dos, sends them to teammates, and follows up automatically.

---

## Systems (production target)
- **Hosting**: Vercel
- **Auth**: Supabase Auth (Option A)
- **Database**: Supabase Postgres
- **ORM**: Prisma
- **Rate limiting (optional but recommended)**: Upstash Redis
- **Cron/jobs**: Vercel Cron hitting `/api/cron/*` routes (scaffolding included)

---

## Environment variables

Create `apps/web/.env` (or set these in Vercel):

- **DATABASE_URL**: Supabase Postgres connection string (must start with `postgresql://`)
- **NEXT_PUBLIC_SUPABASE_URL**: your Supabase project URL
- **NEXT_PUBLIC_SUPABASE_ANON_KEY**: Supabase anon key (safe for client)
- **AGENT_INGEST_KEY**: long random secret used by the extension for server-to-server ingest
- **CRON_SECRET**: secret for cron endpoints (sent as header `x-cron-secret`)
- **POSTMARK_SERVER_TOKEN**: Postmark server token
- **POSTMARK_FROM_EMAIL**: sender address (e.g. `contact@fullsten.com`)

Optional (rate limiting):
- **UPSTASH_REDIS_REST_URL**
- **UPSTASH_REDIS_REST_TOKEN**

## Background follow-ups (foundation)

Taskwise’s differentiator (auto follow-up) is implemented as scheduled rows in `TodoFollowUp` plus a cron tick:

- Cron route: `GET /api/cron/followups` (protect with `CRON_SECRET`)
- Behavior today:
  - Finds up to 50 due follow-ups
  - Creates an in-app `Notification`
  - Queues an `OutboundMessage` (channel `email`) for later delivery

To actually send emails, wire a provider worker that drains `OutboundMessage` rows with `status = queued`.

---

## Supabase setup (RLS)

After you create the Supabase project and run Prisma migrations, apply:

- `apps/web/supabase/migrations/0001_taskwise_rls.sql`

This enables Row Level Security and basic policies so users only see their own data / their team.

---

## Local dev

From repo root:

```bash
npm install
npm run dev
```

Then open:
- `http://localhost:3000`

---

## Deploy to Vercel (monorepo)

1. Push this repo to GitHub.
2. Create a Vercel project:
   - **Root Directory**: `apps/web`
3. Add the env vars above in Vercel (Preview + Production).
4. Deploy.

