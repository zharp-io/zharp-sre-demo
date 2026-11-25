# PulsePay Wallet

B2B treasury wallet, deposits, payouts, and real-time ledger reconciliation built with Next.js App Router.

## Development

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

## Environment Variables

| Variable | Description |
| --- | --- |
| `UPSTASH_REDIS_REST_URL` | Redis REST endpoint for wallet ledger storage (falls back to in-memory locally) |
| `UPSTASH_REDIS_REST_TOKEN` | Redis REST auth token |
| `ZHARP_KEY` | Server observability ingest key |
| `NEXT_PUBLIC_ZHARP_KEY` | Client observability ingest key |

## Architecture

- `app/page.tsx` — Workspace sign-in
- `app/dashboard/page.tsx` — Treasury wallet overview, deposits, withdrawals, and transaction ledger
- `app/api/wallet/route.ts` — Reconciled wallet balance and transactions
- `app/api/wallet/deposit/route.ts` — ACH deposit processing
- `app/api/wallet/withdraw/route.ts` — Wire and instant card payouts
- `app/api/health/route.ts` — Service readiness and ledger reconciliation check
- `lib/wallet-store.ts` — Persistent ledger storage (Upstash Redis / local memory)
- `lib/wallet-ledger.ts` — Fee computation and balance reconciliation
