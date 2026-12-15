import { Router } from "express";
import { z } from "zod";
import { Booking } from "../models/Booking.js";
import { sendNewBookingEmails, sendStatusEmail } from "../emails/bookingEmails.js";
import { TableLock, TablesTakenError, lockTables, releaseTables } from "../models/TableLock.js";
import { TABLES, TABLE_IDS } from "../config/tables.js";
import {
  BOOKING_RULES,
  BOOKING_STATUSES,
  checkBookingSlot,
  isUpcoming,
  nowInVietnam,
} from "../config/booking.js";
import { requireAuth, requirePermission } from "../middleware/auth.js";
import { HttpError, asyncHandler, validate } from "../utils/httpError.js";
import { limiter } from "../middleware/rateLimits.js";

const router = Router();

/** Public: rules the booking form needs to build its date/time pickers. */
router.get("/config", (_req, res) => {
  res.json({ rules: BOOKING_RULES, today: nowInVietnam().date, tables: TABLES });
});

/** Public: which tables are already taken on a date (no guest details). */
router.get(
  "/availability",
  asyncHandler(async (req, res) => {
    const date = String(req.query.date || "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new HttpError(400, "Invalid date");
    const booked = await TableLock.find({ date }).distinct("tableId");
    res.set("Cache-Control", "no-store");
    res.json({ date, booked });
  })
);

// Every booking emails the guest and the staff, so book → cancel → book loops are capped per account.
const createLimiter = limiter({
  minutes: 60,
  limit: 6,
  keyGenerator: (req) => `booking:${req.user._id}`,
  message: "You have made several bookings in a short time. Please try again later or call us.",
});

const tablesTaken = (error) =>
  new HttpError(409, error.message, [{ message: error.message, tables: error.tables }]);

// ---------- Customer ----------

const createSchema = z.object({
  name: z.string().trim().min(1, "Please enter a name").max(80),
  phone: z.string().trim().regex(/^[+0-9 ()-]{8,20}$/, "Please enter a valid phone number"),
  date: z.string(),
  time: z.string(),
  guests: z.coerce.number().int().min(1).max(BOOKING_RULES.maxGuests),
  tables: z
    .array(z.string().refine((id) => TABLE_IDS.has(id), "Unknown table"))
    .min(1, "Please choose at least one table")
    .max(BOOKING_RULES.maxTablesPerBooking, `You can book up to ${BOOKING_RULES.maxTablesPerBooking} tables at once`)
    .transform((ids) => [...new Set(ids)]),
  note: z.string().trim().max(1000).optional().default(""),
});

router.post(
  "/",
  requireAuth,
  requirePermission("bookings:create"),
  createLimiter,
  validate(createSchema),
  asyncHandler(async (req, res) => {
    if (req.user.emailVerified === false) {
      throw new HttpError(403, "Please verify your email before booking. Check your inbox for our link.", [
        { code: "EMAIL_NOT_VERIFIED" },
      ]);
    }
    const slotError = checkBookingSlot(req.body.date, req.body.time);
    if (slotError) throw new HttpError(400, slotError);

    const { date: today } = nowInVietnam();
    const active = await Booking.countDocuments({
      user: req.user._id,
      status: { $in: ["pending", "confirmed"] },
      date: { $gte: today },
    });
    if (active >= BOOKING_RULES.maxActivePerUser) {
      throw new HttpError(
        400,
        `You already have ${active} upcoming bookings. Please cancel one or call us to book more.`
      );
    }

    const booking = new Booking({ ...req.body, user: req.user._id, email: req.user.email });
    try {
      await lockTables(booking);
    } catch (error) {
      if (error instanceof TablesTakenError) throw tablesTaken(error);
      throw error;
    }
    try {
      await booking.save();
    } catch (error) {
      await releaseTables(booking);
      throw error;
    }
    res.status(201).json({ booking });
    sendNewBookingEmails(booking); // thank-you to the guest + alert to admin/staff (background)
  })
);

router.get(
  "/mine",
  requireAuth,
  asyncHandler(async (req, res) => {
    const bookings = await Booking.find({ user: req.user._id }).sort({ date: -1, time: -1 }).limit(100);
    res.json({ bookings });
  })
);

router.patch(
  "/:id/cancel",
  requireAuth,
  asyncHandler(async (req, res) => {
    const booking = await Booking.findOne({ _id: req.params.id, user: req.user._id });
    if (!booking) throw new HttpError(404, "Booking not found");
    if (!["pending", "confirmed"].includes(booking.status)) {
      throw new HttpError(400, "This booking can no longer be cancelled");
    }
    if (!isUpcoming(booking.date, booking.time)) throw new HttpError(400, "This booking has already passed");

    booking.status = "cancelled";
    booking.cancelledBy = "customer";
    await booking.save();
    await releaseTables(booking);
    res.json({ booking });
  })
);

// ---------- Staff / admin ----------

router.get(
  "/",
  requireAuth,
  requirePermission("bookings:view"),
  asyncHandler(async (req, res) => {
    const filter = {};
    if (BOOKING_STATUSES.includes(req.query.status)) filter.status = req.query.status;
    if (/^\d{4}-\d{2}-\d{2}$/.test(req.query.from || "")) filter.date = { ...filter.date, $gte: req.query.from };
    if (/^\d{4}-\d{2}-\d{2}$/.test(req.query.to || "")) filter.date = { ...filter.date, $lte: req.query.to };
    if (req.query.q) {
      const q = new RegExp(String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ name: q }, { phone: q }, { email: q }, { code: q }];
    }

    const bookings = await Booking.find(filter)
      .sort({ date: 1, time: 1 })
      .limit(500)
      .populate("handledBy", "name");
    res.json({ bookings });
  })
);

const statusSchema = z.object({ status: z.enum(BOOKING_STATUSES) });

router.patch(
  "/:id/status",
  requireAuth,
  requirePermission("bookings:manage"),
  validate(statusSchema),
  asyncHandler(async (req, res) => {
    const booking = await Booking.findById(req.params.id);
    if (!booking) throw new HttpError(404, "Booking not found");

    const previousStatus = booking.status;
    const wasCancelled = booking.status === "cancelled";
    const willCancel = req.body.status === "cancelled";
    if (wasCancelled && !willCancel && booking.tables.length) {
      // Re-opening a cancelled booking must take its tables back, if still free.
      try {
        await lockTables(booking);
      } catch (error) {
        if (error instanceof TablesTakenError) throw tablesTaken(error);
        throw error;
      }
    }
    if (!wasCancelled && willCancel) await releaseTables(booking);

    booking.status = req.body.status;
    booking.cancelledBy = willCancel ? "staff" : null;
    booking.handledBy = req.user._id;
    await booking.save();
    await booking.populate("handledBy", "name");
    res.json({ booking });
    sendStatusEmail(booking, previousStatus); // "confirmed" / "cancelled by the restaurant" email to the guest
  })
);

router.delete(
  "/:id",
  requireAuth,
  requirePermission("bookings:manage"),
  asyncHandler(async (req, res) => {
    const booking = await Booking.findById(req.params.id);
    if (!booking) throw new HttpError(404, "Booking not found");
    await booking.deleteOne();
    await releaseTables(booking);
    res.json({ ok: true });
  })
);

export default router;
