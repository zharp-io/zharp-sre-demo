import type { BillingProfile } from "./users";

export interface StoredSession {
  sessionId: string;
  userId: string;
  email: string;
  name: string;
  role: string;
  workspaceId: string;
  workspaceName: string;
  accountType: "self-serve" | "enterprise-invoice";
  billingProfile: BillingProfile | null;
  createdAt: string;
}

const SESSIONS_KEY = "pulsepay:active_sessions";
const SESSION_TTL_SECONDS = 60 * 60 * 2; // 2 hours

declare global {
  // eslint-disable-next-line no-var
  var __pulsepaySessions: StoredSession[] | undefined;
}

function getRedisConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  return { url: url.replace(/\/$/, ""), token };
}

async function readSessionsFromRedis(config: {
  url: string;
  token: string;
}): Promise<StoredSession[] | null> {
  const res = await fetch(`${config.url}/get/${encodeURIComponent(SESSIONS_KEY)}`, {
    headers: { Authorization: `Bearer ${config.token}` },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Session store read failed with HTTP ${res.status}`);
  }
  const payload = (await res.json()) as { result?: string | null };
  if (!payload.result) return [];
  return JSON.parse(payload.result) as StoredSession[];
}

async function writeSessionsToRedis(
  config: { url: string; token: string },
  sessions: StoredSession[]
): Promise<void> {
  const res = await fetch(`${config.url}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([
      ["SET", SESSIONS_KEY, JSON.stringify(sessions), "EX", String(SESSION_TTL_SECONDS)],
    ]),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Session store write failed with HTTP ${res.status}`);
  }
}

function pruneExpired(sessions: StoredSession[]): StoredSession[] {
  const cutoff = Date.now() - SESSION_TTL_SECONDS * 1000;
  return sessions.filter((s) => new Date(s.createdAt).getTime() >= cutoff);
}

export async function listActiveSessions(): Promise<StoredSession[]> {
  const redis = getRedisConfig();
  if (redis) {
    const stored = await readSessionsFromRedis(redis);
    const active = pruneExpired(stored ?? []);
    globalThis.__pulsepaySessions = active;
    return active;
  }

  const active = pruneExpired(globalThis.__pulsepaySessions ?? []);
  globalThis.__pulsepaySessions = active;
  return active;
}

export async function saveActiveSession(session: StoredSession): Promise<void> {
  const current = await listActiveSessions();
  const next = [
    ...current.filter((item) => item.userId !== session.userId),
    session,
  ].slice(-100);

  globalThis.__pulsepaySessions = next;

  const redis = getRedisConfig();
  if (redis) {
    await writeSessionsToRedis(redis, next);
  }
}

export async function removeSessionById(sessionId: string): Promise<void> {
  const current = await listActiveSessions();
  const next = current.filter((item) => item.sessionId !== sessionId);
  globalThis.__pulsepaySessions = next;

  const redis = getRedisConfig();
  if (redis) {
    await writeSessionsToRedis(redis, next);
  }
}
