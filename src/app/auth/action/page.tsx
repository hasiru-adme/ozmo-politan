"use client";

import Link from "next/link";
import AnimatedLogo from "@/components/AnimatedLogo";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  applyActionCode,
  verifyPasswordResetCode,
  confirmPasswordReset,
} from "firebase/auth";
import { auth } from "@/lib/firebase-client";

type State =
  | "loading"
  | "confirm" // waiting for the user to click verify
  | "success" // email verified
  | "reset-form" // show new password form
  | "reset-done" // password changed
  | "error"
  | "unsupported";

const MIN_PASSWORD = 8;

const card =
  "w-full max-w-sm bg-white border border-sage-light rounded-2xl p-8 shadow-sm text-center";
const btn =
  "mt-6 block rounded-lg bg-sage-dark py-2.5 text-sm font-medium text-white transition hover:bg-sage-dark/90";
const inputClass =
  "w-full border border-sage-light rounded-lg px-3.5 py-2.5 text-sm bg-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-gold transition";

function ActionContent() {
  const params = useSearchParams();
  const mode = params.get("mode");
  const oobCode = params.get("oobCode");
  const [state, setState] = useState<State>("loading");

  // reset-password form state
  const [accountEmail, setAccountEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!oobCode) {
      setState("unsupported");
      return;
    }

    if (mode === "verifyEmail") {
      // Don't use up the code on page load: wait for a click
      setState("confirm");
      return;
    }

    if (mode === "resetPassword") {
      // Checks the link is valid WITHOUT using it up
      verifyPasswordResetCode(auth, oobCode)
        .then((email) => {
          setAccountEmail(email);
          setState("reset-form");
        })
        .catch(() => setState("error"));
      return;
    }

    setState("unsupported");
  }, [mode, oobCode]);

  function handleVerify() {
    setState("loading");
    applyActionCode(auth, oobCode!)
      .then(() => setState("success"))
      .catch(() => setState("error"));
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");

    if (password.length < MIN_PASSWORD) {
      setFormError(`Password must be at least ${MIN_PASSWORD} characters.`);
      return;
    }
    if (password !== confirm) {
      setFormError("Passwords do not match.");
      return;
    }

    setSaving(true);
    try {
      await confirmPasswordReset(auth, oobCode!, password);
      setState("reset-done");
    } catch (err: any) {
      if (err?.code === "auth/weak-password") {
        setFormError("That password is too weak. Try a longer one.");
      } else if (err?.code === "auth/expired-action-code" || err?.code === "auth/invalid-action-code") {
        setState("error");
      } else {
        setFormError("Could not reset password. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-sage-light/20 px-4">
      <div className={card}>
        <Link href="/" aria-label="Ozmopolitan home" className="mb-5 flex justify-center"><AnimatedLogo className="h-14 w-auto" /></Link>
        {state === "loading" && (
          <>
            <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-sage-light border-t-gold" />
            <h1 className="text-xl font-semibold">
              {mode === "resetPassword" ? "Checking your link..." : "Verifying your email..."}
            </h1>
            <p className="mt-2 text-sm text-sage-dark">Just a moment.</p>
          </>
        )}

        {state === "confirm" && (
          <>
            <h1 className="text-xl font-semibold">Verify your email</h1>
            <p className="mt-2 text-sm text-sage-dark">
              Click the button to finish setting up your account.
            </p>
            <button type="button" onClick={handleVerify} className={`${btn} w-full`}>
              Verify my email
            </button>
          </>
        )}

        {state === "success" && (
          <>
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-sage/20 text-2xl text-sage-dark">
              ✓
            </div>
            <h1 className="text-xl font-semibold">Email verified</h1>
            <p className="mt-2 text-sm text-sage-dark">Your account is ready. Log in to continue.</p>
            <a href="/login" className={btn}>Continue to login</a>
          </>
        )}

        {state === "reset-form" && (
          <form onSubmit={handleReset} className="text-left">
            <h1 className="text-xl font-semibold text-center">Set a new password</h1>
            <p className="mt-2 text-sm text-sage-dark text-center">
              for <strong>{accountEmail}</strong>
            </p>
            <div className="mt-5 flex flex-col gap-3">
              <input
                type="password"
                placeholder="New password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={MIN_PASSWORD}
                autoComplete="new-password"
                className={inputClass}
              />
              <input
                type="password"
                placeholder="Confirm new password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
                minLength={MIN_PASSWORD}
                autoComplete="new-password"
                className={inputClass}
              />
              <p className="text-xs text-sage-dark">At least {MIN_PASSWORD} characters.</p>
              {formError && <p className="text-sm text-red-500">{formError}</p>}
              <button
                type="submit"
                disabled={saving}
                className="bg-sage-dark hover:bg-sage-dark/90 disabled:opacity-60 text-white text-sm font-medium py-2.5 rounded-lg transition mt-1"
              >
                {saving ? "Saving..." : "Reset password"}
              </button>
            </div>
          </form>
        )}

        {state === "reset-done" && (
          <>
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-sage/20 text-2xl text-sage-dark">
              ✓
            </div>
            <h1 className="text-xl font-semibold">Password updated</h1>
            <p className="mt-2 text-sm text-sage-dark">
              You can now log in with your new password.
            </p>
            <a href="/login?reset=1" className={btn}>Continue to login</a>
          </>
        )}

        {state === "error" && (
          <>
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-2xl text-red-500">
              !
            </div>
            <h1 className="text-xl font-semibold">Link expired or already used</h1>
            {mode === "resetPassword" ? (
              <>
                <p className="mt-2 text-sm text-sage-dark">
                  This reset link is no longer valid. Request a new one below.
                </p>
                <a href="/forgot-password" className={btn}>Request a new link</a>
              </>
            ) : (
              <>
                <p className="mt-2 text-sm text-sage-dark">
                  If you already verified, just log in. Otherwise log in and we&apos;ll
                  send you a new link.
                </p>
                <a href="/login" className={btn}>Go to login</a>
              </>
            )}
          </>
        )}

        {state === "unsupported" && (
          <>
            <h1 className="text-xl font-semibold">Invalid link</h1>
            <p className="mt-2 text-sm text-sage-dark">
              This link is not valid. Please request a new one.
            </p>
            <a href="/login" className={btn}>Go to login</a>
          </>
        )}
      </div>
    </div>
  );
}

export default function AuthActionPage() {
  return (
    <Suspense fallback={null}>
      <ActionContent />
    </Suspense>
  );
}
