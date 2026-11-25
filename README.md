# PulsePay Web

B2B billing, invoice management, and workspace administration portal built with Next.js App Router.

## Development

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

## Environment Variables

| Variable | Description |
| --- | --- |
| `UPSTASH_REDIS_REST_URL` | Redis REST endpoint for active session storage (falls back to in-memory locally) |
| `UPSTASH_REDIS_REST_TOKEN` | Redis REST auth token |
| `ZHARP_KEY` | Server observability ingest key |
| `NEXT_PUBLIC_ZHARP_KEY` | Client observability ingest key |

## Architecture

- `app/page.tsx` — Workspace sign-in
- `app/dashboard/page.tsx` — Billing overview and recent invoices
- `app/api/auth/login/route.ts` — Session authentication
- `app/api/health/route.ts` — Service readiness and regional session metrics
- `lib/session-store.ts` — Active session persistence (Upstash Redis / local memory)
- `lib/session-metrics.ts` — Regional tax and session aggregation helpers
