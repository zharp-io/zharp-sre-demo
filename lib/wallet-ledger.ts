export interface FeeSchedule {
  rateBps: number;
  currency: "USD";
}

export type TransactionType = "deposit" | "withdrawal";
export type PaymentMethod = "ach" | "card" | "wire";

export interface LedgerEntry {
  id: string;
  type: TransactionType;
  method: PaymentMethod;
  description: string;
  destination: string;
  amountCents: number;
  /**
   * Applied fee schedule for settlement reconciliation.
   * Fee-waived enterprise/pro wire payouts store null.
   */
  feeSchedule: FeeSchedule | null;
  status: "settled" | "processing";
  createdAt: string;
}

export interface WalletSummary {
  balanceCents: number;
  totalDepositsCents: number;
  totalWithdrawalsCents: number;
  totalFeesCents: number;
  transactionCount: number;
}

export interface ReconciledTransaction extends LedgerEntry {
  feeCents: number;
  netCents: number;
}

/**
 * Computes the settlement fee in cents from a transaction's fee schedule.
 */
export function computeTransactionFeeCents(entry: LedgerEntry): number {
  const schedule = entry.feeSchedule;
  if (!schedule) {
    // Fee-waived entries (e.g. enterprise/pro wire payouts) store a null schedule.
    return 0;
  }
  return Math.round((entry.amountCents * schedule.rateBps) / 10_000);
}

/**
 * Reconciles all wallet ledger entries into current balance, fee totals, and formatted rows.
 */
export function reconcileWalletLedger(entries: LedgerEntry[]): {
  summary: WalletSummary;
  transactions: ReconciledTransaction[];
} {
  let balanceCents = 0;
  let totalDepositsCents = 0;
  let totalWithdrawalsCents = 0;
  let totalFeesCents = 0;

  const transactions: ReconciledTransaction[] = [];

  for (const entry of entries) {
    const feeCents = computeTransactionFeeCents(entry);
    totalFeesCents += feeCents;

    if (entry.type === "deposit") {
      const netCents = entry.amountCents - feeCents;
      balanceCents += netCents;
      totalDepositsCents += entry.amountCents;
      transactions.push({ ...entry, feeCents, netCents });
    } else {
      const netCents = -(entry.amountCents + feeCents);
      balanceCents += netCents;
      totalWithdrawalsCents += entry.amountCents;
      transactions.push({ ...entry, feeCents, netCents });
    }
  }

  return {
    summary: {
      balanceCents,
      totalDepositsCents,
      totalWithdrawalsCents,
      totalFeesCents,
      transactionCount: entries.length,
    },
    transactions: transactions.reverse(),
  };
}
