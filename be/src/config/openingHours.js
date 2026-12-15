/**
 * Booking hours follow the opening hours edited in Admin → Nội dung chữ
 * ("contact.hours.weekday" / "contact.hours.weekend", e.g. "11:00 – 24:00").
 * The first time is when bookings start; the last seating is LAST_SEATING_BEFORE_CLOSE minutes
 * before closing. BOOKING_RULES.hours is updated in place, so every check and the /bookings/config
 * endpoint (which the booking page reads) use the new hours straight away.
 */
import { Content } from "../models/Content.js";
import { BOOKING_RULES } from "./booking.js";

export const HOURS_KEYS = { weekday: "contact.hours.weekday", weekend: "contact.hours.weekend" };
const LAST_SEATING_BEFORE_CLOSE = 90; // minutes
const LATEST_SLOT = 23 * 60 + 30; // bookings are per calendar day, so the last slot is 23:30

const pad = (n) => String(n).padStart(2, "0");
const hhmm = (minutes) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

/** "11:00 – 24:00" / "11h00 - 2h00" → { open, close } in minutes (close may pass midnight), or null. */
export const parseHours = (text = "") => {
  const times = String(text).match(/\d{1,2}[:h.]\d{2}/g);
  if (!times || times.length < 2) return null;
  const [open, close] = times.slice(0, 2).map((t) => {
    const [h, m] = t.split(/[:h.]/).map(Number);
    return h * 60 + m;
  });
  if (open > 24 * 60 || close > 24 * 60 || (open === close)) return null;
  return { open, close: close <= open ? close + 1440 : close };
};

/** Booking window for an opening-hours text, rounded to the booking slot size. */
const bookingWindow = (text) => {
  const range = parseHours(text);
  if (!range) return null;
  const step = BOOKING_RULES.slotMinutes;
  const open = Math.ceil(range.open / step) * step;
  const last = Math.min(LATEST_SLOT, Math.floor((range.close - LAST_SEATING_BEFORE_CLOSE) / step) * step);
  if (open >= 24 * 60 || last < open) return null;
  return { open: hhmm(open), lastSeating: hhmm(last) };
};

/** Apply the saved opening hours to the booking rules (keeps the current hours if a value cannot be read). */
export const refreshBookingHours = async () => {
  const saved = await Content.find({ key: { $in: Object.values(HOURS_KEYS) } }).lean();
  const byKey = Object.fromEntries(saved.map((c) => [c.key, c.value]));
  for (const [day, key] of Object.entries(HOURS_KEYS)) {
    const window = byKey[key]?.trim() ? bookingWindow(byKey[key]) : null;
    BOOKING_RULES.hours[day] = window || DEFAULT_HOURS[day];
  }
  return BOOKING_RULES.hours;
};

/** Error message for an opening-hours value that bookings could not use, or null. */
export const openingHoursProblem = (text) =>
  bookingWindow(text)
    ? null
    : `Giờ mở cửa cần có dạng "11:00 – 24:00" và mở ít nhất ${LAST_SEATING_BEFORE_CLOSE} phút để nhận đặt bàn.`;

const DEFAULT_HOURS = structuredClone(BOOKING_RULES.hours);

/** Keep several server instances in step even if one of them saved the change. */
export const startBookingHoursSync = () => {
  refreshBookingHours().catch((e) => console.warn("Booking hours:", e.message));
  setInterval(() => refreshBookingHours().catch(() => {}), 5 * 60 * 1000).unref();
};
