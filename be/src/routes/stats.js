import { Router } from "express";
import { Booking } from "../models/Booking.js";
import { Post } from "../models/Post.js";
import { User } from "../models/User.js";
import { Media } from "../models/Media.js";
import { nowInVietnam } from "../config/booking.js";
import { hasPermission } from "../config/permissions.js";
import { requireAuth, requirePermission } from "../middleware/auth.js";
import { asyncHandler } from "../utils/httpError.js";

/**
 * Admin dashboard figures. Each block is only included when the user may see that area,
 * so staff get bookings / their posts / media, admins also get users and the review queue.
 */
const router = Router();
router.use(requireAuth, requirePermission("dashboard:view"));

const DAY = 86400000;
/** "YYYY-MM-DD" ± n days (calendar arithmetic in UTC, safe for date-only strings). */
const shift = (ymd, n) => new Date(Date.parse(`${ymd}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);

router.get(
  "/overview",
  asyncHandler(async (req, res) => {
    const days = [7, 30, 90].includes(Number(req.query.days)) ? Number(req.query.days) : 30;
    const { date: today } = nowInVietnam();
    const from = shift(today, -(days - 1));
    const prevFrom = shift(from, -days);
    const can = (p) => hasPermission(req.user.role, p);
    const out = { today, days, from };

    if (can("bookings:view")) {
      const live = { $in: ["pending", "confirmed", "completed"] };
      const [perDay, prev, byStatus, todayList, pending, upcoming] = await Promise.all([
        Booking.aggregate([
          { $match: { date: { $gte: from, $lte: today }, status: live } },
          { $group: { _id: "$date", bookings: { $sum: 1 }, guests: { $sum: "$guests" } } },
        ]),
        Booking.aggregate([
          { $match: { date: { $gte: prevFrom, $lt: from }, status: live } },
          { $group: { _id: null, bookings: { $sum: 1 }, guests: { $sum: "$guests" } } },
        ]),
        Booking.aggregate([{ $match: { date: { $gte: from, $lte: today } } }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
        Booking.find({ date: today, status: { $in: ["pending", "confirmed"] } }).select("guests").lean(),
        Booking.countDocuments({ status: "pending", date: { $gte: today } }),
        Booking.find({ date: { $gte: today }, status: { $in: ["pending", "confirmed"] } })
          .sort({ date: 1, time: 1 })
          .limit(6)
          .select("code name date time guests tables status"),
      ]);
      const map = Object.fromEntries(perDay.map((d) => [d._id, d]));
      const series = Array.from({ length: days }, (_, i) => {
        const date = shift(from, i);
        return { date, bookings: map[date]?.bookings || 0, guests: map[date]?.guests || 0 };
      });
      out.bookings = {
        series,
        total: series.reduce((s, d) => s + d.bookings, 0),
        guests: series.reduce((s, d) => s + d.guests, 0),
        previous: { bookings: prev[0]?.bookings || 0, guests: prev[0]?.guests || 0 },
        byStatus: Object.fromEntries(byStatus.map((s) => [s._id, s.n])),
        today: { bookings: todayList.length, guests: todayList.reduce((s, b) => s + b.guests, 0) },
        pending,
        upcoming,
      };
    }

    if (can("blog:write")) {
      const mine = can("blog:publish") ? {} : { author: req.user._id };
      const [published, waiting, running, views] = await Promise.all([
        Post.countDocuments({ ...mine, status: "published" }),
        Post.countDocuments({ ...mine, status: "pending" }),
        Post.countDocuments({ status: "published", type: { $in: ["promotion", "event"] }, startDate: { $lte: today }, endDate: { $gte: today } }),
        Post.aggregate([{ $match: { ...mine, status: "published" } }, { $group: { _id: null, v: { $sum: "$views" } } }]),
      ]);
      out.posts = { published, pending: waiting, running, views: views[0]?.v || 0, mine: !can("blog:publish") };
    }

    if (can("media:manage")) {
      const bySection = await Media.aggregate([{ $group: { _id: "$section", n: { $sum: 1 } } }]);
      out.media = Object.fromEntries(bySection.map((s) => [s._id, s.n]));
    }

    if (can("users:manage")) {
      const monthStart = new Date(`${today.slice(0, 8)}01T00:00:00+07:00`);
      const [total, newThisMonth, staff] = await Promise.all([
        User.countDocuments({}),
        User.countDocuments({ createdAt: { $gte: monthStart } }),
        User.countDocuments({ role: { $in: ["admin", "staff"] } }),
      ]);
      out.users = { total, newThisMonth, staff };
    }

    res.set("Cache-Control", "no-store");
    res.json(out);
  })
);

export default router;
