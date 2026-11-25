"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Zharp } from "@zharp/browser";
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  CreditCard,
  FileText,
  Globe,
  LogOut,
  Users,
  Zap,
} from "lucide-react";

interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: string;
  workspaceName: string;
  plan: string;
  taxRegion: string;
}

const RECENT_INVOICES = [
  { id: "INV-2026-1042", customer: "Acme Corp Global", amount: "$12,400.00", status: "Paid", date: "Nov 22, 2026" },
  { id: "INV-2026-1041", customer: "Northstar Logistics", amount: "$3,850.00", status: "Paid", date: "Nov 19, 2026" },
  { id: "INV-2026-1040", customer: "Helio Analytics", amount: "$6,200.00", status: "Open", date: "Nov 15, 2026" },
  { id: "INV-2026-1039", customer: "Vanguard Cloud", amount: "$9,100.00", status: "Paid", date: "Nov 11, 2026" },
];

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    const raw = sessionStorage.getItem("pulsepay_user");
    if (!raw) {
      router.replace("/");
      return;
    }
    try {
      setUser(JSON.parse(raw) as SessionUser);
    } catch {
      router.replace("/");
    }
  }, [router]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    sessionStorage.removeItem("pulsepay_user");
    Zharp.clearUser();
    router.push("/");
  };

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <div className="text-sm text-zinc-400">Loading workspace...</div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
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

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1 text-xs text-zinc-300">
            <Globe className="h-3.5 w-3.5 text-emerald-400" />
            Tax Region: <strong className="font-semibold text-white">{user.taxRegion}</strong>
          </span>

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

      {/* KPI Overview */}
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Monthly Recurring Revenue</span>
            <CreditCard className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-white">$148,400</p>
          <p className="mt-1 inline-flex items-center gap-1 text-xs text-emerald-400">
            <ArrowUpRight className="h-3.5 w-3.5" />
            +12.4% vs last 30 days
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Active Customers</span>
            <Users className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-white">342</p>
          <p className="mt-1 text-xs text-zinc-400">18 Enterprise · 324 Self-Serve</p>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Collection Rate</span>
            <Building2 className="h-4 w-4 text-violet-400" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-white">99.2%</p>
          <p className="mt-1 text-xs text-zinc-400">Net-30 &amp; automated card billing</p>
        </div>
      </section>

      {/* Invoices Table */}
      <section className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/60">
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-zinc-400" />
            <h2 className="text-sm font-semibold text-white">Recent Invoices</h2>
          </div>
          <span className="text-xs text-zinc-400">Updated moments ago</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-800/80 text-xs text-zinc-400">
                <th className="px-5 py-3 font-medium">Invoice</th>
                <th className="px-5 py-3 font-medium">Customer</th>
                <th className="px-5 py-3 font-medium">Date</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {RECENT_INVOICES.map((inv) => (
                <tr key={inv.id} className="transition hover:bg-zinc-800/30">
                  <td className="px-5 py-3.5 font-mono text-xs text-zinc-300">{inv.id}</td>
                  <td className="px-5 py-3.5 text-zinc-100">{inv.customer}</td>
                  <td className="px-5 py-3.5 text-xs text-zinc-400">{inv.date}</td>
                  <td className="px-5 py-3.5">
                    {inv.status === "Paid" ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        Paid
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-xs text-amber-300">
                        Open
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-right font-medium text-zinc-100">{inv.amount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
