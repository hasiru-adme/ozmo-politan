"use client";

import AnimatedLogo from "@/components/AnimatedLogo";
import Link from "next/link";
import { useEffect, useState } from "react";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "@/lib/firebase-client";

const COOLDOWN_SECONDS = 60;

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    if (loading || cooldown > 0) return;
    setError("");
    setLoading(true);

    const target = email.trim();
    try {
      await sendPasswordResetEmail(auth, target, {
        url: `${window.location.origin}/login?reset=1`,
      });
    } catch (err: any) {
      const code: string = err?.code ?? "";
      if (code === "auth/invalid-email") {
        setError("Please enter a valid email address.");
        setLoading(false);
        return;
      }
      if (code === "auth/too-many-requests") {
        setError("Too many attempts. Please wait a few minutes and try again.");
        setLoading(false);
        return;
      }
      // Any other error (including "user not found") is treated as success on purpose,
      // so nobody can use this form to find out which emails are registered.
    }

    setSentTo(target);
    setCooldown(COOLDOWN_SECONDS);
    setLoading(false);
  }

  const inputClass =
    "w-full border border-sage-light rounded-lg px-3.5 py-2.5 text-sm bg-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-gold transition";

  return (
    <div className="min-h-screen flex items-center justify-center bg-sage-light/20 px-4">
      <div className="w-full max-w-sm bg-white border border-sage-light rounded-2xl p-8 shadow-sm">
        {sentTo ? (
          <div className="text-center">
            <Link href="/" aria-label="Ozmopolitan home" className="mb-4 inline-block"><AnimatedLogo className="h-14 w-auto" /></Link>
            <h1 className="text-xl font-semibold">Check your email</h1>
            <p className="text-sm text-muted mt-2">
              If an account exists for <strong>{sentTo}</strong>, we&apos;ve sent a
              password reset link.
            </p>
            <p className="text-xs text-muted mt-2">
              Can&apos;t see it? Check your spam folder.
            </p>
            {error && <p className="text-sm text-red-500 mt-3">{error}</p>}
            <button
              type="button"
              onClick={() => send()}
              disabled={loading || cooldown > 0}
              className="mt-5 text-sm text-accent-text font-medium hover:underline disabled:opacity-50 disabled:no-underline"
            >
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend email"}
            </button>
            <a
              href="/login"
              className="mt-4 block rounded-lg bg-sage-dark py-2.5 text-sm font-medium text-white transition hover:bg-sage-dark/90"
            >
              Back to login
            </a>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <Link href="/" aria-label="Ozmopolitan home" className="mb-5 inline-block"><AnimatedLogo className="h-14 w-auto" /></Link>
              <h1 className="text-xl font-semibold">Forgot your password?</h1>
              <p className="text-sm text-muted mt-1">
                Enter your email and we&apos;ll send you a link to reset it.
              </p>
            </div>

            <form onSubmit={send} className="flex flex-col gap-3">
              <input
                type="email"
                placeholder="Email"
                aria-label="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                className={inputClass}
              />
              {error && <p className="text-sm text-red-500">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="bg-ink hover:bg-ink/90 disabled:opacity-60 text-white text-sm font-medium py-2.5 rounded-lg transition mt-2"
              >
                {loading ? "Sending..." : "Send reset link"}
              </button>
            </form>

            <p className="text-sm text-muted text-center mt-6">
              Remembered it?{" "}
              <a href="/login" className="text-accent-text font-medium hover:underline">
                Log in
              </a>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
