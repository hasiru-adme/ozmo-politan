// lib/session.ts
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminAuth } from "./firebase-admin";
import { prisma } from "./prisma";

// cache() => one DB/Firebase lookup per request even if layout + page both call it
export const getCurrentUser = cache(async () => {
  const cookieStore = await cookies();
  const token = cookieStore.get("session")?.value;
  if (!token) return null;

  try {
    const decoded = await adminAuth.verifySessionCookie(token, true);
    return await prisma.user.findUnique({
      where: { firebaseUid: decoded.uid },
    });
  } catch {
    return null;
  }
});

/** For server components / pages. Redirects instead of rendering anything. */
export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/dashboard");
  return user;
}

/** For API routes. Returns the admin user or null (caller returns 403). */
export async function getAdminOrNull() {
  const user = await getCurrentUser();
  return user && user.role === "ADMIN" ? user : null;
}
