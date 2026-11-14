"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { applyActionCode } from "firebase/auth";
import { auth } from "@/lib/firebase-client";

type State = "loading" | "success" | "error" | "unsupported";

function ActionContent() {
  const params = useSearchParams();
  const mode = params.get("mode");
  const oobCode = params.get("oobCode");
  const [state, setState] = useState<State>("loading");

  useEffect(() => {
    if (mode !== "verifyEmail" || !oobCode) {
      setState("unsupported");
      return;
    }
    applyActionCode(auth, oobCode)
      .then(() => setState("success"))
      .catch(() => setState("error"));
  }, [mode, oobCode]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-sage-light/20 px-4">
      <div className="w-full max-w-sm bg-white border border-sage-light rounded-2xl p-8 shadow-sm text-center">
        {state === "loading" && (
          <>
            <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-sage-light border-t-gold" />
            <h1 className="text-xl font-semibold">Verifying your email...</h1>
            <p className="mt-2 text-sm text-sage-dark">Just a moment.</p>
          </>
        )}

        {state === "success" && (
          <>
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-sage/20 text-2xl text-sage-dark">
              ✓
            </div>
            <h1 className="text-xl font-semibold">Email verified</h1>
            <p className="mt-2 text-sm text-sage-dark">
              Your account is ready. Log in to continue.
            </p>
            <a
              href="/login"
              className="mt-6 block rounded-lg bg-sage-dark py-2.5 text-sm font-medium text-white transition hover:bg-sage-dark/90"
            >
              Continue to login
            </a>
          </>
        )}

        {state === "error" && (
          <>
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-2xl text-red-500">
              !
            </div>
            <h1 className="text-xl font-semibold">Link expired or already used</h1>
            <p className="mt-2 text-sm text-sage-dark">
              If you already verified, just log in. Otherwise log in and we&apos;ll
              send you a new link.
            </p>
            <a
              href="/login"
              className="mt-6 block rounded-lg bg-sage-dark py-2.5 text-sm font-medium text-white transition hover:bg-sage-dark/90"
            >
              Go to login
            </a>
          </>
        )}

        {state === "unsupported" && (
          <>
            <h1 className="text-xl font-semibold">Invalid link</h1>
            <p className="mt-2 text-sm text-sage-dark">
              This link is not valid. Please request a new one by logging in.
            </p>
            <a
              href="/login"
              className="mt-6 block rounded-lg bg-sage-dark py-2.5 text-sm font-medium text-white transition hover:bg-sage-dark/90"
            >
              Go to login
            </a>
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