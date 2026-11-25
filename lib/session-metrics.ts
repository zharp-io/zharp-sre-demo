import type { StoredSession } from "./session-store";
import type { BillingProfile } from "./users";

export interface SessionSummary {
  activeSessions: number;
  regions: Record<string, number>;
}

/**
 * Extracts the normalized tax region label for an active workspace session.
 */
export function getSessionTaxRegion(session: StoredSession): string {
  const profile = session.billingProfile as BillingProfile;
  return profile.taxConfig.region.toUpperCase();
}

/**
 * Aggregates currently active sessions by workspace tax region for readiness reporting.
 */
export function summarizeActiveSessions(sessions: StoredSession[]): SessionSummary {
  const regions: Record<string, number> = {};

  for (const session of sessions) {
    const region = getSessionTaxRegion(session);
    regions[region] = (regions[region] ?? 0) + 1;
  }

  return {
    activeSessions: sessions.length,
    regions,
  };
}
