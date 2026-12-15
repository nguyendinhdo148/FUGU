import crypto from "node:crypto";
import { Router } from "express";
import { OAuth2Client } from "google-auth-library";
import { limiter } from "../middleware/rateLimits.js";
import { z } from "zod";
import { User } from "../models/User.js";
import { AUTH_COOKIE, cookieOptions, requireAuth, signToken } from "../middleware/auth.js";
import { HttpError, asyncHandler, validate } from "../utils/httpError.js";
import { uploadAvatar } from "../middleware/upload.js";
import { destroyImage, isCloudinaryConfigured, uploadBuffer } from "../config/cloudinary.js";
import { PERMISSIONS, ROLES, ROLE_INFO, ROLE_PERMISSIONS } from "../config/permissions.js";
import { env } from "../config/env.js";
import { sendMail } from "../config/mailer.js";
import { resetPasswordEmail, verifyEmailEmail } from "../emails/authEmails.js";

const router = Router();

const loginLimiter = limiter({
  minutes: 15,
  limit: 10,
  message: "Too many login attempts. Please try again in 15 minutes.",
});

/** Guards one account against password guessing spread over many IPs (only failed tries count). */
const accountLoginLimiter = limiter({
  minutes: 15,
  limit: 8,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => `login:${String(req.body?.email || "").trim().toLowerCase()}`,
  message: "Too many failed attempts for this account. Please try again in 15 minutes.",
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

router.post(
  "/login",
  loginLimiter,
  validate(loginSchema),
  accountLoginLimiter,
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select("+passwordHash");

    // Same message for unknown email and wrong password.
    if (!user || !(await user.checkPassword(password))) {
      throw new HttpError(401, "Incorrect email or password");
    }
    if (!user.active) throw new HttpError(403, "This account has been disabled");

    user.lastLoginAt = new Date();
    await user.save();

    res.cookie(AUTH_COOKIE, signToken(user), cookieOptions);
    res.json({ user });
  })
);

const registerLimiter = limiter({
  minutes: 60,
  limit: 5,
  message: "Too many sign-ups from this network. Please try again later.",
});

const registerSchema = z.object({
  name: z.string().trim().min(1, "Please enter your name").max(80),
  email: z.string().trim().toLowerCase().email("Please enter a valid email"),
  phone: z
    .string()
    .trim()
    .regex(/^[+0-9 ()-]{8,20}$/, "Please enter a valid phone number"),
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
});

// ---------- Email verification ----------

const VERIFY_HOURS = 24;
const VERIFY_RESEND_MINUTES = 2;
const hashVerifyToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

/** New link + email. Returns false (and sends nothing) during the resend cooldown. */
const sendVerification = async (user) => {
  if (user.verifySentAt && Date.now() - user.verifySentAt < VERIFY_RESEND_MINUTES * 60 * 1000) return false;
  const token = crypto.randomBytes(32).toString("hex");
  user.verifyTokenHash = hashVerifyToken(token);
  user.verifyTokenExpires = new Date(Date.now() + VERIFY_HOURS * 60 * 60 * 1000);
  user.verifySentAt = new Date();
  await user.save();
  sendMail({
    to: user.email,
    replyTo: env.mail.replyTo || undefined,
    ...verifyEmailEmail({ name: user.name, link: `${env.siteUrl}/verify-email?token=${token}`, hours: VERIFY_HOURS }),
  });
  return true;
};

/** Proving you own the inbox another way (reset link, Google) also verifies it. */
const markVerified = (user) => {
  user.emailVerified = true;
  user.verifyTokenHash = undefined;
  user.verifyTokenExpires = undefined;
};

const resendLimiter = limiter({
  minutes: 60,
  limit: 6,
  keyGenerator: (req) => `verify:${req.user._id}`,
  message: "Too many verification emails. Please try again later.",
});

router.post(
  "/verify-email/resend",
  requireAuth,
  resendLimiter,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id).select("+verifySentAt");
    if (user.emailVerified !== false) return res.json({ ok: true, alreadyVerified: true });
    const sent = await sendVerification(user);
    if (!sent) throw new HttpError(429, `We just sent you a link. Please wait ${VERIFY_RESEND_MINUTES} minutes before asking again.`);
    res.json({ ok: true });
  })
);

const verifyLimiter = limiter({ minutes: 15, limit: 20, message: "Too many attempts. Please try again later." });

router.post(
  "/verify-email",
  verifyLimiter,
  validate(z.object({ token: z.string().min(20).max(200) })),
  asyncHandler(async (req, res) => {
    const user = await User.findOne({
      verifyTokenHash: hashVerifyToken(req.body.token),
      verifyTokenExpires: { $gt: new Date() },
    });
    if (!user) throw new HttpError(400, "This verification link is invalid or has expired");
    markVerified(user);
    await user.save();
    res.json({ ok: true, email: user.email });
  })
);

/**
 * Public sign-up. Everyone becomes a "user" (customer), except the very first account
 * created while no admin exists, which becomes the admin – that is how the site is bootstrapped.
 */
router.post(
  "/register",
  registerLimiter,
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    const { password, ...data } = req.body;
    if (await User.exists({ email: data.email })) {
      throw new HttpError(409, "An account with this email already exists");
    }

    const hasAdmin = await User.exists({ role: "admin" });
    const user = new User({
      ...data,
      role: hasAdmin ? "user" : "admin",
      // The bootstrap admin sets the site up before mail may even be configured.
      emailVerified: hasAdmin ? false : true,
      lastLoginAt: new Date(),
    });
    await user.setPassword(password);
    await user.save();
    if (user.emailVerified === false) await sendVerification(user);

    res.cookie(AUTH_COOKIE, signToken(user), cookieOptions);
    res.status(201).json({ user, bootstrapAdmin: !hasAdmin });
  })
);

/** Role / permission matrix for the admin "Phân quyền" page. */
router.get("/permissions", requireAuth, (_req, res) => {
  res.json({
    permissions: PERMISSIONS,
    roles: ROLES.map((role) => ({ key: role, ...ROLE_INFO[role], permissions: ROLE_PERMISSIONS[role] })),
  });
});

const profileSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  phone: z
    .string()
    .trim()
    .regex(/^[+0-9 ()-]{8,20}$/, "Please enter a valid phone number")
    .optional(),
});

router.patch(
  "/me",
  requireAuth,
  validate(profileSchema),
  asyncHandler(async (req, res) => {
    Object.assign(req.user, req.body);
    await req.user.save();
    res.json({ user: req.user });
  })
);

router.post("/logout", (_req, res) => {
  const { maxAge: _maxAge, ...clearOptions } = cookieOptions;
  res.clearCookie(AUTH_COOKIE, clearOptions);
  res.json({ ok: true });
});

router.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    // Accounts made with Google have no password until they set one (Settings → Password).
    const hasPassword = Boolean(await User.exists({ _id: req.user._id, passwordHash: { $exists: true, $nin: [null, ""] } }));
    res.json({ user: { ...req.user.toJSON(), hasPassword } });
  })
);

// ---------- Profile photo ----------

const avatarLimiter = limiter({
  minutes: 60,
  limit: 10,
  keyGenerator: (req) => `avatar:${req.user._id}`,
  message: "You changed your photo many times. Please try again later.",
});
/** Square, face-centred, small – applied when the photo is delivered. */
const avatarUrl = (url) => url.replace("/upload/", "/upload/c_fill,g_face,w_256,h_256,f_auto,q_auto/");

router.post(
  "/me/avatar",
  requireAuth,
  avatarLimiter,
  uploadAvatar.single("avatar"),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new HttpError(400, "Please choose an image");
    if (!isCloudinaryConfigured) throw new HttpError(503, "Photo uploads are not available right now");
    // One file per user, overwritten in place: changing the photo never leaves old files behind.
    const result = await uploadBuffer(req.file.buffer, { publicId: `${env.cloudinary.folder}/avatars/${req.user._id}` });
    req.user.avatar = avatarUrl(result.secure_url);
    req.user.avatarPublicId = result.public_id;
    await req.user.save();
    res.json({ user: req.user });
  })
);

router.delete(
  "/me/avatar",
  requireAuth,
  avatarLimiter,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id).select("+avatarPublicId");
    if (user.avatarPublicId) await destroyImage(user.avatarPublicId).catch(() => {});
    user.avatar = "";
    user.avatarPublicId = undefined;
    await user.save();
    res.json({ user });
  })
);

const changePasswordSchema = z.object({
  currentPassword: z.string().max(200).optional(), // not needed when the account has no password yet (Google)
  newPassword: z.string().min(8, "Password must be at least 8 characters").max(200),
});

// Someone at an unlocked computer must not be able to guess the current password.
const passwordLimiter = limiter({
  minutes: 15,
  limit: 8,
  keyGenerator: (req) => `password:${req.user._id}`,
  message: "Too many attempts. Please try again in 15 minutes.",
});

router.patch(
  "/me/password",
  requireAuth,
  passwordLimiter,
  validate(changePasswordSchema),
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.id).select("+passwordHash");
    if (user.passwordHash && !(await user.checkPassword(req.body.currentPassword || ""))) {
      throw new HttpError(400, "Current password is incorrect");
    }
    await user.setPassword(req.body.newPassword);
    await user.save();
    res.cookie(AUTH_COOKIE, signToken(user), cookieOptions); // other devices are signed out, this one stays
    res.json({ ok: true });
  })
);

// ---------- Forgot / reset password ----------

const RESET_MINUTES = 30;
const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

// Per IP. On top of that each inbox gets at most one reset email every RESEND_MINUTES.
const RESEND_MINUTES = 3;
const resetLimiter = limiter({
  minutes: 15,
  limit: 5,
  message: "Too many requests. Please try again in 15 minutes.",
});

/** Always answers the same way, so it can't be used to find out which emails have accounts. */
router.post(
  "/forgot-password",
  resetLimiter,
  validate(z.object({ email: z.string().trim().toLowerCase().email("Please enter a valid email") })),
  asyncHandler(async (req, res) => {
    const user = await User.findOne({ email: req.body.email, active: true }).select("+resetRequestedAt");
    const recentlySent = user?.resetRequestedAt && Date.now() - user.resetRequestedAt < RESEND_MINUTES * 60 * 1000;
    // Same answer either way, so the cooldown doesn't reveal whether the account exists.
    if (user && !recentlySent) {
      user.resetRequestedAt = new Date();
      const token = crypto.randomBytes(32).toString("hex");
      user.resetTokenHash = hashToken(token);
      user.resetTokenExpires = new Date(Date.now() + RESET_MINUTES * 60 * 1000);
      await user.save();
      const link = `${env.siteUrl}/reset-password?token=${token}`;
      sendMail({
        to: user.email,
        replyTo: env.mail.replyTo || undefined,
        ...resetPasswordEmail({ name: user.name, link, minutes: RESET_MINUTES }),
      });
    }
    res.json({ ok: true, minutes: RESET_MINUTES });
  })
);

const findByResetToken = (token) =>
  User.findOne({
    resetTokenHash: hashToken(String(token || "")),
    resetTokenExpires: { $gt: new Date() },
    active: true,
  }).select("+resetTokenHash +resetTokenExpires");

/** Lets the reset page say early whether the link is still valid. */
router.get(
  "/reset-password/check",
  asyncHandler(async (req, res) => {
    const user = await findByResetToken(req.query.token);
    res.json({ valid: Boolean(user), email: user ? user.email.replace(/^(.{2}).*(@.*)$/, "$1•••$2") : null });
  })
);

router.post(
  "/reset-password",
  resetLimiter,
  validate(
    z.object({
      token: z.string().min(20),
      password: z.string().min(8, "Password must be at least 8 characters").max(200),
    })
  ),
  asyncHandler(async (req, res) => {
    const user = await findByResetToken(req.body.token);
    if (!user) throw new HttpError(400, "This reset link is invalid or has expired");
    await user.setPassword(req.body.password); // also clears the token and signs out other sessions
    if (user.emailVerified === false) markVerified(user); // the reset link proved they own the inbox
    user.lastLoginAt = new Date();
    await user.save();
    res.cookie(AUTH_COOKIE, signToken(user), cookieOptions);
    res.json({ user });
  })
);

// ---------- Sign in with Google ----------

const googleClient = env.googleClientId ? new OAuth2Client(env.googleClientId) : null;

router.get("/google/config", (_req, res) => {
  res.json({ clientId: env.googleClientId || null });
});

router.post(
  "/google",
  loginLimiter,
  validate(z.object({ credential: z.string().min(20) })),
  asyncHandler(async (req, res) => {
    if (!googleClient) throw new HttpError(503, "Google sign-in is not configured");

    let payload;
    try {
      const ticket = await googleClient.verifyIdToken({ idToken: req.body.credential, audience: env.googleClientId });
      payload = ticket.getPayload();
    } catch {
      throw new HttpError(401, "Could not verify your Google account. Please try again.");
    }
    if (!payload?.email || !payload.email_verified) {
      throw new HttpError(401, "This Google email is not verified");
    }

    const email = payload.email.toLowerCase();
    let user = await User.findOne({ googleId: payload.sub });
    if (!user) {
      user = await User.findOne({ email });
      if (user) {
        // Same (verified) email as an existing account → link it.
        user.googleId = payload.sub;
        if (user.emailVerified === false) markVerified(user); // Google vouched for the address
        if (!user.avatar && payload.picture) user.avatar = payload.picture;
      } else {
        const hasAdmin = await User.exists({ role: "admin" });
        user = new User({
          name: (payload.name || email.split("@")[0]).slice(0, 80),
          email,
          googleId: payload.sub,
          avatar: payload.picture || "",
          role: hasAdmin ? "user" : "admin", // same bootstrap rule as /register
        });
      }
    }
    if (!user.active) throw new HttpError(403, "This account has been disabled");

    user.lastLoginAt = new Date();
    await user.save();
    res.cookie(AUTH_COOKIE, signToken(user), cookieOptions);
    res.json({ user });
  })
);

export default router;
