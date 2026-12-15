import { env } from "../config/env.js";
import { button, escape, layout } from "./bookingEmails.js";

/** "Reset your password" email with a one-time link (valid RESET_MINUTES). */
export const resetPasswordEmail = ({ name, link, minutes }) => ({
  subject: "Đặt lại mật khẩu Maxim Saigon",
  html: layout({
    preheader: `Link đặt lại mật khẩu, có hiệu lực trong ${minutes} phút.`,
    title: "Đặt lại mật khẩu",
    body: `
      <h1 style="font-family:Georgia,serif;font-weight:normal;font-size:24px;color:#7a1520;margin:0 0 12px">Chào ${escape(name)},</h1>
      <p style="margin:0 0 20px">Bạn (hoặc ai đó) vừa yêu cầu đặt lại mật khẩu cho tài khoản Maxim Saigon dùng email này.
      Bấm nút bên dưới để chọn mật khẩu mới. Link có hiệu lực trong <strong>${minutes} phút</strong> và chỉ dùng được một lần.</p>
      <div style="text-align:center;margin:28px 0">${button(link, "Đặt mật khẩu mới")}</div>
      <p style="margin:0 0 8px;font-size:13px;color:#8a7a62">Nếu nút không bấm được, hãy mở link này:<br>
      <a href="${link}" style="color:#b08942;word-break:break-all">${link}</a></p>
      <p style="margin:16px 0 0;font-size:13px;color:#8a7a62">Nếu bạn không yêu cầu, cứ bỏ qua email này – mật khẩu của bạn vẫn giữ nguyên.</p>`,
  }),
  text:
    `Chào ${name},\n\nĐặt lại mật khẩu Maxim Saigon (hiệu lực ${minutes} phút, dùng một lần):\n${link}\n\n` +
    `Nếu bạn không yêu cầu, hãy bỏ qua email này.\n\nMaxim Saigon · ${env.siteUrl}`,
});

/** "Confirm your email" after signing up (link valid VERIFY_HOURS). */
export const verifyEmailEmail = ({ name, link, hours }) => ({
  subject: "Xác minh email – Maxim Saigon",
  html: layout({
    preheader: `Bấm để xác minh email, link có hiệu lực trong ${hours} giờ.`,
    title: "Xác minh email",
    body: `
      <h1 style="font-family:Georgia,serif;font-weight:normal;font-size:24px;color:#7a1520;margin:0 0 12px">Chào ${escape(name)},</h1>
      <p style="margin:0 0 20px">Cảm ơn bạn đã tạo tài khoản Maxim Saigon. Bấm nút bên dưới để xác minh email –
      sau đó bạn có thể đặt bàn trực tuyến. Link có hiệu lực trong <strong>${hours} giờ</strong>.</p>
      <div style="text-align:center;margin:28px 0">${button(link, "Xác minh email")}</div>
      <p style="margin:0 0 8px;font-size:13px;color:#8a7a62">Nếu nút không bấm được, hãy mở link này:<br>
      <a href="${link}" style="color:#b08942;word-break:break-all">${link}</a></p>
      <p style="margin:16px 0 0;font-size:13px;color:#8a7a62">Nếu bạn không đăng ký, cứ bỏ qua email này.</p>`,
  }),
  text:
    `Chào ${name},\n\nXác minh email tài khoản Maxim Saigon (hiệu lực ${hours} giờ):\n${link}\n\n` +
    `Nếu bạn không đăng ký, hãy bỏ qua email này.\n\nMaxim Saigon · ${env.siteUrl}`,
});
