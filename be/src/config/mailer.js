import nodemailer from "nodemailer";
import { env } from "./env.js";

/**
 * Brevo email. BREVO_PASS can be either:
 *  - an SMTP key (xsmtpsib-…): sent through smtp-relay.brevo.com with BREVO_USER as login;
 *  - an API key (xkeysib-…): sent through the Brevo HTTP API (BREVO_USER not needed).
 */
const { host, port, secure, user, pass, from } = env.mail;
const useHttpApi = pass.startsWith("xkeysib-");
export const isMailConfigured = Boolean(pass && from && (useHttpApi || user));

const transporter =
  isMailConfigured && !useHttpApi ? nodemailer.createTransport({ host, port, secure, auth: { user, pass } }) : null;

if (!isMailConfigured) {
  console.warn("Email (Brevo) is not configured (BREVO_USER, BREVO_PASS, MAIL_FROM) – booking emails will be skipped.");
}

/** "Maxim Saigon <a@b.com>" → { name: "Maxim Saigon", email: "a@b.com" } */
const parseAddress = (value) => {
  const match = String(value).match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/);
  return match ? { name: match[1].trim() || undefined, email: match[2].trim() } : { email: String(value).trim() };
};

const BREVO_API = "https://api.brevo.com/v3";

const sendViaApi = async ({ to, subject, html, text, replyTo }) => {
  const res = await fetch(`${BREVO_API}/smtp/email`, {
    method: "POST",
    headers: { "api-key": pass, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: parseAddress(from),
      to: to.map((email) => ({ email })),
      subject,
      htmlContent: html,
      textContent: text,
      ...(replyTo ? { replyTo: parseAddress(replyTo) } : {}),
    }),
  });
  if (!res.ok) throw new Error(`Brevo API ${res.status}: ${(await res.text()).slice(0, 300)}`);
};

/**
 * Send an email without ever failing the caller: errors are logged, not thrown.
 * Use it fire-and-forget (`sendMail(...)` without await) so email never slows a request down.
 */
export const sendMail = async ({ to, subject, html, text, replyTo }) => {
  const recipients = [].concat(to || []).filter(Boolean);
  if (!isMailConfigured || !recipients.length) return false;
  try {
    if (useHttpApi) await sendViaApi({ to: recipients, subject, html, text, replyTo });
    else await transporter.sendMail({ from, to: recipients.join(", "), subject, html, text, replyTo });
    return true;
  } catch (error) {
    console.warn(`Email "${subject}" to ${recipients.join(", ")} failed:`, error.message);
    return false;
  }
};

/** Check the Brevo credentials (used by `npm run mail:test`). */
export const verifyMail = async () => {
  if (!isMailConfigured) throw new Error("BREVO_USER, BREVO_PASS and MAIL_FROM must be set in .env");
  if (!useHttpApi) return transporter.verify();
  const res = await fetch(`${BREVO_API}/account`, { headers: { "api-key": pass, accept: "application/json" } });
  if (!res.ok) throw new Error(`Brevo API ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return true;
};

export const mailMode = useHttpApi ? "Brevo HTTP API" : `Brevo SMTP (${host}:${port})`;
