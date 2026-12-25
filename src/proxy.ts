import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { buildCsp, CSP_HEADER } from "@/lib/csp";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = request.cookies.get("session");

  const isAdminRoute = pathname.startsWith("/admin");
  const isClientRoute = pathname.startsWith("/dashboard");

  // Cheap first gate (cookie exists). The REAL checks happen server-side in every
  // page/route via getCurrentUser() / requireAdmin() / getAdminOrNull().
  if ((isAdminRoute || isClientRoute) && !session) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Per-request nonce CSP for the sensitive pages.
  const nonce = btoa(crypto.randomUUID());
  const csp = buildCsp({ nonce });

  // The CSP must be on the REQUEST too, so Next.js puts the nonce on its own <script> tags.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set(CSP_HEADER, csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set(CSP_HEADER, csp);
  return response;
}

// Keep in sync with NONCE_ROUTES in next.config.ts
export const config = {
  matcher: [
    "/admin/:path*",
    "/dashboard/:path*",
    "/login",
    "/signup",
    "/forgot-password",
    "/auth/:path*",
  ],
};
