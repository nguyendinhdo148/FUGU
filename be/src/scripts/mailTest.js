/**
 * Check the Brevo settings in .env and send a test email.
 *   npm run mail:test                 → sends to the MAIL_FROM address
 *   npm run mail:test -- you@mail.com → sends to that address
 */
import { env } from "../config/env.js";
import { mailMode, sendMail, verifyMail } from "../config/mailer.js";

const to = process.argv[2] || (env.mail.from.match(/<([^>]+)>/)?.[1] ?? env.mail.from);
try {
  await verifyMail();
  console.log(`✓ Login OK – ${mailMode}`);
} catch (error) {
  console.error("✗ Login failed:", error.message);
  process.exit(1);
}
const ok = await sendMail({
  to,
  subject: "Maxim Saigon – email thử",
  html: "<p>Cấu hình email của Maxim Saigon đã hoạt động. 🎉</p>",
  text: "Cấu hình email của Maxim Saigon đã hoạt động.",
});
console.log(ok ? `✓ Sent a test email to ${to}` : "✗ Sending failed (see the warning above)");
process.exit(ok ? 0 : 1);
