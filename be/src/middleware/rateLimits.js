import rateLimit from "express-rate-limit";
import { HttpError } from "../utils/httpError.js";

/** express-rate-limit with the defaults every limiter here shares. */
export const limiter = ({ minutes, limit, message, ...rest }) =>
  rateLimit({
    windowMs: minutes * 60 * 1000,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { message },
    ...rest,
  });

/** Baseline flood guard for the whole API (per IP). Real pages make far fewer calls. */
export const apiLimiter = limiter({
  minutes: 1,
  limit: 600,
  message: "Too many requests. Please slow down and try again in a minute.",
});

/**
 * Lets one client run only one request of a kind at a time (e.g. a chatbot answer),
 * so a script can't fire dozens in parallel before the counters catch up.
 */
export const oneAtATime = (message) => {
  const busy = new Set();
  return (req, res, next) => {
    const key = req.ip;
    if (busy.has(key)) return next(new HttpError(429, message));
    busy.add(key);
    let released = false;
    const release = () => {
      if (!released) busy.delete(key);
      released = true;
    };
    res.on("finish", release);
    res.on("close", release);
    next();
  };
};
