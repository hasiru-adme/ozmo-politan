import { NextRequest, NextResponse } from "next/server";
import { adminAuth } from "@/lib/firebase-admin";

// POST /api/auth/logout
// 1. Revokes the user's Firebase refresh tokens, so a stolen session cookie
//    stops working immediately (getCurrentUser uses verifySessionCookie(..., true)).
// 2. Clears the cookie in the browser.
export async function POST(req: NextRequest) {
  const token = req.cookies.get("session")?.value;

  if (token) {
    try {
      // checkRevoked=false: we only need the uid, and an already-revoked
      // or expired cookie should still be able to log out cleanly.
      const decoded = await adminAuth.verifySessionCookie(token, false);
      await adminAuth.revokeRefreshTokens(decoded.uid);
    } catch {
      // Invalid/expired cookie: nothing to revoke, still clear it below.
    }
  }

  const isFormSubmit = req.headers.get("content-type")?.includes("form");

  // 303 so the browser follows the redirect with GET after a form POST.
  const response = isFormSubmit
    ? NextResponse.redirect(new URL("/login", req.url), 303)
    : NextResponse.json({ success: true });

  // Same attributes as when it was set, so the browser actually removes it.
  response.cookies.set("session", "", {
    maxAge: 0,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });

  return response;
}
