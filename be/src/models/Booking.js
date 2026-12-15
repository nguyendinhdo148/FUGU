import crypto from "node:crypto";
import mongoose from "mongoose";
import { BOOKING_RULES, BOOKING_STATUSES } from "../config/booking.js";

const bookingSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      unique: true,
      default: () => `MS-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
    },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    phone: { type: String, required: true, trim: true, maxlength: 30 },
    email: { type: String, trim: true, lowercase: true },
    date: { type: String, required: true, index: true }, // YYYY-MM-DD, Vietnam time
    time: { type: String, required: true }, // HH:mm
    guests: { type: Number, required: true, min: 1, max: BOOKING_RULES.maxGuests },
    tables: { type: [String], default: [] }, // table ids from config/tables.js
    area: { type: String, enum: Object.keys(BOOKING_RULES.areas), default: "any" }, // legacy
    note: { type: String, trim: true, maxlength: 1000, default: "" },
    status: { type: String, enum: BOOKING_STATUSES, default: "pending", index: true },
    cancelledBy: { type: String, enum: ["customer", "staff", null], default: null },
    handledBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

bookingSchema.index({ date: 1, time: 1 });

bookingSchema.set("toJSON", {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export const Booking = mongoose.model("Booking", bookingSchema);
