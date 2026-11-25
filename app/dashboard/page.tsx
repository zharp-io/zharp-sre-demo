"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Zharp } from "@zharp/browser";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  CreditCard,
  Landmark,
  Loader2,
  LogOut,
  RefreshCw,
  Wallet,
  Zap,
} from "lucide-react";
import type { PaymentMethod, ReconciledTransaction, WalletSummary } from "@/lib/wallet-ledger";

interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: string;
  workspaceName: string;
  plan: string;
  defaultBankAccount: string;
}

interface WalletResponse {
  summary: WalletSummary;
  transactions: ReconciledTransaction[];
}

function formatUsd(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function WalletDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [wallet, setWallet] = useState<WalletResponse | null>(null);
  const [loadingWallet, setLoadingWallet] = useState(true);
  const [walletError, setWalletError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<"deposit" | "withdraw">("deposit");
  const [depositAmount, setDepositAmount] = useState("250");
  const [withdrawAmount, setWithdrawAmount] = useState("500");
  const [withdrawMethod, setWithdrawMethod] = useState<PaymentMethod>("wire");

  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const fetchWallet = useCallback(async () => {
    setLoadingWallet(true);
    setWalletError(null);
    try {
      const res = await fetch("/api/wallet", { cache: "no-store" });
      const data = (await res.json().catch(() => ({}))) as WalletResponse & { error?: string };
      if (!res.ok) {
        setWalletError(data.error || "Unable to reconcile wallet ledger.");
        return;
      }
      setWallet(data);
    } catch {
      setWalletError("Network error while loading wallet ledger.");
    } finally {
      setLoadingWallet(false);
    }
  }, []);

  useEffect(() => {
    const raw = sessionStorage.getItem("pulsepay_user");
    if (!raw) {
      router.replace("/");
      return;
    }
    try {
      const parsed = JSON.parse(raw) as SessionUser;
      setUser(parsed);
      Zharp.setUser({ id: parsed.id, email: parsed.email, name: parsed.name });
      fetchWallet();
    } catch {
      router.replace("/");
    }
  }, [router, fetchWallet]);

  const handleDeposit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setNotice(null);

    try {
      const res = await fetch("/api/wallet/deposit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountDollars: Number(depositAmount),
          source: user?.defaultBankAccount,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as WalletResponse & { error?: string };
      if (!res.ok) {
        setNotice({ kind: "error", text: data.error || "Deposit failed." });
        return;
      }
      setWallet({ summary: data.summary, transactions: data.transactions });
      setNotice({
        kind: "success",
        text: `Deposited ${formatUsd(Math.round(Number(depositAmount) * 100))} via ACH transfer.`,
      });
    } catch {
      setNotice({ kind: "error", text: "Network error while processing deposit." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleWithdraw = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setNotice(null);

    try {
      const res = await fetch("/api/wallet/withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountDollars: Number(withdrawAmount),
          method: withdrawMethod,
          destination:
            withdrawMethod === "wire"
              ? user?.defaultBankAccount
              : "Visa Commercial ·••• 7742",
        }),
      });
      const data = (await res.json().catch(() => ({}))) as WalletResponse & { error?: string };
      if (!res.ok) {
        const msg = data.error || "Withdrawal failed during settlement.";
        setNotice({ kind: "error", text: msg });
        if (res.status >= 500) {
          Zharp.log.error("Wallet withdrawal request returned 500", {
            method: withdrawMethod,
            amountDollars: Number(withdrawAmount),
            status: res.status,
          });
        }
        return;
      }
      setWallet({ summary: data.summary, transactions: data.transactions });
      setNotice({
        kind: "success",
        text: `Withdrew ${formatUsd(Math.round(Number(withdrawAmount) * 100))} via ${withdrawMethod === "wire" ? "Bank Wire" : "Instant Card"}.`,
      });
    } catch {
      setNotice({ kind: "error", text: "Network error while processing withdrawal." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    sessionStorage.removeItem("pulsepay_user");
    Zharp.clearUser();
    router.push("/");
  };

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <div className="text-sm text-zinc-400">Loading treasury wallet...</div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-zinc-950">
            <Zap className="h-5 w-5 fill-current" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white">{user.workspaceName}</h1>
            <p className="text-xs text-zinc-400">
              {user.name} ({user.email}) · <span className="uppercase">{user.plan}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={fetchWallet}
            disabled={loadingWallet}
            data-zharp-name="Refresh Wallet"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-white disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingWallet ? "animate-spin" : ""}`} />
            Refresh
          </button>

          <button
            type="button"
            onClick={handleLogout}
            data-zharp-name="Sign Out"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>
      </header>

      {walletError && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-500/40 bg-red-950/40 p-4 text-sm text-red-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
          <div>
            <p className="font-semibold text-red-300">Ledger reconciliation error</p>
            <p className="mt-0.5 text-xs text-red-200/90">{walletError}</p>
          </div>
        </div>
      )}

      {/* Balance + Transfer Grid */}
      <section className="grid gap-5 lg:grid-cols-5">
        {/* Balance Summary Column */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 lg:col-span-2">
          <div>
            <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
              <span>Available Treasury Balance</span>
              <Wallet className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-3 text-4xl font-bold tracking-tight text-white tabular-nums">
              {wallet ? formatUsd(wallet.summary.balanceCents) : "—"}
            </p>
            <p className="mt-1.5 text-xs text-zinc-400">
              Linked bank: <span className="text-zinc-200">{user.defaultBankAccount}</span>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-zinc-800/80 pt-4">
            <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-3">
              <span className="text-[11px] text-zinc-400">Total Deposited</span>
              <p className="mt-1 text-sm font-semibold text-emerald-300 tabular-nums">
                {wallet ? formatUsd(wallet.summary.totalDepositsCents) : "—"}
              </p>
            </div>
            <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-3">
              <span className="text-[11px] text-zinc-400">Total Withdrawn</span>
              <p className="mt-1 text-sm font-semibold text-zinc-100 tabular-nums">
                {wallet ? formatUsd(wallet.summary.totalWithdrawalsCents) : "—"}
              </p>
            </div>
          </div>
        </div>

        {/* Deposit / Withdraw Action Card */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 lg:col-span-3">
          <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 p-1">
            <button
              type="button"
              onClick={() => {
                setActiveTab("deposit");
                setNotice(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition ${
                activeTab === "deposit"
                  ? "bg-emerald-500 text-zinc-950"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <ArrowDownLeft className="h-3.5 w-3.5" />
              Deposit Funds
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("withdraw");
                setNotice(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition ${
                activeTab === "withdraw"
                  ? "bg-white text-zinc-950"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
              Withdraw Funds
            </button>
          </div>

          {notice && (
            <div
              className={`mb-4 flex items-start gap-2.5 rounded-xl border p-3 text-xs ${
                notice.kind === "success"
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-200"
                  : "border-red-500/40 bg-red-950/40 text-red-200"
              }`}
            >
              {notice.kind === "success" ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              )}
              <span>{notice.text}</span>
            </div>
          )}

          {activeTab === "deposit" ? (
            <form onSubmit={handleDeposit} className="space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="deposit-amount" className="text-xs font-medium text-zinc-300">
                    Deposit amount (USD)
                  </label>
                  <div className="flex gap-1.5">
                    {["100", "250", "1000"].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setDepositAmount(preset)}
                        className="rounded-md border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-[11px] text-zinc-300 hover:border-zinc-700 hover:text-white"
                      >
                        ${preset}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-zinc-500">
                    $
                  </span>
                  <input
                    id="deposit-amount"
                    type="number"
                    min="1"
                    max="100000"
                    step="0.01"
                    required
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pr-3 pl-8 text-sm text-zinc-100 focus:border-emerald-500/70 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/70 px-3.5 py-2.5 text-xs">
                <span className="inline-flex items-center gap-2 text-zinc-300">
                  <Building2 className="h-4 w-4 text-zinc-400" />
                  {user.defaultBankAccount}
                </span>
                <span className="font-medium text-emerald-400">ACH · $0.00 fee</span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                data-zharp-name="Deposit Funds"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Processing deposit...
                  </>
                ) : (
                  <>
                    <ArrowDownLeft className="h-4 w-4" />
                    Deposit ${depositAmount || "0"}
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleWithdraw} className="space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="withdraw-amount" className="text-xs font-medium text-zinc-300">
                    Withdrawal amount (USD)
                  </label>
                  <div className="flex gap-1.5">
                    {["250", "500", "1000"].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setWithdrawAmount(preset)}
                        className="rounded-md border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-[11px] text-zinc-300 hover:border-zinc-700 hover:text-white"
                      >
                        ${preset}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-zinc-500">
                    $
                  </span>
                  <input
                    id="withdraw-amount"
                    type="number"
                    min="1"
                    max="100000"
                    step="0.01"
                    required
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pr-3 pl-8 text-sm text-zinc-100 focus:border-emerald-500/70 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setWithdrawMethod("wire")}
                  className={`rounded-xl border p-3 text-left transition ${
                    withdrawMethod === "wire"
                      ? "border-emerald-500/60 bg-emerald-500/10"
                      : "border-zinc-800 bg-zinc-950/60 hover:border-zinc-700"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Landmark className="h-4 w-4 text-emerald-400" />
                    <span className="text-[11px] font-medium text-emerald-300">$0 Fee</span>
                  </div>
                  <p className="mt-2 text-xs font-semibold text-zinc-100">Bank Wire</p>
                  <p className="mt-0.5 text-[11px] text-zinc-400">Fee-waived Pro payout</p>
                </button>

                <button
                  type="button"
                  onClick={() => setWithdrawMethod("card")}
                  className={`rounded-xl border p-3 text-left transition ${
                    withdrawMethod === "card"
                      ? "border-emerald-500/60 bg-emerald-500/10"
                      : "border-zinc-800 bg-zinc-950/60 hover:border-zinc-700"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <CreditCard className="h-4 w-4 text-sky-400" />
                    <span className="text-[11px] font-medium text-zinc-400">1.5% Fee</span>
                  </div>
                  <p className="mt-2 text-xs font-semibold text-zinc-100">Instant Card</p>
                  <p className="mt-0.5 text-[11px] text-zinc-400">Visa Commercial ·••• 7742</p>
                </button>
              </div>

              <button
                type="submit"
                disabled={submitting}
                data-zharp-name="Withdraw Funds"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Initiating payout...
                  </>
                ) : (
                  <>
                    <ArrowUpRight className="h-4 w-4" />
                    Withdraw ${withdrawAmount || "0"}
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Transaction Ledger */}
      <section className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/60">
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
          <h2 className="text-sm font-semibold text-white">Wallet Ledger</h2>
          <span className="text-xs text-zinc-400">
            {wallet ? `${wallet.summary.transactionCount} transactions` : "Loading..."}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-800/80 text-xs text-zinc-400">
                <th className="px-5 py-3 font-medium">Transaction</th>
                <th className="px-5 py-3 font-medium">Account</th>
                <th className="px-5 py-3 font-medium">Method</th>
                <th className="px-5 py-3 font-medium">Fee</th>
                <th className="px-5 py-3 font-medium">Date</th>
                <th className="px-5 py-3 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {wallet?.transactions.map((txn) => (
                <tr key={txn.id} className="transition hover:bg-zinc-800/30">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                          txn.type === "deposit"
                            ? "bg-emerald-500/15 text-emerald-400"
                            : "bg-zinc-800 text-zinc-300"
                        }`}
                      >
                        {txn.type === "deposit" ? (
                          <ArrowDownLeft className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        )}
                      </span>
                      <div>
                        <p className="font-medium text-zinc-100">{txn.description}</p>
                        <p className="font-mono text-[11px] text-zinc-500">{txn.id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-zinc-300">{txn.destination}</td>
                  <td className="px-5 py-3.5">
                    <span className="rounded-md border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-[11px] font-medium uppercase text-zinc-300">
                      {txn.method}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-zinc-400 tabular-nums">
                    {formatUsd(txn.feeCents)}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-zinc-400">{formatTime(txn.createdAt)}</td>
                  <td
                    className={`px-5 py-3.5 text-right font-semibold tabular-nums ${
                      txn.type === "deposit" ? "text-emerald-400" : "text-zinc-100"
                    }`}
                  >
                    {txn.type === "deposit" ? "+" : "-"}
                    {formatUsd(txn.amountCents)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
