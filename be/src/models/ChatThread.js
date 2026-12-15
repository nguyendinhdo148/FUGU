import mongoose from "mongoose";

/** Kept per signed-in guest; older messages fall off the end. */
export const MAX_STORED_MESSAGES = 60;

const messageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true, maxlength: 4000 },
    // Photo / dish / table / link cards shown under an answer (built by be/src/ai/chatTools.js).
    cards: { type: [mongoose.Schema.Types.Mixed], default: undefined },
    suggestions: { type: [String], default: undefined }, // follow-up questions offered after an answer
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

/** One chat history per user (Maxim Concierge). */
const chatThreadSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    messages: { type: [messageSchema], default: [] },
  },
  { timestamps: true }
);

export const ChatThread = mongoose.model("ChatThread", chatThreadSchema);

/** Append messages, keeping only the newest MAX_STORED_MESSAGES. */
export const appendToThread = (userId, messages) =>
  ChatThread.updateOne(
    { user: userId },
    { $push: { messages: { $each: messages, $slice: -MAX_STORED_MESSAGES } } },
    { upsert: true }
  );
