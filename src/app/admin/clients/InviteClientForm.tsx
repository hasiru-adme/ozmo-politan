"use client";

import { useActionState } from "react";
import { inviteClient } from "@/app/actions/invite";

const field = "min-h-11 w-full rounded-xl border border-line bg-white px-4 text-sm";

export default function InviteClientForm() {
  const [state, action, pending] = useActionState(inviteClient, { ok: false, message: "" });

  return (
    <form action={action} className="mb-6 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
      <input name="name" required maxLength={100} placeholder="Client name" aria-label="Client name" className={field} />
      <input name="email" type="email" required maxLength={150} placeholder="Client email" aria-label="Client email" className={field} />
      <button disabled={pending} className="min-h-11 rounded-full bg-ink px-5 text-sm font-bold text-white disabled:opacity-60">
        {pending ? "Sending..." : "Send invitation"}
      </button>
      {state.message && (
        <p role="status" className={`text-sm sm:col-span-3 ${state.ok ? "text-green-700" : "text-red-700"}`}>
          {state.message}
        </p>
      )}
    </form>
  );
}
