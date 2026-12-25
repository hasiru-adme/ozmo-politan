"use server";

import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import { getAdminOrNull } from "@/lib/session";
import { adminAuth } from "@/lib/firebase-admin";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { clientInviteEmail } from "@/lib/emailTemplates";

const APP_URL = process.env.APP_URL || "https://www.ozmopolitan.com.au";

export type InviteState = { ok: boolean; message: string };

/** Creates a client account (or re-sends the invite) and emails a set-your-password link. */
export async function inviteClient(_prev: InviteState, form: FormData): Promise<InviteState> {
  if (!(await getAdminOrNull())) return { ok: false, message: "Not allowed." };

  const name = String(form.get("name") ?? "").trim().slice(0, 100);
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!name || email.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, message: "Enter a name and a valid email address." };
  }

  try {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing && existing.role !== "CLIENT") return { ok: false, message: "That email belongs to an admin." };

    if (!existing) {
      let account = await adminAuth.getUserByEmail(email).catch((err) => {
        if (err.code === "auth/user-not-found") return null;
        throw err;
      });
      if (account) {
        // Someone registered this address without being invited: lock that password out.
        await adminAuth.updateUser(account.uid, { password: randomBytes(32).toString("base64url"), emailVerified: false });
        await adminAuth.revokeRefreshTokens(account.uid);
      } else {
        account = await adminAuth.createUser({ email, displayName: name, password: randomBytes(32).toString("base64url") });
      }
      await prisma.user.create({ data: { firebaseUid: account.uid, email, name, role: "CLIENT" } });
      await adminAuth.setCustomUserClaims(account.uid, { role: "CLIENT" });
      revalidatePath("/admin/clients");
    }

    const oobCode = new URL(await adminAuth.generatePasswordResetLink(email)).searchParams.get("oobCode");
    if (!oobCode) throw new Error("No code in link");
    const link = new URL("/auth/action", APP_URL);
    link.searchParams.set("mode", "resetPassword");
    link.searchParams.set("oobCode", oobCode);

    const sent = await sendEmail({ to: email, ...clientInviteEmail(existing?.name || name, link.toString()) });
    return sent
      ? { ok: true, message: `Invitation sent to ${email}.` }
      : { ok: false, message: "The account is ready, but the email did not send. Try again." };
  } catch (err) {
    console.error("Invite failed:", (err as { code?: string }).code ?? "unknown");
    return { ok: false, message: "Could not invite this client. Check the server log." };
  }
}
