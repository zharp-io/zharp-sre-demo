import type { LedgerEntry } from "./wallet-ledger";

const LEDGER_KEY = "pulsepay:wallet_ledger:prod_v11";
const LEDGER_TTL_SECONDS = 60 * 60 * 4; // 4 hours

const INITIAL_LEDGER: LedgerEntry[] = [
  {
    id: "txn_01J9SEED0001",
    type: "deposit",
    method: "ach",
    description: "Treasury operating funding",
    destination: "Mercury Checking ·••• 4821",
    amountCents: 1000000,
    feeSchedule: { rateBps: 0, currency: "USD" },
    status: "settled",
    createdAt: "2026-11-21T14:15:00.000Z",
  },
  {
    id: "txn_01J9SEED0002",
    type: "deposit",
    method: "ach",
    description: "Stripe merchant settlement",
    destination: "Stripe Payouts",
    amountCents: 450000,
    feeSchedule: { rateBps: 0, currency: "USD" },
    status: "settled",
    createdAt: "2026-11-23T09:42:00.000Z",
  },
  {
    id: "txn_01J9SEED0003",
    type: "withdrawal",
    method: "card",
    description: "Instant card disbursement",
    destination: "Visa Commercial ·••• 7742",
    amountCents: 25000,
    feeSchedule: { rateBps: 150, currency: "USD" },
    status: "settled",
    createdAt: "2026-11-24T17:30:00.000Z",
  },
];

declare global {
  // eslint-disable-next-line no-var
  var __pulsepayLedger: LedgerEntry[] | undefined;
}

function getRedisConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  return { url: url.replace(/\/$/, ""), token };
}

async function readLedgerFromRedis(config: {
  url: string;
  token: string;
}): Promise<LedgerEntry[] | null> {
  const res = await fetch(`${config.url}/get/${encodeURIComponent(LEDGER_KEY)}`, {
    headers: { Authorization: `Bearer ${config.token}` },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Ledger store read failed with HTTP ${res.status}`);
  }
  const payload = (await res.json()) as { result?: string | null };
  if (!payload.result) return null;
  return JSON.parse(payload.result) as LedgerEntry[];
}

async function writeLedgerToRedis(
  config: { url: string; token: string },
  entries: LedgerEntry[]
): Promise<void> {
  const res = await fetch(`${config.url}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([
      ["SET", LEDGER_KEY, JSON.stringify(entries), "EX", String(LEDGER_TTL_SECONDS)],
    ]),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Ledger store write failed with HTTP ${res.status}`);
  }
}

export async function getLedgerEntries(): Promise<LedgerEntry[]> {
  const redis = getRedisConfig();
  if (redis) {
    const stored = await readLedgerFromRedis(redis);
    if (stored && stored.length > 0) {
      globalThis.__pulsepayLedger = stored;
      return stored;
    }
    const seeded = [...INITIAL_LEDGER];
    globalThis.__pulsepayLedger = seeded;
    return seeded;
  }

  if (!globalThis.__pulsepayLedger) {
    globalThis.__pulsepayLedger = [...INITIAL_LEDGER];
  }
  return globalThis.__pulsepayLedger;
}

export async function appendLedgerEntry(entry: LedgerEntry): Promise<LedgerEntry[]> {
  const current = await getLedgerEntries();
  const next = [...current, entry].slice(-50);
  globalThis.__pulsepayLedger = next;

  const redis = getRedisConfig();
  if (redis) {
    await writeLedgerToRedis(redis, next);
  }
  return next;
}
