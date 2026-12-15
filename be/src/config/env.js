import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

// Load be/.env here (not with --env-file) so every restart in `npm run dev` picks up edits to .env.
// Variables already set by the host (Render/Railway dashboard) win over the file.
const envFile = fileURLToPath(new URL("../../.env", import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

const required = (name) => {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
};

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  isProd: process.env.NODE_ENV === "production",
  port: Number(process.env.PORT) || 5000,
  // How many proxies sit in front of the API (rate limits key on the real client IP).
  // Vercel rewrite → Render = 2. Direct to Render/Railway = 1. Local dev = 1 (harmless).
  trustProxy: Number.isInteger(Number(process.env.TRUST_PROXY)) && process.env.TRUST_PROXY !== ""
    ? Number(process.env.TRUST_PROXY)
    : 1,
  mongoUri: required("MONGODB_URI"),
  jwtSecret: required("JWT_SECRET"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  // Comma-separated list of allowed browser origins (only needed when FE calls BE cross-origin)
  corsOrigins: (process.env.CORS_ORIGINS || "http://localhost:5173")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
    folder: process.env.CLOUDINARY_FOLDER || "maxim-saigon",
  },
  // Outgoing email through Brevo. BREVO_PASS may be an SMTP key (xsmtpsib-…, sent via smtp-relay.brevo.com)
  // or an API key (xkeysib-…, sent via the Brevo HTTP API) – config/mailer.js picks the right one.
  // Optional: without BREVO_PASS + MAIL_FROM the site just doesn't send mail.
  mail: {
    host: process.env.SMTP_HOST || "smtp-relay.brevo.com",
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === "true", // 587 = STARTTLS
    user: (process.env.BREVO_USER || "").trim(),
    pass: (process.env.BREVO_PASS || "").trim(),
    from: process.env.MAIL_FROM || "",
    // Where guests' replies go (the domain itself may have no mailbox). Defaults to MAIL_FROM.
    replyTo: (process.env.MAIL_REPLY_TO || "").trim(),
    notifyExtra: (process.env.MAIL_NOTIFY_EXTRA || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  },
  // "Sign in with Google" (only the OAuth client id is needed to verify Google ID tokens)
  googleClientId: (process.env.GOOGLE_CLIENT_ID || "").trim(),
  siteUrl: (process.env.SITE_URL || "http://localhost:5173").replace(/\/+$/, ""),
  // AI chatbot through GroqCloud (OpenAI-compatible API with tool calling)
  ai: {
    groqApiKey: process.env.GROQ_API_KEY || process.env.GroqCloud_API_KEY,
    model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
  },
};
