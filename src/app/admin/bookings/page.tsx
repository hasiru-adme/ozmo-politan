import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/admin/ui";
import { allSlots, formatSlot, BOOKING } from "@/lib/booking";
import { blockTimes, unblockTimes, cancelBooking } from "./actions";

const zone = { timeZone: BOOKING.timeZone } as const;
const dayOf = (d: Date) => d.toLocaleDateString("en-AU", { ...zone, weekday: "long", day: "numeric", month: "long" });
const timeOf = (d: Date) => d.toLocaleTimeString("en-AU", { ...zone, hour: "numeric", minute: "2-digit" });

export default async function BookingsPage() {
  await requireAdmin();
  const rows = await prisma.booking.findMany({ where: { startsAt: { gte: new Date() } }, orderBy: { startsAt: "asc" } });
  const byTime = new Map(rows.map((r) => [r.startsAt.getTime(), r]));
  const days = new Map<string, Date[]>();
  for (const s of allSlots()) days.set(dayOf(s), [...(days.get(dayOf(s)) ?? []), s]);
  const booked = rows.filter((r) => r.email);

  return (
    <div>
      <PageHeader title="Bookings" description="Calls booked, and times you are not available. All times are Melbourne time." />

      <h2 className="mb-2 font-semibold">Upcoming calls</h2>
      {!booked.length && <p className="text-sm">No calls booked.</p>}
      <ul className="space-y-2">
        {booked.map((b) => (
          <li key={b.id} className="rounded-xl border border-line bg-white p-4 text-sm">
            <p className="font-semibold">{formatSlot(b.startsAt)}</p>
            <p>{b.name} · {b.phone} · {b.email}</p>
            <p className="whitespace-pre-line text-muted">{b.reason}</p>
            <details className="mt-2">
              <summary className="cursor-pointer text-red-700">Cancel booking</summary>
              <form action={cancelBooking} className="mt-2">
                <input type="hidden" name="id" value={b.id} />
                <p className="mb-2">No email is sent. Tell the customer yourself.</p>
                <button className="rounded-lg bg-red-700 px-3 py-2 text-white">Yes, cancel it</button>
              </form>
            </details>
          </li>
        ))}
      </ul>

      <h2 className="mt-8 font-semibold">Availability</h2>
      <p className="mb-3 text-sm text-muted">Click a white time to block it. Click a dark time to open it again.</p>
      {[...days].map(([day, slots]) => (
        <section key={day} className="mb-3 rounded-xl border border-line bg-white p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold">{day}</h3>
            <div className="flex gap-3 text-sm underline">
              {[{ label: "Block whole day", action: blockTimes }, { label: "Open whole day", action: unblockTimes }].map((x) => (
                <form key={x.label} action={x.action}>
                  {slots.map((s) => <input key={s.toISOString()} type="hidden" name="slot" value={s.toISOString()} />)}
                  <button className="underline">{x.label}</button>
                </form>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {slots.map((s) => {
              const row = byTime.get(s.getTime());
              if (row?.email) return <span key={s.toISOString()} className="rounded-lg bg-accent px-3 py-2 text-sm">{timeOf(s)} booked</span>;
              return (
                <form key={s.toISOString()} action={row ? unblockTimes : blockTimes}>
                  <input type="hidden" name="slot" value={s.toISOString()} />
                  <button className={`rounded-lg border px-3 py-2 text-sm ${row ? "border-ink bg-ink text-white" : "border-line bg-white"}`}>
                    {timeOf(s)}{row ? " blocked" : ""}
                  </button>
                </form>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
