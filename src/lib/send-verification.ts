import type { User } from "firebase/auth";

/** Asks our server to email a verification link. Returns the HTTP status (0 = network error). */
export async function requestVerificationEmail(user: User): Promise<number> {
  try {
    const res = await fetch("/api/auth/send-verification", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken: await user.getIdToken() }),
    });
    return res.status;
  } catch {
    return 0;
  }
}
