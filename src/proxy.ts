import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const session = request.cookies.get("session");

  const isAdminRoute = request.nextUrl.pathname.startsWith("/admin");
  const isClientRoute = request.nextUrl.pathname.startsWith("/dashboard");

  if ((isAdminRoute || isClientRoute) && !session) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // This is only a cheap first gate (cookie exists). The REAL checks happen server-side
  // in every page/route via getCurrentUser() / requireAdmin() / getAdminOrNull().
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/dashboard/:path*"],
};