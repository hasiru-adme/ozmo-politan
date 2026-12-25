"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { allSlots } from "@/lib/booking";

// A blocked time is stored as a Booking with no email, so the public calendar treats it as taken.
export async function blockTimes(formData: FormData) {
  await requireAdmin();
  const wanted = new Set(formData.getAll("slot").map(String));
  const data = allSlots()
    .filter((s) => wanted.has(s.toISOString()))
    .map((startsAt) => ({ startsAt, name: "Blocked", email: "", phone: "", reason: "Unavailable" }));
  if (data.length) await prisma.booking.createMany({ data, skipDuplicates: true }); // never overwrites a real booking
  revalidatePath("/admin/bookings");
}

export async function unblockTimes(formData: FormData) {
  await requireAdmin();
  const times = formData.getAll("slot").map((v) => new Date(String(v)));
  await prisma.booking.deleteMany({ where: { startsAt: { in: times }, email: "" } });
  revalidatePath("/admin/bookings");
}

export async function cancelBooking(formData: FormData) {
  await requireAdmin();
  await prisma.booking.deleteMany({ where: { id: String(formData.get("id")) } });
  revalidatePath("/admin/bookings");
}
