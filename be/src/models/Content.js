import mongoose from "mongoose";

/** Free-form editable text blocks, addressed by a stable key such as "home.welcome". */
const contentSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, trim: true, match: /^[a-z0-9._-]+$/ },
    label: { type: String, trim: true, default: "" },
    value: { type: String, default: "" },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

contentSchema.set("toJSON", {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export const Content = mongoose.model("Content", contentSchema);
