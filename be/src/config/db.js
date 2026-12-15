import mongoose from "mongoose";
import { env } from "./env.js";

export const connectDB = async () => {
  mongoose.set("strictQuery", true);
  await mongoose.connect(env.mongoUri);
  console.log(`MongoDB connected: ${mongoose.connection.host}`);

  // One-off migration: the old "editor" role is now "staff".
  const { modifiedCount } = await mongoose.connection
    .collection("users")
    .updateMany({ role: "editor" }, { $set: { role: "staff" } });
  if (modifiedCount) console.log(`Migrated ${modifiedCount} editor account(s) to staff`);
};
