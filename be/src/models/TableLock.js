import mongoose from "mongoose";

/**
 * One document per (date, table) that is taken. The unique index makes double-booking
 * impossible even when two guests submit at the same moment.
 */
const tableLockSchema = new mongoose.Schema(
  {
    date: { type: String, required: true }, // YYYY-MM-DD (Vietnam)
    tableId: { type: String, required: true },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true, index: true },
  },
  { timestamps: true }
);

tableLockSchema.index({ date: 1, tableId: 1 }, { unique: true });

export const TableLock = mongoose.model("TableLock", tableLockSchema);

export class TablesTakenError extends Error {
  constructor(tables) {
    super(`Already booked on this day: ${tables.join(", ")}`);
    this.tables = tables;
  }
}

/** Reserve every table of a booking for its date, all or nothing. */
export const lockTables = async (booking) => {
  const docs = booking.tables.map((tableId) => ({ date: booking.date, tableId, booking: booking._id }));
  try {
    await TableLock.insertMany(docs, { ordered: true });
  } catch (error) {
    await TableLock.deleteMany({ booking: booking._id });
    if (error.code === 11000 || error.writeErrors?.some((e) => e.code === 11000)) {
      const taken = await TableLock.find({
        date: booking.date,
        tableId: { $in: booking.tables },
        booking: { $ne: booking._id },
      }).distinct("tableId");
      throw new TablesTakenError(taken.length ? taken : booking.tables);
    }
    throw error;
  }
};

export const releaseTables = (booking) => TableLock.deleteMany({ booking: booking._id });
