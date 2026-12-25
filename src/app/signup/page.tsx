"use client";

import AnimatedLogo from "@/components/AnimatedLogo";
import Link from "next/link";
import { useState } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { auth } from "@/lib/firebase-client";
import { requestVerificationEmail } from "@/lib/send-verification";

export default function SignupPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);

      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: await cred.user.getIdToken(), name }),
      });
      if (!res.ok) throw new Error("Failed to create account");

      const status = await requestVerificationEmail(cred.user);
      if (status !== 200) setError("We could not send the email. Please use Resend below.");
      await signOut(auth); // verify karanakan session ekak hadanna epa
      setSentTo(email);
    } catch (err: any) {
      setError(
        err.message?.includes("email-already-in-use")
          ? "This email is already registered"
          : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  async function resend() {
    setError("");
    setInfo("");
    setLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const status = await requestVerificationEmail(cred.user);
      await signOut(auth);
      if (status !== 200) throw new Error("not sent");
      setInfo("Verification email sent again.");
    } catch {
      setError("Could not resend. Please try again in a minute.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full border border-sage-light rounded-lg px-3.5 py-2.5 text-sm bg-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-gold transition";

  if (sentTo) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-sage-light/20 px-4">
        <div className="w-full max-w-sm bg-white border border-sage-light rounded-2xl p-8 shadow-sm text-center">
          <Link href="/" aria-label="Ozmopolitan home" className="mb-4 inline-block"><AnimatedLogo className="h-14 w-auto" /></Link>
          <h1 className="text-xl font-semibold">Check your email</h1>
          <p className="text-sm text-muted mt-2">
            We sent a verification link to <strong>{sentTo}</strong>. Click it,
            then log in.
          </p>
          <p className="text-xs text-muted mt-2">
            Can&apos;t see it? Check your spam folder.
          </p>
          {error && <p className="text-sm text-red-500 mt-3">{error}</p>}
          {info && <p className="text-sm text-muted mt-3">{info}</p>}
          <button
            onClick={resend}
            disabled={loading}
            className="mt-5 text-sm underline text-muted disabled:opacity-60"
          >
            {loading ? "Sending..." : "Resend email"}
          </button>
          <a
            href="/login"
            className="mt-4 block bg-sage-dark text-white text-sm font-medium py-2.5 rounded-lg"
          >
            Go to login
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-sage-light/20 px-4">
      <div className="w-full max-w-sm bg-white border border-sage-light rounded-2xl p-8 shadow-sm">
        <div className="mb-6">
          <Link href="/" aria-label="Ozmopolitan home" className="mb-5 inline-block"><AnimatedLogo className="h-14 w-auto" /></Link>
          <h1 className="text-xl font-semibold">Create your account</h1>
          <p className="text-sm text-muted mt-1">Start your project with us.</p>
        </div>

        <form onSubmit={handleSignup} className="flex flex-col gap-3">
          <input
            placeholder="Full name"
            aria-label="Full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className={inputClass}
          />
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
            placeholder="Password (min 6 characters)"
            aria-label="Password (min 6 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            className={inputClass}
          />

          {error && <p className="text-sm text-red-500">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="bg-ink hover:bg-ink/90 disabled:opacity-60 text-white text-sm font-medium py-2.5 rounded-lg transition mt-2"
          >
            {loading ? "Creating account..." : "Sign up"}
          </button>
        </form>

        <p className="text-sm text-muted text-center mt-6">
          Already have an account?{" "}
          <a href="/login" className="text-accent-text font-medium hover:underline">
            Log in
          </a>
        </p>
      </div>
    </div>
  );
}