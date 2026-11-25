"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Zharp } from "@zharp/browser";
import { AlertCircle, ArrowRight, Loader2, Lock, Mail, Zap } from "lucide-react";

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
          taxRegion: string;
        };
        error?: string;
      };

      if (!res.ok) {
        const message = payload.error || "Sign-in failed. Please try again.";
        setErrorMessage(message);

        if (res.status >= 500 && typeof window !== "undefined") {
          Zharp.log.error("Sign-in request returned server error", {
            email,
            status: res.status,
          });
        }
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
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-12">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(16,185,129,0.12),_transparent_55%)]" />

      <div className="relative z-10 w-full max-w-md space-y-8">
        <div className="text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500 text-zinc-950 shadow-lg shadow-emerald-500/20">
            <Zap className="h-5 w-5 fill-current" />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-white">
            Sign in to PulsePay
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            Access your workspace billing, tax regions, and customer invoices.
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-6 shadow-2xl backdrop-blur-md">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-zinc-300">
                Work email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pr-3 pl-9 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500/70 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-xs font-medium text-zinc-300">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pr-3 pl-9 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500/70 focus:outline-none"
                />
              </div>
            </div>

            {errorMessage && (
              <div className="flex items-start gap-2.5 rounded-xl border border-red-500/35 bg-red-950/40 p-3 text-xs text-red-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                <span>{errorMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              data-zharp-name="Sign In"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-zinc-500">
          PulsePay Billing Systems · Protected by enterprise SSO &amp; TLS 1.3
        </p>
      </div>
    </main>
  );
}
