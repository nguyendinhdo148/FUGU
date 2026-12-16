import mongoose from "mongoose";

// The dish in the other language; the fields above stay the original.
const translation = new mongoose.Schema(
  {
    name: { type: String, trim: true, maxlength: 120 },
    category: { type: String, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 1500 },
    time: { type: String, trim: true, maxlength: 40 },
    ingredients: { type: [String], default: undefined },
  },
  { _id: false }
);

const dishSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, trim: true, maxlength: 120, default: "" },
    description: { type: String, trim: true, maxlength: 1500, default: "" },
    price: { type: Number, required: true, min: 0 },
    time: { type: String, trim: true, maxlength: 40, default: "" }, // e.g. "20–25 min"
    ingredients: { type: [String], default: [] }, // highlighted ingredients, free text
    image: { type: String, required: true }, // ideally a top-down plate on a transparent background
    publicId: { type: String, default: null },
    i18n: { en: { type: translation }, vi: { type: translation } },
    order: { type: Number, default: 0, index: true },
    active: { type: Boolean, default: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

dishSchema.set("toJSON", {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export const Dish = mongoose.model("Dish", dishSchema);
