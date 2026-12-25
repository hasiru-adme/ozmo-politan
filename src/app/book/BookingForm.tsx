"use client";

import { useCallback, useEffect, useState } from "react";

const zone = { timeZone: "Australia/Melbourne" } as const;
const dayLabel = (s: string) => new Date(s).toLocaleDateString("en-AU", { ...zone, weekday: "short", day: "numeric", month: "short" });
const timeLabel = (s: string) => new Date(s).toLocaleTimeString("en-AU", { ...zone, hour: "numeric", minute: "2-digit" });
const field = "mt-1 w-full rounded-xl border border-black/20 bg-white px-4 py-3 text-base";
const chip = (on: boolean) => `rounded-xl border px-3 py-2.5 text-sm ${on ? "border-ink bg-ink text-white" : "border-black/20 bg-white"}`;

export default function BookingForm() {
  const [slots, setSlots] = useState<string[] | null>(null);
  const [day, setDay] = useState("");
  const [slot, setSlot] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/booking");
      if (!res.ok) throw new Error();
      setSlots((await res.json()).slots);
    } catch {
      setSlots([]);
      setError("We could not load the calendar. Please phone us instead.");
    }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSending(true);
    setError("");
    try {
      const res = await fetch("/api/booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...Object.fromEntries(new FormData(e.currentTarget)), slot }),
      });
      const data = await res.json();
      if (res.ok) return setDone(data.when ?? "your chosen time");
      setError(data.error || "Something went wrong");
      if (res.status === 409) {
        setSlot("");
        await load();
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSending(false);
    }
  }

  if (done) return <p role="status" className="mt-8 rounded-2xl border border-line bg-white p-6">Your call is booked for {done}.</p>;
  if (!slots) return <p className="mt-8">Loading free times…</p>;

  const days = [...new Set(slots.map(dayLabel))];
  const current = days.includes(day) ? day : days[0];

  return (
    <div className="mt-8 text-left">
      <h2 className="font-bold">Choose a day</h2>
      <div className="mt-2 flex gap-2 overflow-x-auto pb-2">
        {days.map((d) => (
          <button key={d} type="button" aria-pressed={d === current} onClick={() => { setDay(d); setSlot(""); }} className={`${chip(d === current)} shrink-0`}>{d}</button>
        ))}
      </div>
      <h2 className="mt-4 font-bold">Free times (Melbourne)</h2>
      {!days.length && <p className="mt-2">No free times right now.</p>}
      <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
        {slots.filter((s) => dayLabel(s) === current).map((s) => (
          <button key={s} type="button" aria-pressed={s === slot} onClick={() => setSlot(s)} className={chip(s === slot)}>{timeLabel(s)}</button>
        ))}
      </div>

      {error && <p role="alert" className="mt-4 text-red-700">{error}</p>}

      {slot && (
        <form onSubmit={submit} className="mt-6 space-y-4 text-sm font-semibold">
          <input name="hpField" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
          <label className="block">Your name<input name="name" required maxLength={100} autoComplete="name" className={field} /></label>
          <label className="block">Email<input name="email" type="email" required maxLength={150} autoComplete="email" className={field} /></label>
          <label className="block">Phone<input name="phone" type="tel" required maxLength={30} autoComplete="tel" className={field} /></label>
          <label className="block">Reason for booking<textarea name="reason" required maxLength={1000} rows={4} className={field} /></label>
          <button disabled={sending} className="w-full bg-ink text-white disabled:opacity-60 inline-flex min-h-[52px] rounded-full px-6 gap-2 text-sm font-bold items-center justify-center">
            {sending ? "Booking..." : `Book ${dayLabel(slot)}, ${timeLabel(slot)}`}
          </button>
          <p className="text-center font-normal text-muted">By booking you agree to our <a href="/privacy" className="underline">Privacy Policy</a>.</p>
        </form>
      )}
    </div>
  );
}
