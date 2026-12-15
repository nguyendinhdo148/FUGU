/**
 * Booking emails:
 *  - customer: thank-you + booking summary right after the reservation is made;
 *  - admin & staff (everyone who can see bookings) + MAIL_NOTIFY_EXTRA: "new booking" alert.
 * Both are sent fire-and-forget; a mail problem never affects the booking itself.
 */
import { env } from "../config/env.js";
import { sendMail, isMailConfigured } from "../config/mailer.js";
import { ROLE_PERMISSIONS } from "../config/permissions.js";
import { TABLES } from "../config/tables.js";
import { User } from "../models/User.js";

const PHONE = "085 587 3979";
const PHONE_LINK = "tel:+84855873979";
const GOLD = "#b08942";
const WINE = "#7a1520";

export const escape = (value = "") =>
  String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const WEEKDAYS = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
/** "2025-12-24" → "Thứ Tư, 24/12/2025" */
const formatDate = (ymd) => {
  const [y, m, d] = ymd.split("-").map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${weekday}, ${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`;
};

const tableNames = (ids = []) => {
  if (!ids.length) return "Nhà hàng sắp xếp";
  const byId = Object.fromEntries(TABLES.map((t) => [t.id, t.name]));
  return ids.map((id) => byId[id] || id).join(", ");
};

const rows = (booking) => [
  ["Mã đặt bàn", `<strong style="letter-spacing:1px">${escape(booking.code)}</strong>`],
  ["Ngày", escape(formatDate(booking.date))],
  ["Giờ", escape(booking.time)],
  ["Số khách", `${booking.guests} người`],
  ["Bàn", escape(tableNames(booking.tables))],
  ["Họ tên", escape(booking.name)],
  ["Điện thoại", escape(booking.phone)],
  ...(booking.note ? [["Ghi chú", escape(booking.note).replace(/\n/g, "<br>")]] : []),
];

const detailsTable = (booking) => `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:20px 0;font-size:15px">
    ${rows(booking)
      .map(
        ([label, value]) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #eee4d3;color:#8a7a62;width:120px;vertical-align:top">${label}</td>
        <td style="padding:10px 0;border-bottom:1px solid #eee4d3;color:#2b241c">${value}</td>
      </tr>`
      )
      .join("")}
  </table>`;

export const button = (href, label) => `
  <a href="${href}" style="display:inline-block;padding:13px 28px;border-radius:999px;background:${GOLD};color:#fff;
     text-decoration:none;font-weight:600;letter-spacing:1px;font-size:13px;text-transform:uppercase">${label}</a>`;

export const layout = ({ preheader, title, body }) => `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title)}</title></head>
<body style="margin:0;padding:0;background:#f6f1e7;font-family:Georgia,'Times New Roman',serif">
  <span style="display:none!important;opacity:0;color:transparent;height:0;width:0;overflow:hidden">${escape(preheader)}</span>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f1e7;padding:32px 12px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;background:#fffdf8;border:1px solid #eadfca;border-radius:18px;overflow:hidden">
        <tr><td style="background:${WINE};padding:26px 32px;text-align:center">
          <div style="font-size:26px;color:#fff;letter-spacing:1px">Maxim <span style="color:#e2c480;font-style:italic">Saigon</span></div>
          <div style="font-family:Arial,sans-serif;font-size:11px;color:#e9d9b8;letter-spacing:3px;margin-top:6px">RESTAURANT &amp; LOUNGE · DISTRICT 1</div>
        </td></tr>
        <tr><td style="padding:32px;font-family:Arial,Helvetica,sans-serif;color:#3b3226;line-height:1.6;font-size:15px">
          ${body}
        </td></tr>
        <tr><td style="padding:20px 32px;background:#f8f2e6;text-align:center;font-family:Arial,sans-serif;font-size:12px;color:#8a7a62;line-height:1.7">
          Maxim Saigon – Nhà hàng Á Âu &amp; Lounge, Quận 1, TP. Hồ Chí Minh<br>
          Hotline: <a href="${PHONE_LINK}" style="color:${GOLD};text-decoration:none">${PHONE}</a> ·
          <a href="${env.siteUrl}" style="color:${GOLD};text-decoration:none">${escape(env.siteUrl.replace(/^https?:\/\//, ""))}</a>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;

const textDetails = (booking) =>
  [
    ["Mã đặt bàn", booking.code],
    ["Ngày", formatDate(booking.date)],
    ["Giờ", booking.time],
    ["Số khách", `${booking.guests} người`],
    ["Bàn", tableNames(booking.tables)],
    ["Họ tên", booking.name],
    ["Điện thoại", booking.phone],
    ...(booking.note ? [["Ghi chú", booking.note]] : []),
  ]
    .map(([label, value]) => `${label}: ${value}`)
    .join("\n");

/** Thank-you email to the guest. */
export const customerEmail = (booking) => {
  const firstName = escape(booking.name.trim().split(/\s+/).pop());
  return {
    subject: `Cảm ơn bạn đã đặt bàn tại Maxim Saigon – ${booking.code}`,
    html: layout({
      preheader: `Đặt bàn ${booking.code}: ${formatDate(booking.date)} lúc ${booking.time}, ${booking.guests} khách.`,
      title: "Cảm ơn bạn đã đặt bàn",
      body: `
        <h1 style="font-family:Georgia,serif;font-weight:normal;font-size:26px;color:${WINE};margin:0 0 12px">Cảm ơn ${firstName}!</h1>
        <p style="margin:0">Maxim Saigon đã nhận được yêu cầu đặt bàn của bạn. Nhân viên sẽ liên hệ để
        <strong>xác nhận</strong> trong thời gian sớm nhất.</p>
        ${detailsTable(booking)}
        <p style="margin:0 0 24px">Bạn có thể xem hoặc huỷ đặt bàn bất cứ lúc nào trên trang tài khoản. Nếu cần đổi giờ,
        số khách hay có yêu cầu đặc biệt (sinh nhật, trang trí, thực đơn riêng…), hãy gọi
        <a href="${PHONE_LINK}" style="color:${GOLD};font-weight:bold;text-decoration:none">${PHONE}</a>.</p>
        <div style="text-align:center">${button(`${env.siteUrl}/my-bookings`, "Xem đặt bàn của tôi")}</div>
        <p style="margin:28px 0 0;color:#8a7a62">Hẹn gặp bạn tại Maxim Saigon,<br><em>Maxim Saigon Team</em></p>`,
    }),
    text:
      `Cảm ơn ${booking.name}!\n\nMaxim Saigon đã nhận được yêu cầu đặt bàn của bạn. ` +
      `Nhân viên sẽ liên hệ để xác nhận trong thời gian sớm nhất.\n\n${textDetails(booking)}\n\n` +
      `Xem / huỷ đặt bàn: ${env.siteUrl}/my-bookings\nHotline: ${PHONE}\n\nMaxim Saigon`,
  };
};

/** "New booking" alert for admin & staff. */
export const staffEmail = (booking) => ({
  subject: `🔔 Đặt bàn mới ${booking.code} – ${formatDate(booking.date)} ${booking.time} – ${booking.guests} khách`,
  html: layout({
    preheader: `${booking.name} (${booking.phone}) đặt ${booking.guests} khách, ${formatDate(booking.date)} lúc ${booking.time}.`,
    title: "Đặt bàn mới",
    body: `
      <h1 style="font-family:Georgia,serif;font-weight:normal;font-size:24px;color:${WINE};margin:0 0 8px">Có đặt bàn mới</h1>
      <p style="margin:0">Khách vừa đặt bàn trên website, đang <strong>chờ xác nhận</strong>.</p>
      ${detailsTable(booking)}
      <p style="margin:0 0 24px">Email khách: <a href="mailto:${escape(booking.email)}" style="color:${GOLD}">${escape(booking.email)}</a> ·
      Gọi: <a href="tel:${escape(booking.phone.replace(/[^\d+]/g, ""))}" style="color:${GOLD}">${escape(booking.phone)}</a></p>
      <div style="text-align:center">${button(`${env.siteUrl}/admin/bookings`, "Mở trang quản lý đặt bàn")}</div>`,
  }),
  text:
    `Có đặt bàn mới (chờ xác nhận)\n\n${textDetails(booking)}\nEmail khách: ${booking.email}\n\n` +
    `Quản lý: ${env.siteUrl}/admin/bookings`,
});

/** Everyone whose role can see bookings (admin, staff), plus MAIL_NOTIFY_EXTRA. */
const staffRecipients = async () => {
  const roles = Object.entries(ROLE_PERMISSIONS)
    .filter(([, perms]) => perms.includes("bookings:view"))
    .map(([role]) => role);
  const users = await User.find({ role: { $in: roles }, active: true }).select("email").lean();
  return [...new Set([...users.map((u) => u.email), ...env.mail.notifyExtra].map((e) => e.toLowerCase()))];
};

/** Call after a booking is saved. Never throws, never blocks the response. */
export const sendNewBookingEmails = (booking) => {
  if (!isMailConfigured) return;
  (async () => {
    const guest = customerEmail(booking);
    const staff = staffEmail(booking);
    const recipients = await staffRecipients();
    await Promise.all([
      sendMail({ to: booking.email, ...guest, replyTo: env.mail.replyTo || env.mail.from }),
      // BCC-style: one message per person so staff addresses aren't shared with each other.
      ...recipients.map((to) => sendMail({ to, ...staff, replyTo: booking.email })),
    ]);
  })().catch((error) => console.warn("Booking emails failed:", error.message));
};

// ---------- Status changes made by the restaurant ----------

/** "Your table is confirmed" email to the guest. */
export const confirmedEmail = (booking) => {
  const firstName = escape(booking.name.trim().split(/\s+/).pop());
  return {
    subject: `✅ Đặt bàn ${booking.code} đã được xác nhận – ${formatDate(booking.date)} lúc ${booking.time}`,
    html: layout({
      preheader: `Maxim Saigon đã xác nhận bàn của bạn: ${formatDate(booking.date)} lúc ${booking.time}, ${booking.guests} khách.`,
      title: "Đặt bàn đã được xác nhận",
      body: `
        <h1 style="font-family:Georgia,serif;font-weight:normal;font-size:26px;color:${WINE};margin:0 0 12px">Bàn của ${firstName} đã sẵn sàng!</h1>
        <p style="margin:0">Maxim Saigon đã <strong>xác nhận</strong> đặt bàn của bạn. Chúng tôi rất mong được đón tiếp bạn.</p>
        ${detailsTable(booking)}
        <p style="margin:0 0 8px"><strong>Địa chỉ:</strong> 13-15-17 Đồng Khởi, Quận 1, TP. Hồ Chí Minh.</p>
        <p style="margin:0 0 24px">Bàn được giữ trong 15 phút kể từ giờ hẹn. Nếu đến muộn hoặc cần thay đổi, bạn gọi
        <a href="${PHONE_LINK}" style="color:${GOLD};font-weight:bold;text-decoration:none">${PHONE}</a> giúp chúng tôi nhé.</p>
        <div style="text-align:center">${button(`${env.siteUrl}/my-bookings`, "Xem đặt bàn của tôi")}</div>
        <p style="margin:28px 0 0;color:#8a7a62">Hẹn gặp bạn tại Maxim Saigon,<br><em>Maxim Saigon Team</em></p>`,
    }),
    text:
      `Bàn của ${booking.name} đã được xác nhận!\n\n${textDetails(booking)}\n\n` +
      `Địa chỉ: 13-15-17 Đồng Khởi, Quận 1, TP. Hồ Chí Minh.\nBàn được giữ 15 phút kể từ giờ hẹn. Hotline: ${PHONE}\n\n` +
      `Xem đặt bàn: ${env.siteUrl}/my-bookings\n\nMaxim Saigon`,
  };
};

/** "Your booking was cancelled by the restaurant" email to the guest. */
export const cancelledEmail = (booking) => ({
  subject: `Đặt bàn ${booking.code} đã bị huỷ – Maxim Saigon`,
  html: layout({
    preheader: `Đặt bàn ${booking.code} ngày ${formatDate(booking.date)} lúc ${booking.time} đã bị huỷ.`,
    title: "Đặt bàn đã bị huỷ",
    body: `
      <h1 style="font-family:Georgia,serif;font-weight:normal;font-size:24px;color:${WINE};margin:0 0 12px">Rất tiếc, đặt bàn đã bị huỷ</h1>
      <p style="margin:0">Maxim Saigon rất tiếc phải huỷ đặt bàn dưới đây. Bạn vui lòng gọi
      <a href="${PHONE_LINK}" style="color:${GOLD};font-weight:bold;text-decoration:none">${PHONE}</a> để được hỗ trợ chọn thời gian khác.</p>
      ${detailsTable(booking)}
      <div style="text-align:center">${button(`${env.siteUrl}/booking`, "Đặt bàn khác")}</div>`,
  }),
  text:
    `Đặt bàn ${booking.code} đã bị huỷ.\n\n${textDetails(booking)}\n\n` +
    `Gọi ${PHONE} để được hỗ trợ, hoặc đặt lại: ${env.siteUrl}/booking\n\nMaxim Saigon`,
});

/** Call after staff change a booking's status. Only confirmed / cancelled notify the guest. Never throws. */
export const sendStatusEmail = (booking, previousStatus) => {
  if (!isMailConfigured || !booking.email || booking.status === previousStatus) return;
  const make = { confirmed: confirmedEmail, cancelled: cancelledEmail }[booking.status];
  if (!make) return;
  sendMail({ to: booking.email, ...make(booking), replyTo: env.mail.replyTo || env.mail.from }).catch((error) =>
    console.warn("Booking status email failed:", error.message)
  );
};
