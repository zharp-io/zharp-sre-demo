"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Zharp } from "@zharp/browser";
import { AlertCircle, ArrowRight, Loader2, Lock, Mail, ShieldCheck } from "lucide-react";

function PulsePayMark() {
  return (
    <svg viewBox="0 0 36 36" fill="none" className="h-9 w-9" aria-hidden="true">
      <rect width="36" height="36" rx="10" fill="#4F46E5" />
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

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        user?: {
          id: string;
          email: string;
          name: string;
          role: string;
          workspaceName: string;
          plan: string;
          defaultBankAccount: string;
        };
        error?: string;
      };

      if (!res.ok) {
        setErrorMessage(payload.error || "Sign-in failed. Please try again.");
        return;
      }

      if (payload.user && typeof window !== "undefined") {
        Zharp.setUser({
          id: payload.user.id,
          email: payload.user.email,
          name: payload.user.name,
        });
        sessionStorage.setItem("pulsepay_user", JSON.stringify(payload.user));
      }

      router.push("/dashboard");
    } catch {
      setErrorMessage("Network error. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-slate-50 via-white to-indigo-50/40 px-4 py-12">
      <div className="w-full max-w-md space-y-7">
        <div className="flex flex-col items-center text-center">
          <div className="flex items-center gap-2.5">
            <PulsePayMark />
            <span className="text-2xl font-bold tracking-tight text-slate-900">PulsePay</span>
          </div>
          <h1 className="mt-5 text-xl font-semibold tracking-tight text-slate-900">
            Sign in to your treasury account
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Manage corporate balances, ACH deposits, and wire disbursements.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-7 shadow-xl shadow-slate-200/60">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Work email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@pulsepay.io"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15 focus:outline-none"
                />
              </div>
            </div>

            {errorMessage && (
              <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                <span>{errorMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              data-zharp-name="Sign In"
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Continue to Treasury
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        </div>

        <p className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5 text-indigo-500" />
          PulsePay Financial Technologies, Inc. · FDIC sweep eligible · SOC 2 Type II
        </p>
      </div>
    </main>
  );
}
