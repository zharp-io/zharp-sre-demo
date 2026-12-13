"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Zharp } from "@zharp/browser";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  CreditCard,
  FileText,
  Landmark,
  LayoutDashboard,
  Loader2,
  LogOut,
  RefreshCw,
  Settings,
  Wallet,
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

function PulsePayMark() {
  return (
    <svg viewBox="0 0 36 36" fill="none" className="h-8 w-8 shrink-0" aria-hidden="true">
      <rect width="36" height="36" rx="9" fill="#4F46E5" />
      <path
        d="M11 21.5L15.2 14.5L19.4 20L24.8 12.5"
        stroke="white"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="24.8" cy="12.5" r="2.2" fill="#A5B4FC" />
    </svg>
  );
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

const NAV_ITEMS = [
  { label: "Treasury Wallet", icon: Wallet, active: true },
  { label: "Overview", icon: LayoutDashboard, active: false },
  { label: "Transfers", icon: ArrowLeftRight, active: false },
  { label: "Corporate Cards", icon: CreditCard, active: false },
  { label: "Statements", icon: FileText, active: false },
  { label: "Settings", icon: Settings, active: false },
];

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
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-sm text-slate-500">Loading treasury wallet...</div>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Left Navigation Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-100 px-5">
          <PulsePayMark />
          <div className="min-w-0">
            <span className="block text-base font-bold tracking-tight text-slate-900">
              PulsePay
            </span>
            <span className="block truncate text-[11px] font-medium text-slate-400">
              Corporate Treasury
            </span>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition ${
                  item.active
                    ? "bg-indigo-50 font-semibold text-indigo-700"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <Icon className={`h-4 w-4 ${item.active ? "text-indigo-600" : "text-slate-400"}`} />
                {item.label}
              </div>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-4">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3">
            <p className="truncate text-xs font-semibold text-slate-800">{user.name}</p>
            <p className="truncate text-[11px] text-slate-500">{user.email}</p>
            <span className="mt-2 inline-block rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-700">
              {user.plan} account
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6">
          <div className="flex items-center gap-3">
            <div className="lg:hidden">
              <PulsePayMark />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900">{user.workspaceName}</h1>
              <p className="text-xs text-slate-500">
                Operating Account · Routing 021000021 · {user.defaultBankAccount}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={fetchWallet}
              disabled={loadingWallet}
              data-zharp-name="Refresh Wallet"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingWallet ? "animate-spin" : ""}`} />
              Refresh
            </button>

            <button
              type="button"
              onClick={handleLogout}
              data-zharp-name="Sign Out"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-slate-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl space-y-6 p-6">
          {walletError && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <div>
                <p className="font-semibold text-rose-900">Ledger reconciliation error</p>
                <p className="mt-0.5 text-xs text-rose-700">{walletError}</p>
              </div>
            </div>
          )}

          {/* Balance + Transfer Grid */}
          <section className="grid gap-5 lg:grid-cols-5">
            {/* Balance Summary Column */}
            <div className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Available Balance
                  </span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <Wallet className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-3 text-4xl font-bold tracking-tight text-slate-900 tabular-nums">
                  {wallet ? formatUsd(wallet.summary.balanceCents) : "—"}
                </p>
                <p className="mt-1.5 text-xs text-slate-500">
                  USD Treasury · <span className="font-medium text-slate-700">Live Settlement</span>
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                  <span className="text-[11px] font-medium text-slate-500">Total Deposited</span>
                  <p className="mt-1 text-sm font-bold text-indigo-700 tabular-nums">
                    {wallet ? formatUsd(wallet.summary.totalDepositsCents) : "—"}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                  <span className="text-[11px] font-medium text-slate-500">Total Withdrawn</span>
                  <p className="mt-1 text-sm font-bold text-slate-900 tabular-nums">
                    {wallet ? formatUsd(wallet.summary.totalWithdrawalsCents) : "—"}
                  </p>
                </div>
              </div>
            </div>

            {/* Deposit / Withdraw Action Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-3">
              <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("deposit");
                    setNotice(null);
                  }}
                  className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition ${
                    activeTab === "deposit"
                      ? "bg-white text-indigo-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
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
                  className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition ${
                    activeTab === "withdraw"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <ArrowUpRight className="h-3.5 w-3.5" />
                  Withdraw Funds
                </button>
              </div>

              {notice && (
                <div
                  className={`mb-4 flex items-start gap-2.5 rounded-xl border p-3 text-xs font-medium ${
                    notice.kind === "success"
                      ? "border-indigo-200 bg-indigo-50 text-indigo-800"
                      : "border-rose-200 bg-rose-50 text-rose-800"
                  }`}
                >
                  {notice.kind === "success" ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  )}
                  <span>{notice.text}</span>
                </div>
              )}

              {activeTab === "deposit" ? (
                <form onSubmit={handleDeposit} className="space-y-4">
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label htmlFor="deposit-amount" className="text-xs font-semibold text-slate-700">
                        Deposit amount (USD)
                      </label>
                      <div className="flex gap-1.5">
                        {["100", "250", "1000"].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setDepositAmount(preset)}
                            className="cursor-pointer rounded-md border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                          >
                            ${preset}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="relative">
                      <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm font-medium text-slate-400">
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
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pr-3 pl-8 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs">
                    <span className="inline-flex items-center gap-2 font-medium text-slate-700">
                      <Building2 className="h-4 w-4 text-slate-400" />
                      {user.defaultBankAccount}
                    </span>
                    <span className="font-semibold text-indigo-600">ACH · $0.00 fee</span>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    data-zharp-name="Deposit Funds"
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:opacity-60"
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
                      <label htmlFor="withdraw-amount" className="text-xs font-semibold text-slate-700">
                        Withdrawal amount (USD)
                      </label>
                      <div className="flex gap-1.5">
                        {["250", "500", "1000"].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setWithdrawAmount(preset)}
                            className="cursor-pointer rounded-md border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 hover:border-slate-300 hover:text-slate-900"
                          >
                            ${preset}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="relative">
                      <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm font-medium text-slate-400">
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
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pr-3 pl-8 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setWithdrawMethod("wire")}
                      className={`cursor-pointer rounded-xl border p-3 text-left transition ${
                        withdrawMethod === "wire"
                          ? "border-indigo-500 bg-indigo-50/60 ring-1 ring-indigo-500/20"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <Landmark className="h-4 w-4 text-indigo-600" />
                        <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                          $0 Fee
                        </span>
                      </div>
                      <p className="mt-2 text-xs font-semibold text-slate-900">Bank Wire</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">Fee-waived Pro payout</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setWithdrawMethod("card")}
                      className={`cursor-pointer rounded-xl border p-3 text-left transition ${
                        withdrawMethod === "card"
                          ? "border-indigo-500 bg-indigo-50/60 ring-1 ring-indigo-500/20"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <CreditCard className="h-4 w-4 text-sky-600" />
                        <span className="text-[11px] font-medium text-slate-500">1.5% Fee</span>
                      </div>
                      <p className="mt-2 text-xs font-semibold text-slate-900">Instant Card</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">Visa Commercial ·••• 7742</p>
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    data-zharp-name="Withdraw Funds"
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-60"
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
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="text-sm font-semibold text-slate-900">Wallet Ledger</h2>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                {wallet ? `${wallet.summary.transactionCount} transactions` : "Loading..."}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-xs text-slate-500">
                    <th className="px-5 py-3 font-semibold">Transaction</th>
                    <th className="px-5 py-3 font-semibold">Account</th>
                    <th className="px-5 py-3 font-semibold">Method</th>
                    <th className="px-5 py-3 font-semibold">Fee</th>
                    <th className="px-5 py-3 font-semibold">Date</th>
                    <th className="px-5 py-3 text-right font-semibold">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {wallet?.transactions.map((txn) => (
                    <tr key={txn.id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                              txn.type === "deposit"
                                ? "bg-indigo-50 text-indigo-600"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {txn.type === "deposit" ? (
                              <ArrowDownLeft className="h-4 w-4" />
                            ) : (
                              <ArrowUpRight className="h-4 w-4" />
                            )}
                          </span>
                          <div>
                            <p className="font-semibold text-slate-900">{txn.description}</p>
                            <p className="font-mono text-[11px] text-slate-400">{txn.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs font-medium text-slate-600">
                        {txn.destination}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold uppercase text-slate-600">
                          {txn.method}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500 tabular-nums">
                        {formatUsd(txn.feeCents)}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">
                        {formatTime(txn.createdAt)}
                      </td>
                      <td
                        className={`px-5 py-3.5 text-right font-semibold tabular-nums ${
                          txn.type === "deposit" ? "text-indigo-700" : "text-slate-900"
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
      </div>
    </div>
  );
}
