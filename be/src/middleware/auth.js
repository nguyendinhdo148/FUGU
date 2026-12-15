import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { HttpError, asyncHandler } from "../utils/httpError.js";
import { hasPermission } from "../config/permissions.js";

export const AUTH_COOKIE = "ms_token";

export const cookieOptions = {
  httpOnly: true,
  secure: env.isProd,
  // FE reaches the API through a same-origin proxy (Vite in dev, Vercel rewrite in prod),
  // so a first-party Lax cookie is enough and avoids third-party cookie blocking.
  sameSite: "lax",
  path: "/",
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

export const signToken = (user) =>
  jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

/** Requires a valid session; attaches the fresh user document to req.user. */
export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[AUTH_COOKIE];
  if (!token) throw new HttpError(401, "Not authenticated");

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new HttpError(401, "Session expired");
  }

  const user = await User.findById(payload.sub);
  if (!user || !user.active) throw new HttpError(401, "Account disabled or removed");
  // Sessions from before a password change/reset are no longer valid.
  if (user.passwordChangedAt && payload.iat * 1000 < user.passwordChangedAt.getTime()) {
    throw new HttpError(401, "Session expired");
  }

  req.user = user;
  next();
});

export const requireRole = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(new HttpError(403, "You do not have permission to do this"));
  }
  next();
};

/** Requires every listed permission for the current user's role. */
export const requirePermission = (...permissions) => (req, _res, next) => {
  if (!req.user || !permissions.every((p) => hasPermission(req.user.role, p))) {
    return next(new HttpError(403, "You do not have permission to do this"));
  }
  next();
};
