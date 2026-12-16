import { dateLocale } from "@/lib/i18n";

const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
const toHHMM = (minutes) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** Current minutes-since-midnight in Vietnam (the restaurant's clock, not the visitor's). */
const vietnamMinutesNow = () => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Ho_Chi_Minh",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value])
  );
  return Number(parts.hour) * 60 + Number(parts.minute);
};

export const addDays = (isoDate, days) => {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

/** Bookable times for a date, mirroring the server rules in be/src/config/booking.js. */
export const slotsFor = (rules, today, date) => {
  if (!rules || !date) return [];
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  const { open, lastSeating } = day === 0 || day === 6 ? rules.hours.weekend : rules.hours.weekday;
  const earliest = date === today ? vietnamMinutesNow() + rules.minLeadMinutes : 0;

  const slots = [];
  for (let t = toMinutes(open); t <= toMinutes(lastSeating); t += rules.slotMinutes) {
    if (t >= earliest) slots.push(toHHMM(t));
  }
  return slots;
};

export const formatBookingDate = (isoDate, locale = dateLocale()) =>
  new Date(`${isoDate}T00:00:00Z`).toLocaleDateString(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
