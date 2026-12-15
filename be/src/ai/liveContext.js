/**
 * What the chatbot knows "right now": the restaurant's details as edited in the admin,
 * whether it is open at this minute, what can still be booked today, what offers are running
 * and what kinds of dishes are on the menu. Rebuilt on every chat request, so answers follow the data.
 */
import { Content } from "../models/Content.js";
import { Dish } from "../models/Dish.js";
import { Post } from "../models/Post.js";
import { TableLock } from "../models/TableLock.js";
import { TABLES } from "../config/tables.js";
import { BOOKING_RULES, hoursForDate, nowInVietnam } from "../config/booking.js";

export const CONTENT_DEFAULTS = {
  "contact.address": "13-15-17 Dong Khoi, Saigon Ward, Ho Chi Minh City, Vietnam",
  "contact.hours.weekday": "11:00 – 24:00",
  "contact.hours.weekend": "15:30 – 24:00",
  "contact.phone": "085 587 3979",
  "home.welcome.body":
    "Maxim Saigon – Restaurant & Lounge offers a contemporary fusion dining experience in a sophisticatedly designed space.",
};

const WEEKDAYS_VI = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
const WEEKDAYS_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
const hhmm = (minutes) => {
  const m = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};
/** Closing time as people say it: midnight is "24:00". */
const closeAt = (minutes) => (minutes === 1440 ? "24:00 (nửa đêm)" : hhmm(minutes));
const humanDuration = (minutes) => {
  if (minutes < 60) return `${minutes} phút`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} giờ ${m} phút` : `${h} giờ`;
};
const addDays = (isoDate, days) => {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};
const weekdayOf = (isoDate) => new Date(`${isoDate}T00:00:00Z`).getUTCDay();

/** "11:00 – 24:00" → { open: 660, close: 1440 }; a closing time past midnight is pushed to the next day. */
const parseRange = (text = "") => {
  const times = String(text).match(/\d{1,2}[:h.]\d{2}/g);
  if (!times || times.length < 2) return null;
  const [open, close] = times.slice(0, 2).map((t) => toMinutes(t.replace(/[h.]/, ":")));
  return { open, close: close <= open ? close + 1440 : close };
};

/** Contact details and opening hours, as edited in Admin → Nội dung chữ. */
export const loadContact = async () => {
  const saved = await Content.find({ key: { $in: Object.keys(CONTENT_DEFAULTS) } }).lean();
  const info = { ...CONTENT_DEFAULTS, ...Object.fromEntries(saved.filter((c) => c.value?.trim()).map((c) => [c.key, c.value.trim()])) };
  return {
    address: info["contact.address"],
    phone: info["contact.phone"],
    hoursWeekday: info["contact.hours.weekday"],
    hoursWeekend: info["contact.hours.weekend"],
    about: info["home.welcome.body"],
  };
};

const hoursTextFor = (contact, isoDate) => {
  const day = weekdayOf(isoDate);
  return day === 0 || day === 6 ? contact.hoursWeekend : contact.hoursWeekday;
};

/** Open / about to open / closing soon / closed, computed from the published hours and the current minute. */
export const openingStatus = (contact, now = nowInVietnam()) => {
  const today = parseRange(hoursTextFor(contact, now.date));
  const tomorrowDate = addDays(now.date, 1);
  const tomorrow = parseRange(hoursTextFor(contact, tomorrowDate));
  const nextOpen = tomorrow ? `${WEEKDAYS_VI[weekdayOf(tomorrowDate)]} mở lúc ${hhmm(tomorrow.open)}` : "";
  if (!today) return { state: "unknown", text: "Không rõ giờ mở cửa hôm nay – mời khách gọi hotline." };

  const t = now.minutes;
  if (t < today.open) {
    const wait = today.open - t;
    return {
      state: wait <= 60 ? "opening_soon" : "before_opening",
      text:
        wait <= 60
          ? `CHƯA MỞ CỬA – sắp mở lúc ${hhmm(today.open)} (còn ${humanDuration(wait)}).`
          : `CHƯA MỞ CỬA – hôm nay mở lúc ${hhmm(today.open)} (còn ${humanDuration(wait)}).`,
    };
  }
  if (t < today.close) {
    const left = today.close - t;
    return {
      state: left <= 60 ? "closing_soon" : "open",
      text:
        left <= 60
          ? `ĐANG MỞ nhưng SẮP ĐÓNG CỬA lúc ${closeAt(today.close)} (còn ${humanDuration(left)}).`
          : `ĐANG MỞ CỬA, đóng lúc ${closeAt(today.close)} (còn ${humanDuration(left)}).`,
    };
  }
  return { state: "closed", text: `ĐÃ ĐÓNG CỬA cho hôm nay (đóng lúc ${closeAt(today.close)}). ${nextOpen}.` };
};

/** Earliest time a same-day booking can still be made online, or null. */
const earliestBookableToday = (now) => {
  const { open, lastSeating } = hoursForDate(now.date);
  const step = BOOKING_RULES.slotMinutes;
  const from = Math.max(toMinutes(open), now.minutes + BOOKING_RULES.minLeadMinutes);
  const slot = Math.ceil(from / step) * step;
  return slot <= toMinutes(lastSeating) ? hhmm(slot) : null;
};

/** Compact text block for the system prompt. */
export const buildLiveContext = async () => {
  const now = nowInVietnam();
  const [contact, bookedToday, running, upcoming, dishes] = await Promise.all([
    loadContact(),
    TableLock.find({ date: now.date }).distinct("tableId"),
    Post.find({ status: "published", type: { $in: ["promotion", "event"] }, startDate: { $lte: now.date }, endDate: { $gte: now.date } })
      .sort({ endDate: 1 })
      .limit(5)
      .select("title type offer startDate endDate")
      .lean(),
    Post.find({ status: "published", type: { $in: ["promotion", "event"] }, startDate: { $gt: now.date } })
      .sort({ startDate: 1 })
      .limit(3)
      .select("title type startDate endDate")
      .lean(),
    Dish.find({ active: true }).select("category price").lean(),
  ]);

  const status = openingStatus(contact, now);
  const { lastSeating } = hoursForDate(now.date);
  const earliest = earliestBookableToday(now);
  const free = TABLES.length - bookedToday.length;
  const ddmm = (d) => d.split("-").reverse().join("/");
  const categories = [...new Set(dishes.map((d) => d.category).filter(Boolean))];
  const prices = dishes.map((d) => d.price).filter((p) => p > 0);

  const lines = [
    `- Bây giờ: ${hhmm(now.minutes)}, ${WEEKDAYS_VI[weekdayOf(now.date)]} ${ddmm(now.date)} (${WEEKDAYS_EN[weekdayOf(now.date)]}, ${now.date}).`,
    `- Trạng thái: ${status.text}`,
    `- Giờ mở cửa: Thứ Hai – Thứ Sáu ${contact.hoursWeekday}; Thứ Bảy – Chủ nhật ${contact.hoursWeekend}.`,
    `- Đặt bàn online hôm nay: ${
      earliest
        ? `còn nhận, sớm nhất ${earliest}, nhận khách cuối lúc ${lastSeating} (đặt trước ít nhất ${BOOKING_RULES.minLeadMinutes} phút).`
        : `đã hết giờ đặt online cho hôm nay (nhận khách cuối ${lastSeating}, cần đặt trước ${BOOKING_RULES.minLeadMinutes} phút) – mời khách gọi hotline hoặc đặt cho ngày khác.`
    }`,
    `- Bàn hôm nay: ${free}/${TABLES.length} bàn còn trống trên hệ thống.`,
    `- Quy định: đặt trước tối đa ${BOOKING_RULES.maxDaysAhead} ngày; nhóm trên ${BOOKING_RULES.maxGuests} khách gọi hotline.`,
    `- Hotline/Zalo: ${contact.phone}. Địa chỉ: ${contact.address}.`,
    running.length
      ? `- Chương trình đang chạy (mỗi cái là một chương trình RIÊNG với điều kiện riêng, KHÔNG phải giảm giá cho thực đơn gọi món): ${running
          .map((p) => `"${p.title}"${p.offer ? ` – ưu đãi: ${p.offer}` : ""} – đến ${ddmm(p.endDate)}`)
          .join("; ")}. Muốn biết điều kiện cụ thể thì gọi get_promotions_and_events.`
      : "- Hiện không có ưu đãi/sự kiện nào đang chạy.",
    upcoming.length ? `- Sắp tới: ${upcoming.map((p) => `${p.title} (từ ${ddmm(p.startDate)})`).join("; ")}.` : "",
    dishes.length
      ? `- Thực đơn gọi món (à la carte, giá gốc, không gồm ưu đãi): ${dishes.length} món${categories.length ? ` thuộc nhóm ${categories.slice(0, 10).join(", ")}` : ""}${
          prices.length ? `; giá từ ${Math.min(...prices).toLocaleString("vi-VN")} ₫ đến ${Math.max(...prices).toLocaleString("vi-VN")} ₫` : ""
        }.`
      : "",
  ].filter(Boolean);

  return { contact, status, text: lines.join("\n") };
};
