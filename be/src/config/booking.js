// Reservation rules. Times are wall-clock times in Vietnam (Asia/Ho_Chi_Minh).
export const BOOKING_TZ = "Asia/Ho_Chi_Minh";

export const BOOKING_RULES = {
  // Defaults only: at runtime these follow the opening hours set in Admin → Nội dung chữ
  // (see config/openingHours.js). Last seating is 90 minutes before closing.
  hours: {
    weekday: { open: "11:00", lastSeating: "22:30" },
    weekend: { open: "15:30", lastSeating: "22:30" },
  },
  slotMinutes: 30,
  minLeadMinutes: 60, // a same-day booking must be at least 1 hour ahead
  maxDaysAhead: 90,
  maxGuests: 50,
  maxActivePerUser: 5,
  maxTablesPerBooking: 5,
  areas: {
    any: "No preference",
    ground: "Ground floor",
    "vip-lounge": "VIP Lounge (2F)",
    "private-room": "Private room",
  },
};

export const BOOKING_STATUSES = ["pending", "confirmed", "cancelled", "completed"];

const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/** Current date ("YYYY-MM-DD") and minutes-since-midnight in Vietnam. */
export const nowInVietnam = () => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: BOOKING_TZ,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value])
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, minutes: Number(parts.hour) * 60 + Number(parts.minute) };
};

const addDays = (isoDate, days) => {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

export const hoursForDate = (isoDate) => {
  const day = new Date(`${isoDate}T00:00:00Z`).getUTCDay();
  return day === 0 || day === 6 ? BOOKING_RULES.hours.weekend : BOOKING_RULES.hours.weekday;
};

/** Returns an error message, or null when the date/time can be booked. */
export const checkBookingSlot = (date, time) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) {
    return "Invalid date";
  }
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return "Invalid time";

  const now = nowInVietnam();
  if (date < now.date) return "This date is in the past";
  if (date > addDays(now.date, BOOKING_RULES.maxDaysAhead)) {
    return `Bookings open up to ${BOOKING_RULES.maxDaysAhead} days ahead`;
  }

  const { open, lastSeating } = hoursForDate(date);
  const minutes = toMinutes(time);
  if (minutes < toMinutes(open) || minutes > toMinutes(lastSeating)) {
    return `On this day we take bookings from ${open} to ${lastSeating}`;
  }
  if (date === now.date && minutes < now.minutes + BOOKING_RULES.minLeadMinutes) {
    return "Same-day bookings must be at least 1 hour ahead";
  }
  return null;
};

export const isUpcoming = (date, time) => {
  const now = nowInVietnam();
  return date > now.date || (date === now.date && toMinutes(time) > now.minutes);
};

