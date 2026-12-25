"use client";

import AnimatedLogo from "@/components/AnimatedLogo";
import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { auth } from "@/lib/firebase-client";
import { requestVerificationEmail } from "@/lib/send-verification";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const verified = params.get("verified") === "1";
  const resetDone = params.get("reset") === "1";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);

    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);

      // Email verify nathnam block karanna
      if (!cred.user.emailVerified) {
        const status = await requestVerificationEmail(cred.user);
        await signOut(auth);
        setInfo(
          status === 200
            ? "Please verify your email first. We've sent you a new verification link. Check your inbox (and spam folder)."
            : status === 429
              ? "Please verify your email first. Use the link we already sent, or try again in a few minutes."
              : "Please verify your email first. We could not send a new link just now, so try again shortly."
        );
        return;
      }

      const idToken = await cred.user.getIdToken();

      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });

      if (res.status === 403) {
        await signOut(auth);
        setInfo("Please verify your email first. Check your inbox (and spam folder).");
        return;
      }
      if (!res.ok) throw new Error("Login failed");

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Invalid email or password");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full border border-sage-light rounded-lg px-3.5 py-2.5 text-sm bg-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-gold transition";

  return (
    <div className="min-h-screen flex items-center justify-center bg-sage-light/20 px-4">
      <div className="w-full max-w-sm bg-white border border-sage-light rounded-2xl p-8 shadow-sm">
        <div className="mb-6">
          <Link href="/" aria-label="Ozmopolitan home" className="mb-5 inline-block"><AnimatedLogo className="h-14 w-auto" /></Link>
          <h1 className="text-xl font-semibold">Welcome back</h1>
          <p className="text-sm text-muted mt-1">Log in to your account.</p>
        </div>

        {resetDone && (
          <p className="mb-4 rounded-lg bg-sage/20 px-3 py-2 text-sm text-muted">
            ✓ Password updated. Please log in with your new password.
          </p>
        )}

        {verified && (
          <p className="mb-4 rounded-lg bg-sage/20 px-3 py-2 text-sm text-muted">
            ✓ Email verified. Please log in.
          </p>
        )}

        <form onSubmit={handleLogin} className="flex flex-col gap-3">
          <input
            type="email"
            placeholder="Email"
            aria-label="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className={inputClass}
          />
          <input
            type="password"
            placeholder="Password"
            aria-label="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className={inputClass}
          />

          <div className="text-right -mt-1">
            <a href="/forgot-password" className="text-xs text-accent-text hover:underline">
              Forgot password?
            </a>
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}
          {info && (
            <p className="text-sm text-accent-text bg-gold-light/40 rounded-lg px-3 py-2">
              {info}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="bg-ink hover:bg-ink/90 disabled:opacity-60 text-white text-sm font-medium py-2.5 rounded-lg transition mt-2"
          >
            {loading ? "Logging in..." : "Log in"}
          </button>
        </form>

        <p className="text-sm text-muted text-center mt-6">
          Don&apos;t have an account?{" "}
          <a href="/signup" className="text-accent-text font-medium hover:underline">
            Sign up
          </a>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}