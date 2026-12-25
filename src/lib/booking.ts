// Change these to match when you can take calls (Melbourne time).
export const BOOKING = {
  timeZone: "Australia/Melbourne",
  days: [1, 2, 3, 4, 5], // Monday to Friday
  startHour: 9,
  endHour: 17,
  slotMinutes: 30,
  daysAhead: 14,
  noticeHours: 24,
  closedDates: ["2026-12-25", "2026-12-28", "2027-01-01", "2027-01-26"], // add holidays and leave here
};

const parts = new Intl.DateTimeFormat("en-CA", {
  timeZone: BOOKING.timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

// How far Melbourne is ahead of UTC at a given moment (handles daylight saving).
function offsetMs(t: number) {
  const p = Object.fromEntries(parts.formatToParts(t).map((x) => [x.type, x.value]));
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - Math.floor(t / 60000) * 60000;
}

/** Every bookable start time, before removing the ones already taken. */
export function allSlots(now = Date.now()): Date[] {
  const today = now + offsetMs(now);
  const slots: Date[] = [];
  for (let d = 0; d <= BOOKING.daysAhead; d++) {
    const day = new Date(today + d * 86400000);
    if (!BOOKING.days.includes(day.getUTCDay()) || BOOKING.closedDates.includes(day.toISOString().slice(0, 10))) continue;
    for (let m = BOOKING.startHour * 60; m < BOOKING.endHour * 60; m += BOOKING.slotMinutes) {
      const wall = Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), 0, m);
      const utc = wall - offsetMs(wall - offsetMs(wall));
      if (utc >= now + BOOKING.noticeHours * 3600000) slots.push(new Date(utc));
    }
  }
  return slots;
}

export const formatSlot = (d: Date) =>
  d.toLocaleString("en-AU", { timeZone: BOOKING.timeZone, weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }) + " (Melbourne time)";
