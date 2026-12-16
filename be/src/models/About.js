import mongoose from "mongoose";

/**
 * The About us page: one document. Texts are { en, vi }; routes/about.js validates the shape.
 * Until it is first saved, the site shows the defaults in fe/src/lib/aboutDefaults.js.
 */
const aboutSchema = new mongoose.Schema(
  {
    key: { type: String, default: "about", unique: true },
    page: { type: mongoose.Schema.Types.Mixed, required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true, minimize: false }
);

export const About = mongoose.model("About", aboutSchema);
