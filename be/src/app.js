import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import authRoutes from "./routes/auth.js";
import userRoutes from "./routes/users.js";
import mediaRoutes from "./routes/media.js";
import contentRoutes from "./routes/content.js";
import aboutRoutes from "./routes/about.js";
import bookingRoutes from "./routes/bookings.js";
import dishRoutes from "./routes/dishes.js";
import chatRoutes from "./routes/chat.js";
import postRoutes from "./routes/posts.js";
import statsRoutes from "./routes/stats.js";
import seoRoutes from "./routes/seo.js";
import { errorHandler, notFound } from "./middleware/error.js";
import { apiLimiter } from "./middleware/rateLimits.js";

export const app = express();

// Render / Railway / Vercel sit behind proxies: needed for secure cookies + rate limiting by the real IP.
app.set("trust proxy", env.trustProxy);
app.disable("x-powered-by");

app.use(helmet());
app.use(
  cors({
    origin: (origin, cb) => cb(null, !origin || env.corsOrigins.includes(origin)),
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api", apiLimiter);

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/media", mediaRoutes);
app.use("/api/content", contentRoutes);
app.use("/api/about", aboutRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/dishes", dishRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/stats", statsRoutes);
app.use("/api/seo", seoRoutes);

app.use(notFound);
app.use(errorHandler);
